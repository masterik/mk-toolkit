#!/usr/bin/env bats
# writing-rules.sh: an event name in, writing-rules.md as the hook's JSON context out.
load helpers.bash

HOOKS="$SCRIPTS/../../../hooks"

# decode <json>: the additionalContext string, unescaped (the reverse of the script's escapes)
decode() {
	printf '%s' "$1" | sed -e 's/^.*"additionalContext":"//' -e 's/"}}$//' |
		awk '{
			out = ""
			for (i = 1; i <= length($0); i++) {
				c = substr($0, i, 1)
				if (c == "\\") {
					c = substr($0, ++i, 1)
					if (c == "n") c = "\n"
					else if (c == "t") c = "\t"
				}
				out = out c
			}
			printf "%s", out
		}'
}

@test "each event gets the whole rules file, under its own name" {
	local event
	for event in SessionStart SubagentStart; do
		run "$TEST_BASH" "$HOOKS/writing-rules.sh" "$event" </dev/null
		[ "$status" -eq 0 ]
		[ "${#lines[@]}" -eq 1 ]
		[[ "$output" == "{\"hookSpecificOutput\":{\"hookEventName\":\"$event\",\"additionalContext\":\""*'"}}' ]]
		[ "$(decode "$output")" = "$(tr -d '\r' <"$HOOKS/writing-rules.md")" ]
	done
}

@test "quotes, backslashes, tabs and control bytes come out as valid JSON" {
	mkdir "$BATS_TEST_TMPDIR/hooks"
	cp "$HOOKS/writing-rules.sh" "$BATS_TEST_TMPDIR/hooks/"
	printf 'say "hi"\r\na\\b\tc\b\f\033\n' >"$BATS_TEST_TMPDIR/hooks/writing-rules.md"
	run "$TEST_BASH" "$BATS_TEST_TMPDIR/hooks/writing-rules.sh" SessionStart
	[ "$output" = '{"hookSpecificOutput":{"hookEventName":"SessionStart","additionalContext":"say \"hi\"\na\\b\tc\n"}}' ]
}

# A non-zero exit shows an error at every session start.
@test "an unknown event or a missing rules file exits 0, silently" {
	run "$TEST_BASH" "$HOOKS/writing-rules.sh"
	[ "$status" -eq 0 ]
	[ -z "$output" ]
	run "$TEST_BASH" "$HOOKS/writing-rules.sh" Stop
	[ "$status" -eq 0 ]
	[ -z "$output" ]
	cp "$HOOKS/writing-rules.sh" "$BATS_TEST_TMPDIR/"
	run "$TEST_BASH" "$BATS_TEST_TMPDIR/writing-rules.sh" SessionStart
	[ "$status" -eq 0 ]
	[ -z "$output" ]
}

# Claude Code can show a hook's stderr; `run` captures it too.
@test "a failing step prints nothing, on stderr either" {
	mkdir "$BATS_TEST_TMPDIR/hooks" "$BATS_TEST_TMPDIR/bin"
	cp "$HOOKS/writing-rules.sh" "$HOOKS/writing-rules.md" "$BATS_TEST_TMPDIR/hooks/"
	local tool
	for tool in tr sed awk; do
		printf '#!/bin/sh\necho "%s: broken" >&2\nexit 1\n' "$tool" >"$BATS_TEST_TMPDIR/bin/$tool"
		chmod +x "$BATS_TEST_TMPDIR/bin/$tool"
	done
	PATH="$BATS_TEST_TMPDIR/bin:$PATH" run "$TEST_BASH" "$BATS_TEST_TMPDIR/hooks/writing-rules.sh" SessionStart
	[ "$status" -eq 0 ]
	[ -z "$output" ]
}

# Every session and subagent pays for it; Claude Code cuts a hook's context at 10,000 characters.
@test "the rules stay under 2,000 bytes" {
	[ "$(wc -c <"$HOOKS/writing-rules.md")" -lt 2000 ]
}

@test "hooks.json: three events, no matcher, this script on the two start events" {
	# event names are the only capitalised keys
	[ "$(grep -oE '"[A-Z][A-Za-z]*":' "$HOOKS/hooks.json" | tr -d '\n')" = '"UserPromptSubmit":"SessionStart":"SubagentStart":' ]
	local event
	for event in SessionStart SubagentStart; do
		grep -A8 "\"$event\":" "$HOOKS/hooks.json" |
			grep -qF 'bash \"${CLAUDE_PLUGIN_ROOT}/hooks/writing-rules.sh\" '"$event\""
	done
	[ "$(grep -c '"command":' "$HOOKS/hooks.json")" = 3 ]
	! grep -q matcher "$HOOKS/hooks.json"
}
