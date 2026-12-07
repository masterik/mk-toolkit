# mkit

A **personal toolkit for agentic coding**: the skills I use daily with Claude Code.
Opinionated, built for one setup (Claude Code, macOS, git + GitHub), shared as-is.

A plugin marketplace: the **mkit** plugin (Markdown skills that take work from edits to committed,
reviewed and merged, plus two small bash scripts they share; needs nothing but `git`, `bash` and, for
PRs, `gh`) and theme mods from [masterik/mk-mods](https://github.com/masterik/mk-mods).

Skills orchestrate `git`, `gh`, CodeRabbit, Codex and, if installed, [Worktrunk](https://worktrunk.dev)
(`wt`) rather than reimplementing them. Judgement lives in Markdown. Background: [concept](docs/concept.md).

## Skills

| Skill | Does |
| --- | --- |
| `commit` | Stage intentionally; split into logical Conventional Commits. |
| `review` | Review the diff or recent commits with CodeRabbit, Codex and Claude (`quick` uses the first two); verify findings; apply worthwhile fixes. |
| `pr` | Commit, push, open a GitHub PR, request reviewers. |
| `finish` | Commit, merge into base (the open PR, or locally), delete the branch and worktree. |
| `cleanup` | Delete branches and worktrees that are provably merged; ask about the rest. |
| `setup` | Optional, once per repo: record non-default settings as prose in `docs/agents/`; converts an old `.mkit/config.toml`. Run as `/mkit:setup`. |
| `explain` | Re-explain the last answer or one session item in plain English (`simpler`, `eli5`, `deeper`). |
| `recap` | Branch status in plain English: done, changed, left, and waiting on you. |
| `shorten` | Rewrite text shorter (returns it) or a doc file (edits it in place); input always named. |

Each skill runs alone, in any order.

**Usage.** Ask in plain words ("commit this", "review my changes", "open a PR", "where are we?"),
or call a skill directly as `/mkit:<skill>`, for example `/mkit:review quick`. A typical branch:

```
edit → /mkit:commit → /mkit:review → /mkit:pr   (or /mkit:finish to merge locally)
```

Skills discover gate commands, commit scopes, reviewers and the push remote from the repo (git history,
`CODEOWNERS`, task runners, manifests); merge style defaults to a merge commit. To change a default,
`/mkit:setup` writes short prose files in `docs/agents/` (`commit.md`, `review.md`, `merge.md`, `remote.md`,
`gate.md`, `cleanup.md`); write or edit them by hand just as well. Each is optional. Skills keep per-run files in a temp dir; only `setup` (into `docs/agents/`) and `shorten` (the file you name) write into your work tree.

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

That is all the skills need. Outside Claude Code, call a skill by name ("use mkit's commit skill")
or the host's skill syntax. Known gaps per agent:
[other agents](docs/ideas/other-agents.md#known-gaps). For optional tools, sandbox setup and a permission allowlist, see
[Prerequisites](docs/prerequisites.md).

## Themes (separate plugins)

The same marketplace lists theme mods for the desktop and mobile apps from
[masterik/mk-mods](https://github.com/masterik/mk-mods), released on their own:

```
/plugin install catppuccin@masterik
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
