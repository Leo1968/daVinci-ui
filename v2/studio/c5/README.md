# C5 本地版本库与签发

面向受信任的本机工作台操作者，支持 C3 已登记静态场景。 C3 负责执行检查，C5 冻结通过记录、从临时 ZIP 解包重跑，并在一次跨进程事务内复核版本和登记签发。发起签发时，操作者指定项目和已选择的确切版本。归档保留原 C3 报告与重跑报告、源码、设计规范、CSS、六态截图、资源清单和签发清单。

## 调用

从项目根执行。issuer 目录存储签发密钥及版本数据库，应放在生成 Agent 无法写入的本机目录。必须由受信工作台调用；下面命令都指向测试目录。

```sh
DVC_SIGNING_DIR=$(mktemp -d /private/tmp/dvc-c5.XXXXXXXX)
python3 -B studio/c5/publish.py init "$DVC_SIGNING_DIR/issuer"
python3 -B studio/c5/publish.py advance "$DVC_SIGNING_DIR/issuer" demo-orders 0 \
  studio/c3/evidence/contracts-ea877c872524/orders-3
python3 -B studio/c5/publish.py publish "$DVC_SIGNING_DIR/issuer" demo-orders 1 "$DVC_SIGNING_DIR/orders.zip"
python3 -B studio/c5/publish.py verify "$DVC_SIGNING_DIR/orders.zip" "$DVC_SIGNING_DIR/issuer"
python3 -B studio/c5/publish.py restore "$DVC_SIGNING_DIR/orders.zip" "$DVC_SIGNING_DIR/issuer" "$DVC_SIGNING_DIR/restored"
```

- 版本从 1 开始。没有登记过的项目预期版本为 0。开始改稿时，宿主调用 `invalidate STORE PROJECT EXPECTED` 立即失效当前正式下载。新候选检查通过后，`advance STORE PROJECT EXPECTED C3_RUN_DIR` 原子登记新版本。预期版本不符、同项目重复登记同一 C3 摘要，均拒绝。
- `publish` 独立读取登记快照、逐份核对报告摘要并重新执行可信 C3。签发阶段再次核对登记指纹和当前版本。SQLite 写事务在并发签发中保证同版本只有一条成功记录。包写入同文件系统的临时目录，校验后以排他硬链接放到最终位置；提交前发生异常会撤销链接。进程被强杀后，如外部目录留下未登记文件，工作台的 `verify` 仍拒绝。
- `verify ZIP STORE` 只核验当前版本。正式核验使用固定 C3 执行器检查完整工具依赖，发现规则文件漂移即拒绝，不启动 Chromium。成功时提供 `status`、`project`、整数 `version`、C3 `digest`、完整包 `sha256`。工作台只将返回匹配内容的文件作为正式下载。
- `restore ZIP STORE NEW_DIR` 从已签发的包恢复到新建目录，允许恢复历史版本。写入或回读验证失败时清理本次创建的目录，既有目标目录保持原样。恢复只提供历史源码，重新签发仍需以当前 C3 规则检查。
- 认证使用标准库 HMAC-SHA256。签发绑定项目、版本、原报告与重跑摘要、规则版本及包内文件摘要。核验前先用 SQLite 登记的完整 ZIP 摘要比对。核验与签发共享本地密钥。包能通过核验须同时持有原私有 issuer 存储，测试证据未分发密钥。

## 依赖边界

当前只接受四文件 C3 范围。HTML 明确引用 Token 和基础样式，允许页内 SVG 引用，静态外链、其他文件、未验证资源与改写加载边界的标签均拒绝。各态的动态资源请求由 C3 的离线检查判定。任意 JavaScript、外部字体、多页工程与导出后的完整网络隔离尚未覆盖。

版本变更以宿主向本地受信端点提交的 CAS 调用为准。仅在宿主将此接口覆盖到每次改稿并且下载端先调用 `verify` 时，C5 的版本约束才能覆盖整条路径。前端原生下载、分享和部署的覆盖由宿主集成验证。生成 Agent 与受信操作者必须分权；同一操作系统用户可访问自己的私有目录，签发协议不提供同 UID 恶意进程隔离。自动截图验收不推断人工审美结论。

## 验收

`python3 -B -W error::ResourceWarning studio/c5/test.py` 通过 14 项测试。并发失效由独立 CLI 进程在复验期间写入，新旧签发争用测试使用两个调用线程。故障注入涵盖打包失败、复跑失败、缺任务、未验证资源、旧报告、篡改证据、未登记包、规则文件漂移及恢复写入失败。测试通过替换读取结果模拟规则漂移，固定规则文件保持原样。并发与特定故障测试对 C3 复验回调进行注入，独立真实重跑另行留证。

订单第 3 版实跑完成 302 项断言、六态截图、零机械错误、零提醒。核验了签发记录和归档的 60 份内容摘要，恢复的四个文件与原冻结候选摘要一致。桌面、平板和手机明暗截图已归档，独立看图结论由后续验收另行记录。此包未修改页面、组件或设计规范。

[真实核验](../../validation-c/release/c5/real-verification.json) · [14 项整改测试输出](../../validation-c/release/c5/final-fixes-tests.log) · [当前签发归档](../../validation-c/release/reissue-20261230-r2/orders-3-verified.zip)及其[签发记录](../../validation-c/release/reissue-20261230-r2/reissue-record.json)（Skill 2.0.2）
