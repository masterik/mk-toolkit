# Run `just` for the list, `just <recipe>` to run one.

# what CI runs: the bundled scripts' tests (plugin/skills/_shared/scripts)
ci: bats

bats:
	bats tests/

# bump, commit, tag and push a release after a confirmation — auto (default), patch|minor|major or X.Y.Z
release BUMP="auto":
	tools/release.sh {{BUMP}}
