# ADR 0008 — Drop the binary: skills, plugins and mods only

**Status:** accepted · **Date:** 2026-12-07
**Supersedes** [ADR 0003](0003-two-distribution-channels.md) (Homebrew channel) and the binary half of
[ADR 0006](0006-standalone-skills-optional-binary.md) (its plugin rules stand).
**Amended by** [ADR 0010](0010-mods-in-this-repo.md) (2026-12-24): decision 1 (the mods live in
`mods/`, not `masterik/mk-mods`) and the CI consequence (CI also validates and tests each mod);
[ADR 0011](0011-a-hook-for-the-desktop-buttons.md) (2026-12-27): decisions 1 and 5 (`plugin/` has three scripts and
one hook; a fourth script needs an ADR) and the CI consequence (bats covers the hook's script; the PowerShell smoke
call still runs the two in `_shared/scripts/`);
[ADR 0012](0012-always-on-writing-rules.md) (2026-12-27): the same decisions again (four scripts, three hook events).

## Context

After ADR 0006 the `mkit` Go binary was optional: `doctor`, `audit sandbox`, `cache prune`, `version`.
Only `sandbox-audit` needed it. It still cost a Go toolchain, golangci-lint, GoReleaser, a Homebrew tap,
lockstep releases and most of `AGENTS.md`, for tools no workflow skill used.

## Decision

1. **The repo is a plugin marketplace:** the `mkit` plugin (skills + `_shared/` references + the two
   bash scripts), and mod entries pointing at `masterik/mk-mods` (ADR 0007). No compiled code.
2. **The binary is removed:** `cmd/`, `internal/`, `go.mod`, `.goreleaser.yaml`, the vendored Go agent
   skills. Its verbs have no replacement. Of `doctor`'s checks, only the git/bash version floors and the
   sandbox notes survive, as prose in `prerequisites.md`; the plugin-payload and writability checks are dropped.
3. **`sandbox-audit` is removed** with it (it was a front-end for `mkit audit sandbox`). So is the
   `~/.mkit` user dir and `facts.sh`'s `user_dir`/`user_dir_writable` probe, which existed for its ledger.
4. **Release stays a tag:** `tools/release.sh` bumps every `plugin.json`, tags and pushes; the release
   workflow runs `gh release create --generate-notes`. The GitHub Release is still the changelog.
5. **Supporting scripts stay minimal and next to what they serve:** `plugin/skills/_shared/scripts/`
   (a third needs an ADR) and maintainer-only `tools/release.sh`.

## Consequences

- CI is the bats suite (Linux, macOS `/bin/bash` 3.2, Windows Git Bash) plus a PowerShell smoke call of both
  scripts on Windows. The macOS job is off since 2026-12-28, for now (no free runners): until it is back, bash
  3.2 is tested by hand, with `just bats` on a Mac.
- The `masterik/homebrew-tap` `mkit` cask is no longer updated; delete it or leave it at 0.28.0.
- Existing installs of the binary keep working until removed (`brew uninstall mkit`); nothing calls it.
- Old ADRs keep their binary text as history; this one decides.
