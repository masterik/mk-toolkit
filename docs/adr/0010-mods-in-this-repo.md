# ADR 0010 — Mods in this repo, one version for everything

**Status:** accepted · **Date:** 2026-12-24
**Supersedes** [ADR 0007](0007-themes-in-their-own-repo.md) (themes in `masterik/mk-mods`).
**Amends** [ADR 0008](0008-drop-the-binary.md) decision 1 (the mods are here, not entries
pointing elsewhere) and its CI consequence (a mods job joins the bats and PowerShell ones).
**Decision 4 amended by** [ADR 0011](0011-a-hook-for-the-desktop-buttons.md) and
[ADR 0012](0012-always-on-writing-rules.md) (2026-12-27): `plugin/` has three hook events and four scripts.

## Context

ADR 0007 moved the themes to `masterik/mk-mods` so they could release apart from mkit. That left two
repos with two CI setups, two near-identical `release.sh` and two version lines behind one marketplace.

## Decision

1. **Mods live in `mods/<name>/`**, one plugin per folder. `.claude-plugin/marketplace.json` lists each as
   `"./mods/<name>"`. Install stays `/plugin install <name>@masterik`.
2. **One version, one tag.** `tools/release.sh` bumps every `plugin.json` (mkit's per agent, each mod's) to
   the same `X.Y.Z`, changed or not. The mods jump from 0.2.0 to mkit's 0.29.0.
3. **One gate.** `just ci` runs the bats suite and `just mods` (`claude plugin validate` + `test` per mod);
   CI runs the mods job on Linux with the latest CLI.
4. **`plugin/` keeps its rules** (no hooks, two scripts); they don't apply to `mods/`. Mods stay Claude Code only.
5. **History comes along**: `masterik/mk-mods`' commits up to `ccdd13b` (0.2.0) are merged in, paths rewritten
   under `mods/` (new hashes, same authors and dates). Its tags are not imported (`v0.1.0`–`v0.2.0` would mix
   with this repo's).

## Consequences

- A color tweak needs an mkit release, and every release offers an update for every plugin. Accepted.
- A new mod = its folder + one marketplace entry, in one commit.
- `masterik/mk-mods` must stay reachable until users have refreshed the marketplace: an old copy still
  points there. Archiving it (read-only, still clonable) is safe; deleting it is not.
