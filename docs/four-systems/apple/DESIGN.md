---
version: alpha
name: "Skylark flights, apple"
description: "Flight search results for people booking a trip"
lang: en
# Design system: Apple Human Interface Guidelines. Values marked "derived" are not given by the official source. The rest come from the official documentation or token packages.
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
    on-surface-muted: "#636366"  # derived
    on-surface-subtle: "#6c6c70"
    primary: "#1e6ef4"
    primary-hover: "#1a62db"  # derived
    on-primary: "#ffffff"
    link: "#1760d8"  # derived
    primary-container: "#e3eeff"  # derived
    on-primary-container: "#1450b8"  # derived
    success: "#008932"
    success-container: "#e0f5e6"  # derived
    on-success-container: "#00662a"  # derived
    warning: "#c55300"
    warning-container: "#fff0e0"  # derived
    on-warning-container: "#9a4100"  # derived
    error: "#e9152d"
    error-container: "#ffe8ea"  # derived
    on-error-container: "#b30f22"  # derived
    info: "#1e6ef4"
    info-container: "#e3eeff"  # derived
    on-info-container: "#1450b8"  # derived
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
    primary-hover: "#1a62db"  # derived
    on-primary: "#ffffff"
    link: "#5cb8ff"
    primary-container: "#0b2a52"  # derived
    on-primary-container: "#9ed3ff"  # derived
    success: "#30d158"
    success-container: "#0d3a1a"  # derived
    on-success-container: "#7be495"  # derived
    warning: "#ff9230"
    warning-container: "#432408"  # derived
    on-warning-container: "#ffbd80"  # derived
    error: "#ff6165"
    error-container: "#4a1214"  # derived
    on-error-container: "#ffb3b5"  # derived
    info: "#5cb8ff"
    info-container: "#0b2a52"  # derived
    on-info-container: "#9ed3ff"  # derived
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
  reading:  # derived
    fontFamily: "SF Pro"
    fontSize: 17px
    fontWeight: 400
    lineHeight: 30px
  caption:
    fontFamily: "SF Pro"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
  code:  # derived
    fontFamily: "SF Mono"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 20px
rounded:  # derived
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
spacing:  # derived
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
  # HIG defines only the compact and regular size classes and gives no web breakpoints. Everything here is derived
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
  state-change:  # derived
    duration: 150ms
    timingFunction: "cubic-bezier(0.25, 0.1, 0.25, 1)"
  surface-enter:  # derived
    duration: 350ms
    timingFunction: "cubic-bezier(0.32, 0.72, 0, 1)"
  surface-exit:  # derived
    duration: 250ms
    timingFunction: "cubic-bezier(0.32, 0, 0.67, 0)"
components:
  button-primary:
    backgroundColor: "{colors.light.primary}"
    textColor: "{colors.light.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    height: 36px  # derived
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
    height: 36px  # derived
  control-lg:
    height: 44px
  row-sm:
    height: 36px  # derived
  row-md:
    height: 44px
  row-lg:
    height: 60px  # derived
  header:
    height: 52px  # derived
  nav-side:
    width: 260px  # derived
  nav-rail:
    width: 72px  # derived
  icon:
    size: 20px  # derived
  touch-target:
    size: 44px
elevation:  # derived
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

# Skylark flights, apple design guidelines

## Overview

- **Product**: Flight search results for people booking a trip
- **Users**: Travelers comparing fares on a phone or a computer
- **Design system**: Apple Human Interface Guidelines. Chosen because: Travelers compare a handful of flights, so the times and prices can lead and the controls step back
- **Character**: Clear and restrained, with content first. The interface steps back, and size, weight and white space carry the hierarchy.

The tokens in the front matter are the only source of values, and `design/tokens.css` is generated from them. The text below explains how to use them. Where the two disagree, the tokens win.

## Colors

- White text on the default system blue reaches only 3.52:1, so buttons and text use the HIG increased-contrast variants. In native apps, don't copy these values. Use the dynamic system colors.
- Use the accent color only for things people can act on, and never give one color two meanings. Fill only the most important action on a screen.
- Grouped lists: gray `background`, white `surface` groups, and `surface-alt` for the next layer in.
- Check light, dark and increased contrast.

## Typography

- Use the system font, written as `-apple-system` on the web. Don't embed SF font files. Body text is 17px, and nothing is below 11px.
- Sizes step down 34 / 28 / 22 / 17, with bold titles and regular body text. The layout must still work with text at 200%, so stack side-by-side items when they no longer fit.
- Use `reading` for text of three or more lines. It has looser leading. Keep lines under about 80 characters, or 45 for Chinese, Japanese and Korean. Use `body` only for interface text of one or two lines. Don't add letter spacing or italics to Chinese, Japanese or Korean text, or set it lighter than 400.

## Layout

- Put the most important content near the top and the leading edge. Alignment helps scanning, and indentation shows what belongs to what.
- Group with white space first, container shapes second and separators last. Reveal long content step by step instead of all at once.
- Base the layout on available space (compact / regular), not on the device model. Features stay the same in a larger space, but a tab bar can become a sidebar and hidden actions can appear.
- Keep content inside the safe area: `padding: env(safe-area-inset-*)`.
- Leave about 12px around controls with a border and about 24px around those without.
- The web breakpoints are derived. HIG doesn't define any.

## Elevation & Depth

- Controls and navigation form one layer, content another. Use translucent material (`backdrop-filter`) only on navigation bars, tab bars and sidebars, never on content cards.
- Content layers differ by background color, with very light shadows. In dark mode, resting elements have none.
- When bright content sits behind clear material, add a 35% dark dimming layer to keep text legible.

## Shapes

- Buttons are capsules, grouped cards have 16px corners and overlays 24px.
- Nested corners are concentric: inner radius = outer radius − spacing. These values are derived.

## Motion & Micro-interaction

- Motion shows where something comes from and where it goes. State changes take 150ms, panels enter in 350ms and leave in 250ms.
- When Reduce Motion is on, replace movement and scaling with fades.

## Voice & Content Strategy

- Name buttons after the action and its result, such as "Save changes" or "Export report", not "OK" or "Submit". Use the same word for the same action in buttons, dialogs and messages.
- An error says what went wrong and what to do next. An empty state says what will appear there and offers the first step.
- Give numbers a unit, set them in tabular figures (`tabular-nums`) and right-align them in tables. Show time as precisely as the user needs, and use dates for anything older than a day.
- Headings state the content directly. Use sentence case, with no decorative labels above them.

## Components

- **Buttons**: The hit area is at least 44×44px. Use one or two prominent buttons per screen. Buttons in a group share one size, and style, not size, marks the preferred one. Destructive actions are red but never the default button.
- **Lists**: Rows are at least 44px high. Align icons or titles on the left, put a value or chevron on the right, and start separators at the left edge of the text.
- **Navigation**: A bottom tab bar in compact width, a sidebar in regular.
- **Dialogs**: If something can be done in place, don't open a dialog.

## Do's and Don'ts

- Do remove anything that doesn't help with the current task, then check whether more can go.
- Do give every control a pressed state.
- Don't use glass effects everywhere. They belong only to controls that float above content.
- Don't put key actions or information at the bottom of a window (macOS).
