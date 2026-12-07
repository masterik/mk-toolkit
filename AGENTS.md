# AGENTS.md

This file provides guidance to agents when working with code in this repository.

**mk-toolkit** — personal agentic-coding toolkit, shipped as a **plugin marketplace**
(`/plugin marketplace add masterik/mk-toolkit`): the **mkit** plugin (standalone skills + `_shared/`
references + two bash 3.2 scripts `facts.sh`/`branch-status.sh`) and **mod** entries pointing at
`masterik/mk-mods`. Skills orchestrate `git`, `gh`, review tools — no new git logic; `wt` optional.
Targets Claude Code, Codex, Copilot; Windows: PowerShell hosts, scripts via Git Bash.

**Skills, plugins and mods only** ([ADR 0008](docs/adr/0008-drop-the-binary.md)): no binary, no compiled
code, no Homebrew channel. Supporting scripts stay minimal and beside what they serve. No `.mkit/`, no
gate ledger/worklog/findings pipeline; config is prose in lazy `docs/agents/*.md`, written by `setup`.
Open: Windows (#58); `review` inline (#57). Milestones: [`backlog.md`](docs/backlog.md); the *why*:
[`concept.md`](docs/concept.md).

## Rules

- Be clear and complete.
- Be concise: cut words, never facts.
- Brevity beats grammar and style.
- When creating plans, be thorough and actionable. Include all necessary requirements and specifications, and break the work into clear, ordered steps. Describe what to do, not how to do it — omit code unless essential for clarity.
- **Never run a destructive operation (create, edit, write, delete) against the real user (home)
  folder** while testing or implementing. If a test or implementation needs to simulate or mock
  the home folder, do it inside the project (e.g. a throwaway dir under this repo or `$TMPDIR`),
  never via an env var (`HOME`, etc.) pointed at the real home directory or anywhere
  outside the project. Only the user may authorize a write in the real home folder.

## Commands

`just` wraps these (`just --list`).

```bash
just ci                          # bats tests/ — what CI runs (Linux, macOS bash 3.2, Windows Git Bash)
bash plugin/skills/_shared/scripts/facts.sh commit   # starting facts, no run dir
bash plugin/skills/_shared/scripts/branch-status.sh --no-fetch   # cleanup's classifier
claude --plugin-dir plugin       # try the work tree's plugin instead of the installed copy
```

**Release**: `just release` (`tools/release.sh`), needs a terminal. Picks version (auto: breaking/`feat` →
minor pre-1.0, else patch; or `patch|minor|major|X.Y.Z`), shows PRs since last tag, **asks before
pushing**, bumps every agent's `plugin.json` under `plugin/` that exists (Claude's required), commits
`chore(release): X.Y.Z`, tags, pushes. Tag → `release.yml` runs `gh release create --generate-notes`
(**the Release is the changelog**; `CHANGELOG.md` frozen at 0.19.0).

## History that still binds

The Go binary (M1–M7, removed by ADR 0008) and the earlier shell layer are gone; two scripts came back
(#52, `facts`/`branch status` → `_shared/scripts/`). The rules carry over:

- The old test **was the spec**: pre-M5 `.bats` → Go tests → `tests/*.bats` again. Don't "simplify" an
  assertion whose comment names a measured failure.
- **One implementation per invariant**; never a second wording of a degradation sentence.
- Never half-capable: `jq-missing`, `no-hash`, `gh=no-cache` stay dead.

## Layout

### The plugin payload
- `plugin/` — Markdown + manifest + **exactly two scripts** (`_shared/scripts/facts.sh`,
  `branch-status.sh`; a third needs an ADR): no hooks, no `tests/`. Every skill runs on it alone.
- `plugin/.claude-plugin/plugin.json` — manifest, skills auto-discovered. `marketplace.json`
  (`source: "./plugin"`) at **repo-root** `.claude-plugin/`: `/plugin marketplace add owner/repo`
  looks only there. **Copilot CLI reads these same two** (legacy path, no third manifest).
  **Codex**: `plugin/.codex-plugin/plugin.json` (`"skills": "./skills/"`) + repo-root
  `.agents/plugins/marketplace.json` (entry `"source": {"source": "local", "path": "./plugin"}`). One version in
  every `plugin.json` (`release.sh`); gaps per host in `docs/ideas/other-agents.md#known-gaps`.
- **No hooks**, no `hooks` key (removed 0.15.0). **No `Stop`/`SubagentStop` hook** — its
  `additionalContext` renders in the transcript every turn (`concept.md`). If ever reintroduced:
  plugin-root `hooks/hooks.json`, **no `matcher`** (mistyped = silently never runs).
- `plugin/skills/<name>/SKILL.md` — workflow (`commit` → `review` → `pr`/`finish`) plus `cleanup`
  (branches/worktrees), `explain` and `recap` (plain English, share
  `_shared/references/plain-english.md`; `explain` runs nothing; `recap` read-only,
  `facts.sh recap --gh` + `git log <base>..HEAD` bodies + the PR, records nothing), `setup` (user-only;
  writes the repo-settings files below), `shorten` (rewrites pasted text, returning it, or a named doc file, editing it
  in place; runs no commands). **Nine exist**: `commit`, `review`, `pr`, `finish`,
  `cleanup`, `explain`, `recap`, `shorten`, `setup`. Steps **composable, not sequential**:
  entry-capable, any order/subset, derive a thin version of what's missing, name assumptions. Never tell the user to run another skill first
  or run a downstream step. Contract: `_shared/references/workflow-contract.md`.
- **Repo settings** (ADR 0006 decision 7) — lazy prose `docs/agents/{commit,review,merge,remote,gate,cleanup}.md`
  in the *target* repo, one per non-default choice, listed under `### mkit workflow` in `## Agent skills`.
  Skills read the file if present, else discover/default — reading rules + defaults in
  `_shared/references/repo-settings.md`, each area's detail in the skill that reads it; missing file never stops. Spec store = mattpocock's
  `issue-tracker.md`. `setup` writes them (templates beside its `SKILL.md`), converts `.mkit/config.toml`,
  never touches mattpocock's files. No script reads them.
- **Skill prose** (#47): `SKILL.md` ≤ ~8 KB of instructions; a happy-path `commit`/`pr`/`finish` loads
  ≤ ~6K tokens of skill text. No up-front reference list: each link at the step that uses it. A branch only
  one skill takes lives beside its `SKILL.md` (`finish/pr-merge.md`, `review/reviewers.md`). Inline shell =
  plain `git`/`gh` calls, no `$(…)`/pipes/heredocs/`&&`. Rationale and the invariant checklist:
  [`docs/skill-invariants.md`](docs/skill-invariants.md) — cutting or moving a rule updates its row.
- `plugin/skills/_shared/` — references and `scripts/`, no `SKILL.md`; **keep `../_shared/…` paths
  relative**. Skills run `bash ../_shared/scripts/<name>.sh`, resolved against their own `SKILL.md`
  directory (no agent sets a skill-root env var in a skill body). From PowerShell (Codex, Copilot, Claude
  Code without Git Bash): Git's own `bash.exe` by path, never a bare/WSL `bash`; no Git Bash → stop with the
  install remedy — `_shared/references/powershell.md`, linked at each skill's script call. Scripts print
  `C:/…` paths under Git Bash (`native()` = `cygpath -m`, the one OS branch).
- `facts.sh <skill> [--run] [--gh] [--base] [--range] [--remote] [--worktrees]` — every starting fact, one call;
  **never reads config**. `--run` → `run_dir=` under `$TMPDIR`. `cd` toplevel first (pathspec lists and
  `--shortstat` agree). **Both** `unstaged_stat` and `staged_stat` (fully-staged looks clean otherwise);
  separate `untracked_file_list`. Unresolvable `--base`/`--range` →
  `*_state=unresolvable` **+ exit 1**. Failed git query = error, never empty (`git status` failing ≠
  `clean=yes`; a failed ahead/behind count ≠ `0 0`; a failed `remote get-url` ≠ no GitHub repo).
  Remote: `--remote` → `origin` → lone → first; `remote_choice=ask` → the skill asks, re-runs
  with `--remote` (`_shared/references/remote.md`, [ADR 0005](docs/adr/0005-one-remote-per-repo.md)); a
  `--remote` naming nothing falls back + `notes:`. Causes go in trailing `notes:`, never on a
  `key=value` line (some pack two pairs): one `- <key>=<value> — …` entry per line, the format both
  scripts share.
- `branch-status.sh [--default] [--develop] [--keep]… [--remote] [--no-fetch] [--no-gh]` — `cleanup`'s
  classifier. Default, remote and each worktree's origin (`--worktrees`) come from `facts.sh` (one
  resolver), and its `--remote` note is relayed, not re-worded; a failed branch listing is exit 1, never
  an empty `branches:`; `--keep` is what
  `docs/agents/cleanup.md` keeps. **One batched `gh` call** (`--jq`, no `jq`). Default/develop tested by
  name (may contain commas); a kept branch is never a merge target. `merged` PR refused unless the branch
  tip is its `headRefOid` or an ancestor of it. Failed worktree `git status` → `clean=error`.
- Script contract is internal (ADR 0006 decision 4): change a key in the script and every parsing skill
  in one commit. bash 3.2 (`/bin/bash` on macOS) and Git Bash's 5: no assoc arrays, `${1+"$@"}`.
  Tests: `tests/*.bats`, throwaway repo under `$TMPDIR`, `commit_here` asserts the toplevel first.
- **Nothing writes into the work tree** (ADR 0006 decision 5): no `.mkit/`, no ignore pair, no
  `info/exclude` write; `git add -A` and `git worktree remove` never meet a run artefact (`setup`'s
  `docs/agents/*.md` are user-confirmed docs, not state; `shorten` edits only the file the user names).
  An old `.mkit/` (incl. `config.toml`) shows as untracked; `setup` names the remedy for `config.toml`.
- `<run-dir>` — `facts.sh --run` → `mktemp -d "$TMPDIR/mkit-<skill>-XXXXXX"` (`$TMPDIR` unset: bare
  `mktemp -d`, the system's choice; the script never names `/tmp`); dies with the session, nothing to prune.

### Mods in the marketplace
- `catppuccin`, `vscode` — theme mods, **not in this repo**: `.claude-plugin/marketplace.json` lists each
  as a `git-subdir` source (`masterik/mk-mods`, `path: <theme>`) ([ADR 0007](docs/adr/0007-themes-in-their-own-repo.md)).
  Own repo, CI, one repo-wide version and `v*` tags there; nothing here builds, tests or releases them. A
  new mod there = one more `git-subdir` entry here. The plugin payload rules (no hooks, two scripts)
  apply to `plugin/` only. Copilot CLI lists them too (same file) but runs no mods.

### Docs, tests, tools
- `README.md` (users) and `CONTRIBUTING.md` (contributors) — short, pointing here.
- `docs/` (not shipped) — `concept.md` (direction), `backlog.md` (work + invariants), `skill-invariants.md` (skill rules → enforcing line, and their why),
  `prerequisites.md` (tooling, allowlist, sandbox grants), `adr/` (one per decision; `0008` drops the
  binary; `0006` supersedes `0001`/`0002`, amends `0005`, withdraws `0004`; `0003` superseded),
  `ideas/` (researched, unscheduled).
- `CONTEXT.md` — domain glossary (repo setting, discovered value, default, remote, plugin, mod).
- **`tests/*.bats`** — the bundled scripts (argv → stdout, exit status); CI runs them on Linux (bash 5),
  macOS (`/bin/bash` 3.2) and Windows (Git Bash, plus a PowerShell smoke call).
- `tools/release.sh` — the only maintainer script.

## Conventions

- Plugin is cross-platform: scripts target bash 3.2 and Git Bash; no OS branching except where Git Bash
  forces it (#58).
- **Judgement stays in Markdown**; scripts do mechanical facts only. Unclear → report candidates, skill chooses.
- Scripts report and run; never stage, merge, push, edit. Parse stable output (`--porcelain`,
  `--shortstat`/`--name-only`, `--format`, `--json`); never call `rtk`.
- **Write locations, by lifetime:** skills write only to `$TMPDIR` (per-run files in `<run-dir>`), except
  `setup` (user-confirmed `docs/agents/*.md`) and `shorten` (the one file the user names);
  `branch-status.sh` runs `git fetch --prune`. State never goes in the work tree, user files, `/tmp`,
  `~/.claude` or another home-dir location.
- **Degradation sentences name a working remedy or say "human-run".** (Allowlisting the protected
  `~/.claude/mkit` looked right, did nothing.) Detect at first call as a starting fact; no "reduced" mode.
- Nothing project-specific hardcoded: gate commands, scopes, reviewers are discovered.

## Agent skills

### Issue tracker

Issues live in GitHub Issues for `masterik/mk-toolkit`, operated via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `CONTEXT.md` and `docs/adr/` at the repo root, created lazily. See `docs/agents/domain.md`.

### mkit workflow

Settings for mkit's skills; a file not listed means the default, or what the skill discovers. Defaults
throughout: scopes from history, `full` review, `merge` style, `CODEOWNERS` reviewers (else ask), remote by `origin` →
lone remote → ask, gate detected (`just ci`), cleanup keeps the default and develop branches. Add a
`docs/agents/<area>.md` file (or re-run `setup`) to change one.

Spec store: `docs/agents/issue-tracker.md`.
