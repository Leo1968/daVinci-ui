# daVinci UI

[English](README.md) | **简体中文** | [日本語](README.ja.md) | [Français](README.fr.md) | [Español](README.es.md)

daVinci 是一个会做界面、也会检查界面的 agent。它按产品从 Apple HIG、Material 3、Fluent 2、IBM Carbon 四套公开规范里选一套，写成项目里的 `DESIGN.md`，照着实现，再用真实浏览器渲染桌面、平板、手机三个宽度，找出溢出、重叠、错位、对比度不足等问题并修好。

![一个货车监测示例页在桌面、平板和手机宽度下的样子](docs/three-widths.png)

## 安装

**Claude Code**

```
/plugin install davinci-ui --marketplace Leo1968/daVinci-ui
```

较旧的版本分两步：`/plugin marketplace add Leo1968/daVinci-ui`，然后 `/plugin install davinci-ui@leo1968`。

**Codex、Muse Code、Antigravity、Kimi Code、Qwen Code**

```bash
npx github:Leo1968/daVinci-ui
```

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

- Node.js 18 或更新版本。
- 截图检查需要 Playwright。没有时脚本会给出安装命令，装在你的项目里。
- daVinci 要亲自看截图，这一步需要支持图片输入的模型。换成纯文本模型时，自动检查仍可运行。
- 自动检查只支持网页。原生 App 可以用它的规范，截图要自己提供。

**语言：** daVinci 用你的语言回复。脚本提示和 `DESIGN.md` 有英文（默认）和中文（`--lang zh`）两版；其他语言由 agent 翻译 `DESIGN.md` 的正文。

## 它会读写和运行什么

- **安装时**：把 Skill 和 agent 文件复制到所选工具的配置目录。1.3.0 及更早版本装的旧文件名为 `daVinci`，会自动清理。不改其他文件，遇到同名的 agent 会跳过。
- **使用时**：在你的项目里写 `DESIGN.md`、`design/`，在 `AGENTS.md` 和 `CLAUDE.md` 里加一段带标记的规则，在 `.gitignore` 里加一行。已有的 `DESIGN.md` 不会被覆盖。
- **运行**：用本机浏览器打开你指定的页面并截图，截图只存在本机。
- **网络**：不收集数据，不向任何服务器上报。只访问你让它打开的页面。

## 卸载

`npx github:Leo1968/daVinci-ui --uninstall`，Claude Code 用 `/plugin uninstall davinci-ui@leo1968`。项目里的 `DESIGN.md` 和 `design/` 会保留。

## 维护

- 改 agent 的行为：编辑 `templates/davinci.md`，运行 `node build.mjs`。
- 改规范数值：编辑 `skills/frontend-ui-design-system/assets/presets/`，再运行 `node skills/frontend-ui-design-system/scripts/selftest.mjs`。
- 发新版：`plugin.json` 和 `package.json` 的 `version` 都要加，否则已安装的用户收不到更新。

## 许可

MIT。第三方数值的来源和许可见 [NOTICE.md](NOTICE.md)。本项目与 Apple、Google、Microsoft、IBM 无关联。
