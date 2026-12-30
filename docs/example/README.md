# Before and after: an order page

- `before.html` is a sample page with common faults built in: fixed columns, pale text, small buttons and a table too wide for a phone.
- `after.html` shows the same orders and the same figures, built on IBM Carbon with the values in `DESIGN.md`.

Run the check on both. You need Node.js 18 or later and Playwright.

```bash
npm i --no-save playwright@1.66.1 && npx playwright install chromium
cd docs/example
node ../../skills/frontend-ui-design-system/scripts/audit.mjs before.html   # 40 errors, 64 warnings
node ../../skills/frontend-ui-design-system/scripts/audit.mjs after.html    # 0 errors, 0 warnings
```

Each run writes its screenshots and `report.md` to `design/review/` and replaces those from the previous run. These counts were taken on macOS without IBM Plex Sans installed. With other fonts, a few may differ.
