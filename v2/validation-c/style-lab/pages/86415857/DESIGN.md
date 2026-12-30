---
version: alpha
name: "工业目录"
description: "独立检测实验样本"
lang: zh
# 设计体系：IBM Carbon。标注「推导」的值官方没有给出，其余取自官方文档或官方 token 包。
colors:
  light:
    background: "#f4f4f4"
    surface: "#ffffff"
    surface-alt: "#f4f4f4"
    surface-hover: "#e8e8e8"
    surface-selected: "#e0e0e0"
    outline: "#e0e0e0"
    outline-strong: "#8d8d8d"
    on-surface: "#161616"
    on-surface-muted: "#525252"
    on-surface-subtle: "#6f6f6f"
    primary: "#842d08"
    primary-hover: "#0050e6"
    on-primary: "#ffffff"
    link: "#0f62fe"
    primary-container: "#d0e2ff"
    on-primary-container: "#0043ce"
    success: "#24a148"
    success-container: "#a7f0ba"
    on-success-container: "#0e6027"
    warning: "#f1c21b"
    warning-container: "#fddc69"  # 推导
    on-warning-container: "#684e00"  # 推导
    error: "#da1e28"
    error-container: "#ffd7d9"
    on-error-container: "#a2191f"
    info: "#0043ce"
    info-container: "#d0e2ff"
    on-info-container: "#0043ce"
    focus: "#0f62fe"
  dark:
    background: "#161616"
    surface: "#262626"
    surface-alt: "#393939"
    surface-hover: "#333333"
    surface-selected: "#393939"
    outline: "#525252"
    outline-strong: "#6f6f6f"
    on-surface: "#f4f4f4"
    on-surface-muted: "#c6c6c6"
    on-surface-subtle: "#a8a8a8"
    primary: "#0f62fe"
    primary-hover: "#0050e6"
    on-primary: "#ffffff"
    link: "#78a9ff"
    primary-container: "#0043ce"
    on-primary-container: "#d0e2ff"
    success: "#42be65"
    success-container: "#0e6027"
    on-success-container: "#a7f0ba"
    warning: "#f1c21b"
    warning-container: "#684e00"  # 推导
    on-warning-container: "#fddc69"  # 推导
    error: "#fa4d56"
    error-container: "#a2191f"
    on-error-container: "#ffd7d9"
    info: "#4589ff"
    info-container: "#0043ce"
    on-info-container: "#d0e2ff"
    focus: "#ffffff"
typography:
  display:
    fontFamily: "Helvetica Neue"
    fontSize: 56px
    fontWeight: 400
    lineHeight: 64px
  headline:
    fontFamily: "Helvetica Neue"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 36px
  title:
    fontFamily: "Helvetica Neue"
    fontSize: 20px
    fontWeight: 400
    lineHeight: 28px
  subtitle:
    fontFamily: "Helvetica Neue"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
  body:
    fontFamily: "Helvetica Neue"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.16px
  label:
    fontFamily: "Helvetica Neue"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.16px
  reading:  # 推导
    fontFamily: "Helvetica Neue"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 28px
  caption:
    fontFamily: "Helvetica Neue"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.32px
  code:
    fontFamily: "IBM Plex Mono"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0.32px
rounded:
  none: 0px
  xs: 2px
  sm: 4px
  md: 8px
  lg: 16px
  xl: 24px
  full: 9999px
  control: "{rounded.none}"
  field: "{rounded.none}"
  card: "{rounded.none}"
  overlay: "{rounded.md}"
  chip: "{rounded.full}"
spacing:
  "2": 2px
  "4": 4px
  "8": 8px
  "12": 12px
  "16": 16px
  "24": 24px
  "32": 32px
  "40": 40px
  "48": 48px
  "64": 64px
  "80": 80px
  "96": 96px
  "160": 160px
  inset: "{spacing.16}"
  stack: "{spacing.16}"
  section: "{spacing.32}"
  inline: "{spacing.8}"
  # margin = 官方外边距 + 16px 列内边距，即文字到窗口边缘的距离；gutter 为 wide 模式 32px，磁贴网格可用 spacing.16
  sm:  # sm 320
    from: 0px
    margin: 16px
    gutter: 32px
    columns: 4
  md:  # md
    from: 672px
    margin: 32px
    gutter: 32px
    columns: 8
  lg:  # lg
    from: 1056px
    margin: 32px
    gutter: 32px
    columns: 16
  xl:  # xlg
    from: 1312px
    margin: 32px
    gutter: 32px
    columns: 16
  xxl:  # max
    from: 1584px
    margin: 40px
    gutter: 32px
    columns: 16
motion:
  state-change:
    duration: 110ms
    timingFunction: "cubic-bezier(0.2, 0, 0.38, 0.9)"
  surface-enter:
    duration: 240ms
    timingFunction: "cubic-bezier(0, 0, 0.38, 0.9)"
  surface-exit:
    duration: 150ms
    timingFunction: "cubic-bezier(0.2, 0, 1, 0.9)"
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
    height: 48px
  row-sm:
    height: 32px
  row-md:
    height: 40px
  row-lg:
    height: 48px
  header:
    height: 48px
  nav-side:
    width: 256px
  nav-rail:
    width: 48px
  icon:
    size: 16px
  touch-target:
    size: 44px  # 推导
elevation:
  light:
    "0": "none"
    "1": "none"
    "2": "0 2px 6px rgba(0, 0, 0, 0.3)"
    "3": "0 2px 6px rgba(0, 0, 0, 0.3)"
  dark:
    "0": "none"
    "1": "none"
    "2": "0 2px 6px rgba(0, 0, 0, 0.8)"
    "3": "0 2px 6px rgba(0, 0, 0, 0.8)"
---

# 客服订单列表 设计规范

## Overview

- **产品**：电商客服使用的订单列表页
- **用户**：电商客服，每天查几百单，长时间键盘鼠标操作
- **设计体系**：IBM Carbon。选它的理由：客服每天要查几百单，一屏要尽量多放订单行，靠密集表格和层色分区长时间扫读，全程键盘鼠标操作
- **气质**：安静、精确、以数据为主。结构靠对齐和层色，不靠装饰。

front matter 里的 token 是唯一的数值来源，`design/tokens.css` 由它生成。正文说明怎么用。两者冲突时以 token 为准。

## Colors

- 浅色用 Gray 10 主题：灰底 `background`，白色 `surface`；再往里一层回到 `surface-alt`。浅色层与层交替，深色每深入一层亮一级。
- `primary` 蓝只给动作：主按钮、链接、选中、焦点。不拿它装饰大块背景。
- 状态色有两组：`success / warning / error / info` 用于图标和图形；文字放在对应的 `*-container` 上，用 `on-*-container`。
- 警示黄 `warning` 在白底上只有 1.68:1，出现时必须同时有图标形状和文字。
- 任何状态都不能只靠颜色区分。

## Typography

- 界面以 14px 为主，层级靠字重（400 / 600）和位置，少用大字号。`headline` 只给页标题，一页一个。
- 列头用 `label`（600），行内用 `body`（400），辅助信息用 `caption`。
- 中文多行文字用 `reading`，行高已放宽，每行不超过 45 字。`body` 只用于单行或两行以内的界面文字。中文不加字距，不用斜体，不用低于 400 的字重。

## Layout

- 2x 栅格，基本单位 8px：小屏 4 列，中屏 8 列，大屏 16 列。组件间距只用 `spacing` 阶。
- 关系近的内容靠近，隔开的内容拉远：组内 8–16px，组与组 32px 以上。可以局部紧凑，但整页要留出歇眼的空白。
- 磁贴网格的间隔用 16px；密切相关的一组磁贴可以用 1px 间隔连成一片。
- 导航：5 项以内放顶栏；更多时大屏用 256px 侧栏，中屏收成 48px 图标栏。小屏都收进顶栏的菜单按钮。
- 宽表格在小屏只留 2–3 个关键列，其余进详情；不缩小字号来硬塞。

## Elevation & Depth

- 平面优先。层次靠背景层色和 1px `outline`，静止的卡片没有阴影。
- 只有浮层（菜单、弹窗、提示）用 `shadow-2`。

## Shapes

- 按钮、输入框、磁贴都是直角。标签用全圆角，弹窗用 `overlay`。不要给直角体系随手加圆角。

## Motion & Micro-interaction

- 用 productive 曲线：状态变化 110ms，展开 240ms，收起 150ms。只在回应操作或提示状态变化时动。

## Voice & Content Strategy

- 按钮写动作和结果，例如「保存更改」「导出报表」，不写「确定」「提交」。同一个动作在按钮、弹窗、提示里用同一个词。
- 报错说清出了什么问题、下一步怎么做。空状态说明这里会出现什么，并给出第一步操作。
- 数字带单位，用等宽数字（`tabular-nums`），表格里右对齐。时间写到用户需要的精度，超过一天写日期。
- 标题直接说内容，不加装饰性的小标签，不用全大写。

## Components

- **按钮**：一页一个主按钮，例外是带独立主操作的侧面板。次要按钮只和主按钮成对出现；三个以上动作改用文字按钮或菜单。整页布局主按钮在左，弹窗里主按钮在右。
- **尺寸**：软件界面默认 40px，和 40px 输入框配对；工具条里用 32px；表单主操作可用 48px。
- **数据表**：行高 32 / 40 / 48px 任选一档，整表一致；单元格左右内边距 16px；表头底色 `surface-selected`；工具条 48px 配大行高，32px 配小行高。
- **磁贴**：`surface` 底，16px 内边距，无阴影。

## 订单列表页的约定

- **状态标签**：颜色只给需要动手的状态。待付款 → `warning`，待发货 → `info`，售后中 → `error`；已发货、已完成是常态，用中性色 `surface-selected`；已取消用描边、字色 `on-surface-muted`。「加急」用高对比反白标签（`on-surface` 底、`surface` 字），不另占一种色相。
- **表格区**：行高随商品行数生长，最小 48px（上下 8px 内边距 + 两行 18px）。宽屏下表格区自身滚动（最高 `100vh - 288px`），表头吸顶，工具条、页签和分页始终在视野内。窄屏改为整页滚动，表格最小宽 1200px、横向滚动；本页没有详情页，所以不藏列，改为把状态列吸附在右侧（672px 起操作列也一起吸附），滚动时始终可见。
- **时间**：今天、昨天写「今天 14:32」，更早写「12-21 14:32」，跨年才带年份；完整时间放在 `title`。
- **主行一行放不下时用省略号**，并在 `title` 给全文：商品标题、备注都遵守这一条。订单号是主标识，不截断，列宽按 16 位订单号留足。
- **搜索**：关键词匹配订单号、客户姓名、完整手机号、运单号、商品标题和规格；手机号只在展示时脱敏。桌面宽度且用鼠标键盘时自动聚焦搜索框，`/` 聚焦，`Esc` 清空。

## Do's and Don'ts

- 做：先对齐到列，再调间距。数字、状态、操作各自成列，纵向可扫读。
- 做：用留白和层色分组，确实分不开时才加线。
- 不做：同一屏塞满同样大小的指标卡。最重要的那个数给更大的面积。
- 不做：渐变、发光、彩色大卡片、每张卡都带图标。
