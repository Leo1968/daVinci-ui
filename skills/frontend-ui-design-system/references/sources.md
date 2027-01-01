# Sources of values and official component libraries

Checked on 2026-12-30. Values marked "derived" in `DESIGN.md` (`推导` in the Chinese version) are not given by the official source, and you can adjust them to the product. Unmarked values come from the official sources below, so think before you change them.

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

### Optional fonts

| Font | What it is for | License | Install |
|---|---|---|---|
| Mona Sans | GitHub's variable font, works for both body and headings | OFL-1.1 | `@fontsource-variable/mona-sans` |
| Maple Mono | Rounded monospace with ligatures, suits developer tools and code-dense screens | OFL-1.1 | `@fontsource/maple-mono` |
| Departure Mono | A pixel monospace; only for a deliberate retro or terminal look | MIT | `@fontsource/departure-mono` |

A brand font is a brand decision. Once you pick one, record it in the typography section of `DESIGN.md`. None of the three fonts ship with this skill; the licenses live in their own repositories. `tokens.css` already has built-in fallback stacks for the three names (`fontStack`), so writing the name as-is in `fontFamily` is enough. Each text role can have its own font, such as a serif for `headline`. Give a serif its own fallbacks, as in `fontFamily: "Fraunces, Georgia, serif"`, because other names fall back to a sans serif. The Fontsource package for Departure Mono labels its files OFL-1.1, while the upstream repository is MIT; if provenance matters for redistribution, check both before you ship.

## Icons and emoji

[Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (MIT) is the accepted source for 3D and flat emoji and illustration assets. Use a few, and only in empty states, onboarding pages and marketing blocks; controls in the interface keep the icons of the system in use. No files ship with the skill — fetch the SVG or PNG you need from the upstream repository.

## Official component libraries

Prefer the official library when the project can use it. States, keyboard use and accessibility are already taken care of.

| System | React | Other |
|---|---|---|
| Carbon | `@carbon/react` | `@carbon/web-components`, community versions for Vue, Angular and Svelte |
| Fluent | `@fluentui/react-components` | `@fluentui/web-components` |
| Material | No official React version. `@mui/material` is common (it looks closer to Material 2 by default and needs a theme) | `@material/web`, Jetpack Compose on Android |
| Apple | No web library | SwiftUI, UIKit, AppKit |

When you change the theme, point the library's theme variables to `--ds-color-*`. Don't keep two sets of colors.

## Alternative palette: Flexoki

[Flexoki](https://github.com/kepano/flexoki) (MIT) is a paper-and-ink neutral palette from outside the four systems. It suits text-first tools and terminal-adjacent products. Like the systems themselves (see `choose-system.md`), it provides a skeleton, not brand personality. To adopt it, replace the colors of both modes in the `DESIGN.md` front matter with the values below as one set and rerun `build-tokens.mjs`.

Base values:

| Value | Hex |
|---|---|
| paper | `#FFFCF0` |
| base-50 | `#F2F0E5` |
| base-100 | `#E6E4D9` |
| base-150 | `#DAD8CE` |
| base-200 | `#CECDC3` |
| base-300 | `#B7B5AC` |
| base-400 | `#9F9D96` |
| base-500 | `#878580` |
| base-600 | `#6F6E69` |
| base-700 | `#575653` |
| base-800 | `#403E3C` |
| base-850 | `#343331` |
| base-900 | `#282726` |
| base-950 | `#1C1B1A` |
| black | `#100F0F` |

Accents. Light themes take the darker step (-600) and dark themes the lighter step (-400):

| Hue | Darker step (-600) | Lighter step (-400) |
|---|---|---|
| red | `#AF3029` | `#D14D41` |
| orange | `#BC5215` | `#DA702C` |
| yellow | `#AD8301` | `#D0A215` |
| green | `#66800B` | `#879A39` |
| cyan | `#24837B` | `#3AA99F` |
| blue | `#205EA6` | `#4385BE` |
| purple | `#5E409D` | `#8B7EC8` |
| magenta | `#A02F6F` | `#CE5D97` |

The easiest way in: pass the accent you pick to `init.mjs --brand`, and its lightness is adjusted until contrast passes. Replace the neutrals by hand:

| Token | Light | Dark |
|---|---|---|
| background | paper | black |
| surface | base-50 | base-950 |
| surface-alt | base-50 | base-900 |
| surface-hover | base-100 | base-900 |
| surface-selected | base-150 | base-850 |
| outline | base-200 | base-800 |
| outline-strong | base-500 | base-500 |
| on-surface | black | paper |
| on-surface-muted | base-700 `#575653` `# derived` | base-300 |
| on-surface-subtle | `#63625D` (between base-600 and base-700) `# derived` | base-400 |

The two `# derived` values came out of verification: base-600 as `on-surface-muted` misses 4.5:1 against surface (4.47:1) and surface-selected (3.58:1), and base-500 as `on-surface-subtle` misses it against background (3.59:1) and surface (3.22:1). After any change, rerun `build-tokens.mjs` until the contrast report is empty.

For success, warning, error and info, take green, yellow or orange, red, and cyan or blue. Container colors come from the upstream extended palette (steps 50–950), or mix them toward a base step; mark every value you adjust yourself with `# derived`. One verified combination, written color / container / text on the container:

| Role | Light | Dark |
|---|---|---|
| success | green-600 / green-100 / green-800 | green-400 / green-900 / green-200 |
| warning | yellow-600 / yellow-100 / yellow-800 | yellow-400 / yellow-900 / yellow-200 |
| error | red-600 / red-100 / red-800 | red-400 / red-900 / red-200 |
| info | blue-600 / blue-100 / blue-800 | blue-400 / blue-900 / blue-200 |

Values from kepano/flexoki (MIT); the license text is in `licenses/` and NOTICE.

## Update the values

When an official system changes, read the tokens in the new npm package and edit `assets/presets/<system>.yaml`, which holds the values for both languages. The text is in `<system>.en.md` and `<system>.zh.md`, so change both. Then run `scripts/selftest.mjs`. Existing projects keep their `DESIGN.md`, so merge changes by hand where needed.

`DESIGN.md` uses the open format from Google Labs. You can validate it with `npx @google/design.md@0.5.0 lint DESIGN.md`. It reports a number of orphaned-tokens, because CSS references the colors and components doesn't. You can ignore those.
