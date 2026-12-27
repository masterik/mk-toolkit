# ADR 0012 — Writing rules in every session, by hook

**Status:** accepted · **Date:** 2026-12-27
**Amends** [ADR 0011](0011-a-hook-for-the-desktop-buttons.md) decision 5 (three scripts and one hook), and so the
same limit in [ADR 0006](0006-standalone-skills-optional-binary.md), [ADR 0008](0008-drop-the-binary.md) and
[ADR 0010](0010-mods-in-this-repo.md).

## Context

The maintainer wants one writing style, derived from ASD-STE100 (Simplified Technical English), in everything an
agent writes while mkit is installed, chat replies included. A skill applies only when it is loaded, and a plugin
can't ship `CLAUDE.md` or `rules/` files that load.

## Decision

1. **The rules are one file**, `plugin/hooks/writing-rules.md`: generic, no project's terms or language, under
   2,000 bytes (tested), because every session and subagent pays for it.
2. **Two more hook events run one new script**, `hooks/writing-rules.sh`: `SessionStart` (new session, resume,
   `/clear`, compaction, fork) and `SubagentStart`. No `matcher`, so every source and agent type matches, except
   Claude Code's built-in `web-fetch` subagent, which runs only managed-settings hooks.
3. **Output is JSON `additionalContext`.** `SubagentStart` documents no plain-text form, so a bare `cat` of the
   file won't do, and a second, pre-escaped copy would drift.
4. **The rules yield** to the user's request, the project's instructions, the active output style and a running
   skill (`shorten` allows fragments). That is also the opt-out: no setting (ADR 0009).
5. **The limit becomes four scripts and three hook events.** Another of either needs an ADR. `SessionStart` stays
   closed to anything else, such as the removed check for missing tools. `Stop`/`SubagentStop` stay ruled out.

## Rejected

- **An output style with `force-for-plugin`**: overrides the style the user chose, and reaches no subagent except a fork.
- **A setup skill that writes `~/.claude/rules/`**: writes to the home folder, goes stale, and brings back what
  ADR 0009 removed.
- **A separate plugin**: its own on/off switch, but a second install; the rules should come with mkit.
- **`explain` and `recap` reading this file instead of `plain-english.md`**: hooks can be off, and each skill must
  work alone. The overlap stays; `plain-english.md` is the stricter of the two.

## Consequences

- Every mkit user whose hooks run gets the rules on update, with the exceptions below; the README says how to opt
  out.
- The opt-out in `CLAUDE.md` misses subagents that start without that file (Explore, Plan, `omitClaudeMd: true`).
  Only disabling the plugin or its hooks removes the rules everywhere.
- They are instructions, not enforcement: an agent can drift from them.
- A resumed session can hold the rules twice.
- Where hooks are off (`disableAllHooks`, org policy), there are no rules and nothing else changes.
- On Windows without Git Bash there are no rules, and per the docs a hook error notice can appear at each start. Not
  tested.
- Codex and Copilot CLI: see [`other-agents.md`](../other-agents.md#known-gaps).
