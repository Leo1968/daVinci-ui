# 数值来源与官方组件库

核对日期：2026-12-26。`DESIGN.md` 里标「推导」（英文版为 derived）的值官方没有给出，可以按产品调整；没标的来自下列官方来源，改动前先想清楚。

## 来源

| 体系 | 文档 | 数值取自 |
|---|---|---|
| Apple | developer.apple.com/design/human-interface-guidelines（网址加 `.md` 可得纯文本）：layout、typography、color、accessibility、buttons、materials | 文档内的规格表 |
| Material 3 | m3.material.io/foundations/layout/breakpoints 与 grids-spacing | npm `@material/web` 2.5.0 的 `tokens/versions/latest` |
| Fluent 2 | fluent2.microsoft.design：layout、elevation、shapes、color | npm `@fluentui/tokens` 1.0.0-alpha.25，`react-button` / `react-table` / `react-input` 的样式源码 |
| Carbon | carbondesignsystem.com/elements 与 components | npm `@carbon/layout` 11.65、`themes` 11.88、`type` 11.73、`motion` |

## 哪些是推导的

- **Apple**：圆角、阴影、动效时长、网页断点和栅格都没有官方数字。HIG 只定义 compact / regular。文字和按钮色用官方的增强对比变体，因为默认系统蓝配白字只有 3.52:1；浅底色按同色相推导。
- **Material**：列数，以及成功色和警示色。官方给了断点、边距、窗格宽度。
- **Fluent**：各断点的边距和 gutter（官方只要求 4 的倍数）、导航宽度。文档页的圆角命名与 token 包不同（文档 Large 为 8px，包里 `borderRadiusLarge` 为 6px、`XLarge` 为 8px），这里按包。
- **Carbon**：点按区域 44px；警示标签的底色和文字（官方标签没有黄色款，按其他标签「浅底取 20 阶、深字取 70 阶」的规律从 `@carbon/colors` 取）。`margin` 是官方外边距加 16px 列内边距。
- **四套共有**：中文长文的 `reading` 行高。四套规范的正文行高都按西文设定，中文多行会显挤。

## 字体

`tokens.css` 只写字体名，不带字体文件。

- **Carbon**：安装 `@ibm/plex-sans`，中文用 `@ibm/plex-sans-sc`，在入口引入。没引入时退到系统字体，版面仍可用，但不是 Carbon 的样子。
- **Material**：安装 `@fontsource-variable/roboto` 或自托管 Roboto。
- **Fluent、Apple**：用系统自带字体，在其他系统上自动退到相近字体。Segoe UI 和 SF Pro 的授权不含网页嵌入，不要打包字体文件。

## 官方组件库

项目能用官方库时优先用，状态、键盘操作和无障碍都已做好。

| 体系 | React | 其他 |
|---|---|---|
| Carbon | `@carbon/react` | `@carbon/web-components`，Vue、Angular、Svelte 社区版 |
| Fluent | `@fluentui/react-components` | `@fluentui/web-components` |
| Material | 无官方 React 版，常用 `@mui/material`（默认外观偏 Material 2，需用主题改） | `@material/web`，Android 用 Jetpack Compose |
| Apple | 无网页库 | SwiftUI、UIKit、AppKit |

换主题时把库的主题变量指向 `--ds-color-*`，不要两套颜色并存。

## 更新数值

官方改版后：看 npm 包新版的 token，改 `assets/presets/<体系>.yaml`（数值，两种语言共用），说明文字在 `<体系>.en.md` 和 `<体系>.zh.md`，两份要一起改，运行 `scripts/selftest.mjs`。已有项目的 `DESIGN.md` 不会自动变，需要时手动合并。

`DESIGN.md` 采用 Google Labs 的开放格式，可用 `npx @google/design.md@0.5.0 lint DESIGN.md` 校验。它会提示一批 orphaned-tokens，那是因为颜色由 CSS 引用而不是由 components 引用，可忽略。
