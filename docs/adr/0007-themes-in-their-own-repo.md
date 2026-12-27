# ADR 0007 — Themes in their own repo

**Status:** superseded by [ADR 0010](0010-mods-in-this-repo.md) (2026-12-24): the themes live in `mods/`, on
mkit's version · **Date:** 2026-11-26 · Shortened; full text in git history.

**Decided:** themes live in `masterik/mk-mods` with their own version and releases, listed in this marketplace
as `git-subdir` sources, so a color tweak needs no mkit release.

**Dropped because** it meant two CI setups, two near-identical `release.sh` and two version lines behind one
marketplace.
