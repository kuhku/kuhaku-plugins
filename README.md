<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/kuhaku-plugins-hero-dark.png">
  <img src="docs/images/kuhaku-plugins-hero-light.png" alt="kuhaku-plugins: Small, quiet tools for Claude Code." width="100%">
</picture>

[English](README.md) &nbsp;·&nbsp; [日本語](README.ja.md)

[![License: MIT](https://img.shields.io/badge/license-MIT-222222?style=flat-square)](LICENSE)
[![Claude Code](https://img.shields.io/badge/Claude_Code-2.1.289+-555555?style=flat-square)](https://github.com/anthropics/claude-code)
[![Plugins](https://img.shields.io/badge/plugins-1-888888?style=flat-square)](#plugins)

</div>

---

*kuhaku* is Japanese for "blank space". The plugins here try to stay in the margins of your work:
they add a little context where you need it and otherwise keep out of the way.

<br>

## Plugins

| | Plugin | Kind | What it does |
|---|---|---|---|
| 01 | [**jev-judge**](#jev-judge) | mod + skill | Writes TypeSafe Jev's judgment onto Claude's `AskUserQuestion` dialog, and lets you ask Jev directly with `/jev-judge:jev` |

More plugins (skills, mods and other tools) will be added over time.

<br>

## Install

Inside Claude Code:

```text
/plugin marketplace add kuhku/kuhaku-plugins
/plugin install jev-judge@kuhaku-plugins
```

### Set up your API key

jev-judge needs a TypeSafe API key. Without one, it shows an error instead of Jev's judgment.

1. Create a key in the [TypeSafe console](https://console.typesafe.ai/keys).
2. Save it in Claude Code, in the terminal:

   ```text
   /plugin configure jev-judge@kuhaku-plugins
   ```

   Paste the key when asked. Claude Code keeps it in secure storage (such as the macOS Keychain), not in a
   settings file. You are also asked for it when you first enable the plugin.
3. If Claude Code is already running, run `/reload-plugins`.

To use an environment variable instead, set `TYPESAFE_API_KEY` in your shell profile (for example `~/.zshrc`)
and start Claude Code from that shell:

```sh
export TYPESAFE_API_KEY="<your key>"
```

If both are set, the saved key is used. The dialog and the `/jev-judge:jev` skill read the key the same way.

<br>

## jev-judge

> A second opinion, written in the margin of every question Claude asks you.

When Claude asks you something with `AskUserQuestion`, jev-judge asks [TypeSafe](https://typesafe.ai)'s
**Jev** model which option fits the conversation so far, and writes the answer onto the dialog itself.

jev-judge comes in two parts: a mod that writes on the dialog, and a skill you call when you want Jev's view
on something else.

### Mod: Jev's judgment on the `AskUserQuestion` dialog

A [mod](https://code.claude.com/docs/en/plugins/mods/overview) is a plugin that changes how Claude Code looks and behaves. It is not a command Claude calls:
once the plugin is enabled, it runs inside Claude Code every time Claude asks with `AskUserQuestion`.

<p align="center">
  <img src="docs/images/jev-judge-arrival.gif" alt="The dialog opens without a judgment, then Jev's probabilities and the summary line appear" width="100%"><br>
  <sub>The dialog opens at once. A moment later, each option gets Jev's probability and the line below sums it up.</sub>
</p>

<p align="center">
  <img src="docs/images/jev-judge-multi.png" alt="jev-judge on a multi-select question" width="100%"><br>
  <sub>Multi-select: probability of being worth selecting, per option.</sub>
</p>

- **Per option** — each description starts with Jev's probability; the top one is marked `推奨` (recommended).
  Questions with previews are drawn side by side without descriptions, so each preview starts with the same tag.
- **One line below the dialog** — a summary with Jev's confidence.
- **Multi-select** — a per-option probability of being worth selecting (`【Jev 選ぶ 65%】`).
- **Never in your way** — the dialog opens at once and the judgment arrives a few seconds later.
  Option labels are untouched, so your answer is exactly what you pick.

The labels on screen are in Japanese.

### Skill: `/jev-judge:jev`

Ask Jev about any decision in the conversation: "Jev に聞いて", "jev で判定して" or `/jev-judge:jev`.
Claude picks the decision and its options, writes the question in English (Choice, Noul or Score), sends it through
`mcp__jev-judge__ask`, a tool the mod registers, and reports the probabilities and confidence back in Japanese, keeping its own view
separate from Jev's.

<p align="center">
  <img src="docs/images/jev-judge-skill.png" alt="Asking Jev through the skill and getting the probabilities back in Japanese" width="100%"><br>
  <sub>Ask in plain words; the answer comes back with each option's probability and Jev's confidence.</sub>
</p>

### How it works

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/jev-judge-how-it-works-en-dark.png">
    <img src="docs/images/jev-judge-how-it-works-en-light.png" alt="AskUserQuestion, then a fork of the current session for the English translation and context summary, then the TypeSafe API (Jev), then the dialog is redrawn. The dialog opens at once and the judgment runs alongside." width="100%">
  </picture>
</p>

1. The mod asks a fork of the current session (`$.model.fork`: the same model, with the transcript
   served from the prompt cache) to translate the question and options into English and summarize the
   context needed to answer. Jev is asked in English, where it is strongest.
2. It sends that to the TypeSafe API as typed questions.
3. It redraws the dialog with the probabilities and shows the summary line.

### Requirements

| | |
|---|---|
| Claude Code | A build that runs [mods](https://code.claude.com/docs/en/plugins/mods/overview). Built and tested on **2.1.289**. |
| TypeSafe API key | Required. See [Set up your API key](#set-up-your-api-key). Without a key, or when a judgment fails, a toast and the line below the dialog say so, and the dialog is left as is. |
| Terminal | Supported. |

> [!NOTE]
> **The desktop app is not supported at the moment.** On 2.1.289 the desktop app has no form for `/plugin configure`, and a key saved from the terminal does not reach the plugin there, so every question ends with the "no API key" toast.

### Related: the TypeSafe skills

jev-judge calls the TypeSafe HTTP API directly. It does **not** need any other plugin at runtime.

It was designed with TypeSafe's own Claude Code plugin, which teaches Claude how to shape System One
questions (Choice / Noul / Score), state and confidence. Install it if you want Claude's help adapting
jev-judge's questions to your own judgments:

```text
/plugin marketplace add typesafe-ai/skills
/plugin install typesafe@typesafe-ai
```

### Privacy and cost

- **Sent to TypeSafe:** the question, its options and an English summary of the conversation.
- **Per question:** one extra call to your Claude model (mostly prompt-cache reads) and one TypeSafe call.

<br>

## Development

```text
claude plugin validate plugins/jev-judge
claude plugin test plugins/jev-judge
```

To try local changes, add your clone as a marketplace (`/plugin marketplace add <path>`) and install from it.
An installed plugin runs from a copy keyed by its version, so after a change bump `version` in both
`plugin.json` and `.claude-plugin/marketplace.json`, commit, then run `claude plugin update <plugin>@kuhaku-plugins`
and `/reload-plugins`.

The README images are built from `docs/images/src/artwork.html`. After editing it, run
`python3 docs/images/src/render.py` (needs a local Chrome or Chromium and Pillow).

<br>

## License

[MIT](LICENSE) &nbsp;·&nbsp; © 2026 kuhku
