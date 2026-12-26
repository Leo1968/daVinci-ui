# Choose a design system

Use one system per product. If you mix two, their spacing, corners and interaction habits work against each other.

## Hard conditions first

Go through these in order and stop at the first match:

1. `package.json` already has an official component library. Keep it: `@carbon/*` → carbon; `@fluentui/*` → fluent; `@material/web`, `@mui/material` or `vuetify` → material.
2. The product is native: iOS, iPadOS or macOS → apple; Android → material; Windows desktop, or an Office or Teams add-in → fluent.
3. The current UI is already clearly close to one system. Choose that one, because it needs the fewest changes.

If the product has both an iOS and an Android app, each follows its own platform. Share only the brand color, wording and information structure.

## Choose by task for web products

| What users do | Choose | Why |
|---|---|---|
| Compare and monitor a lot of data: operations consoles, data platforms, reference databases, compliance and audit | carbon | 16-column grid, five table row heights from 24 to 64px, areas separated by layer color instead of shadow |
| Office work: approvals, collaboration, internal tools, admin pages with more forms than charts | fluent | 14px body text and 32px controls are compact without crowding, and it works much like office software |
| Many actions by the general public on phones and computers: shopping, travel, learning, communities | material | Five breakpoints with clear changes of navigation and panes, and the largest touch targets |
| The content or product is the focus: showcase pages, reading, personal tools, mostly Apple users | apple | Hierarchy comes from size and white space, and controls step back |

If you're unsure, compare two things:

- **How many records fit on one screen**: 20 or more → carbon, 10–20 → fluent, fewer than 10 → material or apple.
- **Main input**: long sessions with keyboard and mouse → carbon or fluent; fingers → material or apple.

If the user names a system, use it. If it clearly doesn't suit the product, still do as they ask, then state the cost in one sentence.

## What the systems don't cover

They provide the skeleton: spacing, type scale, grid, controls and states. They don't provide brand personality. A brand site or campaign page can build on their spacing and type scale, but its fonts, images, colors and layout need a design of their own. Record the result in `DESIGN.md`.

## Record the decision

Pass the conclusion to `init.mjs --reason` as one sentence that names the deciding fact, such as "Dispatchers watch 40 trucks at once and need dense tables". Don't write something that fits any product, such as "professional and modern".
