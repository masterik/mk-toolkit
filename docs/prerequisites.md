# Prerequisites

This page covers what the skills need, and how to set them up under Claude Code's sandbox.

## Install

```
/plugin marketplace add masterik/mk-toolkit
/plugin install mkit@masterik
```

The plugin is all the skills need. Nothing checks prerequisites up front: a missing tool surfaces as an
error at a skill's first call, which may not name the tool (no `git` reads as "not inside a git work tree").

**Upgrading from a release with the `mkit` binary (≤ 0.28)?** Nothing calls it any more:
`brew uninstall mkit`, and remove `~/.mkit` if you like. Files older releases left in a repo (`.mkit/`,
mkit's lines in `.git/info/exclude`) can be deleted, `.mkit/config.toml` and `docs/agents/{commit,review,merge,remote,gate,cleanup}.md` too:
no skill reads them ([ADR 0009](adr/0009-drop-setup-and-repo-settings.md)).

## Required

| Tool | Used by | Why |
| --- | --- | --- |
| `git` ≥ 2.30 | everything | `--absolute-git-dir`, `worktree list --porcelain`, `diff --shortstat` |
| `bash` ≥ 3.2 | every skill but `explain` and `shorten` | the bundled `facts.sh`/`branch-status.sh`, and the repo's gate commands; macOS's `/bin/bash` is enough |

## Recommended

| Tool | Used by | Without it |
| --- | --- | --- |
| `gh` | `create-pr`, `finish`, `cleanup` | `create-pr` can't open a PR; `cleanup` classifies from git alone (`gh=gh-missing`) |
| `wt` ([Worktrunk](https://worktrunk.dev)) | `finish`, worktree classification | plain `git worktree remove` |
| `rg` (ripgrep) | `review`'s sweep for a fixed defect's other sites | slower `grep -E` |
| `gh stack` ([github/gh-stack](https://github.com/github/gh-stack)) | `create-pr`/`finish` on stacked PRs | no stacked PRs |

```bash
brew install gh ripgrep worktrunk/tap/worktrunk
gh auth login
gh extension install github/gh-stack
```

**Extra reviewers.** `review` runs its own Claude reviewers (bugs and smells when code changed, docs when docs
changed), and adds CodeRabbit and Codex (each CLI or plugin) when installed and signed in. Those two get code
only when the secret search of the change finds nothing. One that can't run is named in the report, not replaced; a
partial review is never reported as clean.

## Fewer permission prompts

Skills run the bundled scripts as `bash <path>/facts.sh …` and plain `git`/`gh` calls; allow those as you
see fit in `~/.claude/settings.json` or a repo's `.claude/settings.json`. The gate itself — the repo's own lint, test and build — runs as those commands, so their own allow
rules (or prompts) apply.

## Running under the OS sandbox

Per-run files live in `$TMPDIR`, already writable, and nothing goes in the work tree, so **mkit
needs no grant** ([ADR 0006](adr/0006-standalone-skills-optional-binary.md) decision 5). For a tool
that does, prefer `additionalDirectories` over `sandbox.filesystem.allowWrite`: it also satisfies auto
mode's "no writes outside the working directories" rule.

> **`~/.claude/…` can't be granted.** It is a protected region, so an allowlist entry there has no
> effect. That is why mkit never stores anything there.

### Composed tools

| Tool | Needs | Without it |
| --- | --- | --- |
| `go`, `golangci-lint` | `GOCACHE`, `GOMODCACHE`, `GOLANGCI_LINT_CACHE` in `$TMPDIR` | the gate fails on cache writes |
| `gh run view --log` | `~/.cache/gh` in `additionalDirectories` | the log fetch fails |
| `codex` CLI | `~/.codex` in `additionalDirectories` | it fails to initialise |
| `coderabbit` CLI | `~/.coderabbit` in `additionalDirectories` | its state writes fail |
| `git push`/`fetch` over HTTPS | nothing | a harmless credential-store warning |

```bash
export GOCACHE="$TMPDIR/go-build" GOMODCACHE="$TMPDIR/go-mod" GOLANGCI_LINT_CACHE="$TMPDIR/golangci"
```

### Network

| Skill / command | Hosts |
| --- | --- |
| `create-pr`, `finish`, `cleanup` (`branch-status.sh`) | `api.github.com`, `github.com` |
| `facts.sh <skill> --gh` | `api.github.com` |
| `create-pr`, `finish`, `cleanup` | your remote's host |
| `review`'s external reviewers | whatever `codex` and `coderabbit` call |

If GitHub is unreachable, `cleanup` still classifies from git. It reports `fetch=failed` plus
`gh=gh-unauthenticated` or `gh=gh-error`. `create-pr` can't open a PR without `api.github.com`:
`facts.sh create-pr --gh` reports `pr=gh-error`, and `create-pr`/`finish` stop on it.

### Gotchas

- **`ps` and `pgrep` fail** under the sandbox.
- **`mktemp` without a template ignores `$TMPDIR`** on macOS, and the write is denied. Always pass a
  template.
- **`.git/config` and `.git/hooks` are protected**, so `git config` writes fail.
- **`wt` is usually a shell function.** A script does not inherit it, so skills check for `wt` in their
  own shell (`type wt`), never through `facts.sh`.
- **mkit never calls `rtk`.** `rtk` reshapes output for reading, which breaks a parser.

## Development

See [CONTRIBUTING.md](../CONTRIBUTING.md).
