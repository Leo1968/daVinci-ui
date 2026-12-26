<!-- source: Design system: Apple Human Interface Guidelines. Values marked "derived" are not given by the official source. The rest come from the official documentation or token packages. -->
<!-- grid: HIG defines only the compact and regular size classes and gives no web breakpoints. Everything here is derived -->

# {{name}} design guidelines

## Overview

- **Product**: {{product}}
- **Users**: {{users}}
- **Design system**: Apple Human Interface Guidelines. Chosen because: {{reason}}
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
