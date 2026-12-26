# daVinci UI

[English](README.md) | [简体中文](README.zh.md) | **日本語** | [Français](README.fr.md) | [Español](README.es.md)

daVinci は、画面の制作と検査の両方を行うエージェントです。Apple HIG、Material 3、Fluent 2、IBM Carbon という 4 つの公開デザインシステムから製品に合うものを 1 つ選び、プロジェクト内の `DESIGN.md` にまとめ、それに沿って実装します。その後、実際のブラウザーでデスクトップ、タブレット、スマートフォンの 3 つの幅に表示し、はみ出し、重なり、ずれ、コントラスト不足などを見つけて修正します。

![トラック監視のサンプルページを、デスクトップ、タブレット、スマートフォンの幅で表示した画面](docs/three-widths.png)

## インストール

**Claude Code**

```
/plugin install davinci-ui --marketplace Leo1968/daVinci-ui
```

古いバージョンでは 2 段階で行います。まず `/plugin marketplace add Leo1968/daVinci-ui`、次に `/plugin install davinci-ui@leo1968` を実行します。

**Codex、Muse Code、Antigravity、Kimi Code、Qwen Code**

```bash
npx github:Leo1968/daVinci-ui
```

先にダウンロードする場合は、`git clone https://github.com/Leo1968/daVinci-ui` のあとに `node daVinci-ui/install.mjs` を実行します。インストーラーは、お使いの環境にあるツールを探して順に設定します。書き込まれるファイルを事前に確認するには `--dry-run`、特定のプロジェクトだけに入れるには `--project .`、ツールを指定するには `--tool codex,muse` を付けます。

エージェント名は、どのツールでも `davinci` です。Kimi Code では `kimi --agent davinci` で直接起動することもできます。

**スキルだけを入れる（skills.sh）**

```bash
npx skills add Leo1968/daVinci-ui
```

`skills` コマンドが対応するすべてのツールで使えます。入るのはデザインと検査のスキルだけで、davinci エージェントは含まれません。

**DeepSeek、GLM などのモデル**

これらはツールではなくモデルです。モデル提供元の手順に従って、Claude Code など上記のツールに接続し、そのツールに daVinci をインストールしてください。

**claude.ai**

プラグインのページで「Add」から「Add marketplace」を選び、`Leo1968/daVinci-ui` を入力して daVinci UI を追加します。Web のチャットで読み込まれるのはスキルだけで、エージェントは読み込まれません。Cowork と Claude Code では両方が使えます。

## 使い方

```
davinci に注文一覧ページを作らせて。サポート担当が毎日数百件を検索します
davinci に http://localhost:3000 の全ページを検査させて。問題の一覧だけで、コードは変更しないで
davinci にこのプロジェクトのデザイン規約を作らせて。ブランドカラーは #0b6e4f
```

## 必要なもの

- Node.js 18 以降。
- スクリーンショットの検査には Playwright が必要です。見つからない場合は、プロジェクトに入れるためのコマンドをスクリプトが表示します。
- daVinci がスクリーンショットを目で確認する工程には、画像入力に対応したモデルが必要です。テキスト専用のモデルでも、自動検査は動作します。
- 自動検査の対象は Web ページだけです。ネイティブアプリでもデザイン規約は使えますが、スクリーンショットはご自身で用意してください。

**言語：** daVinci は利用者の言語で返答します。スクリプトのメッセージと `DESIGN.md` は、英語（既定）と中国語（`--lang zh`）に対応しています。それ以外の言語では、`DESIGN.md` の本文を翻訳するようエージェントに指示してあります。

## 読み書きするファイルと実行内容

- **インストール時：** 選んだツールの設定フォルダーに、スキルとエージェントのファイルをコピーします。1.3.0 以前にインストールした `daVinci` という名前の古いエージェントファイルは削除します。ほかのファイルは変更しません。同じ名前の別のエージェントがすでにあるツールは飛ばします。
- **使用時：** プロジェクトに `DESIGN.md` と `design/` を作成し、`AGENTS.md` と `CLAUDE.md` に目印付きの規則を、`.gitignore` に 1 行を追加します。既存の `DESIGN.md` は上書きしません。
- **実行：** 指定されたページを手元のブラウザーで開き、スクリーンショットを撮ります。スクリプトによる保存先は手元のマシンだけです。
- **ネットワーク：** スクリプトはデータを収集せず、どのサーバーにも報告しません。開くのは指定されたページだけです。

## アンインストール

`npx github:Leo1968/daVinci-ui --uninstall` を実行します。Claude Code では `/plugin uninstall davinci-ui@leo1968` を使います。プロジェクト内の `DESIGN.md` と `design/` は残ります。

## メンテナンス

- エージェントの動作を変えるには、`templates/davinci.md` を編集して `node build.mjs` を実行します。
- デザインの数値を変えるには、`skills/frontend-ui-design-system/assets/presets/` を編集し、`node skills/frontend-ui-design-system/scripts/selftest.mjs` を実行します。
- 新しいバージョンを出すときは、`plugin.json` と `package.json` の両方の `version` を上げます。上げないと、既存の利用者に更新が届きません。

## ライセンス

MIT。第三者の数値の出典とライセンスは [NOTICE.md](NOTICE.md) をご覧ください。このプロジェクトは Apple、Google、Microsoft、IBM とは関係ありません。
