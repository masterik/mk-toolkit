---
name: commit
description: >-
  Stage and split local changes into logical Conventional Commits. Use only when the user asks to commit now,
  to split changes into commits, or for a commit message. Never because work looks finished, a commit is merely
  mentioned, or another skill is already committing. Commits only — merge is finish, a PR is create-pr.
model: sonnet
---

# Commit work

Commits that are easy to review and safe to ship: only intended changes, logically scoped, messages saying
what changed and why. This skill only commits — merge is `finish`, a PR is `create-pr`; it runs no quality gate.

Ask only if unclear: one commit or several (unsure → several small ones when changes are unrelated).
Conventional Commits are required. Repo rules (scopes, subject length) are read, not asked.

## Workflow

**0. One call for every read-only fact**, which also opens the run directory. The path is relative to this
skill's directory: resolve it and run it absolute. A key or exit not named here:
`../_shared/references/output-discipline.md`.

```bash
bash ../_shared/scripts/facts.sh commit --run
```
PowerShell (Windows): run it as `../_shared/references/powershell.md` says.

Keep the `run_dir=` literal as `<run-dir>` (no shell variable survives to the next call; re-running `--run`
opens a second directory), `toplevel=` as `<toplevel>`, and `command -v git` as `<git>` — the absolute git
binary for every call whose output you parse or judge (`../_shared/references/git-safety.md`).

Then this repo's commit rules, discovered every run:

- **Scopes** — a repo document naming them (`CONTRIBUTING.md`, `.commitlintrc*`, `commitlint.config.*`) is
  the repo's list: pick from it, or say why none fits. Else the `type(scope):` parentheses in
  `"<git>" -C "<toplevel>" log --format=%s -200`, else the changed paths' top-level directory — a starting
  set, not a rule.
- **Subject length** — the limit commitlint names (`header-max-length`), else ~72 chars; never derived from
  history.

1. **Inspect before staging** — step 0 returned it all.
   - **Never commit on the base.** `branch=` equal to `default_branch=` (or `main`/`master`), or
     `detached=yes` → stop before staging: propose a branch name (`../_shared/references/git-safety.md`,
     "Branches") and create it with `git switch -c <name>` once the user agrees; the changes come along. A repo
     with no commits yet is the exception. `default_branch=unknown` → ask which branch is the default first.
   - Otherwise confirm `branch=` is the intended one (matters with `linked=yes`).
   - Read **both** `unstaged_stat` and `staged_stat`, and the `untracked` list.
   - An `untracked_file_list:` entry ending in `/` (or `/"`, when git quotes the path) is another checkout: never stage it
     (`../_shared/references/git-safety.md`, "Another checkout inside this one"). Nothing else changed → say so and stop.
   - Full diff per file, only for files you must judge — never the whole tree at once.
2. **Decide commit boundaries.** Split feature vs refactor, backend vs frontend, formatting vs logic, tests
   vs prod code, dependency bumps vs behaviour changes. Changes mixed within one file → patch staging.
   - **Large mixed tree (>~10 files or >~400 changed lines): delegate the read**
     (`../_shared/references/agent-delegation.md`). The brief carries the branch, the stats, the file lists
     and the split heuristics above. The subagent writes `<run-dir>/commit-plan.md` and returns only the plan
     — per commit: type(scope), subject, paths, one line of rationale, plus any file needing patch staging —
     under ~20 lines. The brief states the coverage contract below.
   - Read it here instead when smaller, or when **more than ~3 files are mixed** whatever the size.
   - **Coverage contract, whoever made the plan: every path in exactly one commit**, every hunk of a mixed
     file assigned, or named as left out. **Verify the plan by set comparison** against
     `"<git>" -C "<toplevel>" status --porcelain -uall` (step 0's `status:` folds a new directory into one
     entry; its file lists omit lockfiles): same set, no path twice, nothing invented. On a gap in a delegated
     plan, name the missing paths back to the same subagent. Staging, wording and splits stay here.
3. **Stage only what belongs in the next commit.** Whole file: `git add -- "<path>"`. Mixed file: read
   [patch-staging.md](patch-staging.md) and follow it. Never `git add -p` / `git restore --staged -p`
   (interactive).
4. **Review what will be committed.** `"<git>" -C "<toplevel>" diff --cached --stat`, then
   `"<git>" -C "<toplevel>" diff --cached -- "<path>"` **file by file, skipping none, never truncated**.
   Check for secrets or tokens, personal or production data, debug logging, commented-out code, unrelated
   formatting churn. **Then run the secret search** on the staged layer, before every commit:
   `../_shared/references/secret-search.md`. A secret or such data, or a failed search → stop and tell the user
   where, never the value. Only on a removed line → commit, and say it is still in the history, with
   the remedy for how far it got (same file): rewrite a local commit before any push; revoke
   and replace a pushed secret first.
5. **Describe the staged change in 1–2 sentences** (what, why). Can't do it cleanly → too big or mixed:
   back to step 2.
6. **Write the message** (format below). Single line: `git commit -m "<subject>"`. Multi-line: write the
   message with your file tool to `<run-dir>/msg-<n>.txt` (`<n>` = 1, 2, … per commit), then
   `git commit -F "<msgfile>"`. A fresh file per commit, never one reused; never `-v`, never `-F -` with a heredoc.
7. **Repeat** until `"<git>" -C "<toplevel>" status --porcelain` shows only the paths named as left out.

## Message format

```text
<type>(<scope>): <summary>

<What changed.>
<Why it changed.>

<footer — BREAKING CHANGE: … / Closes #123, if needed>
```

Summary imperative and specific. Types: `feat` · `fix` · `docs` · `style` (formatting, no logic) ·
`refactor` · `perf` · `test` · `build` (build system, dependencies) · `ci` · `chore` · `revert`. Breaking:
`!` after type/scope and/or a `BREAKING CHANGE:` footer. A change spanning several scopes omits the scope.
The diff decides type and scope, not the branch name.

## Final report (always)

Confirm hashes with `"<git>" -C "<toplevel>" log --oneline -n <N>` (N = commits made), then, under a bold
verdict (`**Verdict:** 2 commits, tree clean.`; form per `../_shared/references/summary-format.md`):

```
<short-sha>  <type>(<scope>): <summary>
  <what/why, 1 sentence>
```

One block per commit, in order. Name any change deliberately left uncommitted (path, why). Say under its
block when a split was forced (a file committed whole). Then one line on where the rules came from, when there
is anything to say:

```
Scopes: cli, core (from CONTRIBUTING.md) · subject max 100 (from commitlint.config.js)
Scopes: derived from the last 200 commits · subject max ~72 (default)
```


Follow `../_shared/references/git-safety.md`: no config edits, no skipped hooks, no force-push, no AI
attribution; a failed hook → fix it and make a NEW commit.
