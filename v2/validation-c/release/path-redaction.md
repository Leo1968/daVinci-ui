# 本机路径清理记录

2026-12-30 把 65 份历史日志里的本机项目路径替换为 `<repo>`，其他内容未改。

- C4 测试会核对原始输入的摘要，所以 `baseline.json` 里 `release/c3/live-orders/evidence/tokens/tokens.log` 这一条改成了替换后的摘要，其余 13 条未动。
- 历史 `result.json` 没有改写，里面登记的仍是原始日志的摘要，所以与替换后的日志**对不上**。每份日志替换前后的 SHA-256 见 [path-redaction.json](path-redaction.json)。
- 三个旧签发包的归档日志也含本机路径。包有 HMAC 签名，改动内容会使签名失效，因此直接移除，摘要记在同一个 JSON 里。订单第 3 版由 [reissue-20261230-r2](reissue-20261230-r2/README.md) 取代；`c4-c5/repaired-orders.zip` 没有重新签发，核验、恢复和下载记录仍保留。
- git 历史没有改写，原始文件仍可从 JSON 中 `lastCommitWithOriginals` 指向的提交取得。
