# Skill 2.0.2 重跑 C3 与重签记录

2026-12-30 在 macOS arm64 上用 Skill 2.0.2 完整重跑浏览器 C3，并重新签发订单第 3 版。

- C3：[新批次汇总](../../../studio/c3/evidence/contracts-ea877c872524/summary.json)，11 例全部符合预期（5 例通过，6 个异常用例被拒绝）。
- C5：14/14，测试改用新批次的 orders-3。
- 签发包：[orders-3-verified.zip](orders-3-verified.zip)，`verify` 返回 `verified`。恢复的四份源文件与上一次签发摘要一致。
- 摘要、工具版本和环境见 [reissue-record.json](reissue-record.json)。

运行目录在用户主目录之外，证据和签发包都不含本机用户名。签发密钥不入库；没有原签发目录就无法再对这个包执行 `verify`。未做人工看图验收。
