# Davinci V2.0 工程文件集

> 2026-12-27 · 九份交付物 · 基于 V1 仓库现有资产（DESIGN.md Schema + Token 流水线 + audit 审查闭环）与 2026-12-27 实测核验的 GitHub 开源生态
> 数据可信度声明：所有 Stars/许可证/定价数字均来自当日实抓的 GitHub 仓库页、LICENSE 文件、官方定价页，来源 URL 在文内。

## 阅读顺序

**先读这两份定调**（结论浓缩）：
1. [03-产品需求文档PRD](./03-产品需求文档PRD.md) —— 做什么、给谁做、MVP 边界在哪
2. [04-系统架构设计HLD](./04-系统架构设计HLD.md) —— 怎么建：覆盖需求所列八层的架构、选型与 ADR

**再读证据层**：
3. [01-开源项目调研报告](./01-开源项目调研报告.md) —— 八个方向 30+ 项目实测（生成引擎/编排/沙箱/截图转代码/视觉/评估/Figma/底座），文末附全部来源链接
4. [02-竞品分析报告](./02-竞品分析报告.md) —— 九大竞品（Lovable/Bolt/v0/Replit/Figma/Framer/Webflow/Uizard/Stitch）

**后读执行层**：
5. [05-开源项目技术复用清单](./05-开源项目技术复用清单.md) —— 复用什么模块、怎么接、多少工作量、许可证红线
6. [06-Agent团队架构与工作流设计](./06-Agent团队架构与工作流设计.md) —— Director/Worker/Reviewer 机制产品化
7. [07-UI-UX设计系统规范](./07-UI-UX设计系统规范.md) —— 双层规范（生成引擎 + Studio 自身）
8. [08-研发任务分解及实施路线图](./08-研发任务分解及实施路线图.md) —— M0–M2 任务分解，每行即工单
9. [09-MVP开发计划与成本估算](./09-MVP开发计划与成本估算.md) —— 两种人力方案、单项目单位经济学、总预算

## 核心结论一览

- **产品论点**：从「能生成漂亮网页的工具」进化为「能持续理解、设计、修改、验证和交付软件界面的 AI 工程团队」。差异化 = 透明的设计审查闭环（机械验收 + 证据化报告），九家竞品的集体空白。
- **技术底座**（全部实测核验许可）：Mastra 编排（Apache-2.0）· WebContainer API 预览沙箱（商务询价中）· E2B 执行沙箱（≈$0.109/h）· Playwright MCP 浏览器自测 · bolt.diy action stream 生成协议（MIT）· dyad 自修复状态机（Apache-2.0，避 `src/pro/`）· abi/screenshot-to-code（MIT）· shadcn/ui（MIT）· Qwen-Image 生图（Apache-2.0）。
- **自研三件事**：DESIGN.md Schema + Token 流水线（V1 资产产品化）、Agent 工单与审查纪律（本仓库流程已验证）、语义评估层（无成熟开源，即壁垒）。
- **评估层与知识库增强**（2026-12-27 增补调研，见调研报告 §9）：impeccable（Apache-2.0，131.5k★）63 条确定性反模板规则进评估机械层；Apple 风格知识条目基于 dickwu/apple-design-skill（MIT）二次开发——`references/hig/` 内 Apple 原文版权归 Apple，只存索引与转述。
- **成本与排期**：MVP 8 周；推荐方案 B（Lead 全职 + 平台代理执行，替代 2.5 人执行团队）总预算 ≈ ¥129k–168k；单项目运行成本 ≈ $0.8，满足 <$1 目标。
- **红线**：make-real（无许可证）/ libra（AGPL）/ dyad `src/pro` / 已归档项目（AutoGen、Daytona、UI-TARS 等）一律排除；GPL 组件（FigmaToCode、ComfyUI）只走进程隔离/服务端。
