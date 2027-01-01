---
name: frontend-ui-design-system
description: Builds front-end UI with four official design systems - Apple HIG, Material Design 3, Fluent 2 and IBM Carbon. Picks one for the project, writes DESIGN.md and design tokens, then renders the result, checks it at desktop, tablet and phone widths, and fixes it. Use for any work that creates, changes, restyles, refactors or reviews web pages, components, CSS, layouts, dashboards, admin pages, landing pages, forms, responsive behavior or design tokens, and whenever the user says, in any language, that a UI should look better, is misaligned, has odd spacing, lacks hierarchy or overflows, even if they don't mention design guidelines. Not for backend-only code, slide decks, or standalone images.
---

# Front-end design guidelines and visual checks

Each project has one `DESIGN.md`, and every value comes from it. After each UI change, render the page, let the scripts find the hard faults, then look at the screenshots yourself.

`<skill>` below means the folder that holds this file. The scripts need only Node 18+. Screenshots also need Playwright.

## 1. Read the guidelines first

Look for `DESIGN.md` in the project root.

**If it exists**, read all of it before you start. Do this for every task, because values and decisions may have changed. It is all you need, so don't read the material on the four systems again.

**If it doesn't**, set up the guidelines. This happens once.

1. Read `<skill>/references/choose-system.md` and choose a system that suits the product, its users and the tech stack. Look at `package.json` and the existing pages instead of guessing. If the user hasn't said and you can't find out, choose for the most likely case and give your reason.
2. Run:

```bash
node <skill>/scripts/init.mjs --system carbon \
  --product "Temperature monitoring for a refrigerated truck fleet" --users "Dispatchers on shift, watching the screen for hours" \
  --reason "Dense tables and alerts need a lot of information on one screen" --brand "#0b6e4f"
```

`--brand` is optional. `--lang` sets the language of `DESIGN.md`, the rules files and the script messages: `en` by default, or `zh` for a project in Chinese. The choice is saved in `DESIGN.md`, and the other scripts follow it.

The command creates `DESIGN.md`, `design/tokens.css` and `design/base.css`, plus a theme file if it finds Tailwind. It also writes the rules into `AGENTS.md` and `CLAUDE.md`, so every tool follows them from then on.

3. Read the new `DESIGN.md` and correct anything in the Overview that doesn't fit the product.

For a project that already has a UI, keep its current look. Choose the closest system and put the existing brand color and fonts into `DESIGN.md`. Don't restyle the whole product unless the user asks.

## 2. Think before you build

Settle these points in a few sentences before you write code. They don't need a document:

- What does the user come to this page to do? What should they see first? Make that the largest thing, or put it first.
- How is the page arranged on desktop, tablet and phone? Which columns and actions fold away on narrow screens?
- What belongs to this product alone? If an unrelated product could use the page unchanged, start from its own data, words or main task instead.
- How long is the real content? Lay out with text of realistic length in the product's language, the longest name, empty data and an error, not with placeholder text.

Avoid the marks of a template: a row of equal metric cards at the top, every block in the same rounded card with a shadow, small labels above headings, gradients and glows, an icon on every card. Let the layout follow from the content.

## 3. Build

- Use only `var(--ds-*)`: `font: var(--ds-text-<role>)` for text, `--ds-space-*` for spacing, `--ds-margin` for page margins, and `--ds-columns` with `--ds-gutter` for the grid. In Tailwind projects, use the generated theme classes, not arbitrary values such as `p-[13px]`. If `DESIGN.md` gives a text role its own font, pair the classes: `text-headline font-headline`.
- If the page should move — hover transitions, entrances, scroll effects — read `<skill>/references/motion.md` first.
- If the project already uses the system's official component library, use its components and don't rewrite them. Leave out the Controls part of `base.css`. The libraries are listed in `<skill>/references/sources.md`.
- Use only the breakpoints in `DESIGN.md` in media queries. Don't add a breakpoint where an adaptive grid or a container query would do.
- Write grid tracks as `minmax(0, 1fr)`, and give containers `min-height` instead of a fixed height. Most overflow comes from missing one of these.
- Every control needs hover, focus, pressed and disabled states. Data areas need loading, empty and error states.
- If you need a new value, change `DESIGN.md` first, then run `node <skill>/scripts/build-tokens.mjs`. Don't edit `tokens.css` by hand.

## 4. Render and check

Pass the path of a static file. For a framework project, start the dev server and pass URLs. List every page you changed.

```bash
node <skill>/scripts/lint-tokens.mjs src/                 # does the source bypass the tokens?
node <skill>/scripts/audit.mjs http://localhost:3000/ http://localhost:3000/orders
```

`audit.mjs` takes screenshots at widths of 1440, 834 and 390 in light and dark. It checks for overflow, clipping, overlap, misalignment, contrast, hit areas, page margins, type scale, heading hierarchy, white space, hidden table columns, navigation lost on narrow screens, focus styles, text that never appears, controls that grow under the mouse and runtime errors. It also checks for overflow on both sides of every breakpoint. Use `--storage state.json` for pages behind a sign-in and `--wait <selector>` for content that loads later.

Then **open the contact sheets and look**: `design/review/sheet-<page>-light.png` first, then the dark one. The scripts find only hard faults. They can't tell that the emphasis is wrong, the layout is dull or the grouping is awkward, so you have to see that yourself. `<skill>/references/visual-review.md` gives the order to look in and the fixes. Read it before your first check.

Warnings marked `template` are about habits of generated pages, such as gradient text or cards inside cards. No guideline forbids them, so decide for each one: remove it, or say in your report what it does for this product.

## 5. Fix until it passes

- Errors must reach zero. Judge each warning: fix it, or if it is intended, give the reason in your report.
- Fix causes, not single symptoms. The same problem in several places usually comes from one shared style.
- Run `audit.mjs` again after every round, because one fix often breaks something else.
- If an error is still there after two attempts, change the layout approach instead of adjusting numbers. If errors remain after five rounds, stop and tell the user what is left and why.
- Once there are no errors, get one review from fresh eyes for a new page or a redesign. If you can start a subagent, follow "A second reader" in `visual-review.md`. Otherwise go through its eight steps yourself. Do this once, not after every fix.
- Don't add `data-audit-ignore` or `--ignore` just to pass. They are only for embedded third-party content, and your report must mention them.

## 6. Report

In two or three sentences, say which system you chose and why (first time only), what you changed, and the result of the last check: errors, warnings, and the pages and widths covered. If you couldn't render, say that it hasn't been checked. Don't write that it passed.

## Other cases

- **Languages**: Report in the user's language. For a project in a language other than English or Chinese, create `DESIGN.md` with `--lang en`, then translate its text into the project's language. Keep the tokens in the front matter and the English section headings as they are.
- **Native apps** (SwiftUI, Compose, WinUI): `DESIGN.md` applies here too, but prefer system components and system colors. `audit.mjs` can render only web pages, so take simulator screenshots and review them with `visual-review.md`.
- **Review only**: Run step 4 and list the problems by severity with their locations. Don't change code. If there is no `DESIGN.md`, or the page belongs to someone else, run `node <skill>/scripts/audit.mjs check <URL>` instead. It needs no setup, and gives a score, fixes and marked screenshots in `davinci-check/`.
- **Install for other tools**: `node <skill>/scripts/init.mjs --install project` for this project, or `--install user` for all projects.
- **Automatic check in Claude Code**: Off by default. Only when the user asks for it, run `node <skill>/scripts/auto.mjs on` in the project, with `--url <local address>` if a dev server builds the pages. `auto.mjs off` turns it off.
- **If you doubt a script**: Run `node <skill>/scripts/selftest.mjs`.
