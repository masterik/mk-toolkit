# review step 2: the reviewers

## Every brief carries

- The path of `scope.md`, this file's absolute path, and the section to follow besides this one. **Pointers, not
  opinions**: never this session's reasoning about the change or what it expects to be found.
- **Read-only**: no edits, staging or commits; no tests, build or linter. The findings file is the one write.
- Cover **every layer** in `scope.md`; read callers and neighbouring files as needed.
- **Report secrets and personal or production data in the change** (critical), whatever you were sent to look for:
  the pattern search only finds known shapes. Location and kind, **never the value**.
- **Write `<run-dir>/findings-<reviewer>.md`**, at most 15 findings (at the cap, say so and keep the worst):

  ```markdown
  ### Missing await on the user lookup
  - where: src/api/user.ts:42-44
  - severity: major
  - problem: trigger + consequence, under 80 words
  - fix: concrete fix
  ```

  Add `- class: pre-existing` for a problem the change neither introduced nor exposed, `- class: question` for
  one that needs the user's decision, not an edit.
- **Nothing found → write the file empty and say so.** Present and empty = looked, found nothing; absent = never
  reported.
- **Return at most ten lines**: the path, the number of findings by severity, what it could not cover.

**Severity** is what goes wrong when it runs: **critical** — data loss, a security hole, a crash users reach;
**major** — wrong behaviour or a broken contract; **minor** — real but contained. A smell is always minor. Prose
is minor too, except instructions a machine or agent executes: rate those by what the reader then does wrong.

**Not a finding**: style and wording, hypotheticals, anything a linter or compiler catches, a rule the code
silences on purpose, a missing test, the plain point of the change.

## bugs

Runs the built-in `/code-review` skill inside the subagent, never in the calling session.

- Always pass the level: `medium`, plus the scope (range or paths). Without one it reuses the user's last-typed
  level. Never `max` or `ultra`, `--fix` or `--comment`. Not `coderabbit:code-review` or another plugin's skill of
  the same name.
- Check that it covered every layer, untracked files included; read any missed one yourself and say so.
- **No such skill (another host, or it cannot run in a subagent)** → do the pass yourself, and say the built-in
  did not run: logic wrong at the boundaries, missing values, races, resources and state on the error path,
  dropped errors, callers left behind by a changed contract, unvalidated input. Name the input or sequence that
  triggers each one; no trigger, no finding.

## smells

**The repo's own rules.** Read `CLAUDE.md`/`AGENTS.md`, the docs they link for the changed area, comments on the
changed code, and two or three neighbouring files. Report where the change breaks a written rule or a settled
pattern, **citing the rule or the `file:line` it contradicts**. No citation → a preference; leave it out. Project
rules override the list below.

**Smells** (Fowler, *Refactoring*):

| smell | looks like | usual fix |
| --- | --- | --- |
| mysterious name | the name doesn't say what it does or holds | rename |
| duplicated code | the change repeats logic that exists (cite the copy) | extract or reuse |
| speculative generality | an extension point, option or fallback nothing uses | delete |
| feature envy | a method working mostly on another type's data | move it to that data |
| data clumps | the same few values always passed together | one type |
| primitive obsession | a bare string or number standing for a domain concept | a small type |
| repeated switches | the same branching on one type in several places | polymorphism or one shared map |
| shotgun surgery | one logical change needs edits in many files | gather it in one module |
| divergent change | one module changes for unrelated reasons | split it |
| message chains | `a.b().c().d()` through objects the caller shouldn't know | hide the walk |
| middle man | a type that mostly forwards | call the target |
| refused bequest | a subtype ignoring or disabling what it inherits | composition |

A smell is a **judgement call**: report it only when the change introduces or worsens it **and** you can name the
next change it makes harder or riskier. Start the title with the smell's name.

## docs

Check claims against the repo, never by running something that changes state:

- a path, link, anchor, command, flag, symbol or example that doesn't exist or doesn't behave as stated;
- one fact stated differently in two places: indexes, lists, cross-references, step numbers;
- text the change made stale, **in untouched files too** (that belongs to the change, not pre-existing);
- in agent instructions: steps that contradict, leave a gap, or need context the reader won't have; a description
  that doesn't match what the skill does;
- a breach of the repo's own rules for docs, cited.

## CodeRabbit, Codex

Installed = the plugin's agent or skill, else the CLI on `PATH`. Neither → not run, named in the report, no
failure. **Check the sign-in before spawning**: `codex login status`, `coderabbit auth status`; go by the text, not
only the exit code, and never repeat account details. Signed out, or no answer → not run, named in the report.
Never install, sign in or change their config. They send code to an outside service, and Codex can read the whole
repo, not only the change. One subagent each; it maps the output onto the findings
file (the Codex plugin excepted: there Codex writes the file itself). A tool that can't express the scope (a range, paths) → skip it and say so.

- **CodeRabbit**: `coderabbit:code-reviewer` agent or `coderabbit:code-review` skill; else the CLI,
  `coderabbit review --agent` with `--uncommitted --include-untracked` (without the second it skips new files) or
  `--committed --base-commit <sha>`.
- **Codex** plugin: the `codex:codex-rescue` agent (`codex:rescue` skill), launched **from inside the reviewed
  tree**, asked for bugs and "how would this break in production?". **`--wait --write`, appended to the task
  text**: without `--wait` it ends its turn while Codex still runs; without `--write` Codex can't write its
  findings file. The brief still says read-only, and to report an error rather than reconstruct findings.
- **Codex** CLI: `codex review --uncommitted`, `--base <branch>` or `--commit <sha>`.

## When a reviewer fails

For the calling session:

- **bugs, smells or docs** errored or came back unusable → spawn it once more, fresh. Still nothing → missing.
- A silent one: ask once what happened. **Still no file after ~10 minutes → missing.** Never poll, and never
  create its file for it.
- Missing reviewers and what went unchecked lead the report. Never claim a tool ran when it did not.
- **A host with no subagents** → do each pass here, one after the other, then verify here, and say the review was
  not independent.
