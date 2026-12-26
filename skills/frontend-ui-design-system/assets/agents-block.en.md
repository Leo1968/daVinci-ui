<!-- design-system:start -->
## UI rules

Before you create or change any page, component or style, read `DESIGN.md` in the project root, then use the `frontend-ui-design-system` skill.

- Take colors, font sizes, spacing, radii, shadows, control sizes and breakpoints only from the variables in `design/tokens.css`. Don't hard-code values. To change the design, edit `DESIGN.md` and run the skill's `scripts/build-tokens.mjs`.
- After every change, run the skill's `scripts/audit.mjs` and look at the desktop, tablet and phone screenshots. Fix any errors and run it again. The work is done only at zero errors.
- Report the result of the last check. If you didn't render the page, say that it hasn't been checked.
<!-- design-system:end -->
