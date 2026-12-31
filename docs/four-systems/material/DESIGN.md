---
version: alpha
name: "Skylark flights, material"
description: "Flight search results for people booking a trip"
lang: en
# Design system: Google Material Design 3. Values marked "derived" are not given by the official source. The rest come from the official documentation or token packages.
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
    primary-hover: "#735eab"  # derived
    on-primary: "#ffffff"
    link: "#6750a4"
    primary-container: "#eaddff"
    on-primary-container: "#4f378b"
    success: "#006d43"  # derived
    success-container: "#92f7bc"  # derived
    on-success-container: "#005231"  # derived
    warning: "#974806"  # derived
    warning-container: "#ffdbc8"  # derived
    on-warning-container: "#743400"  # derived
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
    primary-hover: "#c4aff4"  # derived
    on-primary: "#381e72"
    link: "#d0bcff"
    primary-container: "#4f378b"
    on-primary-container: "#eaddff"
    success: "#76daa1"  # derived
    success-container: "#005231"  # derived
    on-success-container: "#92f7bc"  # derived
    warning: "#ffb68a"  # derived
    warning-container: "#743400"  # derived
    on-warning-container: "#ffdbc8"  # derived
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
  reading:  # derived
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
  code:  # derived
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
  # Breakpoints, margins and the 24px pane spacer are official. Column counts are derived (the official guide only says they grow with the breakpoint)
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
    height: 44px  # derived
  row-md:
    height: 52px
  row-lg:
    height: 60px  # derived
  header:
    height: 64px
  nav-side:
    width: 280px  # derived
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

# Skylark flights, material design guidelines

## Overview

- **Product**: Flight search results for people booking a trip
- **Users**: Travelers comparing fares on a phone or a computer
- **Design system**: Google Material Design 3. Chosen because: The general public books on phones as often as on computers, with many taps along the way
- **Character**: Friendly, with layers of color, and the same habits of use from phone to large screen.

The tokens in the front matter are the only source of values, and `design/tokens.css` is generated from them. The text below explains how to use them. Where the two disagree, the tokens win.

## Colors

- Tone shows height: `background` → `surface` → `surface-alt` → `surface-hover`. The higher the layer, the stronger the tone.
- Use colors in pairs. Put the matching `on-*` color on each fill and don't mix pairs.
- `primary` marks the most important action and selected states. `surface-selected` (secondary-container) marks the current navigation item and secondary emphasis.
- When the brand color changes, regenerate the whole set instead of editing one value. M3 defines no success or warning color, so these are derived with its custom color method.

## Typography

- Hierarchy comes from size, using only weights 400 and 500. Use `headline` for the page title, `title` for sections and `subtitle` for the main text of a list item.
- Use `reading` for text of three or more lines. It has looser leading. Keep lines under about 80 characters, or 45 for Chinese, Japanese and Korean. Use `body` only for interface text of one or two lines. Don't add letter spacing or italics to Chinese, Japanese or Korean text, or set it lighter than 400.

## Layout

- Work with five window widths, not device names: under 600, then from 600, 840, 1200 and 1600px.
- Panes: one in the first two ranges, preferably two from 840, and at most three from 1600. A fixed pane is 360px wide, or 412px from 1200. Panes are 24px apart.
- Navigation: a bottom bar on small screens and a 96px rail from 840, expanded when there is room.
- At each breakpoint ask what to show, how to divide the screen, what to resize, what to move and which component to swap. A wider screen isn't the same layout made bigger.
- By default, hit areas are at least 48px. Users can opt in to higher density, at 4px per step. Never tighten dialogs or snackbars.

## Elevation & Depth

- Show height with tone first. Shadows are for elements that really float: `shadow-1` for cards, `shadow-2` for menus, `shadow-3` for dialogs and floating action buttons.

## Shapes

- Buttons are fully round, cards 12px, dialogs 28px, fields 4px and chips 8px. Corner size follows element size.

## Motion & Micro-interaction

- State changes take 150ms. Entering takes 400ms with emphasized deceleration, leaving 200ms with emphasized acceleration.
- Hover and press use a state layer: the content color over the fill at 8% and 10%.

## Voice & Content Strategy

- Name buttons after the action and its result, such as "Save changes" or "Export report", not "OK" or "Submit". Use the same word for the same action in buttons, dialogs and messages.
- An error says what went wrong and what to do next. An empty state says what will appear there and offers the first step.
- Give numbers a unit, set them in tabular figures (`tabular-nums`) and right-align them in tables. Show time as precisely as the user needs, and use dates for anything older than a day.
- Headings state the content directly. Use sentence case, with no decorative labels above them.

## Components

- **Buttons**: From most to least emphasis: filled, tonal, outlined, text. Use one filled button per screen. The default height is 40px with a 48px hit area.
- **Floating action button**: Only for the main creation action of the screen. If there isn't one, leave it out.
- **Lists**: 56px for one line, 72px for two, 88px for three. Align all leading icons or avatars.
- **Data tables**: 56px header, 52px rows.

## Do's and Don'ts

- Do put frequent actions within reach of the thumb.
- Do place related items close together and keep the rhythm of spacing steady.
- Don't put everything in cards. If a list is clear enough, use a list.
- Don't mix many corner sizes on one screen.
