# Before and after: an order page

- `before.html` is a sample page with common faults built in: fixed columns, pale text, small buttons and a table too wide for a phone.
- `after.html` shows the same orders and the same figures, built on IBM Carbon with the values in `DESIGN.md`.

Run the check on both, in this folder. You need Node.js 20 or later, and Chrome, Edge or Playwright's Chromium.

```bash
cd docs/example
npx davinci-ui-agent check before.html   # 26/100: 40 errors, 65 warnings
npx davinci-ui-agent check after.html    # 100/100: 0 errors, 0 warnings
```

In this folder the check follows `DESIGN.md`. From another folder it compares the page with all four design systems, so the counts differ. Each run writes its report and screenshots to `davinci-check/`. These counts were taken on macOS without IBM Plex Sans installed. With other fonts, a few may differ.
