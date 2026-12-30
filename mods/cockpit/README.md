# cockpit

One row above the prompt, in the Claude desktop app and the terminal:

- **Usage pills**: context, prompt cache, 5-hour limit and 7-day limit.
- **PR pill**: the branch's open pull request and the first thing that blocks it. Click it to open the PR.
  It is hidden while a button shows, since the button says what is next.
  In the desktop app the pill's color shows the status: green for ready, red for a failed check, a conflict or
  requested changes, and grey for the rest. While CI runs or GitHub checks the PR, a dot pulses after the text.
- **One button**: the next git step. Its menu holds the other steps that are possible now.

In the desktop app usage is at the left, and the PR or the button at the right. The pills have two sizes, large and
small, and always change size together. Large usage pills take at most 80% of the panel. All pills get small when the
PR, the button or its open menu needs the room. The row wraps when small pills do not fit on one line.

In the terminal the row is plain text:

```
ctx 84k  cache 52m  5h 37%  7d 60%  │  [ Finish ] [ ‹ ]
```

## Install

```
/plugin marketplace add masterik/mk-toolkit
/plugin install cockpit@masterik
```

The button and the PR pill need `git` and a signed-in [`gh`](https://cli.github.com). Commit, Create PR and
Finish run [mkit](../../README.md)'s skills, and so do Draft PR, Review and Merge locally in the menu. Without mkit, all
of them stay hidden.

## Usage pills

In the desktop app, each figure is a pill with an icon and a hover card with the details. Context shows its
tokens, and the cache its time left. `5h` and `7d` show a bar.

Large pills say more:

| Pill | Small | Large adds |
| --- | --- | --- |
| Context | tokens | the size of the window |
| Cache | time left | the word `left` |
| `5h`, `7d` | a bar | the percentage used, and the time before the reset |

A pill is as wide as its content, with the same padding at both sizes. In large pills only the bars take the width that
is left, up to 100 px. The hover card has every figure at both sizes.

The hatched part of a bar is the gap between your use and the time elapsed: grey while you have margin, in the
bar's color when you are ahead of the time.

| Figure | Yellow | Red |
| --- | --- | --- |
| Context: tokens, colored by the share of the window | from 60% | from 80% |
| `5h`, `7d`: share of the limit | more used than time elapsed | 15 points ahead of the time, or from 90% used |
| Cache: time before the prompt cache expires | under 10 minutes (1 minute on a 5-minute cache) | expired, or nothing cached: `cold` |

`7d` adds a day, such as `⚠ Sun`, when the week's average pace runs out before the reset. That estimate needs one day of the
window and 15% used.

A figure Claude Code does not report is left out, except the cache. A new or resumed session has no limits and no cache
before its first answer. Until then, the cache pill is grey and shows `–`. `5h` and `7d` show the last known
reading in grey, and the hover card says when it was read. Your real use can be higher by now. If a limit has reset
since that reading, its pill shows an empty bar and `–`, and the hover card says that there is no new reading yet. The
mod keeps the newest reading in its own Claude Code store, for all your sessions.

## Button

The first match wins. In the desktop app every button has the same size.

The `‹` part opens a menu with every other step in the table that is possible now, what else fits the next step, and a
link to the PR. The part is left out when the menu would be empty. In the desktop app the button itself grows: the
steps slide in between its label and the `‹` part, and the pills slide to small at the same pace if the free
space is not enough. There is no slide if you asked for less motion. The menu closes with a second press, when you pick a step, when Claude starts
to work, or when the next step changes.

In the desktop app a button changes its shade a little under the pointer. After a press it turns hollow with a pulsing
dot for a moment, or until the push ends.

The button is hidden while Claude works, and while a permission prompt or a question is open. If a step such as
`/mkit:create-pr` ends its turn with a question, the button stays hidden until the step is done, or until a
turn ends without a question.

| Button | Shown when | A press |
| --- | --- | --- |
| Commit | there are uncommitted changes, untracked files included; another checkout inside this one, such as a worktree or a clone, does not count | runs `/mkit:commit` |
| Push | the open PR lacks local commits | runs `git push`, never forced |
| Create PR | a feature branch has commits the default branch lacks, and no open PR | runs `/mkit:create-pr` |
| Fix CI | a check failed, unless the desktop app reports Auto-fix on for the PR | asks Claude to fix it, commit and push |
| Fix comments | review threads are open | asks Claude to fix, commit, push, reply, and resolve what it fixed |
| Finish | the PR is ready | runs `/mkit:finish` |

These are only in the menu:

| Item | In the menu of | A press |
| --- | --- | --- |
| Draft PR | Create PR | runs `/mkit:create-pr as a draft` |
| Review | Commit, Push, Create PR | runs `/mkit:review` |
| Merge locally | Create PR | runs `/mkit:finish`, which merges without a PR |
| Open PR | every button, while the branch has an open PR | opens the PR on GitHub |

- **Ready** means: not a draft, no conflict, CI passed or absent, no open review thread, no changes requested,
  no required review missing, and the local commit is the PR's.
- **Push with a pre-push hook:** Claude Code turns git hooks off for commands a mod runs. If the repository has
  a `pre-push` hook, the button asks Claude to push instead, so the hook runs.
- **Ordinary PR comments** have no resolved state on GitHub, so they don't count.
- **A failed query** hides whatever depends on it. It never counts as "no PR".

## Refresh

- The checkout: after each turn, and every 5 seconds while Claude is idle.
- GitHub: after each turn, push or new commit. While Claude is idle, also every 10 seconds while CI runs or
  GitHub checks the PR, and every 60 seconds while a PR is open or the last query failed or was inconclusive.
  Each query costs one point of `gh`'s hourly GraphQL limit.

## Options

- **Next-step button**: off hides the button.
- **GitHub checks**: off hides the PR pill, and leaves Commit as the only button.

The idea of usage in a band above the prompt comes from Eric Cologni's
[Token Weather Usage](https://github.com/augiefra/claude-mods). The style of its bars and icons is
followed too. No code is taken from it.
