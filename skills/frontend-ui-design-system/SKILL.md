---
name: frontend-ui-design-system
description: 用 Apple HIG、Material Design 3、Fluent 2、IBM Carbon 四套官方规范做前端界面。为项目选定一套体系，生成 DESIGN.md 和 Design Tokens，写完后真实渲染，检查桌面、平板、手机三档并修复。凡是新建、修改、美化、重构或审查网页、组件、样式、布局、仪表盘、后台、落地页、表单、响应式，或用户说“好看一点”“对不齐”“留白不对”“层级乱”“内容溢出”时都要用，即使没提到设计规范。Use for any frontend UI work - building, restyling, or reviewing pages, components, CSS, layouts, dashboards, forms, responsive behavior, or design tokens. Not for backend-only code, slide decks, or standalone images.
---

# 前端设计规范与视觉验证

做法是：项目里只有一份 `DESIGN.md`，所有数值从它来；每次改完界面都真实渲染，用脚本找硬伤，再用眼睛看图。

下文的 `<skill>` 指本文件所在目录。脚本只需要 Node 18+，截图另需 Playwright。

## 1. 先读规范

在项目根目录找 `DESIGN.md`。

**有**：通读一遍再动手。这是每次任务都要做的，因为数值和取舍可能已经改过。读它就够了，不用再读四套体系的资料。

**没有**：先建立规范，只做一次。

1. 读 `<skill>/references/choose-system.md`，根据产品定位、用户、技术栈选一套。查看 `package.json` 和现有页面，不要凭空猜。用户没说清、又查不到时，按最可能的情况选，并说明依据。
2. 运行：

```bash
node <skill>/scripts/init.mjs --system carbon \
  --product "冷链车队的温度监测台" --users "轮班调度员，盯屏时间长" \
  --reason "表格和告警密集，需要高信息密度" --brand "#0b6e4f" --lang zh
```

`--brand` 可省略。`--lang` 决定 `DESIGN.md`、规则文件和脚本提示的语言：默认 `en`，项目用中文时传 `--lang zh`。选定后记在 `DESIGN.md` 里，其他脚本自动沿用。它会生成 `DESIGN.md`、`design/tokens.css`、`design/base.css`，检测到 Tailwind 时另出主题文件，并在 `AGENTS.md` 和 `CLAUDE.md` 写入规则，让各工具以后自动遵守。

3. 读生成的 `DESIGN.md`，把 Overview 里不贴合产品的描述改掉。

已有界面的项目：保留它现在的样子，选最接近的体系，把现有品牌色和字体写进 `DESIGN.md`。除非用户要求，不要顺手把整个产品改成另一种风格。

## 2. 动手前想清楚

写代码前用几句话定下来，不用写成文档：

- 用户来这一页要完成什么？最先该看到哪一项？它在版面上就该最大或最靠前。
- 桌面、平板、手机各怎么排？窄屏上哪些列、哪些操作收起来？
- 真实内容有多长？用真实长度的中文、最长的名称、空数据和报错去排版，不用占位文字。

避免一眼就能看出的模板味：开头一排同样大小的指标卡、每块内容都装进同样的圆角阴影卡、标题上方加小标签、渐变和发光、每张卡一个图标。让版面从内容里长出来。

## 3. 实现

- 只用 `var(--ds-*)`。文字用 `font: var(--ds-text-角色)`，间距用 `--ds-space-*`，页边距用 `--ds-margin`，栅格用 `--ds-columns` 和 `--ds-gutter`。Tailwind 项目用生成的主题类名，不写 `p-[13px]` 这类任意值。
- 项目已用该体系的官方组件库时直接用库，不重写控件；`base.css` 的控件部分不引入。库的清单在 `<skill>/references/sources.md`。
- 媒体查询只用 `DESIGN.md` 里的断点。能用 grid 自适应或容器查询解决的，不加断点。
- 网格子项写 `minmax(0, 1fr)`，容器用 `min-height`，不写死高度。溢出大多由这两点引起。
- 每个控件都要有悬停、聚焦、按下、禁用状态；数据区要有加载、空、报错状态。
- 需要新数值时，先改 `DESIGN.md`，再运行 `node <skill>/scripts/build-tokens.mjs`。不要手改 `tokens.css`。

## 4. 渲染并检查

静态文件直接给路径，框架项目先启动开发服务器再给 URL。把这次改到的每个页面都列上。

```bash
node <skill>/scripts/lint-tokens.mjs src/                 # 源码里有没有绕过 token
node <skill>/scripts/audit.mjs http://localhost:3000/ http://localhost:3000/orders
```

`audit.mjs` 会在 1440、834、390 三个宽度和明暗主题下截图，检查溢出、裁切、重叠、错位、对比度、点按区域、页边距、字阶、标题层级、留白、被藏住的表格列、窄屏丢失的导航、焦点和报错，并在每个断点两侧加查溢出。需要登录的页面用 `--storage state.json`，异步内容用 `--wait 选择器`。

然后**打开拼图看一遍**：`design/review/sheet-<页面>-light.png`，暗色再看一张。脚本只认得硬伤，看不出重点错了、版面呆板或分组别扭，这些要靠眼睛。看图的顺序和修法在 `<skill>/references/visual-review.md`，第一次检查时读。

## 5. 修到通过

- 错误必须清零。提醒逐条判断：该改就改；有意为之就在汇报里说明原因。
- 从原因修，不逐个补丁。同一问题出现在多处，通常是一个共用样式的问题。
- 每轮改完重跑 `audit.mjs`，因为修一处常会碰坏另一处。
- 同一个错误修了两次还在，就换布局方式，不再微调数值。五轮后仍有错误，停下来告诉用户剩什么、为什么。
- 不为了通过而加 `data-audit-ignore` 或 `--ignore`。它们只用于第三方嵌入内容，用了要在汇报里写明。

## 6. 汇报

用两三句话说：选了哪套体系和理由（仅首次）、改了什么、最后一次检查的结果（错误数、提醒数、测了哪些页面和宽度）。没能渲染就直说没有验证，不要写成已通过。

## 其他情况

- **中英文以外的语言**：用用户的语言汇报。用 `--lang en` 生成 `DESIGN.md`，再把正文译成项目使用的语言，front matter 里的 token 和英文小节标题保持不变。
- **原生 App**（SwiftUI、Compose、WinUI）：`DESIGN.md` 同样适用，优先用系统组件和系统颜色。`audit.mjs` 只能渲染网页，改用模拟器截图，按 `visual-review.md` 看。
- **只要求审查**：运行第 4 步，按严重程度列出问题和位置，不改代码。
- **给其他工具安装**：`node <skill>/scripts/init.mjs --install project`（本项目）或 `--install user`（所有项目）。
- **怀疑脚本有误**：运行 `node <skill>/scripts/selftest.mjs`。
