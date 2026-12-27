#!/usr/bin/env bash
# SessionStart and SubagentStart hook (ADR 0012): give every session and subagent mkit's
# writing rules.
#
# usage:  writing-rules.sh SessionStart|SubagentStart
# stdin:  the hook's JSON; not read, nothing is stored or sent.
# stdout: one JSON object with writing-rules.md, beside this script, as `additionalContext`.
#         JSON because SubagentStart documents no plain-text form.
# exit:   always 0: on any trouble it prints nothing and the session starts without the rules.

export LC_ALL=C
case "${1-}" in
SessionStart | SubagentStart) ;;
*) exit 0 ;;
esac

rules="${BASH_SOURCE[0]%/*}/writing-rules.md"
[ -s "$rules" ] || exit 0

# One JSON string: escape \ and ", drop a Windows checkout's CR, turn tabs and newlines into \t and \n.
text="$(tr -d '\r' <"$rules" 2>/dev/null | sed -e 's/\\/\\\\/g' -e 's/"/\\"/g' |
	awk '{ gsub(/\t/, "\\t"); printf "%s\\n", $0 }')"
[ -n "$text" ] || exit 0

printf '{"hookSpecificOutput":{"hookEventName":"%s","additionalContext":"%s"}}\n' "$1" "$text"
exit 0
