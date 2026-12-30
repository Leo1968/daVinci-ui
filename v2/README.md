# V2.0：C 方案正式修订版与技术验证

Davinci 一站式 AI UI 设计大师的 V2.0 正式修订版快照。采用 C 方案：OpenDesign 负责本地项目、对话、生成和预览，daVinci 负责设计契约、独立验收和版本交付。本目录为 2026-12-29 的工作区全量快照，独立于根项目和 c1-r2。

**验收状态：** C0 技术验证通过（2026-12-27 实跑，12-28 核对留存包）。范围限于本地静态单页的三项真实任务、五个通过版本、两次改稿、十三种故障拒绝；未证明完整工作台、并发签发、多租户、费用上限。详见 [validation-c/README.md](validation-c/README.md)。

## 目录结构

- [docs/](docs/README.md)　九份正式修订稿为当前执行依据；`V2.0原稿/` 保留原始研究和备选方案，`C版/` 记录选型过程
- [davinci-engine/](davinci-engine/README.md)　本地引擎：修正 SVG 五条误报，新增 style/svg 测试与[独立审美评审表](davinci-engine/REVIEW.md)
- [validation-c/](validation-c/README.md)　C 方案技术验证记录与全部验收证据（三项任务 516 次程序断言、13 项故障注入、10 项单测）
- `index.html` `app.js` `styles.css`　本地静态单页（订单 / 产品预约 / 渠道看板三任务的宿主页面）
- [studio/](studio/)　C1–C6 候选稿、整包验收与集成材料
- [design/](design/tokens.css)　Token 与基础样式（`design/review/` 为本地评审工作区，不入库）

## 复核与验证

从本目录执行（Node 20+）：

```sh
npm test                          # 引擎 SVG 与样式回归
npm run audit -- index.html       # 桌面/平板/手机三档截图审计
python3 validation-c/tools/verify.py   # 验收证据哈希与复跑核对（项目根执行）
```

单元测试在 `validation-c/tools` 执行 `python3 -m unittest -v test_delivery`。完整重建步骤与边界见 [validation-c/README.md](validation-c/README.md)。
