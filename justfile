# Run `just` for the list, `just <recipe>` to run one.

# what CI runs
ci: bats mods

# the bundled scripts' tests (plugin/skills/_shared/scripts)
bats:
	bats tests/

# validate and test every mod (needs the `claude` CLI)
mods:
	for d in mods/*/; do claude plugin validate "$d" && claude plugin test "$d" || exit 1; done

# bump every plugin and mod to one version, commit, tag and push a release after a confirmation — auto (default), patch|minor|major or X.Y.Z
release BUMP="auto":
	tools/release.sh {{BUMP}}
