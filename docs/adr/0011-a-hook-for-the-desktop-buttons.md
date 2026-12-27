# ADR 0011 — One hook, for the desktop app's Commit and Create PR buttons

**Status:** accepted · **Date:** 2026-12-27
**Decision 5 amended by** [ADR 0012](0012-always-on-writing-rules.md) (2026-12-27): four scripts, three hook events.
**Amends** [ADR 0006](0006-standalone-skills-optional-binary.md) ("What `plugin/` may run": no hooks, exactly
two scripts), [ADR 0008](0008-drop-the-binary.md) decisions 1 and 5 and its CI consequence, and
[ADR 0010](0010-mods-in-this-repo.md) decision 4, which repeats it.

## Context

The Claude desktop app's buttons send fixed prompts: Commit the sentence "Commit the working tree changes with
a sensible message.", Create PR a `<create-pr-command>` block. Neither names mkit, and no setting to change
them was found, so a click skips the skills' checks (base branch, secret search, quality gate).

`commit` and `create-pr` became model-invocable for this, but Claude still has to choose them, and they need
rules for a click: don't ask for confirmation, and let the block decide target and draft state. Those rules sat
in the maintainer's `~/.claude/CLAUDE.md`. A plugin can't ship `CLAUDE.md` rules, so other users had neither.

## Decision

1. **`plugin/` ships one hook**: `hooks/hooks.json`, event `UserPromptSubmit`, no `matcher` (the event ignores
   it), running `hooks/desktop-buttons.sh`. On a button's prompt it adds the instruction to load the skill, plus
   the click rules. On any other message it prints nothing.
2. **It only reads**: no file, git, network or state; no parser needed. It always exits 0.
3. **Exact match only.** Quoting or extending a button's prompt is not a click. The Create PR
   block matches from its opening tag to its closing tag, with nothing before or after.
4. **The click rules live in the script only**, not in the skills: they apply to nothing else.
5. **The limit becomes three scripts and one hook.** Another of either needs an ADR. `Stop`/`SubagentStop`
   stay ruled out.

## Rejected

- **Skill descriptions alone**: Claude may skip the skill, and the click rules would cost both skills space.
  They stay as the fallback where hooks are off (`disableAllHooks`, org policy).
- **A README snippet for `~/.claude/CLAUDE.md`**: each user has to paste it, and it goes stale.

## Consequences

- The script starts on every message: about 4 ms on an Apple silicon Mac; not measured on Windows.
- If the app rewords the Commit prompt, that button silently works as it did without mkit. Update the script
  and its test.
- On Windows without Git Bash the hook can't run; mkit's skills already need it.
- Codex and Copilot CLI may load the hook too (Codex asks to trust it first). Their messages never match;
  not tested there.
