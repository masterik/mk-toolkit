# ADR 0009 — Drop `setup` and the repo-settings files

**Status:** accepted · **Date:** 2026-12-07
**Supersedes** decision 7 of [ADR 0006](0006-standalone-skills-optional-binary.md) (config as prose in
`docs/agents/*.md`, written by `setup`). Its spec-store rule stands.

## Context

ADR 0006 replaced `.mkit/config.toml` with lazy prose files, `docs/agents/{commit,review,merge,remote,gate,cleanup}.md`,
written by a user-only `setup` skill. Every skill already ran without them: each setting fell back to a
value discovered from the repo, or a default, or asked. The files added a reading layer to five skills, a
seventh skill with six templates and a migration, and a "what if the file does not say" branch in each.

## Decision

1. **`setup` is removed**, with its templates and the `.mkit/config.toml` migration.
2. **No skill reads `docs/agents/<area>.md`.** A setting resolves, first match wins: named by the user in
   the request (a merge style, reviewers, a remote, branches to keep, gate commands) → discovered from the
   repo's own files (history, commitlint, `CONTRIBUTING.md`, `CODEOWNERS`, task runners, manifests,
   remotes) → the default → asked. Discovery may read the repo's tool config (commitlint, task runners);
   what is gone is mkit's own config. An answer is never persisted.
3. **`_shared/references/repo-settings.md` is removed.** The spec-store rule (mattpocock's
   `docs/agents/issue-tracker.md`, read never written) moves to `workflow-contract.md`.
4. **Write locations:** skills write only to `$TMPDIR`, except `shorten` (the one file the user names).

## Consequences

- A repo that wants a non-default merge style, reviewer list or remote says so per run, or documents it
  where discovery looks (`CODEOWNERS`, commitlint, a task-runner `check` recipe, `CONTRIBUTING.md`).
- Existing `docs/agents/{commit,review,merge,remote,gate,cleanup}.md` files are ignored; delete them.
  An old `.mkit/config.toml` was already read by no skill; delete it too.
