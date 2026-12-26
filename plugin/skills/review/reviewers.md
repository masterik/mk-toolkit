# review step 2: the reviewers

## Secret screen, before anything leaves the machine

CodeRabbit and Codex send code to an outside service. First, one fresh subagent (a cheaper model will do) reads
every layer in `scope.md` for secrets (keys, tokens, passwords, connection strings) and personal or production
data. Obvious placeholders and test fixtures are not hits. It returns `clean`, or one `location | kind` line per
hit, **never the value**.

- **A hit, or a screen that failed or never returned → launch no external reviewer.** Their lenses go to Claude
  subagents (fallback, below); the locations lead the report. The user may clear the hits as harmless and ask
  for the external reviewers.
- `clean` covers the reviewed layers only, not the rest of the repo, which Codex can also read.

## Roster

Spawn every reviewer the mode calls for **in one message**, so none sees another's findings.

| reviewer | how to invoke | full | quick |
| --- | --- | --- | --- |
| **CodeRabbit** | the `coderabbit:code-review` skill or the `coderabbit:code-reviewer` agent | its own broad pass (not steerable); map findings onto lenses afterwards | brief asks for `bugs`/`impl` only — best-effort; broader findings are expected |
| **Codex** | the `codex:rescue` skill / `codex:codex-rescue` agent, prompted for a review pass, **`--wait --write` appended**, dispatched from inside the reviewed tree (below) | `bugs`, `impl`, `adversarial` | `bugs`, `impl` only; the brief says skip `adversarial` |
| **Claude** | a subagent over the same diff | `architecture`, `quality`, `tests`, `docs`, `comments` | not run |
| **Built-in `/code-review`** (Claude Code) | a subagent that runs the built-in `code-review` skill (below) | its own correctness pass; map findings onto `bugs`/`impl` | not run |

## Each brief carries

- `<run-dir>/scope.md`, and the paths `<refs>/review-severity.md` plus **its own lens file**:
  `lenses-correctness.md` for Codex (and CodeRabbit in quick), `lenses-craft.md` for Claude. Both only when
  covering for a missing reviewer. An instruction to read them.
- **Pointers, not opinions**: never this session's reasoning about the change or what it expects to be found.
- **Read-only**: no edits, staging or commits; don't run tests, build or linter.
- **Write `<run-dir>/findings-<source>.md`**, one entry per finding, **at most 15**, body under 80 words
  (at the cap, say so and keep the worst):

  ```markdown
  ### Missing await on the user lookup
  - file: src/api/user.ts
  - line: 42-44
  - surface: code · severity: major · confidence: 85 · lens: bugs
  - body: trigger + consequence
  - fix: concrete fix
  ```

  Title, `file`, `surface`, `severity` required; a line or range wherever there is one (no location → never
  merged). `class: open_question` or `class: pre_existing` on the tag line for a non-finding. A reviewer that
  strays from the shape is read for the same fields, never re-spawned.
- **Nothing at or above the bar → write the file empty and say so.** The file is the completion signal:
  present-and-empty = looked, found nothing; absent = never reported.
- **Return at most ten lines**: the path written, counts by `[surface, severity]`, lenses it could not cover.

## Codex: two invocation details

- **`--wait --write`, appended to the task text.** Without `--wait` the agent backgrounds the job and ends its
  turn while Codex still runs. Without `--write` Codex runs read-only and cannot write its findings file. It
  is no licence to edit: the brief still says read-only; the findings file is the one write. The brief also
  says: if it dies, report the error rather than reconstruct findings; never write a placeholder before it
  returns.
- **Codex's writable roots are the launching directory's git toplevel plus `$TMPDIR`**, not a path named in
  the brief. Dispatch with the working directory already inside the reviewed tree.

## Built-in `/code-review`

- Always pass the level: `medium`, plus the scope (range or paths). Without one it reuses the user's last-typed
  level. Never `max` or `ultra`, `--fix` or `--comment`. Not the `coderabbit:code-review` skill or another
  plugin's of the same name.
- It runs inside the subagent, never in this session; the subagent writes the result as
  `findings-code-review.md` in the shape above.
- The subagent checks that every layer in `scope.md` was covered, untracked files included, and reads any missed
  layer itself on `bugs`/`impl`, saying so.
- **No such skill (another host, or it cannot run in a subagent)** → the subagent does the `bugs`/`impl` pass
  itself from `lenses-correctness.md`; the report says the built-in did not run.

## Fallback and the wait bound

Quick's narrower roster is **by design**, not a missing reviewer. A reviewer that was launched and then
errored, went silent or came back unusable: redistribute its lenses to an available reviewer and **note both
facts in the summary**. Neither external tool available: one Claude
subagent takes `lenses-correctness.md` (quick: `bugs`/`impl` only), beside the rest of the mode's roster. Never claim a tool ran
when it did not; never report a partial review as clean.

A silent source: ask once what happened (*job errored* / *ran but did not write* / *returned prose* /
*genuinely zero*). Still no file after ~10 minutes → declare it **missing**, redistribute its lenses, go on,
and say in the summary which lenses went uncovered. Never poll repeatedly.
