# mkit

## Language

**Plugin**:
The product: the skills, their shared references and scripts, and the hooks (the desktop app's buttons, ADR 0011; the writing rules, ADR 0012). Nothing else ships in the plugin; mods ship separately (see **Mod**), and the old `mkit` binary is gone (ADR 0008).

**Mod**:
A theme or UI plugin for the Claude apps, living in `mods/<name>/`, listed in this marketplace beside the plugin and released on the same version (ADR 0010).

**Discovered value**:
A value a skill reads off the repo (history, commitlint, `CODEOWNERS`, manifests, task runners, remotes) when the user named none in the request. Re-read on every run; nothing freezes it.
_Avoid_: repo setting, pinned value, config (they name the retired `docs/agents/<area>.md` files and `.mkit/config.toml`, ADR 0009)

**Default**:
What a skill uses when the user named no value and there is no **Discovered value**: `merge` style, ~72-char subjects. Not a repo statement: it gives way without comment (a remote refusing `merge`, the user's worktrunk config).
_Avoid_: form default (the retired `mkit init` wizard's pre-selection)

**Remote**:
The one git remote a branch is pushed to and whose GitHub repo its PR is about — a single choice, not a push/PR pair. The one the user names when this clone has it; otherwise `origin` if it exists, else the only remote. When several remotes remain, the skills ask once per run; the answer is not recorded.
_Avoid_: upstream (a branch's tracking ref, or the project in a fork workflow), push target

**Scope**:
The area-of-change in a conventional commit's parentheses (`feat(cli): …`). Repo-specific; discovered from a document naming them (`CONTRIBUTING.md`, commitlint), else from history.
_Avoid_: using "scope" for a commit **Type**

**Type**:
The conventional-commit kind (`feat`, `fix`, `docs`, …). A fixed vocabulary from the spec, never set per repo.

## Relationships

- A setting resolves named by the user → **Discovered value** → **Default** → asked; each area's rule sits in the skill that uses it.
- A gate's **Discovered value** prefers the repo's own task-runner recipe (just, make, Taskfile, deno tasks) over the language's standard command.
- The same **Remote** also decides which HEAD names the default branch.
- Reviewers: a list the user names replaces `create-pr`'s per-path `CODEOWNERS` match; with none, the match runs.
- The spec store is mattpocock's `docs/agents/issue-tracker.md`, read never written.

## Flagged ambiguities

- "default scope types" was used for both **Scope** and **Type** — resolved: a repo sets **Scopes**; **Types** stay fixed.
