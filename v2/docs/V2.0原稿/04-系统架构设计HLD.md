# Davinci V2.0 系统总体架构设计（HLD）

> 版本 V1.0 · 2026-12-27
> 配套文档：《开源项目调研报告》《技术复用与二次开发清单》《Agent 团队架构与工作流设计》《MVP 计划与成本估算》
> 架构原则：**以 V1 仓库已验证的资产为地基（DESIGN.md Schema、Token 流水线、audit 审查闭环），以 2026-12-27 实测核验过的开源件为底座，自研只做差异化的三件事（设计引擎、Agent 纪律、语义评估）。**

---

## 1. 设计目标与约束

| 目标 | 度量 |
|---|---|
| 自然语言 → 可交付的完整设计+代码 | 需求到首个可预览版本 <3 分钟 |
| 质量可机械验证 | 交付物 audit 错误清零 + 冒烟全 PASS，附证据 |
| 成本可控 | 单项目 MVP 周期模型+沙箱成本 <$1 |
| 全栈 TypeScript | 编排/生成/预览/评估统一 TS，降低维护面 |
| 不被任何单一供应商锁死 | 模型可路由、沙箱可替换、编排可迁移 |

**硬约束**：V1 的 `DESIGN.md → tokens.css → audit.mjs` 流水线是既成资产，V2.0 架构必须**原样保留并产品化**，不推倒重来；所有外部依赖必须有许可证红线检查（见《复用清单》§9）。

---

## 2. 总体架构

```
┌─────────────────────────────────────────────────────────────┐
│  Davinci Studio（前端，Next.js）                              │
│  对话流 · 任务时间线 · 画布/预览 · 检查器（审查报告/Token面板）   │
└──────────────┬──────────────────────────────────────────────┘
               │ HTTP/SSE
┌──────────────▼──────────────────────────────────────────────┐
│  Orchestrator API（Node 服务）                                │
│  ┌────────────────────────────────────────────────────┐     │
│  │  Agent Layer —— Mastra Workflow（Apache-2.0）       │     │
│  │  Design Director（Lead）· 6 Worker · Reviewer       │     │
│  │  suspend/resume = 用户决策点 · Memory = 项目简报      │     │
│  └───────┬────────────────────────────────────────────┘     │
│          │ 工单/证据（JSON 落盘 + 路径引用）                    │
│  ┌───────▼────────────────────────────────────────────┐     │
│  │  Unified Design Engine（自研核心，V1 资产产品化）      │     │
│  │  DESIGN.md Schema · build-tokens · 组件契约库        │     │
│  │  体系 Profile 映射包（HIG/MD3/Fluent2/Carbon）        │     │
│  └───────┬────────────────────────────────────────────┘     │
│          │ 生成的工程（文件）                                   │
│  ┌───────▼────────────────────────────────────────────┐     │
│  │  Sandbox Adapter（接口层）                           │     │
│  │  ├ WebContainerProvider（预览，浏览器内）             │     │
│  │  ├ E2BProvider（构建/执行/audit）                    │     │
│  │  └ MicrosandboxProvider（私有化兜底）                 │     │
│  └───────┬────────────────────────────────────────────┘     │
│  ┌───────▼────────────────────────────────────────────┐     │
│  │  Evaluation Engine                                  │     │
│  │  机械层：audit.mjs + smoke + stress + lint-tokens    │     │
│  │  结构层：axe-core + Lighthouse                       │     │
│  │  视觉层：toHaveScreenshot 基线 diff                   │     │
│  │  语义层：VLM 审查（自研，Design2Code 式双层指标）       │     │
│  └────────────────────────────────────────────────────┘     │
│  Project Workspace：项目/版本/工单/证据/素材（文件+SQLite）     │
│  Knowledge Base：风格知识库 · 组件契约 · 体系 Profile 包        │
└─────────────────────────────────────────────────────────────┘
               │
     ┌─────────▼──────────┐   ┌──────────────────────┐
     │ Model Router        │   │ Visual Assets         │
     │ （多供应商，Mastra 路由）│   │ Iconify 检索 + Qwen-Image │
     └────────────────────┘   └──────────────────────┘
```

---

## 3. 分层设计

### 3.1 Model Layer（模型路由）

- **实现**：Mastra 内置模型路由（40+ 供应商）+ 自研配置层封装（模型名、档位、成本计量）。
- **路由策略**（对应《Agent 团队架构》§5）：规划/审查/生成走高推理档；机械修复/汇总/格式转换走快档。
- **契约**：业务层只见 `generate(task, context) → stream`，供应商配置热更新；更换模型不改 Agent 定义。

### 3.2 Agent Layer（编排）

- **实现**：Mastra Workflow 承载《Agent 团队架构》§3 状态机；Director/Worker/Reviewer 为三种 Agent 配置（不同工具集 + 不同模型档位）。
- **关键映射**：
  - 状态机 `PROPOSE`/`DELIVER` → Mastra `suspend()`，用户选择后 `resume()`；
  - `DESIGN_LOOP` 的并行派单（UI/Frontend/Visual）→ `.parallel()` 分支；
  - 每工单全新上下文 → 每工单独立 Agent run（不共享对话历史，只注入工单切片）；
  - 证据回流 → 工单 JSON 落盘 Workspace，Agent run 只握路径与结论摘要。
- **隔离与并行安全**：Worker 写各自沙箱内的工作副本；合并走 Director 仲裁（对应「陌生改动 = 别人在干活，停下问」纪律的机械化：Workspace 检测到非本工单变更即挂起该工单）。

### 3.3 Design Engine（自研核心）

- **DESIGN.md Schema v2**（契约见《UI/UX 设计系统规范》§2.2）：新增 `system` 字段、`data-viz` 色组、媒体组件契约。
- **Token 流水线**：沿用 `build-tokens.mjs`（生成 `--ds-*`）+ `lint-tokens.mjs`（防绕过）；跨平台扩展（P2）引入 style-dictionary 作适配层，不替换自有流水线。
- **体系 Profile 包**：HIG/MD3/Fluent 2/Carbon 四套映射包，每包 = token 预设 + 组件契约 + 官方组件库接入指引（用官方库时不生成重写组件）。
- **组件契约库**：`base.css` 的 `.ds-*` 契约类为最小组件集；React 栈（P1）映射到 shadcn/ui（MIT，代码所有权归用户项目）。

### 3.4 Generation Engine（生成）

- **生成主链**：复用 bolt.diy 的 **action stream 协议**（`action-runner` + `message-parser`，MIT）——LLM 流式输出结构化为 file/shell/start 动作，由沙箱逐条执行。这是四个实测开源生成器中工程化最完整的产物协议。
- **自修复循环**：移植 dyad 的**诊断状态机**（`src/state_machines` + `preview_console` + `screenshot`，Apache-2.0，目录级排除 `src/pro/`）——预览日志/截图 → 故障分类 → 修复工单 → 复验；接入 Davinci 的五轮上限纪律。
- **参考输入链**（P1）：abi/screenshot-to-code（MIT）作「截图/URL → 首版代码」基线，其自校验循环替换为 Davinci 审查闭环。
- **技术栈矩阵**：P0 静态 HTML/CSS/JS（零构建，直连 V1 流水线）；P1 React + Tailwind（shadcn）与 Next.js 工程（action stream 天然支持多文件工程）。

### 3.5 Rendering & Sandbox（沙箱适配层）

统一接口（这是防锁死的关键设计）：

```typescript
interface SandboxProvider {
  start(snapshot?: SnapshotRef): Promise<Sandbox>;
  fs: { read(p: string): Promise<string>; write(p: string, c: string): Promise<void>; list(p: string): Promise<FileStat[]> };
  exec(cmd: string, opts?: ExecOpts): Promise<ExecResult>;      // 构建与测试
  serve(port: number): Promise<PreviewURL>;                     // 预览（或浏览器内句柄）
  snapshot(): Promise<SnapshotRef>;                             // 快照/恢复
  dispose(): Promise<void>;
}
```

| Provider | 用途 | 依据 | 成本 |
|---|---|---|---|
| WebContainerProvider | 实时预览（浏览器内跑 dev server） | 秒级启动、零服务端成本；官方原文 Prototypes/POCs 免商业许可 | SaaS 生产需谈商业许可（定价不公开）→ MVP 第 1 周询价 |
| E2BProvider | 构建执行 + audit 流水线 | Apache-2.0 SDK；pause/resume 保留文件系统；托管版即开即用 | ≈$0.109/h（2vCPU/512MB），见《MVP 成本估算》 |
| MicrosandboxProvider | 私有化兜底 | Apache-2.0，libkrun microVM；官方自述 beta | 自托管硬件成本 |
| LocalProvider | 本地桌面形态（P1） | dyad 的本地进程管理模式 | 零 |

**降级链**：WebContainer（预览首选）→ E2B（预览+执行合一）→ 本地 Node 子进程（桌面版兜底）。任何一层故障，用户侧体验退化为「预览慢一点」，不中断。

### 3.6 Evaluation Engine

四层漏斗（每层失败即回流 Generation，受五轮上限约束）：

1. **机械层**：V1 audit.mjs（14 类硬故障 × 3 视口 × 双主题 × 断点两侧）+ smoke + stress + lint-tokens——**已验证资产，原样进沙箱执行**。
2. **结构层**：axe-core（MPL-2.0，可闭源集成，平均发现 57% WCAG 问题）+ Lighthouse（Apache-2.0）。
3. **视觉层**：审查通过页自动存 `toHaveScreenshot` 基线；后续迭代像素 diff（maxDiffPixels + mask），意外变更进人工审批（P1 接 Argos 自托管平台做快照库）。
4. **语义层（自研差异化）**：VLM 按 Design2Code 式双层指标打分（高层 CLIP/DINO/SigLIP 视觉相似 + 低层元素级文本/位置/颜色比对），输出带位置证据的发现清单 → Reviewer Agent 复核 → 修复工单。

浏览器自测（QA Agent 主动操作页面验证交互）：Playwright MCP（Apache-2.0，无障碍树快照省 token）；`browser_run_code_unsafe` 仅限沙箱内。

### 3.7 Project Workspace 与 Knowledge Base

- **Workspace**：文件树（项目工程）+ SQLite（元数据）。数据模型见 §5。版本 = 审查通过时刻的沙箱快照 + git 式内容寻址存储；回滚 = 快照恢复。
- **Knowledge Base**（V1.0 范围）：体系 Profile 包 ×4、风格知识库条目 ×6（Apple/Google/Stripe/Linear/Vercel/Notion 设计语言摘要，各含「取什么/舍什么」）、组件契约文档、工单模板库。存储为带 frontmatter 的 Markdown + 结构化 JSON，检索用 SQLite FTS（不引入向量库，P1 再评估）。

---

## 4. 关键时序

### 4.1 一次完整生成（示例输入：「Apple 官网视觉的智能医疗设备网站」）

```
用户 → Studio: 自然语言
Studio → Director: UNDERSTAND
  Director: 简报抽取（高推理档）→ 缺关键信息时最多 3 问 → suspend
  用户: 补充/确认 → resume
Director → PLAN: 站点地图 + 页面清单 + 任务图（落盘 Workspace）
Director → PROPOSE: Research Agent 查风格知识库（Apple 条目）
  → UI Agent 生成 2–3 个方向卡（真实组件预览条）→ suspend
  用户: 选方向 → resume
Director → DESIGN_LOOP（逐页 .parallel 分支）:
  UI Agent: DESIGN.md 定稿 → build-tokens → 页面生成（action stream）
  Frontend Agent: 工程组装（组件契约/路由）
  Visual Agent: 图标检索（Iconify）→ 需要配图时 Qwen-Image 生成
  QA Agent（沙箱内）: install/build → audit + axe + Lighthouse + smoke
    ├ 失败 → 修复工单（快档模型，≤5 轮）→ 重跑
    └ 通过 → Reviewer Agent 独立审查（diff + 证据）
        ├ P0/P1 发现 → 修复 → 复审
        └ 干净 → 页面完成，存基线截图 + 快照版本
Director → REVIEW_SUMMARY: 审查报告（错误/提醒逐条带位置与证据）→ suspend
  用户: 验收 / 提修改（ITERATE → 影响面分析 → 最小化修改 → 重跑验收链）
Director → DELIVER: 源码包 + DESIGN.md/tokens + 审查报告 + 截图存档
```

### 4.2 预览链路（体验关键路径）

```
生成中: action stream → WebContainer fs.write → 热更新预览（秒级可见）
审查时: E2B exec('npm run build && node audit.mjs') → 报告 JSON → 检查器面板
交付后: 静态包 + 一键导出（zip / P2 部署）
```

---

## 5. 数据模型（核心实体）

```sql
Project(id, name, brief_json, system_profile, stack, created_at, ...)
Page(id, project_id, sitemap_path, status, last_audit_id, ...)          -- status: draft|in_review|passed|delivered
Ticket(id, project_id, page_id, agent_role, spec_json, status,          -- 工单六要素
       evidence_json, started_at, finished_at)                          -- status: queued|running|passed|stopped|failed
ReviewReport(id, project_id, page_id, machine_json, structure_json,
             visual_diff_json, semantic_json, warnings_json, verdict)   -- verdict: pass|fixed|escalated
Version(id, project_id, snapshot_ref, review_id, created_at)            -- 审查通过即建版本
Asset(id, project_id, kind, source, license_ref, path, usage)           -- 素材+许可记录（FR-6 验收项）
ModelUsage(id, project_id, agent_role, model, tokens_in, tokens_out,
           cost_usd, created_at)                                        -- 成本计量
```

设计取舍：一切产物（代码/截图/报告）落文件系统，SQLite 只存元数据与索引——与 V1 的 `design/review/` 目录惯例一致，导出与人工检查都简单。

---

## 6. 部署架构

**MVP（单机/自托管）**：Next.js 全栈应用（Studio + Orchestrator API + Workspace 同进程）；沙箱 = WebContainer（用户浏览器内）+ 本地 Node 子进程跑 audit（Playwright 已是 V1 依赖）；SQLite 文件库。**一台机器即可跑通全链**，成本≈0。

**SaaS（P1+）**：前端 + API 分离；编排服务水平扩展（Mastra Workflow 状态入 Postgres）；沙箱 = WebContainer（预览，商业许可）+ E2B（执行）；视觉快照库 = Argos 自托管（MIT）；对象存储放产物。参考 libra 的多租户部署蓝图（只学架构，AGPL 代码零引用）。

---

## 7. 选型汇总与替代路线

| 层 | 首选 | 许可证 | 替代路线（触发条件） |
|---|---|---|---|
| 编排 | Mastra | Apache-2.0（避 `ee/`） | LangGraph（编排复杂度超限或 TS 版失速） |
| 预览沙箱 | WebContainer API | 商业条款制 | E2B serve（许可谈崩）→ 本地子进程（桌面版） |
| 执行沙箱 | E2B | Apache-2.0 | Microsandbox（私有化） |
| 浏览器操作 | Playwright MCP | Apache-2.0 | Stagehand 本地模式（需自愈抽取时） |
| 生成协议 | bolt.diy action stream | MIT | 自研简化协议（若 bolt.diy 维护模式恶化） |
| 自修复 | dyad 状态机 | Apache-2.0（避 `src/pro`） | 基于 Mastra Workflow 重写同逻辑 |
| 截图转代码 | abi/screenshot-to-code | MIT | 仅保留其 prompt 策略自研 |
| 组件库（React 栈） | shadcn/ui | MIT | 直接用官方体系组件库（Carbon React 等） |
| token 多端 | （P2）style-dictionary | Apache-2.0 | 继续自有 build-tokens 单端 |
| 视觉快照平台 | （P1）Argos | MIT | reg-suit + S3 |
| 生图 | Qwen-Image + FLUX.1-schnell | Apache-2.0 | 商业 API（质量/合规需要时） |
| 图标 | Iconify + lucide/tabler | MIT/ISC | 官方体系图标集 |

**架构决策记录（ADR 摘要）**：
- ADR-1 编排用 Mastra 而非自研循环：suspend/resume 的 HITL 与状态持久化是产品硬需求，自研边际成本 > 集成成本。
- ADR-2 沙箱必须走接口层：WebContainer 商业条款不确定 + E2B 自托管受限，双供应商 + 本地兜底是唯一稳妥解。
- ADR-3 生成协议复用 action stream 而非自研 DSL：被 bolt.diy（20.2k★）与 bolt.new 生产验证，LLM 输出结构化的最稳方案。
- ADR-4 语义评估自研：无成熟开源（调研实证），且是「设计审查闭环」产品论点的核心壁垒。
- ADR-5 MVP 不做 Figma 导入：REST API 实用限额要求付费席位（官方 rate-limit 页实证），投入产出不成立；导出走 Design Tokens JSON。

---

## 8. 非功能设计

- **性能**：预览首帧 <2s（WebContainer 秒级启动兜底）；单页生成端到端 <3 分钟（并行分支 + 快档修复）。瓶颈预案：audit 流水线并行跑三视口。
- **成本**：见《MVP 计划与成本估算》。ModelUsage 表逐笔计量，Director 在规划时预估、超预算则降档执行（快档优先策略）。
- **安全**：用户代码只跑沙箱；Playwright MCP 的 RCE 级工具仅沙箱内；密钥走系统钥匙串（dyad 方案移植）；参考抓取遵守 robots.txt 与版权边界（PRD FR-8）。
- **可观测**：Mastra + OpenTelemetry 导出工作流轨迹；每工单证据 JSON 落盘可追溯；Studio 时间线直接消费同一数据。
- **可靠性**：审查未通过不可进入 DELIVER（状态机硬约束）；快照 = 版本，任何回滚可复现。

---

## 9. 开放问题（决策待定清单）

| 问题 | 当前倾向 | 决策时点 |
|---|---|---|
| WebContainer 商业许可价格 | 询价后定 SaaS 定价模型 | MVP 第 1 周 |
| 语义层 VLM 选型（Claude/GPT/Gemini 视觉档） | 双模型对比基准测试后定 | MVP 第 2 周 |
| 向量检索是否引入（风格知识库规模扩大后） | 暂缓，SQLite FTS 够用 | P1 |
| 移动端原生设计输出（SwiftUI/Compose） | P2，style-dictionary 路线 | V2.x |
