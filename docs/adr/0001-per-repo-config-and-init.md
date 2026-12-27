# ADR 0001 — Per-repo configuration and an `init` command

**Status:** superseded by [ADR 0006](0006-standalone-skills-optional-binary.md) (2026-11-13), then
[ADR 0009](0009-drop-setup-and-repo-settings.md) · **Date:** 2026-09-09 · Shortened; full text in git history.

<a id="amendment-the-config-path"></a>
**Decided:** `mkit init` writes a committed `.mkit/config.toml` pinning gate commands, scopes, spec store and
merge style.

**Dropped because** `init` lived in the binary, which most hosts couldn't run, and every skill already
discovered or defaulted each setting without a file. A pinned copy only added a way to go stale.

**Still holds:** config is an input, never a permission; discovery reads formats mkit did not write
(`docs/agents/issue-tracker.md`).
