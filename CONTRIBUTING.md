# Contributing

This is a personal toolkit, so its direction follows one workflow. Issues and PRs are welcome. For
a large change, open an issue first so we can agree on the direction.

This page is for changing the repo. For using mkit, see the [README](README.md) and
[Prerequisites](docs/prerequisites.md). The full architecture reference is [`AGENTS.md`](AGENTS.md).

## Setup

```bash
brew install just bats-core
just ci          # bats tests/ + every mod's validate and tests (needs `claude`); the PowerShell smoke runs in CI only
```

Run `just --list` to list every recipe. Bare `just` runs `ci`.

To try plugin changes, load the work tree's `plugin/` instead of the installed copy:
`claude --plugin-dir plugin`. For a mod: `claude --plugin-dir mods/catppuccin`.

## Layout

| Path | What | Ships in |
| --- | --- | --- |
| `.claude-plugin/marketplace.json` | the marketplace: `mkit` and the mods | — |
| `plugin/skills/<name>/SKILL.md` | skills | plugin |
| `plugin/skills/_shared/references/` | shared references | plugin |
| `plugin/skills/_shared/scripts/` | `facts.sh`, `branch-status.sh` (bash 3.2) | plugin |
| `plugin/hooks/` | the one hook, for the desktop app's Commit and Create PR buttons | plugin |
| `mods/<name>/` | theme mods, one plugin per folder, with their own `tests/` | mod |
| `tests/` | bats tests for the three scripts | — |
| `docs/` | concept, backlog, prerequisites, ADRs, ideas | — |
| `tools/` | maintainer scripts (`release.sh`) | — |

## Rules

These are the ones changes break most often. The full list is the
[invariants](docs/backlog.md#invariants).

- **Judgement in Markdown, mechanics in code.** Code only where it replaces many tool calls (the two
  `_shared` scripts); never for a decision. When the line is unclear, the script reports the candidates and the
  skill chooses.
- **Skills, plugins and mods only** — no binary, no compiled tools
  ([ADR 0008](docs/adr/0008-drop-the-binary.md)).
- **The plugin is Markdown, exactly three scripts** (`_shared/scripts/facts.sh`, `branch-status.sh`,
  `hooks/desktop-buttons.sh`) **and one hook**; another of either needs an ADR
  ([ADR 0011](docs/adr/0011-a-hook-for-the-desktop-buttons.md)).
- **Skills parse the bundled scripts'
  `key=value` output** (`plugin/skills/_shared/scripts/`, tested by `tests/*.bats`); change a key there and
  in every skill that reads it, in one commit.
- **Scripts report and run.** They never stage, merge, push, or edit your files.
- **Nothing writes state into the work tree.** Skills keep per-run files in `$TMPDIR` (`facts.sh --run`);
  `shorten` edits only the file you name; `branch-status.sh`
  runs `git fetch --prune`.
- **Skills are composable.** Each runs alone, in any order, and never sends the user to another
  skill first ([workflow contract](plugin/skills/_shared/references/workflow-contract.md)).
- **Nothing project-specific is hardcoded.** Gate commands, commit scopes and reviewers are discovered
  from the target repo.

## Tests

`tests/*.bats` test the plugin's three scripts: argv (the hook: stdin) goes in; stdout and the exit status come out, in a
throwaway repo under `$TMPDIR` (`bats tests/`). `mods/*/tests/*.test.ts` test each mod (`just mods`).

- **Never touch the real home directory.** Don't point `HOME` or any other variable at it.
- Don't simplify an assertion whose comment names a measured failure.

## Commits and PRs

- Use [Conventional Commits](https://www.conventionalcommits.org/), with the scopes already in
  `git log`. The `commit` skill does this for you.
- Run `just ci` before pushing. CI runs the same steps.
- The PR title becomes the release-note line.
- Merge with a **merge commit**. Never squash or rebase.
- Record a hard-to-reverse decision as an ADR in [`docs/adr/`](docs/adr/). Put a researched but
  unscheduled idea in [`docs/ideas/`](docs/ideas/README.md).

## Releases (maintainer)

`just release` picks the version, shows the PRs since the last tag, and asks for confirmation. Then it
bumps every `plugin.json` (mkit's per agent, each mod's) to that one version, commits, tags and pushes. The tag triggers the release workflow, which creates the GitHub Release with notes generated
from the merged PRs. The GitHub Release is the changelog; `CHANGELOG.md` is frozen at 0.19.0.

## License

Contributions are licensed under [MIT](LICENSE).
