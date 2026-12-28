---
version: alpha
system: md3
generator: davinci-c1-v1
name: "Material 3 mobile app for commuters to check train departures"
description: "check train departures"
lang: zh
# 设计体系：Google Material Design 3。标注「推导」的值官方没有给出，其余取自官方文档或官方 token 包。
colors:
  light:
    background: "#fef7ff"
    surface: "#f7f2fa"
    surface-alt: "#f3edf7"
    surface-hover: "#ece6f0"
    surface-selected: "#e8def8"
    outline: "#cac4d0"
    outline-strong: "#79747e"
    on-surface: "#1d1b20"
    on-surface-muted: "#49454f"
    on-surface-subtle: "#49454f"
    primary: "#6750a4"
    primary-hover: "#735eab"  # 推导
    on-primary: "#ffffff"
    link: "#6750a4"
    primary-container: "#eaddff"
    on-primary-container: "#4f378b"
    success: "#006d43"  # 推导
    success-container: "#92f7bc"  # 推导
    on-success-container: "#005231"  # 推导
    warning: "#974806"  # 推导
    warning-container: "#ffdbc8"  # 推导
    on-warning-container: "#743400"  # 推导
    error: "#b3261e"
    error-container: "#f9dedc"
    on-error-container: "#8c1d18"
    info: "#6750a4"
    info-container: "#eaddff"
    on-info-container: "#4f378b"
    focus: "#625b71"
  dark:
    background: "#141218"
    surface: "#1d1b20"
    surface-alt: "#211f26"
    surface-hover: "#2b2930"
    surface-selected: "#4a4458"
    outline: "#49454f"
    outline-strong: "#938f99"
    on-surface: "#e6e0e9"
    on-surface-muted: "#cac4d0"
    on-surface-subtle: "#cac4d0"
    primary: "#d0bcff"
    primary-hover: "#c4aff4"  # 推导
    on-primary: "#381e72"
    link: "#d0bcff"
    primary-container: "#4f378b"
    on-primary-container: "#eaddff"
    success: "#76daa1"  # 推导
    success-container: "#005231"  # 推导
    on-success-container: "#92f7bc"  # 推导
    warning: "#ffb68a"  # 推导
    warning-container: "#743400"  # 推导
    on-warning-container: "#ffdbc8"  # 推导
    error: "#f2b8b5"
    error-container: "#8c1d18"
    on-error-container: "#f9dedc"
    info: "#d0bcff"
    info-container: "#4f378b"
    on-info-container: "#eaddff"
    focus: "#ccc2dc"
typography:
  display:
    fontFamily: "Roboto"
    fontSize: 36px
    fontWeight: 400
    lineHeight: 44px
  headline:
    fontFamily: "Roboto"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 36px
  title:
    fontFamily: "Roboto"
    fontSize: 22px
    fontWeight: 400
    lineHeight: 28px
  subtitle:
    fontFamily: "Roboto"
    fontSize: 16px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: 0.15px
  body:
    fontFamily: "Roboto"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0.25px
  label:
    fontFamily: "Roboto"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0.1px
  reading:  # 推导
    fontFamily: "Roboto"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 28px
  caption:
    fontFamily: "Roboto"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.4px
  code:  # 推导
    fontFamily: "Roboto Mono"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
rounded:
  none: 0px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 28px
  full: 9999px
  control: "{rounded.full}"
  field: "{rounded.xs}"
  card: "{rounded.md}"
  overlay: "{rounded.xl}"
  chip: "{rounded.sm}"
spacing:
  "2": 2px
  "4": 4px
  "8": 8px
  "12": 12px
  "16": 16px
  "20": 20px
  "24": 24px
  "28": 28px
  "32": 32px
  "40": 40px
  "48": 48px
  "56": 56px
  "64": 64px
  inset: "{spacing.16}"
  stack: "{spacing.16}"
  section: "{spacing.24}"
  inline: "{spacing.8}"
  # 断点、边距与 24px 窗格间隔为官方值；列数为推导（官方只说列数随断点增加）
  sm:  # compact
    from: 0px
    margin: 16px
    gutter: 16px
    columns: 4
  md:  # medium
    from: 600px
    margin: 24px
    gutter: 24px
    columns: 8
  lg:  # expanded
    from: 840px
    margin: 24px
    gutter: 24px
    columns: 12
  xl:  # large
    from: 1200px
    margin: 24px
    gutter: 24px
    columns: 12
  xxl:  # extra-large
    from: 1600px
    margin: 24px
    gutter: 24px
    columns: 12
motion:
  state-change:
    duration: 150ms
    timingFunction: "cubic-bezier(0.2, 0, 0, 1)"
  surface-enter:
    duration: 400ms
    timingFunction: "cubic-bezier(0.05, 0.7, 0.1, 1)"
  surface-exit:
    duration: 200ms
    timingFunction: "cubic-bezier(0.3, 0, 0.8, 0.15)"
components:
  button-primary:
    backgroundColor: "{colors.light.primary}"
    textColor: "{colors.light.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    height: 40px
    padding: "{spacing.16}"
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
    height: 32px
  control-md:
    height: 40px
  control-lg:
    height: 56px
  row-sm:
    height: 44px  # 推导
  row-md:
    height: 52px
  row-lg:
    height: 60px  # 推导
  header:
    height: 64px
  nav-side:
    width: 280px  # 推导
  nav-rail:
    width: 96px
  icon:
    size: 24px
  touch-target:
    size: 48px
elevation:
  light:
    "0": "none"
    "1": "0 1px 2px rgba(0, 0, 0, 0.3), 0 1px 3px 1px rgba(0, 0, 0, 0.15)"
    "2": "0 1px 2px rgba(0, 0, 0, 0.3), 0 2px 6px 2px rgba(0, 0, 0, 0.15)"
    "3": "0 1px 3px rgba(0, 0, 0, 0.3), 0 4px 8px 3px rgba(0, 0, 0, 0.15)"
  dark:
    "0": "none"
    "1": "0 1px 2px rgba(0, 0, 0, 0.3), 0 1px 3px 1px rgba(0, 0, 0, 0.15)"
    "2": "0 1px 2px rgba(0, 0, 0, 0.3), 0 2px 6px 2px rgba(0, 0, 0, 0.15)"
    "3": "0 1px 3px rgba(0, 0, 0, 0.3), 0 4px 8px 3px rgba(0, 0, 0, 0.15)"
---

# Material 3 mobile app for commuters to check train departures 设计规范

## Overview

- **产品**：Material 3 mobile app for commuters to check train departures
- **用户**：commuters
- **设计体系**：Google Material Design 3。选它的理由：色调分组和突出的触控操作，适合移动任务
- **气质**：亲切、有色彩层次，跨手机和大屏保持同一套操作习惯。

front matter 里的 token 是唯一的数值来源，`design/tokens.css` 由它生成。正文说明怎么用。两者冲突时以 token 为准。

## 已解析简报 · 第 2 版

- 任务　check train departures
- 页面　移动端
- 风格　Build a Material 3 mobile app for commuters to check train departures
- 约束　Build a Material 3 mobile app for commuters to check train departures，Must work offline

## Colors

- 用色调层次表达高低：`background` → `surface` → `surface-alt` → `surface-hover`，层级越高色调越明显。
- 颜色成对使用：底色配对应的 `on-*`，不混搭。
- `primary` 给最重要的动作和选中态；`surface-selected`（secondary-container）给导航选中和次级强调。
- 换品牌色时整套重新生成，不单改一个值。成功色和警示色 M3 没有定义，这里按它的自定义颜色方法推导。

## Typography

- 层级来自字号，字重只用 400 和 500。页标题 `headline`，分区标题 `title`，列表主文字 `subtitle`。
- 中文多行文字用 `reading`，行高已放宽，每行不超过 45 字。`body` 只用于单行或两行以内的界面文字。中文不加字距，不用斜体，不用低于 400 的字重。

## Layout

- 按窗口宽度分五档，不按设备名称：小于 600、600、840、1200、1600px。
- 窗格数：前两档 1 个；840 起推荐 2 个；1600 起最多 3 个。固定窗格宽 360px，1200 起宽 412px。窗格间隔 24px。
- 导航：小屏底部导航栏；840 起用 96px 导航轨道，空间充足时展开。
- 换档时依次问：显示什么、怎么分区、改什么尺寸、挪到哪里、换成什么组件。变宽不等于把同样的东西放大。
- 默认密度不低于 48px 点按区域。需要更密时由用户打开，每级减 4px，弹窗和提示不加密。

## Elevation & Depth

- 先用色调区分高低，阴影只给真正浮起的元素：卡片 `shadow-1`，菜单 `shadow-2`，对话框和浮动按钮 `shadow-3`。

## Shapes

- 按钮全圆角，卡片 12px，对话框 28px，输入框 4px，标签 8px。圆角大小跟元素大小走。

## Motion & Micro-interaction

- 状态变化 150ms；进入 400ms 用强调减速；离开 200ms 用强调加速。
- 悬停和按下用状态层：前景色 8% 和 10% 叠在底色上。

## Voice & Content Strategy

- 按钮写动作和结果，例如「保存更改」「导出报表」，不写「确定」「提交」。同一个动作在按钮、弹窗、提示里用同一个词。
- 报错说清出了什么问题、下一步怎么做。空状态说明这里会出现什么，并给出第一步操作。
- 数字带单位，用等宽数字（`tabular-nums`），表格里右对齐。时间写到用户需要的精度，超过一天写日期。
- 标题直接说内容，不加装饰性的小标签，不用全大写。

## Components

- **按钮**：强调度从高到低是填充、色调、描边、文字。一屏一个填充按钮。默认高 40px，点按区域 48px。
- **浮动按钮**：只给这一屏最主要的创建动作，没有就不放。
- **列表**：单行 56px，双行 72px，三行 88px，前导图标或头像统一对齐。
- **数据表**：表头 56px，行 52px。

## Do's and Don'ts

- 做：把常用操作放在拇指够得到的位置。
- 做：靠近表示相关，间距保持同一节奏。
- 不做：所有内容都装进卡片。列表能说清的就用列表。
- 不做：在同一屏混用多种圆角等级。
