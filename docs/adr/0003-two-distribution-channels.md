# ADR 0003 — Two distribution channels

**Status:** superseded by [ADR 0008](0008-drop-the-binary.md) (2026-12-07): no binary, no Homebrew channel ·
**Date:** 2026-09-09 · Shortened; full text in git history.

**Decided:** Homebrew ships only the binary, the GitHub marketplace ships the plugin, and the two update
independently. `mkit install`/`uninstall` withdrawn.

**Dropped because** the binary went.

**Still holds:** the GitHub marketplace is the plugin's channel. Installing is manual: a sandboxed session can't
write `~/.claude/settings.json`, so an install command would only wrap two lines the user types once.
