# ADR 0004 — Worktree helpers in the binary

**Status:** withdrawn by [ADR 0006](0006-standalone-skills-optional-binary.md) (2026-11-13), never built ·
**Date:** 2026-10-01 · Shortened; full text in git history.

**Proposed:** `mkit worktree path|add|remove|hook`, with one configured worktree location.

**Dropped because** the binary became optional, then went. Skills use plain `git worktree`, and
`ExitWorktree` for a worktree Claude Code created.
