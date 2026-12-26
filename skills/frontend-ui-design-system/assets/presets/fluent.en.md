<!-- source: Design system: Microsoft Fluent 2. Values marked "derived" are not given by the official source. The rest come from the official documentation or token packages. -->
<!-- grid: Breakpoints are official. Fluent only asks for margins and gutters in multiples of 4, so these values are derived -->

# {{name}} design guidelines

## Overview

- **Product**: {{product}}
- **Users**: {{users}}
- **Design system**: Microsoft Fluent 2. Chosen because: {{reason}}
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
