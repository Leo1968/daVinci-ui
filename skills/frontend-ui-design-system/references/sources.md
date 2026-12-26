# Sources of values and official component libraries

Checked on 2026-12-26. Values marked "derived" in `DESIGN.md` (`推导` in the Chinese version) are not given by the official source, and you can adjust them to the product. Unmarked values come from the official sources below, so think before you change them.

## Sources

| System | Documentation | Values from |
|---|---|---|
| Apple | developer.apple.com/design/human-interface-guidelines (add `.md` to a URL for plain text): layout, typography, color, accessibility, buttons, materials | Specification tables in the documentation |
| Material 3 | m3.material.io/foundations/layout/breakpoints and grids-spacing | npm `@material/web` 2.5.0, `tokens/versions/latest` |
| Fluent 2 | fluent2.microsoft.design: layout, elevation, shapes, color | npm `@fluentui/tokens` 1.0.0-alpha.25, and the style source of `react-button` / `react-table` / `react-input` |
| Carbon | carbondesignsystem.com/elements and components | npm `@carbon/layout` 11.65, `themes` 11.88, `type` 11.73, `motion` |

## What is derived

- **Apple**: There are no official numbers for corner radii, shadows, motion durations, web breakpoints or grids. HIG defines only compact / regular. Text and button colors use the official increased-contrast variants, because white on the default system blue reaches only 3.52:1. Tints are derived from the same hues.
- **Material**: Column counts, and the success and warning colors. Breakpoints, margins and pane widths are official.
- **Fluent**: Margins and gutters at each breakpoint (officially they only need to be multiples of 4), and navigation widths. The documentation and the token package name corner radii differently: Large is 8px in the documentation, but in the package `borderRadiusLarge` is 6px and `XLarge` is 8px. This skill follows the package.
- **Carbon**: The 44px hit area, and the fill and text of warning chips. Carbon has no yellow tag, so these follow the pattern of its other tags, with a step 20 fill and step 70 text from `@carbon/colors`. `margin` is the official outer margin plus 16px of column padding.
- **All four**: The line height of `reading`. The systems set body line heights for Latin text, which looks cramped in several lines of Chinese, Japanese or Korean.

## Fonts

`tokens.css` contains font names only, not font files.

- **Carbon**: Install `@ibm/plex-sans`, and `@ibm/plex-sans-sc` for Chinese, and import them at the app's entry point. Without them the page falls back to system fonts. The layout still works, but it won't look like Carbon.
- **Material**: Install `@fontsource-variable/roboto` or host Roboto yourself.
- **Fluent and Apple**: Use the fonts that come with the operating system. Other systems fall back to a similar font. The licenses of Segoe UI and SF Pro don't cover web embedding, so don't bundle the font files.

## Official component libraries

Prefer the official library when the project can use it. States, keyboard use and accessibility are already taken care of.

| System | React | Other |
|---|---|---|
| Carbon | `@carbon/react` | `@carbon/web-components`, community versions for Vue, Angular and Svelte |
| Fluent | `@fluentui/react-components` | `@fluentui/web-components` |
| Material | No official React version. `@mui/material` is common (it looks closer to Material 2 by default and needs a theme) | `@material/web`, Jetpack Compose on Android |
| Apple | No web library | SwiftUI, UIKit, AppKit |

When you change the theme, point the library's theme variables to `--ds-color-*`. Don't keep two sets of colors.

## Update the values

When an official system changes, read the tokens in the new npm package and edit `assets/presets/<system>.yaml`, which holds the values for both languages. The text is in `<system>.en.md` and `<system>.zh.md`, so change both. Then run `scripts/selftest.mjs`. Existing projects keep their `DESIGN.md`, so merge changes by hand where needed.

`DESIGN.md` uses the open format from Google Labs. You can validate it with `npx @google/design.md@0.5.0 lint DESIGN.md`. It reports a number of orphaned-tokens, because CSS references the colors and components doesn't. You can ignore those.
