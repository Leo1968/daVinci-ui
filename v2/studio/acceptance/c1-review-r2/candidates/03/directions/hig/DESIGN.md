---
version: alpha
system: hig
generator: davinci-c1-v1
name: "Material 3 mobile app for commuters to check train departures"
description: "check train departures"
lang: zh
# 设计体系：Apple Human Interface Guidelines。标注「推导」的值官方没有给出，其余取自官方文档或官方 token 包。
colors:
  light:
    background: "#f2f2f7"
    surface: "#ffffff"
    surface-alt: "#f2f2f7"
    surface-hover: "#ebebf0"
    surface-selected: "#e5e5ea"
    outline: "#d1d1d6"
    outline-strong: "#8e8e93"
    on-surface: "#000000"
    on-surface-muted: "#636366"  # 推导
    on-surface-subtle: "#6c6c70"
    primary: "#1e6ef4"
    primary-hover: "#1a62db"  # 推导
    on-primary: "#ffffff"
    link: "#1760d8"  # 推导
    primary-container: "#e3eeff"  # 推导
    on-primary-container: "#1450b8"  # 推导
    success: "#008932"
    success-container: "#e0f5e6"  # 推导
    on-success-container: "#00662a"  # 推导
    warning: "#c55300"
    warning-container: "#fff0e0"  # 推导
    on-warning-container: "#9a4100"  # 推导
    error: "#e9152d"
    error-container: "#ffe8ea"  # 推导
    on-error-container: "#b30f22"  # 推导
    info: "#1e6ef4"
    info-container: "#e3eeff"  # 推导
    on-info-container: "#1450b8"  # 推导
    focus: "#1e6ef4"
  dark:
    background: "#000000"
    surface: "#1c1c1e"
    surface-alt: "#2c2c2e"
    surface-hover: "#2c2c2e"
    surface-selected: "#3a3a3c"
    outline: "#3a3a3c"
    outline-strong: "#7c7c80"
    on-surface: "#ffffff"
    on-surface-muted: "#aeaeb2"
    on-surface-subtle: "#aeaeb2"
    primary: "#1e6ef4"
    primary-hover: "#1a62db"  # 推导
    on-primary: "#ffffff"
    link: "#5cb8ff"
    primary-container: "#0b2a52"  # 推导
    on-primary-container: "#9ed3ff"  # 推导
    success: "#30d158"
    success-container: "#0d3a1a"  # 推导
    on-success-container: "#7be495"  # 推导
    warning: "#ff9230"
    warning-container: "#432408"  # 推导
    on-warning-container: "#ffbd80"  # 推导
    error: "#ff6165"
    error-container: "#4a1214"  # 推导
    on-error-container: "#ffb3b5"  # 推导
    info: "#5cb8ff"
    info-container: "#0b2a52"  # 推导
    on-info-container: "#9ed3ff"  # 推导
    focus: "#5cb8ff"
typography:
  display:
    fontFamily: "SF Pro"
    fontSize: 34px
    fontWeight: 700
    lineHeight: 41px
  headline:
    fontFamily: "SF Pro"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
  title:
    fontFamily: "SF Pro"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
  subtitle:
    fontFamily: "SF Pro"
    fontSize: 17px
    fontWeight: 600
    lineHeight: 22px
  body:
    fontFamily: "SF Pro"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 22px
  label:
    fontFamily: "SF Pro"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
  reading:  # 推导
    fontFamily: "SF Pro"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 30px
  caption:
    fontFamily: "SF Pro"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
  code:  # 推导
    fontFamily: "SF Mono"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 20px
rounded:  # 推导
  none: 0px
  xs: 6px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
  control: "{rounded.full}"
  field: "{rounded.md}"
  card: "{rounded.lg}"
  overlay: "{rounded.xl}"
  chip: "{rounded.full}"
spacing:  # 推导
  "2": 2px
  "4": 4px
  "6": 6px
  "8": 8px
  "12": 12px
  "16": 16px
  "20": 20px
  "24": 24px
  "32": 32px
  "40": 40px
  "48": 48px
  "64": 64px
  "80": 80px
  inset: "{spacing.16}"
  stack: "{spacing.16}"
  section: "{spacing.32}"
  inline: "{spacing.8}"
  # HIG 只定义 compact / regular 尺寸类，不给网页断点；这里全部为推导
  sm:  # compact
    from: 0px
    margin: 16px
    gutter: 12px
    columns: 4
  md:  # regular
    from: 744px
    margin: 24px
    gutter: 16px
    columns: 8
  lg:  # regular
    from: 1024px
    margin: 32px
    gutter: 20px
    columns: 12
  xl:  # regular
    from: 1280px
    margin: 40px
    gutter: 24px
    columns: 12
motion:
  state-change:  # 推导
    duration: 150ms
    timingFunction: "cubic-bezier(0.25, 0.1, 0.25, 1)"
  surface-enter:  # 推导
    duration: 350ms
    timingFunction: "cubic-bezier(0.32, 0.72, 0, 1)"
  surface-exit:  # 推导
    duration: 250ms
    timingFunction: "cubic-bezier(0.32, 0, 0.67, 0)"
components:
  button-primary:
    backgroundColor: "{colors.light.primary}"
    textColor: "{colors.light.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    height: 36px  # 推导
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
    height: 28px
  control-md:
    height: 36px  # 推导
  control-lg:
    height: 44px
  row-sm:
    height: 36px  # 推导
  row-md:
    height: 44px
  row-lg:
    height: 60px  # 推导
  header:
    height: 52px  # 推导
  nav-side:
    width: 260px  # 推导
  nav-rail:
    width: 72px  # 推导
  icon:
    size: 20px  # 推导
  touch-target:
    size: 44px
elevation:  # 推导
  light:
    "0": "none"
    "1": "0 1px 2px rgba(0, 0, 0, 0.06)"
    "2": "0 8px 24px rgba(0, 0, 0, 0.12)"
    "3": "0 16px 48px rgba(0, 0, 0, 0.2)"
  dark:
    "0": "none"
    "1": "none"
    "2": "0 8px 24px rgba(0, 0, 0, 0.5)"
    "3": "0 16px 48px rgba(0, 0, 0, 0.6)"
---

# Material 3 mobile app for commuters to check train departures 设计规范

## Overview

- **产品**：Material 3 mobile app for commuters to check train departures
- **用户**：commuters
- **设计体系**：Apple Human Interface Guidelines。选它的理由：易读的文字层级与留白，适合内容浏览
- **气质**：清楚、克制，让内容说话。界面退后，层级靠字号、字重和留白。

front matter 里的 token 是唯一的数值来源，`design/tokens.css` 由它生成。正文说明怎么用。两者冲突时以 token 为准。

## 已解析简报 · 第 2 版

- 任务　check train departures
- 页面　移动端
- 风格　Build a Material 3 mobile app for commuters to check train departures
- 约束　Build a Material 3 mobile app for commuters to check train departures，Must work offline

## Colors

- 默认的系统蓝配白字只有 3.52:1，所以按钮和文字用 HIG 的高对比变体。原生 App 里不要抄这些色值，直接用系统动态颜色。
- 强调色只给可以操作的东西，不用同一个颜色表示两种含义。一屏里只给最重要的动作上底色。
- 分组列表：`background` 灰底，`surface` 白色分组，再内层用 `surface-alt`。
- 同时检查浅色、深色和增强对比三种外观。

## Typography

- 用系统字体，网页写 `-apple-system`，不嵌入 SF 字体文件。正文 17px，最小 11px。
- 层级按 34 / 28 / 22 / 17 递减，标题加粗，正文常规。文字放大到 200% 时布局仍要可用：左右并排的改成上下排。
- 中文多行文字用 `reading`，行高已放宽，每行不超过 45 字。`body` 只用于单行或两行以内的界面文字。中文不加字距，不用斜体，不用低于 400 的字重。

## Layout

- 最重要的放在靠上、靠前的位置。对齐让人好扫读，缩进表示从属。
- 分组先用留白，其次用容器形状，最后才用分隔线。内容多时逐层展开，不一次全摆出来。
- 按可用空间（compact / regular）决定布局，不按设备型号。空间变大时功能不变，可以把标签栏换成侧栏，把收起的操作露出来。
- 内容不进安全区以外：`padding: env(safe-area-inset-*)`。
- 有边框的控件四周留约 12px，没有边框的留约 24px。
- 网页断点是推导值，HIG 没有规定。

## Elevation & Depth

- 控件和导航是一层，内容是另一层。半透明材质（`backdrop-filter`）只用在导航栏、标签栏、侧栏，不用在内容卡片上。
- 内容层靠底色分层，阴影很轻，深色模式下静止元素不加阴影。
- 透明材质下的内容偏亮时，加 35% 的深色遮罩保证文字清楚。

## Shapes

- 按钮用胶囊形，分组卡片 16px，弹出层 24px。
- 嵌套圆角同心：内圆角 = 外圆角 − 间距。这些数值是推导值。

## Motion & Micro-interaction

- 动效说明从哪里来、到哪里去。状态变化 150ms，面板进入 350ms，离开 250ms。
- 系统开启「减弱动态效果」时，位移和缩放换成淡入淡出。

## Voice & Content Strategy

- 按钮写动作和结果，例如「保存更改」「导出报表」，不写「确定」「提交」。同一个动作在按钮、弹窗、提示里用同一个词。
- 报错说清出了什么问题、下一步怎么做。空状态说明这里会出现什么，并给出第一步操作。
- 数字带单位，用等宽数字（`tabular-nums`），表格里右对齐。时间写到用户需要的精度，超过一天写日期。
- 标题直接说内容，不加装饰性的小标签，不用全大写。

## Components

- **按钮**：点按区域至少 44×44px。突出样式一屏一到两个；同组按钮同样大小，用样式而不是大小区分主次。删除类操作用红色，但不能设为默认按钮。
- **列表**：行高 44px 起，左侧图标或标题对齐，右侧放值或箭头，分隔线从文字左缘开始。
- **导航**：compact 用底部标签栏，regular 用侧栏。
- **弹窗**：能就地完成的不弹窗。

## Do's and Don'ts

- 做：删掉不帮助用户完成当前任务的元素，再看一遍还能不能更少。
- 做：给控件按下状态。
- 不做：到处用玻璃效果。它只属于浮在内容上方的控件。
- 不做：窗口底部放关键操作或信息（macOS）。
