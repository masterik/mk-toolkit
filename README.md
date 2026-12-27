# mkit

A **personal toolkit for agentic coding**: the skills I use daily with Claude Code.
Opinionated, built for one setup (Claude Code, macOS, git + GitHub), shared as-is.

A plugin marketplace: the **mkit** plugin (Markdown skills that take work from edits to committed,
reviewed and merged, plus three small bash scripts; needs nothing but `git`, `bash` and, for
PRs, `gh`) and [theme mods](#themes-separate-plugins), all released together on one version.

Skills orchestrate `git`, `gh`, CodeRabbit, Codex and, if installed, [Worktrunk](https://worktrunk.dev)
(`wt`) rather than reimplementing them. Judgement lives in Markdown. Background: [concept](docs/concept.md).

## Skills

| Skill | Does |
| --- | --- |
| `commit` | Stage intentionally; split into logical Conventional Commits. |
| `review` | Review the diff, recent commits or a branch for bugs, smells and wrong docs: fresh subagents, the built-in `/code-review`, a secret search, and CodeRabbit and Codex when installed; verify findings; apply safe fixes. |
| `create-pr` | Commit, push, open a GitHub PR, request reviewers. |
| `finish` | Commit, merge into base (the open PR, or locally), delete the branch and worktree. |
| `cleanup` | Delete branches and worktrees that are provably merged; ask about the rest. |
| `explain` | Re-explain the last answer or one session item in plain English (`simpler`, `eli5`, `deeper`). |
| `recap` | Branch status in plain English: done, changed, left, and waiting on you. |
| `shorten` | Rewrite text shorter (returns it) or a doc file (edits it in place); input always named. |

Each skill runs alone, in any order.

**Usage.** Ask in plain words ("commit this", "review my changes", "open a PR", "where are we?"),
or call a skill directly as `/mkit:<skill>`, for example `/mkit:review without codex`. A typical branch:

```
edit → /mkit:commit → /mkit:review → /mkit:create-pr   (or /mkit:finish to merge locally)
```

Skills discover gate commands, commit scopes, reviewers and the push remote from the repo (git history,
`CODEOWNERS`, task runners, manifests); merge style defaults to a merge commit. There are no config files: to change one, say so in the
request ("squash it", "reviewers @a", "push to upstream"). Skills keep per-run files in a temp dir; only
`shorten` (the file you name) writes into your work tree.

## Install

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

GitHub Copilot CLI (reads the Claude Code manifests):

```bash
copilot plugin marketplace add masterik/mk-toolkit
copilot plugin install mkit@masterik
```

That is all the skills need. Skills run only when you ask: in Claude Code type `/mkit:<skill>`.
Claude can start only `commit` and `create-pr` itself, when you ask it to commit or open a PR. Outside Claude Code, call a skill by name ("use mkit's commit skill")
or the host's skill syntax. Known gaps per agent:
[other agents](docs/ideas/other-agents.md#known-gaps). For optional tools, sandbox setup and a permission allowlist, see
[Prerequisites](docs/prerequisites.md).

**Desktop app buttons.** In the Claude desktop app, **Commit** and **Create PR** use `commit` and `create-pr`.
A click counts as your go-ahead, so neither asks for confirmation; they still stop on the base branch, a suspected
secret or a failed check. This works through a [small hook](plugin/hooks/desktop-buttons.sh) that runs on each
message you send: it only checks whether the message is one of the two buttons' prompts, and stores and sends
nothing.

## Themes (separate plugins)

Theme mods for the Claude desktop and mobile apps, in the same marketplace (Claude Code only; the
terminal draws no theme):

| Theme | Does |
| --- | --- |
| [`catppuccin`](mods/catppuccin/README.md) | Catppuccin: Latte light; Frappé, Macchiato or Mocha dark; 14 accents. |
| [`vscode`](mods/vscode/README.md) | VS Code's default Light 2026 / Dark 2026. |

```
/plugin install catppuccin@masterik
/plugin install vscode@masterik
```

## Docs

For users:
- [Prerequisites](docs/prerequisites.md): install, optional tools, sandbox, permissions, gotchas
- [Concept](docs/concept.md): what mkit is, its design principles, how the parts fit

For contributors:
- [CONTRIBUTING.md](CONTRIBUTING.md): setup, layout, rules, tests, PRs, releases
- [AGENTS.md](AGENTS.md): full architecture and conventions
- [Backlog](docs/backlog.md): what's next, invariants, what's done
- [ADRs](docs/adr/): decisions that are hard to reverse
- [Ideas](docs/ideas/README.md): researched but not scheduled

## Contributing

Direction follows my own workflow, but [issues](https://github.com/masterik/mk-toolkit/issues) and PRs
are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE).
