# mk-toolkit

A **personal toolkit for agentic coding**: the skills I use daily with Claude Code, shared as-is. It is a
plugin marketplace with two kinds of plugin, released together on one version:

- **mkit**: Markdown skills that take work from edits to committed, reviewed and merged. They drive `git`,
  `gh` and review tools rather than replacing them, and read gate commands, commit scopes and reviewers from
  your repo. No config files.
- **Mods** for the Claude apps: themes, and a row above the prompt with usage and the next git step.

## Skills

| Skill | Does |
| --- | --- |
| `commit` | Stage intentionally; split into logical Conventional Commits. |
| `review` | Find bugs, smells, wrong docs and secrets with fresh subagents, plus CodeRabbit and Codex when installed; verify findings; apply safe fixes. |
| `create-pr` | Commit, push, open a GitHub PR, request reviewers. |
| `finish` | Commit, merge into base (the open PR, or locally), delete the branch and worktree. |
| `cleanup` | Delete branches and worktrees that are provably merged; ask about the rest. |
| `explain` | Re-explain the last answer or one session item in plain English. |
| `recap` | Branch status in plain English: done, changed, left, and waiting on you. |
| `shorten` | Rewrite text shorter (returns it) or a doc file (edits it in place). |

Each runs alone, in any order, and only when you ask: `/mkit:<skill>`. Claude itself can start only `commit`
and `create-pr`, on an explicit request. Change a default in the request: "squash it", "reviewers @a", "push
to upstream".

In the Claude desktop app, the **Commit** and **Create PR** buttons use these skills through a
[small hook](plugin/hooks/desktop-buttons.sh). It checks each message you send for the buttons' prompts, and
stores and sends nothing. A click counts as your go-ahead; the skills still stop on the base branch, a suspected
secret or a failed check.

## Writing rules

Where hooks run, a second [hook](plugin/hooks/writing-rules.sh) gives each session and subagent a short set of
[writing rules](plugin/hooks/writing-rules.md), derived from ASD-STE100 (Simplified Technical English): short
sentences, active voice, one term per concept, conditions before actions. They cover chat replies and everything
the agent writes, except commit subjects and UI text. Your request, your project's instructions, your output style
and a running skill win over them. Codex and Copilot CLI have [known gaps](docs/other-agents.md#known-gaps).

To opt out, say so in your `CLAUDE.md` or `AGENTS.md`. Subagents that don't load that file, such as Claude Code's Explore and Plan, still
get the rules; only disabling mkit or its hooks removes them everywhere.

## Install

Needs `git`, `bash` and, for PRs, `gh`. Optional tools, sandbox and permissions:
[Prerequisites](docs/prerequisites.md).

Claude Code:

```
/plugin marketplace add masterik/mk-toolkit
/plugin install mkit@masterik
```

Codex:

```bash
codex plugin marketplace add masterik/mk-toolkit
codex plugin add mkit@masterik
```

GitHub Copilot CLI:

```bash
copilot plugin marketplace add masterik/mk-toolkit
copilot plugin install mkit@masterik
```

Outside Claude Code, call a skill by name ("use mkit's commit skill"). See the
[known gaps](docs/other-agents.md#known-gaps) per agent.

## Themes

Claude Code marketplace only; the terminal draws no theme.

| Mod | Install |
| --- | --- |
| [Themes](mods/themes/README.md): Catppuccin and VS Code 2026, picked in the config menu or with `/themes` | `/plugin install themes@masterik` |

`themes` replaces the `catppuccin` and `vscode` mods: [uninstall them](mods/themes/README.md#install).

## Other mods

Claude Code marketplace only.

| Mod | Install |
| --- | --- |
| [Cockpit](mods/cockpit/README.md): usage, PR state and the next git step, above the prompt | `/plugin install cockpit@masterik` |

## Contributing

[Issues](https://github.com/masterik/mk-toolkit/issues) and PRs are welcome; direction follows my own workflow.
See [CONTRIBUTING.md](CONTRIBUTING.md). Licensed under [MIT](LICENSE).
