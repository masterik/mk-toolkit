# ADR 0002 — Where mkit's state lives, under a sandbox

**Status:** superseded by [ADR 0006](0006-standalone-skills-optional-binary.md) (2026-11-13): no repo or user
state, only per-run files under `$TMPDIR` · **Date:** 2026-09-09 · Shortened; full text in git history.

**Decided:** repo state in `<toplevel>/.mkit/` (git-ignored), user state in `~/.mkit/`.

**Dropped because** the state itself (gate ledger, worklog, config) went.

**Still holds** (measured September 2026, macOS, sandbox on):

- `~/.claude` is protected: an `allowWrite` entry or `Edit` allow rule there has no effect.
- From a linked worktree, `<git-dir>` resolves into the main checkout, where Claude Code's worktree guard
  refuses file edits.
- An unignored file in a worktree makes `git worktree remove` refuse.
- `mktemp` without a template ignores `$TMPDIR` on macOS.
- Sandboxed and unsandboxed commands get different `$TMPDIR`s: never use it to share files between a hook
  and a skill.
- A grant on a directory covers its inside, not creating it.
- A remedy must name something that works, or say "human-run". Detect at the first call.
