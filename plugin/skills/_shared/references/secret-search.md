# Secret search

A pattern search over a change: seconds, no subagent. It finds what has a recognisable shape; an ordinary-looking
password, customer data or an internal hostname is left to whoever reads the diff.

`<git>` and `<toplevel>`: `git-safety.md`, "Pin the git calls". `<pattern>` is this line, passed in single quotes, unchanged:

```text
AKIA[0-9A-Z]{16}|gh[pousr]_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{22}|glpat-[A-Za-z0-9_-]{20}|xox[abeoprs]-[A-Za-z0-9-]{10}|(^|[^A-Za-z0-9])sk-[A-Za-z0-9_-]{20}|[rs]k_live_[A-Za-z0-9]{16}|AIza[A-Za-z0-9_-]{35}|-----BEGIN [A-Z ]*PRIVATE KEY|://[^/:@[:space:]]+:[^/@[:space:]]+@|([Pp]ass[Ww](or)?d|PASSW(OR)?D|[Pp]wd|PWD|[Ss]ecret|SECRET|[Tt]oken|TOKEN|[Aa][Pp][Ii][_-]?[Kk][Ee][Yy]|[Aa]ccess[_-]?[Kk]ey|ACCESS_KEY|AccountKey)[^[:alnum:][:space:]]?[[:space:]]*[:=][[:space:]]*[^[:alnum:][:space:]]?[A-Za-z+/_-]*[0-9][^[:space:]]{5}
```

One call per layer in scope, each limited to the paths in scope when there are any (`-- '<path>' '<path>' …`, each
quoted on its own: a name with a space, split in two, matches nothing). They print file names, never the matching
line:

| layer | command |
| --- | --- |
| each commit | `"<git>" -C "<toplevel>" log -m --format=%h -G'<pattern>' --name-only <range>` |
| commits, net | `"<git>" -C "<toplevel>" diff -G'<pattern>' --name-only <range>` |
| staged | `"<git>" -C "<toplevel>" diff --cached -G'<pattern>' --name-only` |
| unstaged | `"<git>" -C "<toplevel>" diff -G'<pattern>' --name-only` |
| untracked | `"<git>" -C "<toplevel>" grep --untracked -lE '<pattern>' -- '<path>' '<path>' …` |

**Each commit, not only the net diff**: a secret added in one commit and removed in a later one is gone from the
diff and still gets pushed. `-G` matches added and removed lines, so an unchanged line never counts. `-m`
searches merge commits too, which `git log` otherwise skips: a secret can enter while resolving a conflict. It also
lists what a merge brought in from the base; a line the base already has is not this change's.

No output = no match (`git grep` then exits 1). Any other error = **a failed search, never "no secrets"**.

**A match is a candidate.** Look at the matching lines only: `"<git>" -C "<toplevel>" grep -nE '<pattern>'
<commit> -- <file>` (`<commit>^` for a removed line, `--cached` for staged, `--untracked` for a new file). A
placeholder, a made-up test value or a variable reference is not a hit; in doubt, it is. **Never repeat the
value**: not in a message, a file or a brief, only its location and kind.

What a hit needs, by how far it got:

| where | remedy |
| --- | --- |
| not committed | remove it from the file |
| a local commit | rewrite that commit before pushing; deleting it in a new commit is not enough |
| pushed | **revoke and replace it first**: removing it from git doesn't make it safe again |

Each is the user's decision: propose it, never do it unasked.
