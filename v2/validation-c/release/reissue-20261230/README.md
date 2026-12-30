# 2026-12-30 Mac 重跑验收与重签记录

在本机（macOS arm64，Python 3.13.7）对 v2 全部离线验收门禁重跑，全部通过后以全新 issuer 存储重新签发订单第 3 版包。原始 [c5 签发证据](../c5/real-verification.json)保持原样，本目录只记录本次重签。

门禁在合并 release 2.0.2（改动了 `v2/app.js`、`v2/styles.css`、`v2/scripts/smoke.mjs`）之后的代码上复跑确认；签发绑定冻结 C3 证据、与工作区代码无关，C3 摘要逐字一致即证明冻结证据未漂移。

## 验收门禁（全部通过）

| 门禁 | 命令（项目根执行） | 结果 |
|---|---|---|
| validation-c 离线复核 | `python3 validation-c/tools/verify.py` | 5 个版本核验通过（206/212/218/170/128 项断言），13 项故障拒绝确认 |
| 交付单测 | `python3 -m unittest -v test_delivery`（tools 目录） | 10/10 |
| C1 人工签收计数 | `python3 -B studio/acceptance/briefs.py studio/acceptance/c1-review-r2 studio/acceptance/c1-review-r2/review.csv` | 19/20（门槛 ≥16/20） |
| C4 限次修复 | `python3 -B studio/c4/test.py` | 10/10 |
| C5 签发回归 | `python3 -B -W error::ResourceWarning studio/c5/test.py` | 14/14 |
| 集成回环 | `python3 -B studio/integration/test.py` | 2/2 |
| 引擎 SVG/样式 | `npm test` | 通过，样式覆盖 extras 0 |
| 冒烟 | `node scripts/smoke.mjs` | 53/53（2.0.2 扩充后），零 console 报错 |
| 三档截图审计 | `npm run audit -- index.html` | 0 错误、4 条提醒（原记录 5 条，2.0.2 修复后减 1）、风格建议 0、6/6 状态完整 |

## 重签结果

对冻结 C3 运行 [orders-3](../../../studio/c3/evidence/contracts-8a819f37b3f7/orders-3) 依次执行 `publish.py init → advance → publish → verify → restore`：

- **C3 摘要与原签发逐字一致**（`37697e51…`），冻结证据无漂移。
- 新签包 orders-3-verified-20261230.zip（已移除，由 [r2](../reissue-20261230-r2/README.md) 取代） `sha256 = 14005b41…fe96`，与原包不同属预期：本次使用全新 HMAC 密钥与全新复跑运行。`verify` 返回 `verified`，包内 302 项断言、0 错误、0 提醒。
- 恢复的四份源文件（index.html、DESIGN.md、design/tokens.css、design/base.css）摘要与原签发记录逐字节一致。

完整数据见 [reissue-record.json](reissue-record.json)。

## 边界

- 未重跑完整浏览器 C3（Chromium 六态截图）；`publish` 按设计只对冻结运行重执行离线可信 C3。
- 未使用 daemon、模型额度或凭据。
- issuer 私钥存放于临时目录、不入库，与原签发同一约定。
- audit 截图落在 `design/review/`（按 .gitignore 约定仅存本地）。
