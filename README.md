<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Leo1968/daVinci-ui/main/docs/banner-dark.png">
  <img src="docs/banner-light.png" width="100%" alt="daVinci: web pages built to the design guidelines of Apple, Google, Microsoft and IBM, checked to zero errors">
</picture>

<h1 align="center">daVinci UI</h1>

<p align="center">
  <a href="https://www.npmjs.com/package/davinci-ui-agent"><img src="https://img.shields.io/npm/v/davinci-ui-agent" alt="npm version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/npm/l/davinci-ui-agent" alt="MIT license"></a>
</p>

<p align="center">
  <b>English</b> |
  <a href="README.zh.md">简体中文</a> |
  <a href="README.ja.md">日本語</a> |
  <a href="README.fr.md">Français</a> |
  <a href="README.es.md">Español</a>
</p>

<p align="center"><b>Have your coding agent build UI that follows established design guidelines: it works from the ones Apple, Google, Microsoft and IBM publish, checks the result in a real browser, and keeps fixing until the check reports zero errors.</b></p>

<img src="docs/four-systems.png" width="100%" alt="The same flight booking page in four versions, on Apple Human Interface Guidelines, Google Material Design 3, Microsoft Fluent 2 and IBM Carbon. The flights and prices match, while the navigation, density, corners and selected states differ">

One made-up booking page, built four times with the guidelines in daVinci. Each version has zero errors in daVinci's check at three widths, in light and dark. The screenshots were taken on a Mac, so the Fluent page shows a system font in place of Segoe UI. [Open the pages or check them yourself](docs/four-systems/README.md).

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/Leo1968/daVinci-ui/main/docs/before-after.png">
  <img src="docs/check.gif" width="100%" alt="daVinci checks the same order page twice. Before: 26 out of 100 and 40 errors, with the navigation, cards and table running off the phone screen. After: 100 out of 100 and 0 errors, with every order readable">
</picture>

daVinci's own check on a sample page with common faults built in, then on the same page rebuilt on IBM Carbon. The output is real but shortened. The counts cover three widths in light and dark, and the red boxes are errors it found at phone width. [Run it yourself](docs/example/README.md).

## Check any page

```bash
npx davinci-ui-agent check your-site.com
```

It opens the page at desktop, tablet and phone widths and gives you a score out of 100, what to fix, and screenshots with the faults boxed in red. No `DESIGN.md`, no account and no AI model needed. By default, a font size, spacing or corner radius counts as a fault only if none of the four design systems uses it. Add `--system apple`, `material`, `fluent` or `carbon` to check against one of them.

`localhost:3000` and HTML files work too, and follow your project's `DESIGN.md` if it has one. The report and screenshots go to `davinci-check/`. The score covers what a script can measure, not whether the design is good. Run `npx davinci-ui-agent check --help` for all options. This command needs Node.js 20 or later, and Chrome, Edge or Playwright's Chromium.

## Install

**Claude Code**

```
/plugin install davinci-ui --marketplace Leo1968/daVinci-ui
```

**Codex, Muse Code, Antigravity, Kimi Code, Qwen Code**

```bash
npx davinci-ui-agent
```

Then ask for a page:

```
Have davinci build an order list page. Support staff look up hundreds of orders on it every day
```

For older versions, single projects, claude.ai or the skill alone, see [More ways to install](#more-ways-to-install).

## Check automatically in Claude Code

Off by default. To turn it on, run this in your project folder:

```bash
npx davinci-ui-agent auto on
```

When Claude Code changes a page, including through a Bash command, daVinci opens it before Claude finishes and sends any errors back to be fixed, up to three times per request. Errors that were left once aren't raised again. It checks HTML files that were edited, or that link an edited style or script. If a dev server builds your pages, name the address: `npx davinci-ui-agent auto on --url localhost:3000`.

Each check takes a few seconds, and fixing errors uses extra tokens. Turn it off with `npx davinci-ui-agent auto off`. After updating daVinci, run `auto on` again to use the new version.

## What it does

- **Picks a design system and writes it down.** Apple HIG, Material 3, Fluent 2 or IBM Carbon, whichever suits your product. The rules go into `DESIGN.md` in your project, so later pages follow them too. Motion follows the same rules: each system sets three durations, and daVinci carries guidance for entrances, scroll effects and reduced motion. For brand needs beyond the four systems, documented options cover brand fonts, the Flexoki ink palette and Fluent Emoji.
- **Checks the rendered page.** It opens the page at desktop, tablet and phone widths and looks for overflow, overlaps, misalignment, weak contrast, small touch targets, text that never appears, buttons that grow under the mouse, transitions that animate layout and similar faults. It also points out habits of generated pages, such as gradient text, without lowering the score.
- **Fixes and checks again.** It works until no errors remain. If it gets stuck, it stops and tells you what is left.

![A sample truck monitoring page at desktop, tablet and phone widths](docs/three-widths.png)

## More ways to install

**Claude Code**

On older versions, use two steps: `/plugin marketplace add Leo1968/daVinci-ui`, then `/plugin install davinci-ui@leo1968`.

**Codex, Muse Code, Antigravity, Kimi Code, Qwen Code**

You can also download it first: `git clone https://github.com/Leo1968/daVinci-ui`, then `node daVinci-ui/install.mjs`. The installer finds which of these tools you have and sets up each one. Use `--dry-run` to see which files it would write, `--project .` to install into one project only, and `--tool codex,muse` to choose tools.

The agent is named `davinci` in every tool. In Kimi Code, you can also start it with `kimi --agent davinci`.

**Skill only, through skills.sh**

```bash
npx skills add Leo1968/daVinci-ui
```

This works with any tool the `skills` command supports. It installs the design and checking skill, but not the davinci agent.

**DeepSeek, GLM and other models**

These are models rather than tools. Connect one to a tool above, such as Claude Code, following the model provider's instructions, then install daVinci in that tool.

**claude.ai**

On the Plugins page, choose "Add", then "Add marketplace", enter `Leo1968/daVinci-ui`, and add daVinci UI. Web chat loads only the skill, not the agent. Cowork and Claude Code load both.

## Use

```
Have davinci build an order list page. Support staff look up hundreds of orders on it every day
Have davinci check every page on http://localhost:3000. List the problems, don't change any code
Have davinci set up a design system for this project, brand color #0b6e4f
```

## Requirements

- Node.js 18 or later. Checking pages needs Node.js 20 or later.
- Playwright, for the screenshot checks. If it's missing, the script prints the command that installs it in your project.
- A model that accepts images, for the step where daVinci looks at the screenshots. With a text-only model, the automatic checks still run.
- Automatic checks work on web pages only. Native apps can use the design rules, but you need to supply the screenshots.

**Language:** daVinci replies in your language. Script messages and `DESIGN.md` come in English (the default) and Chinese (`--lang zh`). For other languages, the agent is told to translate the text of `DESIGN.md`.

## What it reads, writes and runs

- **On install:** copies the skill and agent files into the config folders of the tools you choose. It also removes its own agent files from version 1.3.0 and earlier, which were named `daVinci`. It changes no other files, and skips a tool that already has a different agent with the same name.
- **In use:** writes `DESIGN.md` and `design/` in your project, adds a marked block of rules to `AGENTS.md` and `CLAUDE.md`, and adds one line to `.gitignore`. It doesn't overwrite an existing `DESIGN.md`.
- **With the automatic check on:** adds hooks to `.claude/settings.local.json` in that project and keeps a copy of the check (about 14 MB) in `~/.claude/davinci-ui/`. In a Git project it also lists that settings file in `.git/info/exclude`, so it isn't committed by accident. `auto off` removes the hooks and that line, and the copy too when no other project uses it.
- **Runs:** opens the pages you name in a browser on your machine and takes screenshots, which the scripts save only on your machine.
- **Network:** the scripts collect no data and report to no server. They open only the pages you ask for.

## Uninstall

Run `npx davinci-ui-agent --uninstall`. In Claude Code, use `/plugin uninstall davinci-ui@leo1968`. If you turned the automatic check on, run `npx davinci-ui-agent auto off` in each of those projects first. The `DESIGN.md` and `design/` in your projects stay.

## Maintain

To report a problem or send a change, see [CONTRIBUTING.md](CONTRIBUTING.md).

- To change how the agent behaves, edit `templates/davinci.md` and run `node build.mjs`.
- To change design values, edit `skills/frontend-ui-design-system/assets/presets/`, then run `node skills/frontend-ui-design-system/scripts/selftest.mjs`.
- To release a new version, raise `version` in both `plugin.json` and `package.json`. Otherwise existing users won't get the update. Then run `npm publish`, because `npx davinci-ui-agent` installs the version on npm.

## License

MIT. See [NOTICE.md](NOTICE.md) for the sources and licenses of third-party values. This project is not affiliated with Apple, Google, Microsoft or IBM.
