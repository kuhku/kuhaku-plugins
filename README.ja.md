<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/kuhaku-plugins-hero-dark.png">
  <img src="docs/images/kuhaku-plugins-hero-light.png" alt="kuhaku-plugins: Small, quiet tools for Claude Code." width="100%">
</picture>

**Claude Code のための、小さく静かな道具たち。**

[English](README.md) &nbsp;·&nbsp; [日本語](README.ja.md)

[![License: MIT](https://img.shields.io/badge/license-MIT-222222?style=flat-square)](LICENSE)
[![Claude Code](https://img.shields.io/badge/Claude_Code-2.1.289+-555555?style=flat-square)](https://github.com/anthropics/claude-code)
[![Plugins](https://img.shields.io/badge/plugins-1-888888?style=flat-square)](#プラグイン)

</div>

---

*空白（kuhaku）* の名のとおり、ここにあるプラグインは作業の余白に置くものです。
要るところに少しだけ手がかりを足し、それ以外のときは邪魔をしません。

<br>

## プラグイン

| | プラグイン | 種類 | できること |
|---|---|---|---|
| 01 | [**jev-judge**](#jev-judge) | mod + スキル | Claude の `AskUserQuestion` ダイアログに TypeSafe Jev の判定を書き添え、`/jev-judge:jev` で Jev に直接聞くこともできる |

スキル・mod などは、これから順に足していきます。

<br>

## インストール

Claude Code の中で次を実行します。

```text
/plugin marketplace add kuhku/kuhaku-plugins
/plugin install jev-judge@kuhaku-plugins
```

### API キーを設定する

jev-judge には TypeSafe の API キーが必要です。キーが無いと、Jev の判定の代わりにエラーが出ます。

1. [TypeSafe のコンソール](https://console.typesafe.ai/keys)でキーを発行します。
2. ターミナルの Claude Code で次を実行します。

   ```text
   /plugin configure jev-judge@kuhaku-plugins
   ```

   聞かれたらキーを貼り付けます。キーは設定ファイルではなく、macOS のキーチェーンなどの安全な保存先に置かれます。
   プラグインを初めて有効にするときにも同じ入力を求められます。
3. Claude Code をすでに起動しているなら、`/reload-plugins` を実行します。

環境変数で渡すこともできます。`~/.zshrc` などのシェルの設定ファイルで `TYPESAFE_API_KEY` を設定し、
そのシェルから Claude Code を起動します。

```sh
export TYPESAFE_API_KEY="<発行したキー>"
```

両方あるときは、保存したキーのほうを使います。ダイアログの判定と `/jev-judge:jev` スキルは、同じ順でキーを読みます。

<br>

## jev-judge

> Claude からの質問の余白に、もうひとつの意見を。

Claude が `AskUserQuestion` で質問してきたとき、ここまでの会話にどの選択肢が合うかを
[TypeSafe](https://typesafe.ai) の **Jev** に聞き、その答えをダイアログそのものに書き添えます。

jev-judge は 2 つの部分でできています。ダイアログに判定を書き添える mod と、ほかのことを Jev に聞きたいときに
自分で呼ぶスキルです。

### mod: `AskUserQuestion` のダイアログに判定を書き添える

[mod](https://code.claude.com/docs/en/plugins/mods/overview) は Claude Code の見た目や動きを変えるプラグインです。Claude が呼ぶコマンドではありません。
プラグインを有効にしておけば、Claude が `AskUserQuestion` で質問するたびに Claude Code の中で動きます。

<p align="center">
  <img src="docs/images/jev-judge-arrival.gif" alt="判定なしでダイアログが開き、そのあと Jev の確率とまとめの 1 行が付く" width="100%"><br>
  <sub>ダイアログはすぐに開き、少し遅れて選択肢ごとの確率と直下のまとめの 1 行が付きます</sub>
</p>

<p align="center">
  <img src="docs/images/jev-judge-multi.png" alt="複数選択の質問での jev-judge" width="100%"><br>
  <sub>複数選択: 選択肢ごとの「選ぶべき確率」</sub>
</p>

- **選択肢ごとに** — 説明の先頭に Jev の確率を付け、一番高いものに `推奨` の印を付けます。
  preview 付きの質問（説明が描かれない横並びの形）では、preview の先頭にも同じ印を付けます。
- **ダイアログの直下に 1 行** — 推奨と確信度をまとめて出します。
- **複数選択にも対応** — 選択肢ごとに「選ぶべき確率」を出します（`【Jev 選ぶ 65%】`）。
- **邪魔をしない** — ダイアログはすぐに開き、判定は数秒遅れて付きます。
  選択肢の label は変えないので、回答の値は選んだものそのままです。

### スキル: `/jev-judge:jev`

会話の中の決めごとを Jev に聞くスキルです。「Jev に聞いて」「jev で判定して」や `/jev-judge:jev` で使えます。
Claude が決めたいことと選択肢を拾い、英語の質問（Choice / Noul / Score）にして、mod が登録した tool `mcp__jev-judge__ask` で送り、
確率と確信度を日本語で報告します。Claude 自身の見立ては、Jev の結果と分けて書きます。

<p align="center">
  <img src="docs/images/jev-judge-skill.png" alt="スキルで Jev に聞き、確率を日本語で受け取る" width="100%"><br>
  <sub>ふだんの言葉で頼むと、選択肢ごとの確率と確信度が返ってきます</sub>
</p>

### 仕組み

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/jev-judge-how-it-works-ja-dark.png">
    <img src="docs/images/jev-judge-how-it-works-ja-light.png" alt="AskUserQuestion から、英訳と文脈の要約を作る今のセッションの fork、TypeSafe API（Jev）を経て、ダイアログを描き直す。ダイアログはすぐに開き、判定は並行して進む" width="100%">
  </picture>
</p>

1. mod が今のセッションを引き継いだ呼び出し（`$.model.fork`。同じモデルで、会話はプロンプトキャッシュから
   読まれる）に、質問と選択肢の英訳と、判断に要る文脈の英語要約を作らせます。Jev には、得意な英語で聞きます。
2. それを型付きの質問として TypeSafe API に送ります。
3. 確率を付けてダイアログを描き直し、直下に 1 行を出します。

### 必要なもの

| | |
|---|---|
| Claude Code | [mod](https://code.claude.com/docs/en/plugins/mods/overview) を動かせるもの。**2.1.289** で作成・確認しています。 |
| TypeSafe の API キー | 必要です。設定のしかたは [API キーを設定する](#api-キーを設定する) を見てください。キーが無いときや判定に失敗したときは、トーストとダイアログ直下の行で知らせ、ダイアログはそのまま表示します。 |
| ターミナル | 対応しています。 |

> [!NOTE]
> **現状では Desktop アプリでは動作しません。** 2.1.289 の Desktop アプリには `/plugin configure` の入力画面がなく、ターミナルで保存したキーもプラグインに届かないため、質問のたびに「API キーがありません」のトーストが出ます。

### 関連: TypeSafe のスキル

jev-judge は TypeSafe の HTTP API を直接呼びます。動かすのに、ほかのプラグインは**要りません**。

設計には、TypeSafe 公式の Claude Code プラグインを使いました。System One の質問（Choice / Noul / Score）・
state・confidence の組み立て方を Claude に教えるスキルです。jev-judge の質問を自分の判断軸に合わせて
作り変えたいときは、入れておくと Claude に手伝わせやすくなります。

```text
/plugin marketplace add typesafe-ai/skills
/plugin install typesafe@typesafe-ai
```

### 送られるデータと費用

- **TypeSafe に送るもの:** 質問・選択肢と、会話の英語要約。
- **1 問ごとに増える呼び出し:** Claude のモデルへの呼び出しが 1 回（大半はプロンプトキャッシュの読み出し）と、TypeSafe への呼び出しが 1 回。

<br>

## 開発

```text
claude plugin validate plugins/jev-judge
claude plugin test plugins/jev-judge
```

手元の変更を試すときは、clone したフォルダを marketplace として追加し、そこからインストールします（`/plugin marketplace add <path>`）。
インストールしたプラグインはバージョンごとの複製から動くので、変更したら `plugin.json` と `.claude-plugin/marketplace.json` の
`version` を両方上げてコミットし、`claude plugin update <plugin>@kuhaku-plugins` と `/reload-plugins` を実行します。

README の画像は `docs/images/src/artwork.html` から作っています。直したら `python3 docs/images/src/render.py` で書き出し直します。
手元の Chrome か Chromium と、Python の Pillow が要ります。

<br>

## ライセンス

[MIT](LICENSE) &nbsp;·&nbsp; © 2026 kuhku
