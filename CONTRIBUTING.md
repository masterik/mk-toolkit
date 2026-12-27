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

## Layout and rules

[`AGENTS.md`](AGENTS.md) holds both: where things live, the scope limits (what needs an ADR), and the rules for
skills, scripts, manifests and mods. Read it before changing any of them; it applies to people and agents alike.

## Tests

`tests/*.bats` test the plugin's scripts (`bats tests/`): argv (`desktop-buttons.sh`: stdin) goes in; stdout and the
exit status come out. `facts.bats` and `branch-status.bats` run in a throwaway repo under `$TMPDIR`. `mods/*/tests/*.test.ts` test each mod (`just mods`).

- **Never touch the real home directory.** Don't point `HOME` or any other variable at it.
- Don't simplify an assertion whose comment names a measured failure.

## Commits and PRs

- Use [Conventional Commits](https://www.conventionalcommits.org/), with the scopes already in
  `git log`. The `commit` skill does this for you.
- Run `just ci` before pushing. CI runs the same steps.
- The PR title becomes the release-note line.
- Merge with a **merge commit**. Never squash or rebase.
- Record a hard-to-reverse decision as an ADR in [`docs/adr/`](docs/adr/). Propose
  anything unscheduled as an issue.

## Releases (maintainer)

`just release` picks the version, shows the PRs since the last tag, and asks for confirmation. Then it
bumps every `plugin.json` (mkit's per agent, each mod's) to that one version, commits, tags and pushes. The tag triggers the release workflow, which creates the GitHub Release with notes generated
from the merged PRs. The GitHub Release is the changelog; `CHANGELOG.md` is frozen at 0.19.0.

## License

Contributions are licensed under [MIT](LICENSE).
