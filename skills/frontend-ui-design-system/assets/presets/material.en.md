<!-- source: Design system: Google Material Design 3. Values marked "derived" are not given by the official source. The rest come from the official documentation or token packages. -->
<!-- grid: Breakpoints, margins and the 24px pane spacer are official. Column counts are derived (the official guide only says they grow with the breakpoint) -->

# {{name}} design guidelines

## Overview

- **Product**: {{product}}
- **Users**: {{users}}
- **Design system**: Google Material Design 3. Chosen because: {{reason}}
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
