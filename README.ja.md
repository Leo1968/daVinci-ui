<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/Leo1968/daVinci-ui/main/docs/banner-dark.png">
  <img src="docs/banner-light.png" width="100%" alt="daVinci：Apple、Google、Microsoft、IBM のデザインガイドラインに沿った Web ページを、エラーがゼロになるまで検査">
</picture>

<h1 align="center">daVinci UI</h1>

<p align="center">
  <a href="https://www.npmjs.com/package/davinci-ui-agent"><img src="https://img.shields.io/npm/v/davinci-ui-agent" alt="npm バージョン"></a>
  <a href="LICENSE"><img src="https://img.shields.io/npm/l/davinci-ui-agent" alt="MIT ライセンス"></a>
</p>

<p align="center">
  <a href="README.md">English</a> |
  <a href="README.zh.md">简体中文</a> |
  <b>日本語</b> |
  <a href="README.fr.md">Français</a> |
  <a href="README.es.md">Español</a>
</p>

<p align="center"><b>コーディングエージェントが、デザインガイドラインに沿った UI を作ります。Apple、Google、Microsoft、IBM の公開ガイドラインをもとに実装し、実際のブラウザーで検査して、検査のエラーがゼロになるまで直します。</b></p>

<img src="docs/four-systems.png" width="100%" alt="同じ航空券予約ページの 4 つのバージョン。Apple Human Interface Guidelines、Google Material Design 3、Microsoft Fluent 2、IBM Carbon に沿って作成。便と価格は同じで、ナビゲーション、密度、角丸、選択状態の見せ方が異なる">

架空の航空券予約ページを、daVinci に収録した 4 つのガイドラインでそれぞれ作りました。どのバージョンも、3 つの幅とライト、ダークの両テーマで、daVinci の検査のエラーはゼロです。スクリーンショットは Mac で撮影したため、Fluent 版は Segoe UI ではなくシステムフォントで表示されています。[ページを見る、自分で検査する](docs/four-systems/README.md)。

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/Leo1968/daVinci-ui/main/docs/before-after.png">
  <img src="docs/check.gif" width="100%" alt="同じ注文ページを daVinci で 2 回検査した様子。修正前は 26 点、エラー 40 件で、ナビゲーション、カード、表がスマートフォンの画面からはみ出している。修正後は 100 点、エラー 0 件で、すべての注文が読める">
</picture>

最初に検査しているのは、よくある不具合をわざと入れたサンプルページ、次は同じページを IBM Carbon で作り直したものです。表示は daVinci の実際の出力を一部省略したものです。件数は 3 つの幅とライト、ダークの両テーマが対象で、赤い枠はスマートフォン幅で見つかったエラーです。[自分で試す](docs/example/README.md)。

## どのページでもチェック

```bash
npx davinci-ui-agent check your-site.com
```

デスクトップ、タブレット、スマートフォンの幅でページを開き、100 点満点のスコア、直し方、問題箇所を赤枠で示したスクリーンショットを出します。`DESIGN.md` もアカウントも AI モデルも不要です。既定では、文字サイズ、余白、角丸は、4 つのデザインシステムのどれも使っていない値だけを問題とします。`--system apple`、`material`、`fluent`、`carbon` を付けると、そのうち 1 つを基準にします。

`localhost:3000` や HTML ファイルも指定でき、プロジェクトに `DESIGN.md` があればそれに従います。レポートとスクリーンショットは `davinci-check/` に保存します。スコアはスクリプトで測れる範囲だけのもので、デザインの良し悪しは示しません。オプションの一覧は `npx davinci-ui-agent check --help` で確認できます。このコマンドには Node.js 20 以降と、Chrome、Edge、Playwright の Chromium のいずれかが必要です。

## インストール

**Claude Code**

```
/plugin install davinci-ui --marketplace Leo1968/daVinci-ui
```

**Codex、Muse Code、Antigravity、Kimi Code、Qwen Code**

```bash
npx davinci-ui-agent
```

あとはページを頼むだけです。

```
davinci に注文一覧ページを作らせて。サポート担当が毎日数百件を検索します
```

古いバージョン、特定のプロジェクトだけへの導入、claude.ai、スキルだけの導入については、[その他のインストール方法](#その他のインストール方法)をご覧ください。

## Claude Code で自動チェック

初期設定ではオフです。使うときは、プロジェクトのフォルダーで次を実行します。

```bash
npx davinci-ui-agent auto on
```

Claude Code が Bash コマンドを含む方法でページを変更すると、作業を終える前に daVinci がそのページを開いて検査し、エラーがあれば修正のために差し戻します。差し戻しは 1 回の依頼につき最大 3 回です。直さずに残したエラーを繰り返し指摘することはありません。対象は、編集した HTML ファイルと、編集したスタイルやスクリプトを読み込む HTML ファイルです。開発サーバーでページを表示する場合は、アドレスを指定します：`npx davinci-ui-agent auto on --url localhost:3000`。

検査には毎回数秒かかり、エラーの修正には追加のトークンを使います。オフにするには `npx davinci-ui-agent auto off` を実行します。daVinci を更新したあとは、もう一度 `auto on` を実行すると新しい版に切り替わります。

## できること

- **デザインシステムを選んで書き残します。** Apple HIG、Material 3、Fluent 2、IBM Carbon から製品に合うものを選び、プロジェクトの `DESIGN.md` にまとめます。以後のページも同じルールに従います。モーションも同じルールの対象です。各システムは 3 つの時間の長さを定め、daVinci には出現時の動き、スクロール連動の効果、動きの軽減に関するガイドもあります。ブランドのニーズがこの 4 つのシステムの範囲を超える場合は、ブランドフォント、Flexoki のインク調パレット、Fluent Emoji という文書化された選択肢があります。
- **表示されたページを検査します。** デスクトップ、タブレット、スマートフォンの幅でページを開き、はみ出し、重なり、ずれ、コントラスト不足、小さすぎるタップ領域、いつまでも表示されないテキスト、マウスを重ねると大きくなって周囲を動かすボタン、レイアウトをアニメーションさせるトランジションなどを探します。グラデーション文字など、生成されたページにありがちな表現も指摘しますが、減点はしません。
- **直して、もう一度検査します。** エラーがなくなるまで続けます。直しきれないときは作業を止め、残った問題を伝えます。

![トラック監視のサンプルページを、デスクトップ、タブレット、スマートフォンの幅で表示した画面](docs/three-widths.png)

## その他のインストール方法

**Claude Code**

古いバージョンでは 2 段階で行います。まず `/plugin marketplace add Leo1968/daVinci-ui`、次に `/plugin install davinci-ui@leo1968` を実行します。

**Codex、Muse Code、Antigravity、Kimi Code、Qwen Code**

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

- Node.js 18 以降。ページの検査には Node.js 20 以降が必要です。
- スクリーンショットの検査には Playwright が必要です。見つからない場合は、プロジェクトに入れるためのコマンドをスクリプトが表示します。
- daVinci がスクリーンショットを目で確認する工程には、画像入力に対応したモデルが必要です。テキスト専用のモデルでも、自動検査は動作します。
- 自動検査の対象は Web ページだけです。ネイティブアプリでもデザイン規約は使えますが、スクリーンショットはご自身で用意してください。

**言語：** daVinci は利用者の言語で返答します。スクリプトのメッセージと `DESIGN.md` は、英語（既定）と中国語（`--lang zh`）に対応しています。それ以外の言語では、`DESIGN.md` の本文を翻訳するようエージェントに指示してあります。

## 読み書きするファイルと実行内容

- **インストール時：** 選んだツールの設定フォルダーに、スキルとエージェントのファイルをコピーします。1.3.0 以前にインストールした `daVinci` という名前の古いエージェントファイルは削除します。ほかのファイルは変更しません。同じ名前の別のエージェントがすでにあるツールは飛ばします。
- **使用時：** プロジェクトに `DESIGN.md` と `design/` を作成し、`AGENTS.md` と `CLAUDE.md` に目印付きの規則を、`.gitignore` に 1 行を追加します。既存の `DESIGN.md` は上書きしません。
- **自動チェックをオンにしたとき：** そのプロジェクトの `.claude/settings.local.json` にフックを追加し、検査プログラムのコピー（約 14 MB）を `~/.claude/davinci-ui/` に置きます。Git のプロジェクトでは、誤ってコミットしないように、この設定ファイルを `.git/info/exclude` にも追加します。`auto off` でフックとその行を削除し、ほかに使っているプロジェクトがなければコピーも削除します。
- **実行：** 指定されたページを手元のブラウザーで開き、スクリーンショットを撮ります。スクリプトによる保存先は手元のマシンだけです。
- **ネットワーク：** スクリプトはデータを収集せず、どのサーバーにも報告しません。開くのは指定されたページだけです。

## アンインストール

`npx davinci-ui-agent --uninstall` を実行します。Claude Code では `/plugin uninstall davinci-ui@leo1968` を使います。自動チェックをオンにしている場合は、先に各プロジェクトで `npx davinci-ui-agent auto off` を実行してください。プロジェクト内の `DESIGN.md` と `design/` は残ります。

## メンテナンス

問題の報告や変更の提案については、[CONTRIBUTING.md](CONTRIBUTING.md)（英語）をご覧ください。

- エージェントの動作を変えるには、`templates/davinci.md` を編集して `node build.mjs` を実行します。
- デザインの数値を変えるには、`skills/frontend-ui-design-system/assets/presets/` を編集し、`node skills/frontend-ui-design-system/scripts/selftest.mjs` を実行します。
- 新しいバージョンを出すときは、`plugin.json` と `package.json` の両方の `version` を上げます。上げないと、既存の利用者に更新が届きません。そのあと `npm publish` を実行します。`npx davinci-ui-agent` でインストールされるのは npm 上のバージョンだからです。

## ライセンス

MIT。第三者の数値の出典とライセンスは [NOTICE.md](NOTICE.md) をご覧ください。このプロジェクトは Apple、Google、Microsoft、IBM とは関係ありません。
