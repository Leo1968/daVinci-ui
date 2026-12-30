# C6 本地运行适配器

范围为单用户 Unix、一个受信任本机 daemon、每项目一个持久状态目录。`succeeded` 只表示核对了本次宿主运行，不表示候选验收、导出许可或生产放行。

## 调用

`python3 -B studio/c6/run.py REQUEST.json STATE [--cancel]`。状态目录及 `STATE/policy.json` 由当前用户控制，不可由其他用户写入，不得交给生成者；建议权限分别为 `0700`、`0600`。请求、策略和账本不放进项目交付包。状态目录不要清理、复制后并行使用或换项目复用。

固定宿主的策略示例（标识符在实际使用时必须来自授权的项目和快照）：

```json
{
  "projectId": "orders", "conversationId": "conversation", "agentId": "codex",
  "pluginId": "plugin", "appliedPluginSnapshotId": "snapshot",
  "hostProfile": "ed27ee5", "modelMode": "hostDefault",
  "port": 17546, "timeoutSeconds": 30, "allowUnknownCost": true,
  "budgetMicros": 100000, "reserveMicros": 20000, "attemptKind": "initial"
}
```

请求含相同的五个身份字段，以及 `clientRequestId`、`message`、`currentPrompt`、`locale`，不接受 URL、头、凭据或任意额外选项。提示内容会原样发给授权宿主，不能用此适配器过滤用户主动放入正文的秘密。上述端口仅为接口示例；回归自动使用临时端口。

## 宿主契约

核对基线：[ed27ee5 普通运行路由](https://github.com/nexu-io/open-design/blob/ed27ee546ea8a3a99e8842dbf118c4ecce8073e1/apps/daemon/src/routes/runs.ts)、[状态和诊断构造](https://github.com/nexu-io/open-design/blob/ed27ee546ea8a3a99e8842dbf118c4ecce8073e1/apps/daemon/src/runtimes/runs.ts)、`validation-c/tools/run.py` 和五份归档 `review/run.json`。只支持普通单 run，不跟随策略任务改绑终态 ID。

| 操作 | 核对信息 |
|---|---|
| `POST /api/runs` | 固定宿主接受请求侧 `model`，但这不是执行证明。普通 202 回执核对 `runId`、`conversationId`、`clientRequestId`、插件和快照；不要求回显项目、Agent 或模型。 |
| `GET /api/runs/{id}` | 核对 `id`、五个身份字段、客户端键和状态。终态可能带 `executionDiagnostics.environment.resolvedModel`，也可能缺失；`requestedModel` 不代替它。 |
| `GET .../events?after=N` | 只提交完整、连续的 SSE 序号。重复调用从持久游标续读，不存事件原文。 |
| `GET .../result-package` | 单独记录实际 `run.id`，核对 run 的项目、对话、Agent、状态及 `project.id`；不要求终包提供插件、客户端键、模型或 usage。若有可核对的额外身份字段，矛盾则拒绝。 |
| `POST .../cancel` | 仅针对已绑定的 run；记录一次取消尝试。HTTP 成功不证明生成已终止。 |

`hostProfile` 默认 `ed27ee5`。该档必须显式授权 `modelMode: "hostDefault"`，请求和策略均不得指定 `model`；这授权的是指定 Agent 使用宿主默认配置，不是某个已核实模型。策略要求指定模型时返回 `model_unverifiable`，不 POST。`observedModel` 仅接受轮询诊断标记完整、可用的运行时标识，可能为 `null`。即使有事后观察也不构成执行前限制。

`test-model-echo` 是受控协议扩展，策略必须指定 `model`，同名请求字段如出现必须相等。提交带该模型，回执、轮询及终包均须一致。此档不是 `ed27ee5` 的模型能力，不能用来配置真实宿主。

## 恢复与审计

- 标准输出为单行 JSON；仅 `status=succeeded` 退出 0。`clientRequestId` 是客户端逻辑请求键；`requestedRunId`（兼容名 `runId`）来自核验过的提交回执；`actualRunId` 来自结果包，即使不同也记录并拒绝。`hostStatus` 是账本状态；`timeout`、`cancel_requested`、`over_budget` 是本地停止原因，与宿主终态分开。
- 同键同请求、同策略用原目录再次调用。并发持锁者负责提交和追踪，另一调用可返回 `in_progress`；已落库终态直接复用。已提交但未获得可信回执为 `submission_unknown`，查看 `submissionIssue`，**不要更换键重发**。本接口没有按猜测的 ID 接管任务的能力，需要人工核对。改变输入或策略复用同键为 `conflict`。
- 截止时间跨进程恢复不重置。超时另有最多一秒的取消传输窗口；重调已尝试取消的请求，仅用短窗口读取同一 run 的终态与计量，不重复提交或取消。取消响应丢失、进程在发送前退出均可能需要人工处置。
- SQLite `runs` 每逻辑请求一行，含项目、端口、契约、Agent、授权模型、观察模型、客户端与宿主身份、游标、停止原因、时间、预留与计量。`attemptKind` 为 `initial/repair/manual_edit/retry`，由授权方标记。未结案时 `elapsedMs` 是从创建到查询的墙钟时间，不是模型执行、首屏或交付耗时。
- `network` 每次适配器传输一行，含请求键摘要、回环端口、方法、操作、游标、响应码和耗时；响应或耗时可因断线、崩溃而为空。不跟随重定向，不使用代理，不录正文、原始响应或请求头。此表**不观察**宿主子进程、模型供应商、浏览器或机器上的其他流量。

## 计量口径

费用为同一项目账本约定币种的百万分之一，不混币种，不根据 Token 猜价格。整数累计快照取各字段最大值，不按轮询、结果包或事件次数累加。`inputTokens` 含 `cachedInputTokens`；输出、图片、资源毫秒和工具毫秒分列，缺项省略，不补零。固定宿主还可从完整诊断中提取有效输入、缓存读取和工具耗时；不完整诊断不算观测。仅测试扩展解释携带运行身份的 `event: usage` 累计快照，不把任意日志当账单。

`costStatus=reported` 表示有相符的终态费用；`partial` 是已观察金额但不能结算；`unknown` 时 `costMicros=null`。终价冲突保留高值，不释放预留。`budgetMicros/reserveMicros` 成对提供，在事务内检查项目余额。未结算按预留和已知金额的较大值占用；无预留且未结算会阻止后续有预算的提交。若无预算配置，必须明确允许未知费用。超额时能请求停止，不能保证供应商账单硬封顶。

失败、取消、修复和人工改稿保留独立请求记录；订阅、部分计量、取消都不等于免费。批次单价还需 C7 的实际账单、冻结样本和合格交付数，不能把适配器成功数当分母。

## 复跑与结果

从项目根运行 `python3 -B studio/c6/test.py`。仅用 Python 标准库、临时 SQLite 目录和 `127.0.0.1` 测试监听器；CLI 子进程环境只含测试 PATH、虚构密钥和不可用的代理地址。不需要安装 daemon、登录或调用模型。

最后一次：macOS / Python 3.13.7，**25 项全部通过，21.351 秒**。其中 `test_ed27ee5_c0_replay` 逐例读取订单三版、落地页和看板的真实归档 `run/project` 字段，不补模型或费用。POST 和轮询为按固定源码重建的消费者字段，事件为按归档数量重建的序号，不是原始 HTTP 流量回放。五例的实际与请求运行 ID 均一致，模型未观察、费用未知。另测缺证拒绝、身份变换、预算与计量冲突、崩溃续读、提交回执丢失、阻塞超时、取消及脱敏；`test_failed_billed` 和 `test_canceled_billed` 分别执行。

依据：正式 03 的重连与出站披露；04 的运行身份和未知提交；06 的原任务恢复与停止；08 的 C6 验收；09 的失败摊销、分项计量和未知账单。**本轮没有进行真实 daemon 联调、真实凭据或付费验证**，也没有做 UI 渲染、整机流量审计或生产验收。
