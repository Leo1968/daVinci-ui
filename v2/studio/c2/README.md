# C2 OpenDesign 宿主工作台

本目录保存可安装到固定版本 OpenDesign 源码的工作台覆盖层。`install_host.py` 先校验五个上游文件的 SHA-256，再修改 `ProjectView`、同源代理和两种语言的原生 ZIP 文案；上游锚点变化时会停止。工作台本身在 `web/`，设计变量由 `DESIGN.md` 经 `build-tokens.mjs` 生成。测试用的上游副本位于 `/private/tmp`，并非交付依赖。

## 接入范围

宿主仅在 `NEXT_PUBLIC_DAVINCI_PROJECT` 指定的项目显示「方向与验收」。`DAVINCI_BRIDGE_PORT` 将该项目的 `/api/davinci/*` 转到本机桥接服务；桥接服务读取 C1 简报、受控方向预览、C3 报告和 C5 当前签发记录。预览 iframe 禁用脚本和同源权限。切换方向只换预览，不重置简报及验收信息。正式下载由 C5 当前版本门禁决定；项目改稿后旧链接拒绝。OpenDesign 原生 ZIP 菜单标为“草稿”。

```sh
python3 -B studio/c2/install_host.py /path/to/pinned/open-design
node studio/c2/build-tokens.mjs --check
python3 -B studio/integration/test.py
```

隔离宿主实跑脚本 `host_accept.mjs` 固定本次本机端口、签发材料和上游副本路径，用于本次复验，不是通用部署脚本。实跑记录在 [C2 结果](../../validation-c/release/c2/result.json)，六态截图在同目录。最后一次结果为六态 0 错误、两条平板弹窗居中产生的间距提醒，断点溢出 0，交互失败 0。正式 ZIP 与 C5 留档字节摘要相符，改稿后旧链接 409，恢复原候选后下载重启。宿主自身外部服务在隔离环境返回的控制台错误单列为 `hostConsoleErrors`，不归入 C2 工作台通过项。

此交付的正式下载门禁只作用于指定 C2 入口；宿主分享、部署和远程接口不在该门禁覆盖范围。生产接入需在实际 OpenDesign 部署中重新核对上游版本、身份边界与这些宿主路径。
