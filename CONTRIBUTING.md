# Contributing to daVinci UI

You can write issues and pull requests in English or Chinese.

## Report a problem

[Open an issue](https://github.com/Leo1968/daVinci-ui/issues/new/choose). The most useful reports are about the page check: something it flagged that is fine, or a visible fault it missed. Add a public URL or the smallest HTML that shows it.

For a larger change, such as a new rule, a new option or support for another tool, open an issue first so we can agree on the approach.

## Set up

You need Node.js 20 or later.

```bash
git clone https://github.com/Leo1968/daVinci-ui
cd daVinci-ui
npm install --no-package-lock
npx playwright-core install chromium
npm test
```

`npm test` runs the self-test in a real browser. It takes about a minute and ends with `All passed`.

To try your changes:

```bash
node install.mjs check example.com                       # score a page
node install.mjs --project ../some-project --dry-run     # see what the installer would write
```

## Where things are

| To change | Edit |
|---|---|
| What the agent does | `templates/davinci.md`, then run `node build.mjs` |
| The skill's instructions | `skills/frontend-ui-design-system/SKILL.md` and `references/` |
| Design values | `skills/frontend-ui-design-system/assets/presets/` |
| Rules that look at the rendered page | `skills/frontend-ui-design-system/scripts/lib/inspect.js` |
| Rules that read source code | `skills/frontend-ui-design-system/scripts/lint-tokens.mjs` |
| The score and report of `check` | `skills/frontend-ui-design-system/scripts/lib/check.mjs` |
| The automatic check in Claude Code | `skills/frontend-ui-design-system/scripts/auto.mjs` and `lib/auto.mjs` |
| The installer | `install.mjs` |

Don't edit `agents/davinci.md` by hand. `build.mjs` writes it, and CI fails if the two differ.

## Change a rule

False reports cost trust, so each rule needs a test in both directions:

- Something that must be reported goes in `scripts/selftest/broken.html`.
- Something similar that is fine goes in `scripts/selftest/good.html`, which must pass with all four design systems.
- If a case would affect other rules on those pages, write a separate page in `scripts/selftest.mjs`, as the slider cases do.

Before you fix a false report, add the test and see it fail. Then try the rule on a few real sites, because they contain layouts that the samples don't.

Script messages come in English and Chinese. Write both with `T('English', '中文')`.

## Design values and licenses

Take values from the official guidelines and note the source in `references/sources.md`. Mark a value that you worked out yourself with `# derived` in the preset. If you add material from another project, check its license, then add it to `licenses/` and `NOTICE.md`. Don't add logos, icon sets or product screenshots.

The skill's scripts use no packages except Playwright. Please keep it that way, or open an issue first.

## Pull requests

- Keep each pull request to one topic, and say what changes for users.
- Run `npm test`, and say what you tested by hand and on which system.
- If you change what a command does, update `README.md`. Update the translations too if you can, or say that they still need it.
- Leave the version number alone. The maintainer raises it for a release.

CI runs the self-test on Linux, macOS and Windows, and tests the package and the installer on Node.js 18.

By contributing, you agree that your work is released under the [MIT license](LICENSE).
