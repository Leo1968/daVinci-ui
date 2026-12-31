---
version: alpha
name: "Skylark flights, fluent"
description: "Flight search results for people booking a trip"
lang: en
# Design system: Microsoft Fluent 2. Values marked "derived" are not given by the official source. The rest come from the official documentation or token packages.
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
  reading:  # derived
    fontFamily: "Segoe UI"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 28px
  caption:
    fontFamily: "Segoe UI"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
  code:  # derived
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
  # Breakpoints are official. Fluent only asks for margins and gutters in multiples of 4, so these values are derived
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
    height: 52px  # derived
  header:
    height: 48px  # derived
  nav-side:
    width: 260px  # derived
  nav-rail:
    width: 48px  # derived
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

# Skylark flights, fluent design guidelines

## Overview

- **Product**: Flight search results for people booking a trip
- **Users**: Travelers comparing fares on a phone or a computer
- **Design system**: Microsoft Fluent 2. Chosen because: Travel desks book for colleagues all day in an office tool, so rows are compact and commands stay in reach
- **Character**: Familiar, light and efficient. It should feel like good office software, not a marketing page.

The tokens in the front matter are the only source of values, and `design/tokens.css` is generated from them. The text below explains how to use them. Where the two disagree, the tokens win.

## Colors

- Neutrals build the interface. The brand color adds emphasis and orientation only. Over large areas it weakens the hierarchy.
- The page uses `background`, content sits on `surface`, and secondary areas use `surface-alt`.
- Interaction states usually get darker step by step: rest, hover, selected. Focus keeps the fill and thickens the stroke.
- Put status text on the matching `*-container`, with an icon or a label.

## Typography

- Interface text is 14px, with weight 600 for emphasis. Titles start at 20px. The page title is 28px, once per page.
- Use `reading` for text of three or more lines. It has looser leading. Keep lines under about 80 characters, or 45 for Chinese, Japanese and Korean. Use `body` only for interface text of one or two lines. Don't add letter spacing or italics to Chinese, Japanese or Korean text, or set it lighter than 400.

## Layout

- The base unit is 4px. The values 2, 6 and 10 exist only to align icons with text.
- At a breakpoint, choose from five techniques: reposition, resize, reflow, show or hide, and re-architect (such as putting a list and its details side by side on a large screen).
- Put the command bar on top and align main content to the left of its column. Open details in a panel on the right without leaving the page.
- Navigation: a 260px side nav on large screens, a 48px icon rail on medium, and a menu at the top on small.

## Elevation & Depth

- Cards use `shadow-1`, menus and hover cards `shadow-2`, dialogs `shadow-3`. A card with an outline gets no shadow.
- Shadows are heavier in dark mode. The tokens list them separately.

## Shapes

- Buttons and fields have 4px corners, cards and dialogs 8px, and avatars are round. Elements under 32px use 2px.
- Don't round a side that touches the screen edge or joins another element.

## Motion & Micro-interaction

- State changes take 100ms, panels enter in 200ms and leave in 150ms. Slow down on entry, speed up on exit.

## Voice & Content Strategy

- Name buttons after the action and its result, such as "Save changes" or "Export report", not "OK" or "Submit". Use the same word for the same action in buttons, dialogs and messages.
- An error says what went wrong and what to do next. An empty state says what will appear there and offers the first step.
- Give numbers a unit, set them in tabular figures (`tabular-nums`) and right-align them in tables. Show time as precisely as the user needs, and use dates for anything older than a day.
- Headings state the content directly. Use sentence case, with no decorative labels above them.

## Components

- **Buttons**: 24 / 32 / 40px high, 32px by default. Each area has one primary button. The others are outlined or transparent. On touch screens, extend the hit area to 44px.
- **Fields**: Same height as buttons, with the label above and the error text below.
- **Tables**: Rows are 34 or 44px high. Row actions must appear on focus as well as on hover.
- **Command bar**: Show the 3–5 most used commands and put the rest under "More".

## Do's and Don'ts

- Do put status and the next step where the user is already looking, and use few dialogs.
- Do give controls in a row the same height and baseline.
- Don't combine a brand-colored header, side nav and buttons.
- Don't nest a card with a shadow inside another card.
