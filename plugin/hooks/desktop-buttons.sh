#!/usr/bin/env bash
# UserPromptSubmit hook (ADR 0011): the Claude desktop app's Commit and Create PR buttons send
# fixed prompts that know nothing of mkit. On one of them, tell Claude to use mkit's skill.
#
# stdin:  the hook's JSON; only `prompt` is looked at, nothing is stored or sent.
# stdout: context for Claude on a button's prompt; nothing on any other message.
# exit:   always 0: on any trouble the button works as it does without mkit.
#
# The match is on the raw JSON, so it needs no parser: inside a string value every quote is
# escaped, so a message that merely quotes a button's prompt can't match. The Create PR
# block must be the whole prompt, closing tag included.

export LC_ALL=C
input="$(cat 2>/dev/null)"

case "$input" in
*'"prompt":"Commit the working tree changes with a sensible message."'* | \
	*'"prompt": "Commit the working tree changes with a sensible message."'*)
	cat <<'EOF'
The user clicked the desktop app's Commit button. Load the `mkit:commit` skill and follow it. If it is not available, do what the message says.

The click is the go-ahead: don't ask to confirm the split or the messages. Several commits are fine when changes are unrelated. Still stop and ask on the base branch, a suspected secret, or a failed git hook you can't fix.
EOF
	;;
*'"prompt":"<create-pr-command>'*'</create-pr-command>"'* | \
	*'"prompt": "<create-pr-command>'*'</create-pr-command>"'*)
	cat <<'EOF'
The user clicked the desktop app's Create PR button. Load the `mkit:create-pr` skill and follow it. If it is not available, follow the block as written.

Where the two differ, the block wins on:
- target: its repository, branch and base branch;
- draft or ready state;
- an existing open PR: push new commits to it and report its URL;
- the `<pr-created>` tag around the PR URL in the final report.

The click counts as "just create it": skip the preview confirmation. Still stop and ask on a failed gate, a diverged branch, or a suspected secret.
EOF
	;;
esac
exit 0
