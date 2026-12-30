# Motion

Motion carries meaning: a state just changed, or an element arrived from, and returns to, a place. Everything else stays still. `lint-tokens.mjs` rejects transitions on layout properties; whether a thing deserves to move at all is your judgment.

## When to move

The default is no motion. Only two reasons justify it:

- **A state changed.** Hover, press, toggle, a panel opening, loading turning into loaded. The motion confirms what just happened.
- **A direction matters.** Where an element came from and where it goes back to; a level advancing or receding. The motion ties the thing to its place.

A number that updates in place, a chart that redraws, a value that swaps: show the new state directly. Decorative animation (drifting backgrounds, elements that pulse for nothing) is never added.

## The tokens

| Token | Covers |
|---|---|
| `--ds-motion-state-change` | Hover, press, toggle, color and shadow changes |
| `--ds-motion-surface-enter` | Anything that appears: menus, modals, toasts, revealed content |
| `--ds-motion-surface-exit` | Anything that leaves |

The values differ per system; take them from `DESIGN.md` and never hand-write a duration or a `cubic-bezier`. Exit is faster than enter: what leaves is already known, what arrives needs time to be seen. When the project uses the system's official component library, use the library's motion and add none of your own on top.

## What may animate

Only `transform`, `opacity`, `filter` and `clip-path`. Anything else (`width`, `height`, `margin`, `padding`, `top`, `left`, and the rest of the layout set) makes the browser recompute layout on every frame, and the page stutters. `transition: all` hides this behind an innocent shorthand, so it is banned too. `lint-tokens.mjs` reports `transition: all`, any layout property in a one-line `transition` value, and layout declarations inside a `@keyframes` block.

| Instead of | Write |
|---|---|
| `transition: all .2s` | `transition: opacity var(--ds-motion-state-change)` |
| `transition: width .2s` | `transform: scaleX()`, or change the width without a transition |
| `@keyframes` moving `top` | `@keyframes` moving `transform: translateY()` |
| `transition: margin` or `padding` | Change the spacing in one step, or animate `transform` |

## Choreography

- Stagger list entrances 20–40 ms per item, and keep the whole stagger within 300 ms.
- Enter from the trigger: a menu grows from the button that opened it, a detail panel from the row that was clicked.
- The element the user clicked moves last, or not at all; the rest of the page reacts to it.
- Focus rings appear immediately, never animated.
- Hover nudges at most 2px and raises the shadow at most one step. Beyond that, hover reads as navigation.

## Scroll-driven effects

`animation-timeline: view()` and `scroll()` go inside `@supports (animation-timeline: view())`, with an IntersectionObserver fallback outside it. One rule outranks the effect: content never depends on the animation to be visible. With JavaScript off, in a browser without the feature, and under reduced motion, everything is already on the page. One scroll-driven pattern per page; more reads as noise. Under reduced motion all of them are off.

## Reduced motion

`base.css` already clamps durations to 1ms when the user prefers reduced motion. That handles the timing, not the design. Check what your animation does:

- An auto-playing carousel stops instead of flashing through frames.
- A large displacement becomes a fade: at 1ms a slide still teleports the element across the screen.
- Expansion is shown or hidden directly. Don't transition `height: 0 → auto`; `auto` can't be interpolated, so it jumps.

## Modern APIs as progressive enhancement

`@starting-style` with `transition-behavior: allow-discrete` animates the entrance of an element that is normally `display: none`. Without support the element simply appears, which is correct. For page changes in an SPA, use the View Transitions API behind a feature check on `document.startViewTransition`, and fall back to swapping the view instantly.

## What to use where

| Scene | Token | Pattern |
|---|---|---|
| Hover | state-change | Color or shadow; nudge at most 2px |
| Dropdown, menu | enter + exit | Scale or offset a few px from the trigger; exit faster |
| Modal | enter + exit | Overlay fades while the panel scales in |
| Toast | enter | Slides in from the edge it reports from |
| List entrance | enter | Fade and rise, staggered 20–40 ms |
| Tab, route change | exit, then enter | Old view out, new view in; View Transitions in an SPA |
| Scroll reveal | enter | Once, at entry, `transform` and `opacity` only, inside `@supports` |
| Skeleton | state-change | Appears only after ~400 ms of loading; past 2 s, a progress indicator instead |
