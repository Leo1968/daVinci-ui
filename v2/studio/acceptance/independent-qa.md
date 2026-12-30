# C3 / C6 独立 QA：冻结前初判

2026-12-28。依据 [正式 V2.0 索引](../../docs/README.md)、[路线图 C3/C6 放行条款](../../docs/08-研发任务分解及实施路线图.md)及 [HLD 接口与恢复约定](../../docs/04-系统架构设计HLD.md)。本轮为只读预检，不是冻结版签收。未启动 daemon 或模型、未使用真实凭据、未进行付费调用或攻击测试。

| 检查项 | 初判 | 依据 |
|---|---|---|
| C3 离线依赖预检 | 通过 | 在仅保留 `HOME`、`PATH` 的环境用 `python3 -IB` 调用 `execute.py` 的 `verify_tools()`，19 项固定摘要全部匹配。macOS 27.3 arm64，Python 3.13.7，SQLite 3.54.0，执行器选中 `/opt/homebrew/bin/node` v26.11.1。项目 Playwright 1.66.1，Chromium 可执行文件存在，另有 headless shell 1260 缓存。本项不等于成功启动浏览器或复现 C0 当时的 daemon 构建环境。 |
| C3 冻结版执行与异常拒绝 | 未验证 | [既有订单记录](../c3/evidence/baseline-orders-1/result.json)显示键盘 84 项、业务 206 项，但 audit 为 `unresolved mechanical findings`，末项 verify 未运行，整次结果为 `failed`。这是既有失败记录，不是本轮独立渲染，也不是当前实现一定失败的证明。异常、中断、缺任务、脚本变更拒绝均未作冻结版签收。 |
| C0 普通运行身份及续读留证 | 通过（历史样本） | 对 `validation-c/evidence/*/*/review/run.json` 五份逐一比对：订单三版、看板与预约最终版均有 `runId == run.id`、`projectId == project.id`、`replayOK == true`。[订单续读摘要](../../validation-c/evidence/reconnect-78dafa05-be88-4be0-a015-2cbbe010d0fb.json)记录同一运行、游标 3、30 个事件且连续。不是 C6 自身的恢复证明。 |
| C6 接收真实 C0 终包 | **不通过** | 五份归档的 `run` 均无 `model`。当前实现先取 `result-package.run`，再调用 `check_identity(run, True)`；该函数无条件要求 `obj.get('model') == policy['model']`，而策略模型必须非空。即使前序步骤成功，也会返回 `model_mismatch`，不能接收这些实际成功终包。 |
| C6 提交确认、轮询与 SSE 原文兼容 | 未验证 | C0 请求构造不带 `model`，C6 提交时增加它；C0 客户端从提交响应取 `runId` 并校验插件、快照，C6 还要求响应回显 `model`。归档未保留完整提交确认、轮询响应和 SSE 原文，不能断言原响应缺字段或宿主拒收新增字段。 |
| C6 授权、超时、费用、网络审计、幂等恢复及无凭据泄漏 | 未验证 | 合成 HTTP 测试不是宿主互操作证据；本轮未重跑。五份样本的 `usage` 都是 `null`，费用未知，不是零，不能证明供应商费用上限、去重扣款或全系统无泄漏。 |

## 契约证据

- [C0 采集器](../../validation-c/tools/run.py#L49-L84)将 `outcome['run']`、`outcome['project']` 直接写入记录。外围 `runId`、`brief` 等字段是采集器拼装的，不能把整份 `run.json` 当作提交响应。样本：[订单首版](../../validation-c/evidence/orders-1/78dafa05-be88-4be0-a015-2cbbe010d0fb/review/run.json)，SHA-256 `b7a28af1e772022e88a7b8850f7b2613c6daa9c4901ebd97e888396ddc256dba`。
- [C6 提交](../c6/run.py#L144-L169)、[身份校验](../c6/run.py#L225-L240)、[终包消费](../c6/run.py#L297-L315)与[合成宿主](../c6/test.py)对照：测试宿主在提交、轮询和终包均提供 `model`。授权的请求模型不等于宿主已证明的实际运行模型；不得给归档补字段后声称真实契约通过。
- 初判实现 SHA-256：`studio/c3/execute.py` `32097d42ccec5cd5062f318c381bc71f8303fca3bfa5ef6bfd26b0934def0cfc`；`studio/c6/run.py` `ce5b7ecce983f89ea4662e4cea08cc297435cfd730670dd1ce986d645ea35093`；`studio/c6/test.py` `eeabf92099fb9d9097a078c9db4ec78419444cf1a4cefdc8decc931b0aa9d83a`。工作区无 Git 基线，以上仅标识所查文件。

## 冻结后复核

待用户明确通知冻结，再记录最终实现摘要，逐项复核 C3/C6，并独立运行一次真实离线候选或保留原字段的契约回放。届时在本报告追加输入身份、运行方式、实际输出与最终判定；重建的传输部分与真实采集字段分列。当前未进行独立渲染或契约回放，不放行。

## 最终冻结结论（2026-12-28，本节新判优先）

**C3 冻结样本的程序检查通过；C6 本地适配器契约通过。** 订单首版的旧 audit 失败未在本次复跑中重现；C6 旧实现因归档终包无 `model` 而拒收的阻断已关闭。以上取代初判中的对应结论，不代表实时宿主互操作、人工视觉验收或生产放行。

### C3：一例新跑，十一份冻结记录复核

对初判涉及的 `orders-1` 冻结源码独立执行以下命令（环境只保留 `HOME`、`PATH`）：

```sh
python3 -B studio/c3/execute.py validation-c/evidence/orders-1/*/vault/*/source orders 1 /tmp/independent-final-qa.DVSc8XPB/orders-1 --timeout 120
```

退出 0；[新 result.json](file:///tmp/independent-final-qa.DVSc8XPB/orders-1/result.json) 的 SHA-256 为 `71740c7c54de5d64ad95e670d242386e67d79682ba92aa9b7f24479797b9bf48`。新 run `46b63b7536eb4537bf45fdfd072de9df`，耗时 14.980 秒；四个源文件摘要与冻结输入一致。七个必需阶段全部通过，含键盘 84 项、业务 206 项；Chromium `161.0.8219.4` 实际渲染桌面、平板、手机各明暗两态。机械错误 0，历史间距提醒 1（沿用冻结处置），最终 `verify` 通过。已核对证据文件摘要，本次未作人工视觉评审，`humanReview=pending`。

对[最终清单 `contracts-8a819f37b3f7`](../c3/evidence/contracts-8a819f37b3f7/summary.json)逐项打开 `result.json` 核对，**没有把清单复核计为十一例新跑**。五份正例均按 `c0Run` 和 `verified.json` 绑定输入，源码与清单一致，七阶段通过，各有六态截图。当前 C0 证据树摘要与批次前后记录一致：`9d7a0256e4e37d158bfe3c131715dc80faf4a7a3661158cc3eb0dc2e2aab2466`。

| 冻结场景 | C3 断言 | 机械错误 / 提醒 | C6 单独回放：请求 ID = 实际 ID | 最终游标 |
|---|---:|---:|---|---:|
| orders-1 | 290 | 0 / 1 | `78dafa05-be88-4be0-a015-2cbbe010d0fb` | 30 |
| orders-2 | 296 | 0 / 0 | `86ac5179-52a8-4aa8-9cc3-2f122a94a914` | 21 |
| orders-3 | 302 | 0 / 0 | `cd1866e8-37b2-47a1-bbc0-3da97b195a15` | 21 |
| dashboard-1 | 254 | 0 / 0 | `18eaf191-98fc-4eb0-8fdc-31081636271d` | 21 |
| landing-1 | 188 | 0 / 0 | `d0a3dc45-d6af-4c1e-905c-458044e944ad` | 21 |

六份负例均为 `failed`，没有一份通过 `verify` 或生成成功的 `tests` 记录：

| 负例 | 拒绝阶段与实际原因 | 调用结果 |
|---|---|---|
| wrong-revision | `behavior`: `behavior exited 1` | CLI 退出 1 |
| timeout | `tokens`: `TimeoutExpired` | CLI 退出 1 |
| interrupt | `access`: `KeyboardInterrupt`（SIGTERM） | CLI 退出 1 |
| spawn-error | `tokens`: `FileNotFoundError` | 函数返回失败，无 CLI 退出码 |
| missing-task | `verify`: `missing or invalid mandatory task` | 函数返回失败，无 CLI 退出码 |
| digest-mismatch | `freeze`: `missing or changed trusted tool: studio/c3/access.mjs` | 函数返回失败，无 CLI 退出码 |

### C6：旧阻断关闭，实时互操作未验证

独立运行 `python3 -B studio/c6/test.py`：**25/25 通过，22.571 秒，退出 0**。另单独重跑 `test_ed27ee5_c0_replay` 并提取表中逐例输出：5/5 成功，3.332 秒。五例均使用 `ed27ee5` 和显式 `hostDefault`；请求不指定模型，归档 `run/project` 原样进入终包。每例只提交一次，同键再读返回同一结果。五例均为 `model=null`、`observedModel=null`、`costStatus=unknown`、`costMicros=null`。另有负向测试确认：要求指定模型时返回 `model_unverifiable`，未授权默认模型或请求覆盖模型时返回 `model_unauthorized`，均未 POST。修复允许的是授权宿主默认配置，不是放弃身份核对，也没有证明实际模型。

**本地契约通过 ≠ 实时互操作。** 提交回执和轮询是本机监听器重建的响应；SSE 按归档事件数重建连续序号，不是原始事件流。上述结果验证的是适配器消费已归档字段的能力。未连接真实 daemon 或模型，未用真实凭据、未付费、未做攻击测试；未知费用不等于零，本次不证明供应商费用上限或整机流量无泄漏。

### 本次实查 SHA-256

| 文件 | 摘要 |
|---|---|
| `studio/c3/evidence/contracts-8a819f37b3f7/summary.json` | `6a6efc4da6e590b8ba812285f45d1ce4792e7e661953f0f2e1cfd8ef9b9549af` |
| `studio/c3/execute.py` | `32097d42ccec5cd5062f318c381bc71f8303fca3bfa5ef6bfd26b0934def0cfc` |
| `studio/c3/contracts.py` | `bf9f1f03fcbadd3c31441676caaf4f00877694261296823caf09ad752c2405ad` |
| `studio/c6/run.py` | `56eac30a42f3357d5f7317b2b66c6e026338cc5f18b13891872d4a4ce73e879d` |
| `studio/c6/test.py` | `f7e47d4906ed72e0512efc87dff6cc608e0e563e0f5e27c8720b1154a14b8ae5` |
