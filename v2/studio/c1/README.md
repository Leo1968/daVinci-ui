# C1 工程冻结：2026-12-28

本版仅冻结送审候选，不代表达到“至少 16/20 人工通过”。不读取题号做特判，冻结样本及人工结论均不由 C1 修改。

| 冻结对象 | SHA-256 |
|---|---|
| `brief.mjs` | `c2b6c5fb2047167a6b40c9b6db19b01f5769fa98dd4d4dfe6e391149924892d2` |
| `extract.mjs` | `01d61e28af8f957658413d19f37417badbf68587fe1f58c605a2ac0000f38ffc` |
| 只读 `studio/acceptance/briefs.txt` | `9fefdd914ce6e186845a3a7e6707ca22eb434d391083f8a1e466d55ba552b037` |
| 送审 `generated.json` | `d6c2b4c0ffcda95c5b04758af5ee4cca8f0b31992c5585b29d83124f45f15050` |
| 送审 `review.csv`（未填写） | `31c8c0dbcfd4d202f3c53e4523294c473682b2d5fab9a9104b7ea3d7f900f130` |

正式送审目录：[c1-review-20261228](../acceptance/c1-review-20261228/)。验收脚本已重建候选、核对文件，并按预期停在 `PENDING human decision 1`。送审时 20 行人工结论、评审人与理由共 60 格为空。

## 复跑

从项目根运行。需要本机已安装的 `frontend-ui-design-system`（可设置 `DS`）、仓库 Playwright 及其 Chromium，实测 Node v26.11.1、Chromium 161.0.8219.4。输出目录须为新目录。

```sh
node --test studio/c1/test.mjs
for p in hig md3 fluent carbon; do
  npm_config_cache=/tmp/c1-npm-cache node studio/c1/regression.mjs "$p" || exit 1
done
d=$(mktemp -d /tmp/c1-review.XXXXXX)
TMPDIR=/tmp python3 -B studio/acceptance/briefs.py "$d/packet"
shasum -a 256 "$d/packet/generated.json" "$d/packet/review.csv"
```

单份使用：`node studio/c1/brief.mjs INPUT.json NEW_DIR`。输入含 `text`，可传六字段 `edits`、正整数 `revision`、`profile`。原文和未归类子句保存在 `brief.json` 的 `rawText`、`unparsedClauses`；编辑字段优先。方向提供真实 HTML/CSS 预览，不调用模型。`mapping.json` 列出已映射项、未覆盖项、约束原文与产物摘要；不能把映射当作所有业务要求都已实现。`fluent` 是既有接口名，生成规范内用 `fluent2`。

## 实测结果

- 10/10 工程测试通过，涵盖四预设、修改传播、两种方向、双主题角色、歧义品牌和简报语义；不计入人工通过数。
- 同一借阅整页在 HIG、MD3、Fluent 2 各跑 1440×900、834×1112、390×844 的浅色与深色，共 18 态。最终固定 `npm run audit -- index.html` 三组均为 **0 错误、0 提醒**。截图、机械报告、独立看图记录、非阻塞建议和执行环境均在 `evidence/`。
- 三套整页 CSS 重建逐字节相同，页面 lint 通过。每一态核对浏览器实际主色/前景与表面/正文、键盘焦点、搜索命中、空态与恢复、续借日期、禁用状态及第二本书不变。中文书名实际用 PingFang SC，不代表目标系统安装了 SF Pro、Roboto 或 Segoe UI。
- 三套组件预览另验六态，分别 0 错误、1 条桌面留白提醒。预览条供并排比较方向，独立铺满桌面时右边留空，保留此提醒，不用重复内容填充。Carbon 整页另做过零错误、零提醒的对照，未替换历史 Carbon 证据。
- 这是确定性提取器和一张本地业务样页的工程回归，不是通用语义准确率、真人无障碍评估、故障服务模拟，也不是交付签发。
