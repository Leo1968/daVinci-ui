# Davinci V2.0 UI/UX 设计系统规范

> 版本 V1.0 · 2026-12-27
> 配套文档：《Davinci V2.0 系统总体架构设计 HLD》《Davinci V2.0 Agent 团队架构与工作流设计》

---

## 0. 本规范的定位

本规范覆盖两层，两层共用同一套机制：

| 层 | 对象 | 作用 |
|---|---|---|
| **A 层：生成引擎规范** | Davinci 为每个用户项目生成的设计系统 | 决定生成产物的视觉质量与一致性，是「Unified Design Engine」的核心资产 |
| **B 层：Davinci Studio 自身规范** | Davinci 产品界面（对话流、画布、代码面板、审查报告） | Davinci 自己也是一个被设计的产品，用同一套机制管自己，吃自己的狗粮 |

两层共用一条铁律：**`DESIGN.md` frontmatter 里的 token 是唯一数值来源，一切 CSS 变量由它生成，禁止手写数值。** 这条规则已在现有仓库验证：`DESIGN.md` → `design/tokens.css`（由 `build-tokens.mjs` 生成）→ `design/base.css` 组件层 → 页面样式，改规范只改 `DESIGN.md` 再重新生成。

---

## 1. 设计原则（两层通用）

这七条原则来自现有仓库 `DESIGN.md` 的实战检验，是 Davinci 生成产物的质量底线，也是 Studio 自身界面的要求：

1. **内容先于模板。** 布局从真实内容推导（最长的标题、空数据、报错状态），禁止「一排同样大小的指标卡 + 每张卡带图标 + 渐变发光」这类模板痕迹。
2. **层次靠结构不靠装饰。** 优先用层色（background / surface / surface-alt）、1px 描边、对齐和留白建立层次；阴影只给浮层。
3. **色相克制。** 品牌主色只给动作（主按钮、链接、选中、焦点），不拿大块背景做装饰；状态色必须配图标形状与文字，任何状态不能只靠颜色区分。
4. **密度服务效率。** 信息型界面（表格、面板、日志）允许高密度；营销型界面允许大留白。按页面任务选密度，不全局一刀切。
5. **状态完备。** 每个控件必须有 hover / focus / pressed / disabled 四态；每个数据区必须有 loading / empty / error 三态。
6. **响应式是布局属性，不是补丁。** 断点只用 `DESIGN.md` 定义的档位，优先自适应网格与容器查询，不额外造断点。
7. **可访问性是门槛不是加分项。** 对比度、焦点样式、命中区（触屏 ≥44px）、标题层级，全部由 `audit.mjs` 机械检查，错误必须清零。

---

## 2. A 层：生成引擎规范

### 2.1 多体系架构：一套 Schema，四套 Profile

Davinci 生成产物时不发明新体系，而是从四个官方体系里按项目特征选一个，映射到统一的 `DESIGN.md` Schema：

| 体系 Profile | 适用场景 | 特征 | 来源 |
|---|---|---|---|
| **Apple HIG** | 消费级产品、内容浏览、Landing Page | 大留白、大字号、模糊材质、克制动效 | Apple Human Interface Guidelines |
| **Material Design 3** | Android 生态、Google 风格产品、动态取色需求 | 色彩系统（tonal palette）、圆角梯度、状态层 | m3.material.io |
| **Fluent 2** | 企业后台、Windows 生态、Office 类工具 | 密度高、控件完备、浅层 acrylic | fluent2.microsoft.design |
| **IBM Carbon** | 数据密集型工具、管理后台、专业操作界面 | 直角、密集表格、productive motion、层色分区 | carbondesignsystem.com |

**选择规则**（实现在 Skill 的 `references/choose-system.md`，由 Design Director Agent 执行）：看产品任务、用户、平台与现有技术栈，四选一并在 `DESIGN.md` Overview 里写明理由。用户点名风格（如「Apple 官网视觉体验」）时，优先用户指定。

### 2.2 DESIGN.md Schema（V2.0 契约）

`DESIGN.md` = YAML frontmatter（token 数值）+ Markdown 正文（使用规则）。frontmatter 结构如下，这是生成引擎与组件库、审计脚本之间的**正式契约**，Schema 变更必须走版本化：

```yaml
---
version: alpha            # Schema 版本号，V2.0 升级为带生成器版本的字段
name: "<产品名>"
description: "<一句话产品定位>"
lang: zh                  # 决定正文与脚本文案语言
system: carbon            # 新增字段：显式声明所选体系 profile（hig | md3 | fluent2 | carbon）
colors:
  light:                  # 语义色 token，浅色主题（必需）
    background / surface / surface-alt / surface-hover / surface-selected
    outline / outline-strong
    on-surface / on-surface-muted / on-surface-subtle
    primary / primary-hover / on-primary / link
    primary-container / on-primary-container
    success|warning|error|info 各自的 *-container 与 on-*-container
    focus
  dark:                   # 语义色 token，深色主题（必需，与 light 同名同结构）
typography:               # 文字角色，每个角色 = fontFamily/fontSize/fontWeight/lineHeight(/letterSpacing)
  display / headline / title / subtitle / body / label / reading / caption / code
rounded:
  none|xs|sm|md|lg|xl|full          # 圆角阶
  control|field|card|overlay|chip    # 组件别名，引用阶
spacing:
  2|4|8|12|16|24|32|40|48|64|80|96|160   # 间距阶（8px 基准 2x 栅格）
  inset|stack|section|inline           # 语义别名
  sm|md|lg|xl|xxl: { from, margin, gutter, columns }   # 断点栅格
motion:
  state-change|surface-enter|surface-exit: { duration, timingFunction }
components:               # 组件尺寸契约
  button-primary: { backgroundColor, textColor, typography, rounded, height, padding }
  chip-success|chip-warning|chip-error
  control-sm|control-md|control-lg: { height }
  row-sm|row-md|row-lg: { height }
  header: { height }
  nav-side: { width }
  nav-rail: { width }
  icon: { size }
  touch-target: { size }
elevation:
  light: { 0|1|2|3: value }
  dark:  { 0|1|2|3: value }
---
```

**Schema 演进方向（V2.0）**：
- `system` 字段显式化（当前版本由 Overview 正文隐含表达）；
- 新增 `data-viz` 色组（图表需要 5–8 个可区分的分类色，现有 Schema 缺失，四个官方体系都有对应 token 可映射）;
- 新增 `components.banner / components.card-media`（Visual Agent 产出的配图在卡片/横幅中的尺寸契约）；
- 官方值标来源，推导值必须注释「推导」，延续现有惯例（如 `warning-container` 标注推导）。

### 2.3 Token 流水线（生成引擎的机械闭环）

```
DESIGN.md（唯一数值源）
   │  node <skill>/scripts/build-tokens.mjs
   ▼
design/tokens.css  ── 生成产物，禁止手改（--ds-* CSS 变量 + 明暗主题 + 断点栅格）
   │
   ├── design/base.css   组件层：reset、文字角色类、布局类、控件类（.ds-*）
   └── 页面样式           只允许 var(--ds-*)，一个裸数值都不许出现
   │  node <skill>/scripts/lint-tokens.mjs src/     ← 机械检查「源码绕过 token」
   ▼
audit.mjs 三视口 × 双主题截图审查 → design/review/{截图, report.json, report.md}
```

现有 `base.css` 组件层提供的类（V2.0 作为「最小组件契约」保留并扩入组件库）：

| 类别 | 类 | 说明 |
|---|---|---|
| 文字角色 | `.ds-display .ds-headline .ds-title .ds-subtitle .ds-body .ds-label .ds-reading .ds-caption .ds-code` | 一一对应 typography token |
| 辅助 | `.ds-muted .ds-num .ds-sr` | 次要文字色、等宽数字、屏幕阅读器 |
| 布局 | `.ds-page .ds-grid .ds-stack .ds-row` | 页边距、响应式栅格、纵向堆叠、横向排布 |
| 表面 | `.ds-surface` | 卡片容器（圆角/阴影走 token） |
| 控件 | `.ds-btn`（`--primary --secondary --icon`）`.ds-field`（`--select --date`）`.ds-chip`（`--success --warning --error --info`） | 全部四态完备 |
| 触屏适配 | `@media (pointer: coarse)` 伪元素扩大命中区 | 44px 触达标准 |

**组件库策略**：项目若使用所选体系的官方组件库（Carbon React、Fluent UI、Material Web），必须用官方组件并剔除 `base.css` 的 Controls 段——不重复造组件，这是复用开源底座原则在设计层的落实。

### 2.4 生成产物的质量门槛（Evaluation 引擎的验收标准）

生成引擎产出的每个页面必须通过以下门槛，全部由现有脚本机械执行，不给「感觉还行」留空间：

| 门槛 | 标准 | 执行方式 |
|---|---|---|
| Token 合规 | 源码零裸数值 | `lint-tokens.mjs` 零违规 |
| 视觉硬故障 | 溢出、裁切、重叠、错位、对比度、命中区、页边距、字号阶、标题层级、留白、表格藏列、窄屏丢导航、焦点样式、运行时错误 | `audit.mjs` **错误清零**；提醒逐条判断修复或书面说明保留理由 |
| 断点两侧 | 每个断点 ±1px 不出故障 | `audit.mjs` 自动检查断点两侧 |
| 覆盖范围 | 1440 / 834 / 390 三视口 × 明暗双主题 | `audit.mjs` 截图存档 `design/review/` |
| 功能冒烟 | 核心交互逐条断言 PASS，任一 FAIL 即失败 | `scripts/smoke.mjs`（退出码非 0 即打回） |
| 压力状态 | empty / error / loading / 超长标题 / 极端数值 / 分页边界 | `scripts/stress.mjs` 截图 + 人工目检 |
| 目视审查 | 强调层级、布局趣味、分组合理性——脚本查不出的部分 | Agent 按 `references/visual-review.md` 的顺序看 contact sheet |
| 反模板规则 | 63 条确定性「AI slop」规则：Inter 滥用、紫蓝渐变、卡中卡、彩底灰字等模板痕迹逐条机械判定，零 LLM 成本 | impeccable 规则集（Apache-2.0，调研报告 §9.1）移植进机械层，与 audit 硬故障检查互补 |

**修复纪律**（写入 Agent 工单模板）：修因不修症；每轮修复后重跑 audit；同一问题两轮未解决 → 换布局方案而非调数字；五轮仍有错误 → 停止并如实上报剩余问题。禁止用 `data-audit-ignore` / `--ignore` 刷通过。

### 2.5 Research Agent 的风格知识库

用户点名「Apple / Stripe / Linear 风」时，Research Agent 从知识库取该产品的**设计语言摘要**（字号阶、间距节奏、圆角、色板、动效性格），映射到 `DESIGN.md` Schema 后交给 UI Agent 执行。V2.0 知识库首批条目：Apple、Google Material、Stripe、Linear、Vercel、Notion。每条摘要必须写明「取其什么、舍其什么」——例如学 Stripe 的排版节奏与留白，不抄它的渐变插画。

**Apple 条目的落地方式**（例外处理）：以 dickwu/apple-design-skill（MIT，调研报告 §9.2）为底二次开发——复用其 HIG 抓取/刷新管线（`pull-hig.mjs`）、审查 lenses 与「发现引用 guideline 文件+标题」的证据格式。**版权红线**：该项目 `references/hig/` 内 123 页 Apple 原文版权归 Apple、MIT 不适用——Davinci 侧只存索引与转述，不原样再分发。此条目同时充当语义层审查（VLM 目检）在 Apple 风格需求下的可引用依据文件。

---

## 3. B 层：Davinci Studio 自身规范

### 3.1 体系选择：IBM Carbon 为骨架

Davinci Studio 是专业工具（对话流、多面板、代码、审查报告、版本树并存，长时间操作），选 **Carbon**，理由与现有订单页一致：信息密度高、层色分区、productive motion、直角体系。唯一品牌覆盖：`primary` 从 Carbon Blue 换为 Davinci 品牌色。

**品牌色提案**：Davinci 品牌色走「工程紫」方向（达·芬奇 = 艺术×工程的隐喻），候选值需同时满足：白底文字对比 ≥4.5:1、图形/焦点 ≥3:1、深色主题有对应提亮档。候选值写入 `DESIGN.md` 后由 `audit.mjs` 验证，**不通过就换值，不放宽标准**。

### 3.2 Studio 界面结构约定

- **主界面 = 三栏**：左对话流（320–360px，可收起）、中画布/预览（弹性）、右检查器（320px：审查报告、图层、token 面板，可收起）。断点行为：≤672px 退化为「对话为主 + 抽屉式画布」，导航收进顶栏。
- **四态三态纪律**适用于 Studio 自身每个控件与每个生成任务卡片：任务卡片必须有排队/生成中/审查中/失败/完成五态，失败态必须说明原因与下一步。
- **生成过程可视化**：Agent 工作流（规划→设计→实现→审查）以步骤时间线呈现在对话流内，每步可展开看工单与验收证据——把 §2.4 的验收过程透明给用户，这是 Davinci 与「黑盒生成器」的核心体验差异。

### 3.3 文案与语气（Studio 与生成产物共用）

- 按钮写动作和结果（「保存更改」「导出报表」），不写「确定」「提交」；同一动作全链路同词。
- 报错说清「出了什么问题 + 下一步怎么做」；空状态说明「这里会出现什么 + 第一步操作」。
- 数字带单位、等宽数字（`tabular-nums`）、表格右对齐；时间按用户需要的精度（今天/昨天写相对，更早写日期，跨年带年份）。
- 标题直说内容，不用装饰性小标签、不全大写。
- AI 生成的说明文字用「reading」行距，每行不超过 45 字。

---

## 4. 治理流程

1. **改规范 = 改 `DESIGN.md`**，然后重跑 `build-tokens.mjs`；`tokens.css` 永远是生成产物，PR 里出现手改 `tokens.css` 直接打回。
2. **Schema 变更**必须：更新本规范 §2.2 → 更新 `build-tokens.mjs` → 跑 `selftest.mjs` → 在三个真实项目（数据后台、营销页、移动端 Web App）验证无回归 → 升 `version` 字段。
3. **每轮 UI 改动后**必须重跑 `audit.mjs` 并汇报最终检查结果（错误数、提醒数、覆盖视口）；没渲染验证过就明说没验证。
4. 本规范自身随代码库走：Skill 目录（`references/` 四体系映射 + `scripts/` 流水线）与本文件同步演进，Skill 是规范的机械执行者。

---

## 5. 现有资产清单（本规范的代码依据）

| 资产 | 位置 | 状态 |
|---|---|---|
| Token Schema 实例（Carbon 全量推导） | `DESIGN.md`（305 行，frontmatter + 正文规范） | 可用，V2.0 加 `system`/`data-viz` 字段 |
| Token 生成器 | Skill `scripts/build-tokens.mjs` | 可用 |
| Token 合规检查 | Skill `scripts/lint-tokens.mjs` | 可用 |
| 视觉审计（14 类硬故障 × 3 视口 × 双主题） | Skill `scripts/audit.mjs` | 可用，最近一次本仓库运行：错误 0、提醒 3（hidden-scroll，已有修法） |
| 冒烟测试（6 功能点断言） | `scripts/smoke.mjs` | 可用 |
| 压力状态截图（6 类边界状态） | `scripts/stress.mjs` | 可用 |
| 组件基类层 | `design/base.css` | 可用（30 行 reset + 角色/布局/控件类） |
| 体系选择决策 | Skill `references/choose-system.md` | 可用 |
| 目视审查规程 | Skill `references/visual-review.md` | 可用 |
