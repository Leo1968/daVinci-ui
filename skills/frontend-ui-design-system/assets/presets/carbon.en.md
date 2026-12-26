<!-- source: Design system: IBM Carbon. Values marked "derived" are not given by the official source. The rest come from the official documentation or token packages. -->
<!-- grid: margin = official outer margin + 16px column padding, the distance from text to the window edge. gutter is the 32px wide mode. Tile grids can use spacing.16 -->

# {{name}} design guidelines

## Overview

- **Product**: {{product}}
- **Users**: {{users}}
- **Design system**: IBM Carbon. Chosen because: {{reason}}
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
