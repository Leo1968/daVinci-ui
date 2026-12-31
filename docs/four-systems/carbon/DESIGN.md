---
version: alpha
name: "Skylark flights, carbon"
description: "Flight search results for people booking a trip"
lang: en
# Design system: IBM Carbon. Values marked "derived" are not given by the official source. The rest come from the official documentation or token packages.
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
    primary: "#0f62fe"
    primary-hover: "#0050e6"
    on-primary: "#ffffff"
    link: "#0f62fe"
    primary-container: "#d0e2ff"
    on-primary-container: "#0043ce"
    success: "#24a148"
    success-container: "#a7f0ba"
    on-success-container: "#0e6027"
    warning: "#f1c21b"
    warning-container: "#fddc69"  # derived
    on-warning-container: "#684e00"  # derived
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
    warning-container: "#684e00"  # derived
    on-warning-container: "#fddc69"  # derived
    error: "#fa4d56"
    error-container: "#a2191f"
    on-error-container: "#ffd7d9"
    info: "#4589ff"
    info-container: "#0043ce"
    on-info-container: "#d0e2ff"
    focus: "#ffffff"
typography:
  display:
    fontFamily: "IBM Plex Sans"
    fontSize: 32px
    fontWeight: 400
    lineHeight: 40px
  headline:
    fontFamily: "IBM Plex Sans"
    fontSize: 28px
    fontWeight: 400
    lineHeight: 36px
  title:
    fontFamily: "IBM Plex Sans"
    fontSize: 20px
    fontWeight: 400
    lineHeight: 28px
  subtitle:
    fontFamily: "IBM Plex Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
  body:
    fontFamily: "IBM Plex Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.16px
  label:
    fontFamily: "IBM Plex Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.16px
  reading:  # derived
    fontFamily: "IBM Plex Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 28px
  caption:
    fontFamily: "IBM Plex Sans"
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
  # margin = official outer margin + 16px column padding, the distance from text to the window edge. gutter is the 32px wide mode. Tile grids can use spacing.16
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
    size: 44px  # derived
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

# Skylark flights, carbon design guidelines

## Overview

- **Product**: Flight search results for people booking a trip
- **Users**: Travelers comparing fares on a phone or a computer
- **Design system**: IBM Carbon. Chosen because: Agents compare fares and times column by column, so the data needs a strict grid
- **Character**: Quiet, precise and led by data. Structure comes from alignment and layer color, not decoration.

The tokens in the front matter are the only source of values, and `design/tokens.css` is generated from them. The text below explains how to use them. Where the two disagree, the tokens win.

## Colors

- Light mode uses the Gray 10 theme: gray `background`, white `surface`, then `surface-alt` for the next layer in. Light layers alternate. Dark layers get one step lighter as they go deeper.
- Blue `primary` is for action only: primary buttons, links, selection and focus. Don't use it to decorate large areas.
- Status colors come in two sets. Use `success / warning / error / info` for icons and graphics. Put text on the matching `*-container` in its `on-*-container` color.
- Yellow `warning` reaches only 1.68:1 on white, so always pair it with an icon shape and text.
- Never show a status by color alone.

## Typography

- Most interface text is 14px. Hierarchy comes from weight (400 / 600) and position, with few large sizes. Use `headline` only for the page title, once per page.
- Column headers use `label` (600), rows use `body` (400) and supporting information uses `caption`.
- Use `reading` for text of three or more lines. It has looser leading. Keep lines under about 80 characters, or 45 for Chinese, Japanese and Korean. Use `body` only for interface text of one or two lines. Don't add letter spacing or italics to Chinese, Japanese or Korean text, or set it lighter than 400.

## Layout

- The 2x Grid has an 8px base unit, with 4 columns on small screens, 8 on medium and 16 on large. Space components only with the `spacing` scale.
- Keep related content close and separate content apart: 8–16px within a group, 32px or more between groups. Parts of a page can be dense, but leave the eye room to rest.
- Space tile grids by 16px. Closely related tiles can sit 1px apart as one block.
- Navigation: up to 5 items go in the header. With more, use a 256px side nav on large screens and a 48px icon rail on medium. On small screens, put it all behind a menu button in the header.
- On small screens, wide tables keep only 2–3 key columns and the rest moves to a detail view. Don't shrink the text to fit.

## Elevation & Depth

- Flat first. Layer color and a 1px `outline` show depth. Resting cards have no shadow.
- Only floating layers (menus, dialogs, tooltips) use `shadow-2`.

## Shapes

- Buttons, fields and tiles have square corners. Chips are fully round and dialogs use `overlay`. Don't add stray rounded corners to a square system.

## Motion & Micro-interaction

- Use the productive curves: 110ms for state changes, 240ms to open and 150ms to close. Move only to answer an action or signal a change of state.

## Voice & Content Strategy

- Name buttons after the action and its result, such as "Save changes" or "Export report", not "OK" or "Submit". Use the same word for the same action in buttons, dialogs and messages.
- An error says what went wrong and what to do next. An empty state says what will appear there and offers the first step.
- Give numbers a unit, set them in tabular figures (`tabular-nums`) and right-align them in tables. Show time as precisely as the user needs, and use dates for anything older than a day.
- Headings state the content directly. Use sentence case, with no decorative labels above them.

## Components

- **Buttons**: One primary button per page. The exception is a side panel with its own primary action. A secondary button appears only beside a primary one. For more than three actions, use text buttons or a menu. The primary button goes on the left in full pages and on the right in dialogs.
- **Sizes**: 40px by default in software, matched with 40px fields. Use 32px in toolbars. The main action of a form can be 48px.
- **Data tables**: Choose one row height, 32 / 40 / 48px, for the whole table. Cells have 16px side padding and headers use `surface-selected`. Pair a 48px toolbar with tall rows and a 32px one with short rows.
- **Tiles**: `surface` background, 16px padding, no shadow.

## Do's and Don'ts

- Do align to columns first, then adjust spacing. Give numbers, status and actions their own columns so people can scan down them.
- Do group with white space and layer color, and add lines only when those aren't enough.
- Don't fill a screen with metric cards of equal size. Give the most important number more room.
- Don't use gradients, glows, large colored cards or an icon on every card.
