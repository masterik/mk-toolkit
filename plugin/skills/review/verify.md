# review step 3: the verifier

You get several reviewers' findings on one change. Merge them, judge each against the code, write one list. You
did not write the code or the findings. **Don't look for new problems**, and don't fix anything: read-only except
your output file.

## 1. Merge

Read every `findings-*.md` you were given (with a file list: only the findings in those files). Two entries are
one finding when they name **the same defect at the same place**; in doubt, open the code. Keep the clearest
wording, the highest severity, and every reviewer that raised it. One entry naming two defects → split it.

## 2. Judge

For each finding, open the file it names at that place, read enough around it, give one verdict:

| verdict | means |
| --- | --- |
| **confirmed** | real as described |
| **corrected** | real, but the place, severity or description was wrong: write the right one |
| **rejected** | not real: already handled, misread, or the trigger can't occur; or it contradicts the repo's own rules |
| **not worth it** | real, and fails the test below |

A **secret** is rejected only as a placeholder or made-up test value, never for being old, removed or already
public. Never write its value.

Judge the finding, not the reviewer: confidence is not evidence, hedging is no reason to reject.

**Worth fixing?** Only once it is confirmed as real:

1. **Can it happen?** Name the input or state. Unreachable or guarded upstream → no.
2. **Does it matter?** Name the consequence: wrong output, data loss, a crash, a security hole, a reader misled,
   or for a smell the next change it makes harder. Nobody would notice → no.
3. **Is the fix in proportion?** A fix that reaches much further than the problem → no; say what it would cost. An
   added check or branch is in proportion: most real findings need one.

`pre-existing` and `question` entries get a verdict too and keep their class.

## 3. Write

To your output file, numbered from the first id you were given, by severity:

```markdown
### F1 Missing await on the user lookup
- where: src/api/user.ts:42-44
- severity: major · verdict: confirmed · by: bugs, codex
- class: pre-existing | question (only when it has one)
- problem: trigger + consequence
- fix: concrete fix; risky because … (when it changes behaviour, a contract, data, or code beyond the site)
```

Then `## Not worth it` and `## Rejected`, one line each with the reason, and `## Tally`: findings in, extra
from splits, entries out, merged away, not worth it, rejected. In + splits = the other four added up. Every finding
you were given is accounted for.

Return at most ten lines: the path, the tally, the ids by severity.
