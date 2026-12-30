# C1 签收后 C2、C4、C5 验收记录

## 依赖与范围

用户在本会话确认采纳 C1 R2 的逐例结论。原表 20 行均有结论、会话身份和理由，19 例通过，05 例不通过，满足 V2.0 路线图的至少 16/20 门槛。`baseline.py --check` 确认冻结的 26 个文件不变、九份正式文档与归档一致。[逐例签收记录](c1-human/签收记录.md) · [评审表](../../studio/acceptance/c1-review-r2/review.csv)

本次 C2 是固定上游源码的本地宿主覆盖层与单项目回环桥接；C4、C5 是 C3 四文件静态订单场景的受控验证。此范围内的通过不等于 OpenDesign 全部原生导出、分享、部署路径已受正式签发门禁保护，也不等于 C7 的 20 例保留集验收。

## 工作包结果

| 工作包 | 实跑结论 | 证据 |
|---|---|---|
| C2 | OpenDesign 项目页出现工作台；方向预览可切换且简报与证据节点保留；未授权对照项目无入口。桌面 1440、平板 834、手机 390 的明暗六态 0 错误、2 条平板原生弹窗居中间距提醒，断点溢出 0，交互失败 0。下载得到 C5 已签 ZIP；候选改动后旧链接 409，恢复后恢复可用。宿主外部服务的控制台错误另列，不计为工作台错误。 | [C2 实跑结果](c2/result.json) · [浅色截图](c2/sheet-index-light.png) · [深色截图](c2/sheet-index-dark.png) · [实现说明](../../studio/c2/README.md) |
| C4 | 10 例中修复 9 例，超过至少 7 例门槛。C3 拒绝的真实订单候选两轮后通过 290 项断言，六态 0 错误、0 提醒。14 份原始证据摘要不变；业务负例五轮封顶且未获放行。 | [原始 C3 拒绝](c3/live-orders/result.json) · [批次结果](c4/c4-batch-r2/corpus.json) · [第二轮 C3 结果](c4/c4-batch-r2/live-orders-breakpoints/repair/round-02/c3/result.json) · [实现说明](../../studio/c4/README.md) |
| C5 | 14 项回归通过。真实修复稿独立重跑 C3 290 项断言后签发；签发 ZIP 经当前版本核验，61 个 ZIP 成员 CRC 无坏项，恢复的四个源文件摘要一致。回环 HTTP 初次下载 200、改稿后旧链接 409。 | [核验](c4-c5/verified.json) · [恢复](c4-c5/restored.json) · [下载](c4-c5/download.json) · 已签 ZIP（含本机路径，已移除，摘要见[清理记录](path-redaction.md)） · [实现说明](../../studio/c5/README.md) |

## 复跑与看图

`python3 -B studio/acceptance/briefs.py studio/acceptance/c1-review-r2 studio/acceptance/c1-review-r2/review.csv` 返回 `Human review 19 /20`；`python3 -B studio/c4/test.py` 返回 10/10；`python3 -B -W error::ResourceWarning studio/c5/test.py` 返回 14/14；`python3 -B studio/integration/test.py` 在允许本机回环端口的环境返回 2/2。OpenDesign 临时宿主覆盖层的 `tsc -b --noEmit` 通过；`node studio/c2/host_accept.mjs` 最终返回 0，结果为 `passed-with-warnings`。项目固定 `npm run audit -- index.html` 返回根订单页 0 错误、5 条既有提醒，已看三档明暗截图。

C2 截图独立于机器判定查看：工作台首屏先呈现方向及验收，桌面并排、手机先预览后证据；深色正式下载按钮与蓝底保持可读。桌面和手机布局没有可见裁切；平板居中产生的 137px 自动外边距不是设计间距输入。C4 第二轮 `style-review.json` 为 6 态扫描完成、0 条建议，`visualReview` 仍标为 `pending`；审美建议不参与机械放行。以上看图是本次主控复核，独立 reviewer 结论另记。

## 独立审查

独立 reviewer 对 C2 源码、签发 ZIP 摘要、`result.json` 和六态截图做了只读复核，结论为**指定单项目入口有条件通过**。它确认下载前桥接会复核 C5 签发、四份工作区文件及宿主状态，候选失效返回 409，覆层文件摘要与隔离运行宿主一致。其发现与范围如下：

- **P2，[桥接下载](../../studio/integration/serve.py)**（151–161 行）：末次核验到 HTTP 输出之间仍有极短的并发改写窗口。当前受控本机场景已有按次重验与宿主运行门禁；生产场景若要求并发写入零误放行，需要宿主编辑事务与签发门禁联动。
- **P2，[宿主入口](../../studio/c2/install_host.py)**（43–49 行）：入口只限指定项目，原生分享、部署及其他导出路径未纳入 C5 门禁。不能将 C2 的下载验收扩展到 OpenDesign 全平台。
- **P2，宿主隔离环境**：最终记录中的宿主外部端点有 132 条控制台错误，C2 工作台自身为 0。该复核没有重新运行耗时浏览器和 C3，依据本轮实跑证据作出判断。

另一独立 reviewer 对 C4/C5 的受控本地四文件订单场景给出**通过验收**，无阻断缺陷。它重新计算 14 份冻结证据的 SHA-256，复跑 C4 10/10 和 C5 14/14；现场执行 `publish.py verify` 返回 `verified`，逐一核对 ZIP 61 个成员的 CRC、恢复四文件摘要以及下载 200→409。其发现和未覆盖范围如下：

- **P2，[C5 资源契约](../../studio/c5/resources.py)**（65–76 行）：当前只接受四文件静态场景，不能据此推断其他真实项目可签发。
- **P3，[C5 签发事务](../../studio/c5/publish.py)**（303–327 行）：故障注入回归通过，但本次没有现场模拟进程强杀或断电。
- 该独立复核核对源码、留档与快速回归，没有重新运行耗时的 C3 浏览器流程；C3 的 290 项实跑证据来自本批独立执行器结果。

**本批结论：**C1 的 19/20 签收门槛已达；C4、C5 在上述受控范围通过；C2 指定单项目宿主入口有条件通过。C7 的保留集盲测和生产宿主所有导出路径仍应按路线图另行验收。
