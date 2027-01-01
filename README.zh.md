<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Leo1968/daVinci-ui/main/docs/banner-dark.png">
  <img src="docs/banner-light.png" width="100%" alt="daVinci：按 Apple、Google、微软和 IBM 的设计规范做网页，检查到零错误">
</picture>

<h1 align="center">daVinci UI</h1>

<p align="center">
  <a href="https://www.npmjs.com/package/davinci-ui-agent"><img src="https://img.shields.io/npm/v/davinci-ui-agent" alt="npm 版本"></a>
  <a href="LICENSE"><img src="https://img.shields.io/npm/l/davinci-ui-agent" alt="MIT 许可证"></a>
</p>

<p align="center">
  <a href="README.md">English</a> |
  <b>简体中文</b> |
  <a href="README.ja.md">日本語</a> |
  <a href="README.fr.md">Français</a> |
  <a href="README.es.md">Español</a>
</p>

<p align="center"><b>让编程助手做出合规范的界面：依据 Apple、Google、微软和 IBM 的公开设计规范来写，在真实浏览器里检查，一直改到检查零报错。</b></p>

<img src="docs/four-systems.png" width="100%" alt="同一个订机票页面的四个版本，分别按 Apple Human Interface Guidelines、Google Material Design 3、Microsoft Fluent 2 和 IBM Carbon 制作。航班和价格相同，导航、排版密度、圆角和选中样式各不相同">

同一个虚构的订机票页面，按 daVinci 里的四套规范各做一版。每一版在三个宽度和明暗两种主题下，daVinci 都没有查出错误。截图在 Mac 上拍摄，所以微软版显示的是系统字体，不是 Segoe UI。[查看页面，或自己检查一遍](docs/four-systems/README.md)。

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/Leo1968/daVinci-ui/main/docs/before-after.png">
  <img src="docs/check.gif" width="100%" alt="daVinci 把同一个订单页检查了两次。修改前 26 分、40 个错误，导航、卡片和表格都超出手机屏幕；修改后 100 分、0 个错误，每个订单都能看清">
</picture>

先检查特意放入常见毛病的示例页，再检查按 IBM Carbon 重做的同一页。画面里是 daVinci 的真实输出，有删减。错误数覆盖三个宽度和明暗两种主题；红框是它在手机宽度下找到的错误。[自己跑一遍](docs/example/README.md)。

## 检查任意网页

```bash
npx davinci-ui-agent check your-site.com
```

它会在桌面、平板、手机三个宽度下打开网页，给出百分制分数、修复建议，以及用红框标出问题的截图。不需要 `DESIGN.md`、账号或 AI 模型。默认情况下，字号、间距和圆角只有在四套规范都不用时才算问题；加 `--system apple`、`material`、`fluent` 或 `carbon` 可以只按其中一套检查。

`localhost:3000` 和 HTML 文件也可以检查；项目里有 `DESIGN.md` 时会按它来。报告和截图写在 `davinci-check/`。分数只涵盖脚本能测量的部分，不代表设计好坏。全部选项见 `npx davinci-ui-agent check --help`。这个命令需要 Node.js 20 或更新版本，以及 Chrome、Edge 或 Playwright 的 Chromium。

## 安装

**Claude Code**

```
/plugin install davinci-ui --marketplace Leo1968/daVinci-ui
```

**Codex、Muse Code、Antigravity、Kimi Code、Qwen Code**

```bash
npx davinci-ui-agent
```

然后让它做一个页面：

```
让 davinci 做一个订单列表页，客服每天要在上面查几百单
```

旧版本、只装进某个项目、claude.ai 或只装 Skill，见[其他安装方式](#其他安装方式)。

## 在 Claude Code 里自动检查

默认关闭。想用的话，在项目目录里运行：

```bash
npx davinci-ui-agent auto on
```

之后 Claude Code 每次改了页面（包括通过 Bash 命令修改），daVinci 都会在它收尾前打开页面检查，有错误就交回去修，每次请求最多三轮。已经决定不改的错误不会反复提。检查的是改过的 HTML 文件，以及引用了被改样式或脚本的 HTML 文件。如果页面由开发服务器生成，请写上地址：`npx davinci-ui-agent auto on --url localhost:3000`。

每次检查要几秒钟，修错误会多用一些 token。关闭用 `npx davinci-ui-agent auto off`。更新 daVinci 后，再运行一次 `auto on` 才会用上新版本。

## 它会做什么

- **选一套规范并写下来。** 按产品从 Apple HIG、Material 3、Fluent 2、IBM Carbon 里选一套，写进项目的 `DESIGN.md`，以后的页面也照着做。动效遵循同样的规则：每套规范定三个时长，daVinci 对进场动画、滚动效果和减弱动态效果也提供指引。品牌需求超出这四套规范时，成文的选项涵盖品牌字体、Flexoki 墨色调色板和 Fluent Emoji。
- **检查渲染出来的页面。** 在桌面、平板、手机三个宽度下打开页面，找出溢出、重叠、错位、对比度不足、点按区域太小、文字一直不出现、按钮悬停时变大挤动周围内容、对布局属性做过渡动画等问题。渐变文字这类常见的“模板味”写法也会提示，但不扣分。
- **修完再查。** 一直修到没有错误。实在修不好就停下来，告诉你还剩什么。

![一个货车监测示例页在桌面、平板和手机宽度下的样子](docs/three-widths.png)

## 其他安装方式

**Claude Code**

较旧的版本分两步：`/plugin marketplace add Leo1968/daVinci-ui`，然后 `/plugin install davinci-ui@leo1968`。

**Codex、Muse Code、Antigravity、Kimi Code、Qwen Code**

也可以先下载再运行：`git clone https://github.com/Leo1968/daVinci-ui`，然后 `node daVinci-ui/install.mjs`。它会找出本机装了哪些工具并逐个安装。先看会写哪些文件用 `--dry-run`；只装进某个项目用 `--project .`；指定工具用 `--tool codex,muse`。

agent 在所有工具里都叫 `davinci`。在 Kimi Code 里还可以用 `kimi --agent davinci` 直接启动。

**只装 Skill（通过 skills.sh）**

```bash
npx skills add Leo1968/daVinci-ui
```

适用于 `skills` 命令支持的所有工具。它只安装负责设计和检查的 Skill，不包含 davinci agent。

**DeepSeek、GLM 和其他模型**

它们是模型，不是工具。按模型厂商的说明把模型接入上面的某个工具（例如 Claude Code），再在那个工具里安装 daVinci。

**claude.ai**

在插件页选「Add」里的「Add marketplace」，填 `Leo1968/daVinci-ui`，再添加 daVinci UI。网页聊天只加载其中的 Skill，不加载 agent；在 Cowork 和 Claude Code 里两者都有。

## 使用

```
让 davinci 做一个订单列表页，客服每天要在上面查几百单
让 davinci 检查 http://localhost:3000 的所有页面，只列问题不改代码
让 davinci 给这个项目定一套设计规范，品牌色 #0b6e4f
```

## 需要什么

- Node.js 18 或更新版本；检查网页需要 Node.js 20 或更新版本。
- 截图检查需要 Playwright。没有时脚本会给出安装命令，装在你的项目里。
- daVinci 要亲自看截图，这一步需要支持图片输入的模型。换成纯文本模型时，自动检查仍可运行。
- 自动检查只支持网页。原生 App 可以用它的规范，截图要自己提供。

**语言：** daVinci 用你的语言回复。脚本提示和 `DESIGN.md` 有英文（默认）和中文（`--lang zh`）两版；其他语言由 agent 翻译 `DESIGN.md` 的正文。

## 它会读写和运行什么

- **安装时**：把 Skill 和 agent 文件复制到所选工具的配置目录。1.3.0 及更早版本装的旧文件名为 `daVinci`，会自动清理。不改其他文件，遇到同名的 agent 会跳过。
- **使用时**：在你的项目里写 `DESIGN.md`、`design/`，在 `AGENTS.md` 和 `CLAUDE.md` 里加一段带标记的规则，在 `.gitignore` 里加一行。已有的 `DESIGN.md` 不会被覆盖。
- **开启自动检查后**：在该项目的 `.claude/settings.local.json` 里加上钩子，并在 `~/.claude/davinci-ui/` 放一份检查程序（约 14 MB）。如果是 Git 项目，还会把这个设置文件写进 `.git/info/exclude`，避免误提交。`auto off` 会删掉钩子和这行忽略规则；没有其他项目在用时，也会删掉这份程序。
- **运行**：用本机浏览器打开你指定的页面并截图，截图只存在本机。
- **网络**：不收集数据，不向任何服务器上报。只访问你让它打开的页面。

## 卸载

`npx davinci-ui-agent --uninstall`，Claude Code 用 `/plugin uninstall davinci-ui@leo1968`；如果开过自动检查，请先在那些项目里运行 `npx davinci-ui-agent auto off`。项目里的 `DESIGN.md` 和 `design/` 会保留。

## 维护

反馈问题或提交改动，见 [CONTRIBUTING.md](CONTRIBUTING.md)（英文，提 Issue 和 PR 可以用中文）。

- 改 agent 的行为：编辑 `templates/davinci.md`，运行 `node build.mjs`。
- 改规范数值：编辑 `skills/frontend-ui-design-system/assets/presets/`，再运行 `node skills/frontend-ui-design-system/scripts/selftest.mjs`。
- 发新版：`plugin.json` 和 `package.json` 的 `version` 都要加，否则已安装的用户收不到更新。然后运行 `npm publish`，因为 `npx davinci-ui-agent` 装的是 npm 上的版本。

## 许可

MIT。第三方数值的来源和许可见 [NOTICE.md](NOTICE.md)。本项目与 Apple、Google、Microsoft、IBM 无关联。
