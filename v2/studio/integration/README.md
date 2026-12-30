# C2 工作台验收桥接

回环服务读取已签收的 C1 简报、固定方向 HTML/Token、C3 阶段和 C5 当前签发包。只开放同一授权项目的读接口。工作台使用同源代理连接，生成器不访问签发目录。证据页面文字来自结构化状态。

## 本机试用

```sh
python3 -B studio/integration/serve.py --project c2-orders --case 1 \
  --report validation-c/release/c3/live-orders/result.json
```

默认监听 `127.0.0.1:17547`。此命令使用首次失败的订单报告，预览可看，正式下载不可用。待放行状态由实际 C5 核验决定。宿主使用相同项目 ID，代理应优先将 `/api/davinci/*` 转发此服务，保留其他 OpenDesign API 的原目的地。

正式下载附加 `--archive ZIP --store 私有签发目录 --workspace 授权项目目录`，报告需对应同一 C3 候选。连接 OpenDesign 时同时指定 `--daemon-port DAEMON_PORT --host-run 已核验的宿主运行ID`。没有任何宿主运行的导入项目使用 `--host-run imported`。宿主启动新运行时，桥接即使还未看到源文件变化，也拒绝旧包。宿主状态不可读取、存在运行中任务或需要用户补充信息时，保持待复核。纯离线验收可以省略宿主参数，范围仅限受控本地候选。

宿主原生导出属于草稿路径。此服务支持受信本机单项目场景。当前正式下载只覆盖指定 C2 入口，不授予分享、部署或远程调用权限。版本核验与 C5 登记一致。签发密钥留在本机签发目录，不能随 ZIP 归档。

## 复测

```sh
python3 -B studio/integration/test.py
python3 -B studio/integration/signed_smoke.py ZIP STORE RESTORED C3_RESULT NEW_EVIDENCE_JSON
```

第一项使用真实 C1 简报、C3 初始失败证据和回环模拟宿主状态，验证相对 CSS 可达、新运行开始停发。第二项使用真实已签 ZIP，通过回环 HTTP 逐字节比对，改稿时验证 409。实机 C4 候选的跨包记录见 [C4→C5 下载证据](../../validation-c/release/c4-c5/download.json)。本页的 HTTP 测试和 C2 浏览器看图分别留证。
