# AGENTS.md

**mk-toolkit** — personal agentic-coding toolkit, shipped as a **plugin marketplace**: the **mkit** plugin
(`plugin/`: standalone skills, shared references, bash scripts and hooks) and **mods**
(`mods/`), all on one version. Skills orchestrate `git`, `gh` and review tools; no new git logic.
Targets Claude Code, Codex and Copilot; on Windows, PowerShell hosts with the scripts under Git
Bash.

## Rules

- Writing: follow @plugin/hooks/writing-rules.md
- Plans: thorough and actionable. Include all requirements and specifications, in clear, ordered steps. Say
  what to do, not how; omit code unless essential for clarity.
- **Never create, edit, write or delete anything in the real home folder without user's permission**.

## Commands

```bash
just ci                               # the gate: `just bats` + `just mods`; run before pushing
bats tests/facts.bats                 # one suite; `-f <regex>` for one test
just mods                             # validate + test every mod (needs `claude`)
claude --plugin-dir plugin            # try the work tree's plugin, not the installed copy
claude --plugin-dir mods/themes       # same for a mod
bash plugin/skills/_shared/scripts/facts.sh commit               # starting facts
bash plugin/skills/_shared/scripts/branch-status.sh --no-fetch   # cleanup's classifier
```

CI runs bats on Linux (bash 5) and Windows (Git Bash, plus a PowerShell smoke call), and the mods on Linux.
The macOS job is off for now (no free runners): only `just bats` on a Mac tests bash 3.2, so run it there
after changing a script.

**Commits**: Conventional Commits, scopes from `git log`. `just release` picks the version from them:
breaking or `feat` → minor while pre-1.0, else patch.

**Release**: `just release`, human-run (needs a terminal, asks before pushing). It bumps every `plugin.json`,
changed or not; never bump one by hand. The GitHub Release is the changelog, one line per PR title;
`CHANGELOG.md` is frozen.

## Where things live

| Path | What |
| --- | --- |
| `plugin/skills/<name>/SKILL.md` | one skill; a branch only it takes sits beside it (`finish/pr-merge.md`) |
| `plugin/skills/_shared/` | references and `scripts/`; its `README.md` lists who reads what |
| `plugin/hooks/` | the hooks: the desktop app's Commit and Create PR buttons → the skills; `writing-rules.md` → each session and subagent where the hooks run |
| `mods/<name>/` | one mod per folder: the color themes (`themes`), or UI (`cockpit`) |
| `tests/*.bats` | tests for the plugin's scripts |
| `tools/release.sh` | the only maintainer script |
| `docs/` | not shipped; pointers below |

Read before you:

- **use a domain term** in a doc, issue or name → [`CONTEXT.md`](CONTEXT.md)
- **reopen a design decision** → [`docs/adr/`](docs/adr/) (check each `Status` line; superseded
  ones are stubs: what was dropped, why, what still holds)
- **edit a skill or shared reference** → [`skill-invariants.md`](docs/skill-invariants.md) (each rule, the
  line enforcing it, why if not obvious)
- **pick up work** → [GitHub Issues](https://github.com/masterik/mk-toolkit/issues), the only work list
- **touch tooling, allowlist or sandbox advice** → [`prerequisites.md`](docs/prerequisites.md)
- **touch Codex or Copilot support** → [`other-agents.md`](docs/other-agents.md#known-gaps)

## Scope limits

Changing one of these needs an ADR.

- **Skills, plugins and mods only** ([ADR 0008](docs/adr/0008-drop-the-binary.md)): no binary, no compiled
  code, no Homebrew channel.
- **`plugin/` = Markdown, manifests, exactly four scripts** (`facts.sh`, `branch-status.sh`,
  `hooks/desktop-buttons.sh`, `hooks/writing-rules.sh`) **and three hook events** (`UserPromptSubmit`,
  [ADR 0011](docs/adr/0011-a-hook-for-the-desktop-buttons.md); `SessionStart` and `SubagentStart`, for the
  writing rules only, [ADR 0012](docs/adr/0012-always-on-writing-rules.md)): no `hooks` key in a manifest, no
  `tests/`. A
  `Stop`/`SubagentStop` hook is ruled out: its `additionalContext` renders in the transcript every turn. The
  `SessionStart` check for missing tools was removed on purpose; that gap is accepted. Any
  hook: plugin-root `hooks/hooks.json`, **no `matcher`** (mistyped = silently never runs), silent and exit 0
  when it has nothing to say.
- **No config files, nothing persisted** ([ADR 0009](docs/adr/0009-drop-setup-and-repo-settings.md)). A
  setting is named in the request, else discovered from the repo (its own tool config counts, e.g.
  commitlint), else defaulted, else asked. The rule for each sits in the skill that uses it. Never hardcode
  anything project-specific: gate commands, scopes, reviewers.
- **No run state in the work tree** ([ADR 0006](docs/adr/0006-standalone-skills-optional-binary.md)): skills
  write only per-run files under `$TMPDIR` (`facts.sh --run` → `run_dir=`), never literal `/tmp`, `~/.claude`
  or elsewhere in home. Exceptions: `shorten` edits the one file the user names; `branch-status.sh` runs
  `git fetch --prune`.
- No gate ledger, worklog or findings pipeline (ADR 0006).

## Skills

- **Composable, not sequential**: each runs alone, in any order, derives a thin version of what's missing and
  names its assumptions. Never tell the user to run another skill first, never run a downstream step.
  Contract: [`workflow-contract.md`](plugin/skills/_shared/references/workflow-contract.md).
- **User-invoked only**: every `SKILL.md` sets `disable-model-invocation: true` (Codex and Copilot CLI
  ignore it). Two exceptions: `commit` and `create-pr`, so the desktop app's Commit and Create PR buttons can
  reach them (the hook tells Claude to); their descriptions limit them to an explicit request.
- **Judgement in Markdown, mechanical facts in scripts.** Unclear → the script reports candidates, the skill
  chooses.
- **Size**: `SKILL.md` ≤ ~8 KB; a happy-path `commit`/`create-pr`/`finish` loads ≤ ~6K tokens of skill
  text. Link each reference at the step that uses it, no up-front list. Rationale goes in
  `skill-invariants.md`.
- **Cutting or moving a rule updates its row** in `skill-invariants.md`; each quoted phrase must still
  `grep -F` in its file.
- **Keep `../_shared/…` links relative.** Skills run `bash ../_shared/scripts/<name>.sh`, resolved against
  their own `SKILL.md` directory: no agent sets a skill-root env var in a skill body.
- **Inline shell = plain `git`/`gh` calls**: no `$(…)`, pipes, heredocs or `&&`. Each script call links
  [`powershell.md`](plugin/skills/_shared/references/powershell.md) (Git's own `bash.exe` by path, never a
  bare or WSL `bash`).
- **`hooks/writing-rules.md` reaches every mkit user's sessions and subagents, wherever the hooks run**: keep it
  generic and under 2,000 bytes. It yields to the user, the project, the output style and the running skill.
- **Degradation sentences name a working remedy or say "human-run"**, detected at the first call, each worded
  in one place only.

## Scripts

Contract and output format: the header comment of each script.

- **The `key=value` output is internal** (`facts.sh`, `branch-status.sh`): change a key in the script and
  in every skill that parses it, in one commit.
- **Report only**: never stage, merge, push or edit; never read config.
- **A failed query is an error, never an empty answer**: a failed `git status` is not `clean=yes`, a failed
  count is not `0 0`, a failed branch listing is not an empty table.
- **Never half-capable**: no reduced mode for a missing tool (`jq-missing`, `no-hash`, `gh=no-cache` stay
  dead). `gh`'s own `--jq` replaces `jq`.
- **One implementation per invariant**: `branch-status.sh` takes default branch, remote and worktree origin
  from `facts.sh` and relays its `--remote` note verbatim.
- **bash 3.2 and Git Bash's 5**: no associative arrays, no `mapfile`, `${1+"$@"}`. `native()` (`cygpath -m`)
  is the one OS branch.
- Parse stable output (`--porcelain`, `--shortstat`, `--name-only`, `--format`, `--json`); never call `rtk`.
- **Tests are the spec**: never simplify an assertion whose comment names a measured failure. Tests run in a
  throwaway repo under `$TMPDIR`; commit through `commit_here`, which refuses to commit anywhere else.

## Manifests

- `.claude-plugin/marketplace.json` stays at the **repo root**: `/plugin marketplace add owner/repo` looks
  only there. Copilot CLI reads it and `plugin/.claude-plugin/plugin.json` too, so it needs no manifest.
- Codex has its own pair: `.agents/plugins/marketplace.json` and `plugin/.codex-plugin/plugin.json`.

## Mods

Claude Code only ([ADR 0010](docs/adr/0010-mods-in-this-repo.md)): no Codex entry; Copilot CLI lists them but
runs none.

- **New mod** = its folder (`plugin.json` at any version ≤ the current one) + one `"./mods/<name>"` entry in
  `.claude-plugin/marketplace.json`, in one commit.
- **New theme** = a color file in `mods/themes/hooks/`, an entry in `themes.ts` and an option in its `plugin.json`,
  never a new mod.
- **In a theme, build every color with `makeColors`**, no key by hand. The `themes` test keeps `"Desktop won't paint"`
  problems at zero.
- `hooks/make-colors.js` and `.d.ts` are vendored verbatim from Claude Code's plugin-authoring kit: never
  edit; re-copy when the build updates, then `just mods` (contrast rules move with the design system).

## Agent skills

### Issue tracker

Issues live in GitHub Issues for `masterik/mk-toolkit`, operated via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `CONTEXT.md` and `docs/adr/` at the repo root, created lazily. See `docs/agents/domain.md`.

### mkit workflow

Gate: `just ci`. PRs merge with a **merge commit**, never squash or rebase. Spec store:
`docs/agents/issue-tracker.md`, read never written by mkit.
