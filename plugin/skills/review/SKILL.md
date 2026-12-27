---
name: review
disable-model-invocation: true
description: >-
  Review local uncommitted changes, recent commits or a branch for bugs, code smells and wrong docs, with fresh
  subagents: the built-in /code-review, plus CodeRabbit and Codex when installed. Verifies findings, applies safe
  fixes. Trigger on "review my changes", "review the diff", "review this branch", "review last N commits", "run
  codex and coderabbit", or before a commit/PR. Local work only — not for GitHub PRs.
argument-hint: "[range | paths] [without <reviewer>]"
model: opus
---

# Review changes (find → verify → fix)

Fresh reviewers find, a fresh verifier judges, this session fixes what is safe and asks about the rest. Never
collapse the stages: this session may have written the code, so it neither reviews nor judges. **Never read a
diff into this session.** Every subagent is fresh, never a fork of this conversation.

Not covered, and the report says so: whether the change does what a spec asked, whether tests are missing or weak,
and, when only code changed, whether it made any docs stale. `review` runs no gate.

## 1. Scope

**What**: uncommitted changes (default when dirty) or commits (`HEAD~3..HEAD`; a branch: `<merge-base>..HEAD`
from `git merge-base <base> HEAD`, or the base's newer commits read as removals), limited to any paths the user
names. Both in play → ask which, or review both. Nothing in scope → say so and stop.

One call; the path is relative to this skill's directory — resolve it and run it absolute
(`../_shared/references/output-discipline.md`):

```bash
bash ../_shared/scripts/facts.sh review --run --range <range>
```
PowerShell (Windows): run it as `../_shared/references/powershell.md` says.

Omit `--range` for uncommitted changes. Keep `run_dir=` as `<run-dir>`; re-running `--run` opens a second
directory.

Write `<run-dir>/scope.md`: the range, the paths, the file list split into **docs** (Markdown and other prose,
skills and agent instructions included) and **code** (everything else), and **one diff command per layer** in
scope:

| layer | command |
| --- | --- |
| commits | `git diff <range>` |
| staged | `git diff --cached` |
| unstaged | `git diff` |
| untracked | `git ls-files --others --exclude-standard`, then read each file whole |

The user named paths → end every command with `-- '<path>' …`, and keep only those paths in the file list
(`facts.sh` lists the whole change).

Never `git diff HEAD` for uncommitted work: it omits new files and hides a staged edit undone in the tree.

## 2. Find

**Search for secrets first, in every review**: `../_shared/references/secret-search.md`, every layer in scope. Write
the hits to `<run-dir>/findings-secrets.md` in the reviewers' format, severity critical. **A hit or a failed search
→ no external reviewer runs**; the others still do. The user may clear the hits as harmless and ask for them.

Read [reviewers.md](reviewers.md): each reviewer's brief, the findings file, failures. Brief rules: `../_shared/references/agent-delegation.md`.

| reviewer | looks for | runs |
| --- | --- | --- |
| **bugs** | wrong behaviour, through the built-in `/code-review` | code changed |
| **smells** | the smell list, and the repo's own written rules | code changed |
| **docs** | claims that don't match reality, contradictions | docs changed |
| **CodeRabbit**, **Codex** | anything wrong, broadly | installed, signed in, and no secret found |

The user can leave any out ("without Codex") or name the only ones to run. Spawn every reviewer **in one
message**, so none sees another's findings.

## 3. Verify

**Never verify in this session, however few the findings.** Only exception: a host with no
subagents (`reviewers.md`). Every file empty → skip to step 5. Otherwise spawn
one fresh subagent (strongest model) with `scope.md`, the `findings-*.md` paths and the absolute path of
[verify.md](verify.md), which it follows: it merges duplicates, judges each finding against the code, and writes
`<run-dir>/verified.md`. More than ~20 findings → split the changed files between 2–4 verifiers in one message,
each with its own output file (`verified-<n>.md`) and first id (`F1`, `F101`, …); the last also takes findings
outside the listed files.

**Check the tally**: findings in = the secret hits + the sum the reviewers reported, and in + extra from splits = `F` entries +
merged away + not worth it + rejected. A gap goes back to the same verifier; what stays unjudged is reported as unverified,
above the findings.

## 4. Fix

- **Safe → fix**: unambiguous, small, behaviour-preserving, or a clearly correct missing check.
- **Risky → ask first**: changes intended behaviour, a public contract, data or migrations, concurrency or
  security posture; or a refactor beyond the finding's site (most smells).
- **A secret** → ask, never edit: the finding's remedy depends on how far it got (`secret-search.md`).
- **`question`** → ask, never edit. **`pre-existing`** → report, leave alone.

Every fix passes three checks:

1. **Sweep for the shape, not the site.** Name the defect as a construct ("a switch testing only one end") and
   search the repo for the pattern. Fix every occurrence in the changed code; report the others.
2. **Enumerate what you touched**: every enum value, branch, copied field and error case (absent, malformed,
   empty), not only the one that prompted the fix. A docs fix: every file stating the same fact.
3. **Re-read the finding, then the fix**: it must remove the mechanism named, not just the example.

Fixes go to the working tree only. Do not commit unless asked; `../_shared/references/git-safety.md` applies.

## 5. Report

Form: `../_shared/references/summary-format.md`. In order:

1. The verdict in one bold line: `**Verdict:** 3 findings — 2 fixed, 1 needs your decision.`
2. Anything that weakens it: a reviewer that failed or was held back, secrets found (location and kind,
   never the value) or a search that failed, unverified findings. **Never call a partial review clean.**
3. The findings: `id | severity | file:line | problem | status` (`fixed`, `needs decision`, `skipped`), by
   severity. Below the table, for each one not self-evident from its row: trigger, consequence, fix, and the
   reviewers when more than one raised it.
4. Pre-existing problems, and findings skipped or judged not worth fixing: one line each, with the reason. The
   number rejected.
5. Scope: the range or layers, who ran and who was not installed, not signed in or left out; not checked: spec fit, test
   quality, docs left stale (when the docs reviewer didn't run), and the gate (fixes are unbuilt and untested here); the run directory.
6. The decisions, last: per risky finding or question, the proposed fix, the alternative, and leaving it as is.
   None → "nothing needed from you".
