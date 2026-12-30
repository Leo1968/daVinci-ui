# Davinci C 方案技术验证记录

2026-12-27 实跑，12-28 核对留存包。**本地静态单页的技术可行性通过。** 范围为 OpenDesign 0.27.4 daemon、个人场景插件、真实 Codex CLI、独立 Playwright 检查器、Python 快照与导出。没有启动完整 Studio 或桌面客户端，没有做多租户或生产验收。5–8 人日为试验预算范围，没有按该工时计费或证明实际人力消耗。

## 实际结果

| 真实任务 | 首次有结果的检查 | 最后结果及交互验收 | 验收包 |
|---|---|---|---|
| 订单 | 初版 206 项断言，0 错误，1 条间距提醒 | 两次自然语言修改后 218 项，第一单依次增加加急、今日发货，保留搜索、空态、恢复、确认发货和第二单状态 | [最终 ZIP](evidence/orders-3/cd1866e8-37b2-47a1-bbc0-3da97b195a15/orders-3.zip) |
| 产品预约 | SVG 读数 4 条对比度和 1 条重叠检测，拒绝导出 | 返回报告并指定将读数移到 HTML，128 项通过。原图中读数目测能分辨，不能把 5 条检测等同于 5 个肉眼缺陷 | [最终 ZIP](evidence/landing-1/d0a3dc45-d6af-4c1e-905c-458044e944ad/landing-1.zip) |
| 渠道看板 | 26rem 断点违反规范，视觉审查虽为零错误仍拒绝 | 返回报告并指定采用规范断点，170 项通过。今日 128、本周 896、三渠道之和与比例均核对 | [最终 ZIP](evidence/dashboard-1/18eaf191-98fc-4eb0-8fdc-31081636271d/dashboard-1.zip) |

三份最终稿共 516 次程序断言，包含重复的主题和视口检查。每稿在 1440、834、390 各跑明暗两套，均 0 错误、0 提醒。目检六张最终拼图，表格在手机折排，插画读数独立，渠道比例与数字可辨。IBM Plex Sans 未安装，截图使用后备字体。五份通过版本分别解压复跑并恢复，复核全部包的文件哈希和复跑 JSON。初版订单作为历史取证保留，间距提醒在第二版消除。

[首版订单](evidence/orders-1/78dafa05-be88-4be0-a015-2cbbe010d0fb/review/report.md) · [第二版](evidence/orders-2/86ac5179-52a8-4aa8-9cc3-2f122a94a914/review/checks.json) · [落地页初次拦截](evidence/landing-1/bc6ad6d8-04fc-42d8-a5ab-ce96a414c02d/review/report.md) · [看板初次拦截](evidence/dashboard-1/abed8bc6-c865-473b-83d5-8bb961563ac1/review/lint.log) · [13 项故障注入](evidence/faults.json) · [10 项单元测试](evidence/unit.log)

## 过程和边界

1. 首轮插件未引用本地 Skill，两次 shell 写入被沙箱阻止，三条试运行取消，不计入成功。第二轮另建三项目，显式引用 ./SKILL.md，将临时目录限定在项目内。三次首轮模型输入均捕获插件标记，七个有效运行均为真实调用。四次续跑沿用原会话并保留输出标记，续跑输入未重复包含完整标记，不能依赖自动重新注入。首次运行区分成功、拦截、修复。修复提示由验证人员针对问题编写，非通用全自动纠错。
2. 订单初版和产品页首次有效运行从创建到终态分别约 87 秒和 151 秒，未单独计量首屏预览。七次均验证了终态事件续读。五次另存的断开重连有三次重连时仍在运行，均同一运行且事件连续。只发 GET，没有额外提交。见[订单三](evidence/reconnect-cd1866e8-37b2-47a1-bbc0-3da97b195a15.json)和[产品页](evidence/reconnect-bc6ad6d8-04fc-42d8-a5ab-ce96a414c02d.json)。订阅账单不可见，不能据此证明费用或去重计费。
3. 验收进程仅传允许的环境变量，未传 Agent 凭据。浏览器离线且限制本地资源，实际观察未发现外部请求、越界写入或秘密进入交付包。Agent 使用 workspace-write，shell 网络关闭，服务运行遥测目的为空。模型请求使用现有登录。未抓取全系统网络流量，未证明同一账户下的文件读隔离或恶意代码防护。仅限无敏感数据试点。
4. 独立审查发现复跑前发布和误用旧副本两项风险。已将 ZIP 移到临时目录，复跑后复核最新运行、公开文件集合与摘要，再原子发布。13 个负例包含中断、跳过、零断言、报告迟到、同内容新运行、增删改、打包失败、复跑失败，零误放行。尚无跨进程写锁，生产须补并发事务、签发认证与进程隔离。

## 复核

留存于各任务目录的 review、rerun、vault 和 verified.json 可离线复核。临时目录已不在本机，未保存原始含会话内容的完整事件流。核对用 [verify.py](tools/verify.py)。在项目根执行 `python3 validation-c/tools/verify.py`。单测在 validation-c/tools 执行 `python3 -m unittest -v test_delivery`。

完整重新生成会使用模型额度。重建需准备独立 T 临时目录，T/upstream 为 [ed27ee5](https://github.com/nexu-io/open-design/tree/ed27ee546ea8a3a99e8842dbf118c4ecce8073e1)，DS 指向 [daVinci 06b041e 的 Skill](https://github.com/Leo1968/daVinci-ui/tree/06b041ecaadcbd077c0c809ba1fd9e1588b620d1/skills/frontend-ui-design-system)。用 Node 24.24.0、pnpm 10.33.2 按锁文件构建 @open-design/daemon... 及 better-sqlite3，安装 Playwright 及 Chromium。使用独立项目副本运行 tools/daemon.py，然后 tools/run.py install、tools/run.py batch。通过 tools/accept.py orders-1 dashboard-1 landing-1 进行首次检查。repair.py 对应本次具体失败，重测应先审查新报告。faults.py 需要仍存在的实时工作区及已通过的初版订单。不可将新的结果混入本次证据。
