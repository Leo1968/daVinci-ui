# One page, four design systems

The same flight booking page, built four times with the guidelines in daVinci. The flights, prices and wording match. The navigation, density, corners and selected states follow each system.

| Folder | Design system |
|---|---|
| `apple/` | Apple Human Interface Guidelines |
| `material/` | Google Material Design 3 |
| `fluent/` | Microsoft Fluent 2 |
| `carbon/` | IBM Carbon |

To see a page, clone the repository and open its `index.html`. You can change the day, the order, the number of travelers and the bag, and the total follows. The airlines and prices are made up, and the navigation and "Choose seats" lead nowhere.

Each folder has its own `DESIGN.md`, and the check follows it. You need Node.js 20 or later, and Chrome, Edge or Playwright's Chromium.

```bash
cd docs/four-systems/apple
npx davinci-ui-agent check index.html --themes light,dark
```

| Page | Score | Errors | Warnings |
|---|---:|---:|---:|
| `apple` | 100 | 0 | 0 |
| `material` | 100 | 0 | 0 |
| `fluent` | 100 | 0 | 0 |
| `carbon` | 100 | 0 | 0 |

Version 2.2.4 gives `material` and `fluent` 99, because it counts the bag switch, which uses the primary color, as a second primary button.

These results were taken on macOS. `material` and `carbon` load Roboto and IBM Plex Sans from Google Fonts. `fluent` shows a system font where Segoe UI isn't installed. With other fonts, the results may differ a little.

This project is not affiliated with Apple, Google, Microsoft or IBM.
