# Skill invariants: checklist and rationale

Skills hold instructions; the *why* lives here (#47), for rules that don't explain themselves. Each row is one
rule the skills must keep, and the line that still enforces it, as `file` · "a phrase on that line" (paths under
`plugin/skills/`). A row whose phrase no longer matches is a rule that was cut or moved: fix the row or restore
the rule — never drop it silently. Check: every phrase greps (`grep -F`) in its file. Numbers are never reused,
so gaps are normal.

Size budget (#47): each `SKILL.md` ≤ ~8 KB; a happy-path `commit`/`create-pr`/`finish` run loads ≤ ~6K tokens of
skill text (SKILL.md plus the references it reads). Links sit at the step that uses them; no up-front
reference lists.

## Design rules

No skill loads `workflow-contract.md` at run time: these hold a skill while it is being written, not while it
runs.

| # | rule | stated at |
| --- | --- | --- |
| A1 | Steps are entry-capable: any order, any subset | `_shared/references/workflow-contract.md` · "it runs first, in" |
| A2 | Discover, derive a thin version, never demand | `_shared/references/workflow-contract.md` · "Discover, then derive. Never demand." |
| A3 | Never send the user to another step; never run a downstream one | `_shared/references/workflow-contract.md` · "No step sends the user to another step." |
| A4 | Name what was assumed | `_shared/references/workflow-contract.md` · "Say what you assumed" |
| A5 | A missing source is one fewer input, never a stop | `_shared/references/workflow-contract.md` · "A missing source is one fewer input, never a" |

## From AGENTS.md

| # | invariant | enforced at |
| --- | --- | --- |
| A12 | Scripts run as `bash <path>`, resolved against the SKILL.md directory | `_shared/references/output-discipline.md` · "against the directory of the `SKILL.md` you" |
| A13 | Shared links stay relative | `_shared/README.md` · "Keep the relative links intact" |
| A14 | Both diff stats are read | `commit/SKILL.md` · "Read **both** `unstaged_stat` and `staged_stat`" |
| A15 | Unresolvable `--base`/`--range` exits 1 | `_shared/references/output-discipline.md` · "an unresolvable `--base`/`--range`" |
| A16 | `notes:` carries causes; report it as given | `_shared/references/output-discipline.md` · "a cause and its remedy" |
| A17 | Never hardcode `origin`; one resolver | `_shared/references/remote.md` · "never hardcode" |
| A18 | `remote_choice=ask` → ask once, re-run facts with `--remote`, without `--run` | `_shared/references/remote.md` · "**Then re-run the facts for the answer**" |
| A19 | A `--remote` the clone lacks falls back, reported verbatim | `_shared/references/remote.md` · "report it verbatim and carry on" |
| A20 | `gh` gets `--repo <remote_repo>` unless `none` | `_shared/references/remote.md` · "**Name the repo to `gh` whenever `remote_repo=` is not `none`**" |
| A21 | Nothing writes into the work tree; run files in `<run-dir>` under `$TMPDIR` | `_shared/references/output-discipline.md` · "no skill writes its own files into the work tree" |
| A22 | No `$RUN_DIR`; carry the literal; never re-run `--run` | `_shared/references/output-discipline.md` · "**There is no `$RUN_DIR`.**" |
| A23 | `mktemp` always gets a template | `_shared/references/output-discipline.md` · "always gets a template" |
| A24 | Never `/tmp`, never `~/.claude` | `_shared/references/output-discipline.md` · "never the literal `/tmp`, never `~/.claude/…`" |
| A26 | Gate commands discovered, never hardcoded | `_shared/references/quality-gate.md` · "**Nothing is hardcoded**" |
| A27 | Scopes discovered; a file's list is never re-derived | `commit/SKILL.md` · "the repo's list: pick from it, or say why none fits" |
| A28 | Reviewers discovered, never hardcoded | `create-pr/SKILL.md` · "Never hardcode handles" |
| A29 | Default branch always protected; kept names add, never substitute | `cleanup/SKILL.md` · "the default branch (always, whatever" |
| A30 | A kept branch is never a merge target | `cleanup/SKILL.md` · "a kept branch is never a merge target" |
| A31 | `clean=error` is not clean | `cleanup/SKILL.md` · "unreadable is not clean" |
| A32 | `merged-pr` is verified against the branch's content | `cleanup/SKILL.md` · "verified against this branch's content" |
| A33 | Parsed git output uses the absolute `<git>` | `_shared/references/git-safety.md` · "**absolute path of the real git binary**" |
| A34 | Inline shell: plain calls, no `$(…)`/pipes/heredocs/`&&`; never a program assembled at runtime | `_shared/references/git-safety.md` · "no `$(…)`, no pipes, no heredocs, no `&&` chains"; "Never assemble a program at runtime" |
| A38 | `explain` runs nothing with side effects, `shorten` runs no commands (edits only the file named); `recap` writes nothing | `explain/SKILL.md` · "Never edits, stages, commits or runs anything with side effects"; `recap/SKILL.md` · "No `--run`: recap writes nothing."; `shorten/SKILL.md` · "Runs no commands, opens no run directory, works outside a repository"; "Touch only" |
| A39 | No AI attribution anywhere | `_shared/references/git-safety.md` · "add AI/Claude co-authorship" |
| A40 | A host-only tool or model is a tip with a fallback, never a requirement | `_shared/references/summary-format.md` · "**No such tool** (Codex outside Plan mode"; `_shared/references/worktree.md` · "no such tool (another host) → `git-worktree`"; `_shared/references/agent-delegation.md` · "| the strongest available |" |
| A41 | From PowerShell, scripts run under Git's own `bash.exe` by path, never a bare or WSL `bash`; no Git Bash → stop with the install remedy | `_shared/references/powershell.md` · "never a bare `bash`" |
| A42 | PowerShell: `&` before a quoted command path, every data argument single-quoted, no `>` into a file a tool reads | `_shared/references/powershell.md` · "A quoted path that starts a command needs `&`"; "Single-quote every data argument"; "Never redirect a command's output into a file the next command reads" |

## Edge cases

| # | rule | enforced at |
| --- | --- | --- |
| C1 | A staged diff is read file by file, never truncated | `commit/SKILL.md` · "**file by file, skipping none, never truncated**" |
| C2 | No interactive `add -p`; no `-F -` heredoc | `commit/SKILL.md` · "Never `git add -p`"; "never `-v`, never `-F -` with a heredoc" |
| C3 | Patch and message files are fresh (numbered, never reused), never named after the source | `commit/patch-staging.md` · "never named after the source file"; `commit/SKILL.md` · "A fresh file per commit, never one reused" |
| C4 | Hunks sharing lines are not split; say so | `commit/patch-staging.md` · "**Hunks that share lines are not split.**" |
| C6 | A gap goes back to the same subagent | `_shared/references/agent-delegation.md` · "**On a gap, send the missing paths back to the same subagent**" |
| C7 | Hunk-level judgement is never delegated (>~3 mixed files) | `commit/SKILL.md` · "**more than ~3 files are mixed**" |
| C8 | Subject length never derived from history | `commit/SKILL.md` · "else ~72 chars; never derived from" |
| C9 | `pr=` is tested for a URL, not non-emptiness | `create-pr/SKILL.md` · "Test for a URL, not non-emptiness." |
| C10 | Re-count commits after an inline commit | `create-pr/SKILL.md` · "If step 1 committed, re-count" |
| C11 | Never load the branch diff to write prose | `_shared/references/output-discipline.md` · "**Never load a full branch diff to write prose.**" |
| C12 | User-named reviewers → skip `CODEOWNERS` | `create-pr/SKILL.md` · "skip `CODEOWNERS` (no cross-check)" |
| C13 | Gate reuse: one rule, never reported as `gate=ok` | `_shared/references/quality-gate.md` · "### Reusing a pass — one rule" |
| C14 | A `check` recipe covering less falls through | `_shared/references/quality-gate.md` · "**Row 1 — read the recipe first.**" |
| C15 | Unparseable manifest = undetected, never a pass | `_shared/references/quality-gate.md` · "the gate is **undetected**, never a pass" |
| C16 | Diagnosis subagent is read-only, ≤15 lines | `_shared/references/quality-gate.md` · "**returns at most 15 lines**" |
| C17 | Never merge with uncommitted changes | `finish/SKILL.md` · "**Never merge with uncommitted changes.**" |
| C18 | Remote resolved before routing on `pr=` | `finish/SKILL.md` · "**before routing**" |
| C19 | Default merge style gives way silently | `finish/SKILL.md` · "It is not a repo statement" |
| C20 | Unknown named style → one line, then default | `finish/SKILL.md` · "A style `finish` doesn't know" |
| C21 | Named style refused by the remote → report, never substitute | `finish/pr-merge.md` · "**report it, never substitute**" |
| C22 | Push explicitly to `<remote>`, never a bare `git push` | `finish/pr-merge.md` · "Never a bare `git push`" |
| C23 | No `--admin` unasked | `finish/pr-merge.md` · "Never `--admin` unless the user explicitly asks." |
| C24 | PR refusal → never a local-merge fallback | `finish/pr-merge.md` · "never fall back to a local merge" |
| C25 | Only `state=MERGED` licenses deletion | `finish/pr-merge.md` · "Only `state=MERGED` proceeds." |
| C26 | `--delete-branch` may already have removed the local branch | `finish/pr-merge.md` · "\"already gone\" is not a failure" |
| C27 | Claude Code worktree: ExitWorktree (other hosts: `git-worktree`), `discard_changes: true`; never `git worktree remove` it from inside | `finish/pr-merge.md` · "`discard_changes: true`"; "No such tool (another host): as `git-worktree`."; `_shared/references/worktree.md` · "never `git worktree remove` it from inside itself" |
| C28 | Stack: `gh stack merge`, never `gh pr merge` | `finish/pr-merge.md` · "**`gh stack merge`, never `gh pr merge`**" |
| C29 | Stack: signed commits required → stop | `finish/pr-merge.md` · "Base requires signed commits" |
| C30 | Stack: delete every merged layer after its own check | `finish/pr-merge.md` · "**for every PR the merge carried**" |
| C31 | Stack: `gh stack sync` force-pushes → ask first | `finish/pr-merge.md` · "ask before `gh stack sync`" |
| C32 | `gh stack` absent → stop with its install line | `_shared/references/stacked-prs.md` · "never fall back to" |
| C33 | Verify against the surviving root after a worktree removal | `finish/SKILL.md` · "`<surviving-root>` once (`primary=`)" |
| C36 | Review: never read a diff into the main session | `review/SKILL.md` · "diff into this session.**" |
| C37 | Review: an empty findings file means "looked, found nothing" | `review/reviewers.md` · "**Nothing found → write the file empty and say so.**" |
| C38 | Codex: `--wait --write`, launched inside the reviewed tree | `review/reviewers.md` · "**`--wait --write`, appended to the task"; "launched **from inside the reviewed" |
| C39 | Silent reviewer: ask once, ~10 min, then missing | `review/reviewers.md` · "**Still no file after ~10 minutes → missing.**" |
| C40 | A missing reviewer is reported, never faked; a partial review is never clean | `review/reviewers.md` · "create its file for it"; `review/SKILL.md` · "**Never call a partial review clean.**" |
| C41 | Every raw finding is accounted for: listed, merged or rejected | `review/SKILL.md` · "**Check the tally**"; `review/verify.md` · "In + splits = the other four added up." |
| C42 | Spec fit, test quality, and docs made stale by a code-only change are out of scope, and the report says so | `review/SKILL.md` · "Not covered, and the report says so" |
| C44 | Review never commits unasked | `review/SKILL.md` · "Do not commit unless asked" |
| C54 | Never commit on the base; stop before staging and propose a branch | `commit/SKILL.md` · "**Never commit on the base.**" |
| C55 | Coverage is checked by set comparison against `git status -uall` for every commit plan, delegated or not | `commit/SKILL.md` · "**Coverage contract, whoever made the plan"; "**Verify the plan by set comparison**" |
| C56 | PR test evidence is only what ran or a commit records | `create-pr/SKILL.md` · "**How tested is evidence, never a claim**" |
| C57 | A created PR is read back against the preview | `create-pr/SKILL.md` · "**Read it back**" |
| C64 | Only `commit` and `create-pr` are model-invocable, and only on an explicit request | `commit/SKILL.md` · "Use only when the user asks to commit now"; `create-pr/SKILL.md` · "Use only when the user asks to create or" |
| C58 | Review: secrets are searched in every review; a hit or a failed search holds back external reviewers | `review/SKILL.md` · "**Search for secrets first, in every review**"; "no external reviewer runs**" |
| C65 | Secret search: each commit, not only the net diff; an error is not "none"; never the value | `_shared/references/secret-search.md` · "**Each commit, not only the net diff**"; "**a failed search, never "; "**Never repeat the" |
| C66 | Commit: the secret search runs on the staged layer before every commit | `commit/SKILL.md` · "**Then run the secret search**" |
| C67 | CodeRabbit and Codex: sign-in is checked before spawning | `review/reviewers.md` · "**Check the sign-in before spawning**" |
| C59 | Review: one diff command per layer, never `git diff HEAD` | `review/SKILL.md` · "Never `git diff HEAD` for uncommitted work" |
| C60 | Review: verdicts come from a fresh subagent, however few findings | `review/SKILL.md` · "**Never verify in this session, however few the findings.**" |
| C61 | Built-in `/code-review`: explicit `medium`, in a subagent, with a fallback | `review/reviewers.md` · "Always pass the level: `medium`"; "**No such skill (another host, or it cannot run in a subagent)**" |
| C62 | A smell is minor and names the next change it makes harder | `review/reviewers.md` · "A smell is a **judgement call**"; "A smell is always minor." |
| C63 | The verifier adds no findings and fixes nothing | `review/verify.md` · "**Don't look for new problems**" |
| C45 | Cleanup: every `-D` states its proof | `cleanup/SKILL.md` · "stating the proof as you run it" |
| C46 | Cleanup: `origin=claude-code` worktree → ask | `cleanup/SKILL.md` · "a worktree with `origin=claude-code`" |
| C47 | Cleanup: a missing remote ref is not divergence | `cleanup/SKILL.md` · "never report \"couldn't find remote ref\" as divergence" |
| C51 | Recap: `pushed=` only says an upstream is set | `recap/SKILL.md` · "**`pushed=` only says whether an upstream is set.**" |
| C52 | Recap: a review covers only the commits it saw | `recap/SKILL.md` · "**A PR review is current only for the commits it saw.**" |
| C53 | No answer to a question = do nothing | `_shared/references/summary-format.md` · "**No answer, or an unclear one, is \"do nothing\"**" |
| C68 | Never commit or push straight to the default branch | `_shared/references/git-safety.md` · "commit or push directly to" |
| C69 | Never force-push unasked | `_shared/references/git-safety.md` · "**NEVER** force-push" |
| C70 | No destructive command without a request or a stated reason | `_shared/references/git-safety.md` · "**NEVER** run destructive commands" |
| C71 | Never edit git config | `_shared/references/git-safety.md` · "**NEVER** update git config" |
| C72 | Never skip hooks unasked; a failed hook → fix, new commit; never amend a pushed commit | `_shared/references/git-safety.md` · "**NEVER** skip hooks"; "**fix the problem, make a NEW commit.**"; "Never `--amend` a pushed commit" |
| C73 | Another checkout inside this one is not a change, and is never staged | `_shared/references/git-safety.md` · "a `??` entry still ending in `/` is another checkout"; `commit/SKILL.md` · "is another checkout: never stage it"; `finish/SKILL.md`, `create-pr/SKILL.md` · "Another checkout inside this one is not a change"; `finish/SKILL.md` · "**But removing this worktree would delete it**"; "step 5 must force the removal on either path" |

## Why (moved out of the skills)

- **Pinned `<git>` (A33).** A `PreToolUse` hook (`rtk`) rewrites `git status`/`git diff` into a compacted
  summary that reads exactly like the tree; approving a commit off it is the failure. An absolute git path
  is not rewritten, and the worktree-isolation guard refuses wrappers (`rtk git …`) outright. Quotes stay
  because `~/My Projects` splits `-C`.
- **Shell shape (A34, C2).** The isolation guard refuses `python3 - <<'PY'`, `node -e`, `bash -c` over
  generated text ("cannot be shown not to be git"); a permission gate was measured denying `git commit -F -`
  with a heredoc body. Plain single calls also run under PowerShell (#58). An improvised splitter once nearly
  got committed into a user's repo.
- **Both stats (A14).** A bare `git diff --shortstat` is empty on a fully staged tree, which reads as clean.
- **Nested checkout (C73).** Claude Code puts worktrees in `.claude/worktrees/`; where that is not ignored, `facts.sh`
  says `clean=no` with no file to commit. `clean=` stays raw on purpose: removing the outer worktree would delete the
  inner one, so a removal must still see it. `finish` asks before the merge, because its PR path removes the
  worktree with `discard_changes: true`, which skips the dirty-tree check. After a yes the removal is forced: a plain
  `git worktree remove` refuses a worktree that holds another checkout.
- **Fresh temp files (C3, A23).** A reused patch name staged another file's hunks; a reused message file
  committed the previous message. `mktemp` with no template resolves the Darwin per-user temp dir and
  ignores `$TMPDIR`. Numbered, not `mktemp`: PowerShell has none (#58).
- **PowerShell (A41, A42, #58).** `powershell.md` gives the reasons beside the rules; measurements are in
  [`other-agents.md`](other-agents.md#known-gaps).
- **Plan coverage (C6, C7, C55).** A delegated commit plan once dropped a changed file; re-reading the diff in the
  main session paid for the delegation twice. Per-hunk assignment does not survive a 20-line budget.
- **`pr=` sentinels (C9).** Every sentinel is non-empty; a non-empty test showed `none` as a PR. A failed
  lookup is `gh-error`, never `none`: `none` is what `create-pr` opens a PR on, and what `finish` merges locally on.
- **Model-invocable `commit` and `create-pr` (C64).** The Claude desktop app's buttons send their own prompts:
  Create PR a `<create-pr-command>` block (shown as `/create-pr`), Commit the plain sentence "Commit the working
  tree changes with a sensible message." Neither has the skill's checks, or a setting to change it. The
  hook `plugin/hooks/desktop-buttons.sh` hands both to these skills and carries the rules for a click
  ([ADR 0011](adr/0011-a-hook-for-the-desktop-buttons.md)), but only the model can load them. They commit and push, so
  the descriptions rule out every looser trigger.
- **Explicit push (C22).** `pushed=yes` only proves *some* upstream, possibly on another remote.
- **`state=MERGED` (C25).** `gh pr merge` success can mean "enqueued" or "auto-merge enabled"; deleting the
  only copy of a branch on that signal risks losing it. A squash/rebase merge leaves the local branch looking
  unmerged, so the confirmed state is the stated reason for `-D`.
- **Report, never substitute (C21).** The user asked for that style; a silent substitution merges a shape
  they did not ask for.
- **Unknown style (C20).** Falling back silently leaves the only symptom a merge shape the user thought they
  had chosen.
- **Stacks (C28–C32).** GitHub refuses the synchronous merge for a stacked PR; merging layer *k* merges every
  layer below atomically; the server-side rebase is unsigned.
- **Surviving root (C33).** The feature worktree directory is gone after removal; a call pinned to it, or a
  cwd inside it, fails instead of verifying.
- **Review independence (C36–C41, C44, C60).** A full review is tens of thousands of tokens; reviewers that see each
  other anchor; a reviewer that fixes anchors on itself; the session that wrote the code judges findings against it
  worst, however few. An absent findings file and an empty one mean
  different things downstream. `codex:codex-rescue` must not poll a job it backgrounded and, without
  `--wait`, ends its turn while Codex runs; without `--write` Codex runs read-only and the write fails with
  "session filesystem policy prohibits writes".
- **What `review` leaves out (C42).** Spec fit and test quality are left for a future `validate` skill (no issue
  yet); the report names them so silence isn't read as approval.
- **Secret search (C58, C65, C66).** A secret is a problem whether or not an outside service sees the change, so
  the search runs in every review and before every commit. It replaced a screening subagent: about 160,000 tokens
  a run, and its only hit was the author line of a public manifest, unchanged by the change. `-G` skips unchanged
  lines. Personal data has no pattern: reviewers report it, too late to hold back CodeRabbit and Codex (accepted).
  Measured: a secret added and removed inside a branch shows in `git log -G`, not in `git diff -G`.
- **Sign-in first (C67).** An installed, signed-out tool costs a subagent only to fail. `codex login status` exits
  1 when signed out; what `coderabbit auth status` exits with was not checked, hence "go by the text".
- **Layers (C59).** `git diff HEAD` nets staged and unstaged edits: a staged edit undone in the tree shows as no
  change while the next commit still contains it. No `git diff` lists untracked files.
- **Built-in level (C61).** With no level, `/code-review` reuses the one the user typed last, which can be a
  costly one.
- **No zero-context patches (C4).** `git diff -U0` with `git apply --unidiff-zero` splits finer, but dropping an
  earlier hunk silently shifts the later ones: measured, a line meant to follow line 8 landed after line 11,
  exit 0.
- **Cleanup `-D` (C45).** `-d` checks against whatever is checked out — a `merged` branch may be an
  ancestor of `develop` while you stand on `main`; a `merged-pr` branch is by definition not a local ancestor.
- **Protected paths (A24).** `~/.claude` is a protected region: an allowlist entry there looked right and
  did nothing.
- **Host-neutral wording (A40, #55).** A skill that requires a tool the host lacks stalls there: name the
  capability, mark the Claude Code tool as one way to get it, give the fallback. Who lacks what:
  [`other-agents.md`](other-agents.md).
