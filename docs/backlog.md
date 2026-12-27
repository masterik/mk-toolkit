# mkit: backlog

This file holds the ordered work list and the rules every change must keep. Rationale is in
[`concept.md`](concept.md), unscheduled ideas in [`ideas/`](ideas/README.md), and open work in
[Issues](https://github.com/masterik/mk-toolkit/issues).

## Decisions

- **Skills, plugins and mods only** ([ADR 0008](adr/0008-drop-the-binary.md)). The repo is a plugin
  marketplace: the `mkit` plugin (Markdown plus two bash 3.2 scripts) and the theme mods in
  `mods/` ([ADR 0010](adr/0010-mods-in-this-repo.md)). No binary, no compiled code.
- **One channel, one tag.** The marketplace ships the plugin and the mods; each release bumps every
  `plugin.json` to one version and tags; the GitHub Release (generated notes) is the changelog.
- **Portability is the scripts' and the prose's job** (Codex, Copilot, Windows via Git Bash).

## Invariants

Breaking one is a design error, not a trade-off.

1. **Scripts report and run; they never integrate.** No staging, merging, pushing, or editing your
   files. The one bounded write: `branch-status.sh` runs `git fetch --prune`. The skills' facts and
   branch classifier are the bundled scripts (#52), whose `key=value` text changes in lockstep with the
   skills that read it.
2. **Judgement stays in Markdown.** Scripts own mechanical facts only. When the split is unclear, the
   script reports candidates and the skill chooses.
3. **Supporting code stays minimal and beside what it serves:** exactly three plugin scripts and one
   hook (another needs an ADR, like [0011](adr/0011-a-hook-for-the-desktop-buttons.md)) and maintainer-only
   `tools/release.sh`.
4. **Every workflow step is entry-capable.** A step runs alone, in any order, derives what's missing,
   names its assumptions, and never sends the user to another step
   ([workflow contract](../plugin/skills/_shared/references/workflow-contract.md)).
5. **Write locations, chosen by lifetime:** `$TMPDIR` (per-run files) only, plus the one file `shorten`
   is given. Nothing else in the work tree,
   no `info/exclude` write, no state in `~/.claude`, the home dir or your files
   ([ADR 0006](adr/0006-standalone-skills-optional-binary.md) decision 5).
6. **Degradation is named, never hit.** A path the sandbox would deny is reported with a working
   remedy, or the step says it is human-run. Each such sentence has one producer.
7. **No config files.** Every setting is named in the request, discovered, defaulted or asked; nothing
   is persisted ([ADR 0009](adr/0009-drop-setup-and-repo-settings.md)).

## Next

- **Rest of epic [#59](https://github.com/masterik/mk-toolkit/issues/59)**:
  Windows: PowerShell hosts, scripts via Git Bash, and without it (#58).
- **`validate` skill** (no issue yet): what `review` leaves out. Does the change do what the spec, issue or plan
  asked (missing, partial, wrong, unrequested), and would the tests catch it breaking? Adding a skill
  touches the workflow contract.
- **`review` inline mode** ([#57](https://github.com/masterik/mk-toolkit/issues/57)): standalone,
  moved out of #59 (2026-11-25).

## Done

Milestone numbers are stable IDs. M1–M7 built the Go binary, removed by ADR 0008. Details are in the
linked issues, the [Releases](https://github.com/masterik/mk-toolkit/releases) and
[`CHANGELOG.md`](../CHANGELOG.md) (frozen at 0.19.0).

| | What | Notes |
| --- | --- | --- |
| M1 | Scaffold + release chain | Go module, cobra, GoReleaser, Homebrew cask (`v0.12.0`). |
| M2 | `mkit cache prune` | Ported from shell; TUI tick-list on `--apply`. |
| M3 | ~~`install`/`status`/`uninstall`~~ | Withdrawn ([ADR 0003](adr/0003-two-distribution-channels.md)); `status` folded into `doctor`. |
| M4 | `mkit findings` ([#6](https://github.com/masterik/mk-toolkit/issues/6)) | Review arithmetic ported from JS. |
| M5 | The `jq` consumers ([#7](https://github.com/masterik/mk-toolkit/issues/7)) | `facts`, `gate`, `branch status`, `scratch`; the payload became Markdown only. |
| M6 | `mkit worklog` + workflow contract ([#8](https://github.com/masterik/mk-toolkit/issues/8)) | Worklog dropped in [#49](https://github.com/masterik/mk-toolkit/issues/49) (epic #59): `recap` reads `git log` and the PR; the contract stays. |
| M7 | `repo profile`, `init`, `doctor` ([#3](https://github.com/masterik/mk-toolkit/issues/3)) | `init`, `repo profile` and `.mkit/config.toml` removed in #53; `doctor` stays. |
| — | `audit sandbox` + `sandbox-audit` ([#36](https://github.com/masterik/mk-toolkit/issues/36)) | |
| — | `explain` + `recap` ([#43](https://github.com/masterik/mk-toolkit/issues/43)) | |
| — | Standalone skills, optional binary (epic [#59](https://github.com/masterik/mk-toolkit/issues/59): #48–#53, #60, #61, #47) | [ADR 0006](adr/0006-standalone-skills-optional-binary.md). Gate, worklog, findings, `.mkit/`, `facts`/`branch status`, `init`/`repo profile` left the binary; `setup` skill and two bundled scripts in; skill prose cut to ≤ ~8 KB per `SKILL.md` ([checklist](skill-invariants.md)). |
| — | Binary removed: skills, plugins and mods only | [ADR 0008](adr/0008-drop-the-binary.md). `cmd/`, `internal/`, GoReleaser, the Homebrew cask, `sandbox-audit` and the `~/.mkit` probe gone. |

## Accepted gaps

- **Nothing reports a missing tool unprompted.** The `SessionStart` hook that did this was removed in
  0.15.0, and `mkit doctor` with the binary (ADR 0008); a missing tool surfaces as an error at a skill's
  first call, which may not name the tool.
  `prerequisites.md` lists what to install. Re-adding a hook is fine if this gap proves costly, but do
  it deliberately.
