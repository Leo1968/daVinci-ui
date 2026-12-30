---
version: alpha
system: fluent2
generator: davinci-c1-v1
name: "Fluent 2 desktop dashboard for support agents to assign tickets"
description: "assign tickets"
lang: zh
# 设计体系：Microsoft Fluent 2。标注「推导」的值官方没有给出，其余取自官方文档或官方 token 包。
colors:
  light:
    background: "#f5f5f5"
    surface: "#ffffff"
    surface-alt: "#fafafa"
    surface-hover: "#f5f5f5"
    surface-selected: "#ebebeb"
    outline: "#e0e0e0"
    outline-strong: "#616161"
    on-surface: "#242424"
    on-surface-muted: "#616161"
    on-surface-subtle: "#707070"
    primary: "#0f6cbd"
    primary-hover: "#115ea3"
    on-primary: "#ffffff"
    link: "#115ea3"
    primary-container: "#ebf3fc"
    on-primary-container: "#115ea3"
    success: "#0e700e"
    success-container: "#f1faf1"
    on-success-container: "#0e700e"
    warning: "#bc4b09"
    warning-container: "#fff9f5"
    on-warning-container: "#bc4b09"
    error: "#b10e1c"
    error-container: "#fdf3f4"
    on-error-container: "#b10e1c"
    info: "#0f6cbd"
    info-container: "#ebf3fc"
    on-info-container: "#115ea3"
    focus: "#000000"
  dark:
    background: "#141414"
    surface: "#292929"
    surface-alt: "#1f1f1f"
    surface-hover: "#3d3d3d"
    surface-selected: "#383838"
    outline: "#525252"
    outline-strong: "#adadad"
    on-surface: "#ffffff"
    on-surface-muted: "#adadad"
    on-surface-subtle: "#999999"
    primary: "#115ea3"
    primary-hover: "#0f6cbd"
    on-primary: "#ffffff"
    link: "#479ef5"
    primary-container: "#082338"
    on-primary-container: "#62abf5"
    success: "#54b054"
    success-container: "#052505"
    on-success-container: "#54b054"
    warning: "#faa06b"
    warning-container: "#4a1e04"
    on-warning-container: "#faa06b"
    error: "#dc626d"
    error-container: "#3b0509"
    on-error-container: "#dc626d"
    info: "#479ef5"
    info-container: "#082338"
    on-info-container: "#62abf5"
    focus: "#ffffff"
typography:
  display:
    fontFamily: "Segoe UI"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 40px
  headline:
    fontFamily: "Segoe UI"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 36px
  title:
    fontFamily: "Segoe UI"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
  subtitle:
    fontFamily: "Segoe UI"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
  body:
    fontFamily: "Segoe UI"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
  label:
    fontFamily: "Segoe UI"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
  reading:  # 推导
    fontFamily: "Segoe UI"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 28px
  caption:
    fontFamily: "Segoe UI"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
  code:  # 推导
    fontFamily: "Consolas"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
rounded:
  none: 0px
  xs: 2px
  sm: 4px
  md: 6px
  lg: 8px
  xl: 12px
  full: 9999px
  control: "{rounded.sm}"
  field: "{rounded.sm}"
  card: "{rounded.lg}"
  overlay: "{rounded.lg}"
  chip: "{rounded.full}"
spacing:
  "2": 2px
  "4": 4px
  "6": 6px
  "8": 8px
  "10": 10px
  "12": 12px
  "16": 16px
  "20": 20px
  "24": 24px
  "28": 28px
  "32": 32px
  "36": 36px
  "40": 40px
  "48": 48px
  inset: "{spacing.16}"
  stack: "{spacing.12}"
  section: "{spacing.24}"
  inline: "{spacing.8}"
  # 断点为官方值；边距与 gutter 官方只要求是 4 的倍数，这里的数值为推导
  sm:  # small 320 / medium 480
    from: 0px
    margin: 16px
    gutter: 12px
    columns: 4
  md:  # large
    from: 640px
    margin: 24px
    gutter: 16px
    columns: 8
  lg:  # x-large
    from: 1024px
    margin: 24px
    gutter: 16px
    columns: 12
  xl:  # xx-large
    from: 1366px
    margin: 32px
    gutter: 24px
    columns: 12
  xxl:  # xxx-large
    from: 1920px
    margin: 32px
    gutter: 24px
    columns: 12
motion:
  state-change:
    duration: 100ms
    timingFunction: "cubic-bezier(0.33, 0, 0.67, 1)"
  surface-enter:
    duration: 200ms
    timingFunction: "cubic-bezier(0, 0, 0, 1)"
  surface-exit:
    duration: 150ms
    timingFunction: "cubic-bezier(1, 0, 1, 1)"
components:
  button-primary:
    backgroundColor: "{colors.light.primary}"
    textColor: "{colors.light.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    height: 32px
    padding: "{spacing.12}"
  chip-success:
    backgroundColor: "{colors.light.success-container}"
    textColor: "{colors.light.on-success-container}"
  chip-warning:
    backgroundColor: "{colors.light.warning-container}"
    textColor: "{colors.light.on-warning-container}"
  chip-error:
    backgroundColor: "{colors.light.error-container}"
    textColor: "{colors.light.on-error-container}"
  control-sm:
    height: 24px
  control-md:
    height: 32px
  control-lg:
    height: 40px
  row-sm:
    height: 34px
  row-md:
    height: 44px
  row-lg:
    height: 52px  # 推导
  header:
    height: 48px  # 推导
  nav-side:
    width: 260px  # 推导
  nav-rail:
    width: 48px  # 推导
  icon:
    size: 20px
  touch-target:
    size: 44px
elevation:
  light:
    "0": "none"
    "1": "0 0 2px rgba(0, 0, 0, 0.12), 0 2px 4px rgba(0, 0, 0, 0.14)"
    "2": "0 0 2px rgba(0, 0, 0, 0.12), 0 8px 16px rgba(0, 0, 0, 0.14)"
    "3": "0 0 8px rgba(0, 0, 0, 0.12), 0 32px 64px rgba(0, 0, 0, 0.14)"
  dark:
    "0": "none"
    "1": "0 0 2px rgba(0, 0, 0, 0.24), 0 2px 4px rgba(0, 0, 0, 0.28)"
    "2": "0 0 2px rgba(0, 0, 0, 0.24), 0 8px 16px rgba(0, 0, 0, 0.28)"
    "3": "0 0 8px rgba(0, 0, 0, 0.24), 0 32px 64px rgba(0, 0, 0, 0.28)"
---

# Fluent 2 desktop dashboard for support agents to assign tickets 设计规范

## Overview

- **产品**：Fluent 2 desktop dashboard for support agents to assign tickets
- **用户**：support agents
- **设计体系**：Microsoft Fluent 2。选它的理由：明确分区与熟悉的办公控件，适合团队协作
- **气质**：熟悉、轻快、效率优先。像一个好用的办公软件，而不是宣传页。

front matter 里的 token 是唯一的数值来源，`design/tokens.css` 由它生成。正文说明怎么用。两者冲突时以 token 为准。

## 已解析简报 · 第 2 版

- 任务　assign tickets
- 页面　后台 / 数据看板
- 风格　Create a Fluent 2 desktop dashboard for support agents to assign tickets
- 约束　Create a Fluent 2 desktop dashboard for support agents to assign tickets，No remote assets

## Colors

- 中性色搭起整个界面，品牌色只用来突出和定位，不铺大面积，否则层级会被冲淡。
- 页面底 `background`，内容放在 `surface` 上，次级分区用 `surface-alt`。
- 交互状态一般逐级加深：静止、悬停、选中。焦点不改变底色，只加粗描边。
- 状态文字放在对应的 `*-container` 上，同时配图标或文字。

## Typography

- 14px 是界面正文，600 字重做强调。标题从 20px 起，页标题 28px，一页一个。
- 中文多行文字用 `reading`，行高已放宽，每行不超过 45 字。`body` 只用于单行或两行以内的界面文字。中文不加字距，不用斜体，不用低于 400 的字重。

## Layout

- 4px 基准。2、6、10 这三个值只用来对齐图标和文字。
- 断点切换时从五种手法里选：重新定位、改变大小、重新流动、显示或隐藏、重组结构（例如大屏把列表和详情并排）。
- 工具条在上，主内容居中偏左对齐，详情用右侧面板打开，不跳页。
- 导航：大屏 260px 侧栏，中屏 48px 图标栏，小屏收进顶部菜单。

## Elevation & Depth

- 卡片 `shadow-1`，菜单和悬停卡 `shadow-2`，对话框 `shadow-3`。有描边的卡片就不再加阴影。
- 深色主题的阴影更重，已在 token 里分开给出。

## Shapes

- 按钮、输入框 4px；卡片、对话框 8px；头像用圆形。小于 32px 的小块用 2px。
- 贴着屏幕边或相互拼接的一侧不倒圆角。

## Motion & Micro-interaction

- 状态变化 100ms，面板进入 200ms，离开 150ms。进入减速，离开加速。

## Voice & Content Strategy

- 按钮写动作和结果，例如「保存更改」「导出报表」，不写「确定」「提交」。同一个动作在按钮、弹窗、提示里用同一个词。
- 报错说清出了什么问题、下一步怎么做。空状态说明这里会出现什么，并给出第一步操作。
- 数字带单位，用等宽数字（`tabular-nums`），表格里右对齐。时间写到用户需要的精度，超过一天写日期。
- 标题直接说内容，不加装饰性的小标签，不用全大写。

## Components

- **按钮**：高 24 / 32 / 40px，默认 32px；一个区域一个主按钮，其余用描边或透明样式。触屏上点按区域补足到 44px。
- **输入框**：与按钮同高，标签在上方，错误文字在下方。
- **表格**：行高 34 或 44px；需要逐行操作时，操作在悬停和聚焦时都要出现。
- **命令栏**：最常用的 3–5 个命令直接露出，其余进「更多」。

## Do's and Don'ts

- 做：把状态和下一步放在用户正在看的地方，少用弹窗。
- 做：并排的控件同高、同基线。
- 不做：品牌色页头加品牌色侧栏加品牌色按钮。
- 不做：在卡片里再套一层带阴影的卡片。
