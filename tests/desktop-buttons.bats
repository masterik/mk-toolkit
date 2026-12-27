#!/usr/bin/env bats
# desktop-buttons.sh: the hook's JSON in, context for Claude (or nothing) out.
load helpers.bash

HOOKS="$SCRIPTS/../../../hooks"
COMMIT='Commit the working tree changes with a sensible message.'

# hook <prompt, already JSON-escaped>
hook() {
	printf '{"session_id":"s","cwd":"/x","hook_event_name":"UserPromptSubmit","prompt":"%s","permission_mode":"auto"}' "$1" |
		"$TEST_BASH" "$HOOKS/desktop-buttons.sh"
}

silent() {
	[ "$status" -eq 0 ]
	[ -z "$output" ]
}

@test "the Commit button's prompt names mkit:commit" {
	run hook "$COMMIT"
	[ "$status" -eq 0 ]
	[[ "$output" == *'`mkit:commit`'* ]]
	[[ "$output" != *'mkit:create-pr'* ]]
}

@test "the Create PR button's block names mkit:create-pr" {
	run hook '<create-pr-command>\n## Overview\n\nCreate a \"pull request\".\n</create-pr-command>'
	[ "$status" -eq 0 ]
	[[ "$output" == *'`mkit:create-pr`'* ]]
	[[ "$output" == *'<pr-created>'* ]]
	[[ "$output" != *'mkit:commit'* ]]
}

@test "a space after the JSON colon still matches" {
	run "$TEST_BASH" "$HOOKS/desktop-buttons.sh" <<<"{\"prompt\": \"$COMMIT\"}"
	[[ "$output" == *'`mkit:commit`'* ]]
	run "$TEST_BASH" "$HOOKS/desktop-buttons.sh" <<<'{"prompt": "<create-pr-command>\n</create-pr-command>"}'
	[[ "$output" == *'`mkit:create-pr`'* ]]
}

@test "any other message gets no context" {
	run hook 'fix the bug'
	silent
	run hook '/mkit:commit'
	silent
}

# Talking about a button is not a click.
@test "a message that quotes or extends a button's prompt gets no context" {
	run hook "why does the button send: $COMMIT"
	silent
	run hook "$COMMIT But only the docs."
	silent
	run hook 'what is <create-pr-command>?'
	silent
	run hook '<create-pr-command>\nCreate a pull request.'
	silent
	run hook '<create-pr-command>\nCreate a pull request.\n</create-pr-command> But show it to me first.'
	silent
	run hook "the JSON was {\\\"prompt\\\":\\\"$COMMIT\\\"}"
	silent
}

# A non-zero exit shows an error on every message the user sends.
@test "empty or broken input exits 0, silently" {
	run "$TEST_BASH" "$HOOKS/desktop-buttons.sh" </dev/null
	silent
	run "$TEST_BASH" "$HOOKS/desktop-buttons.sh" <<<'not json'
	silent
}

@test "hooks.json: runs this script on UserPromptSubmit only, with no matcher" {
	# event names are the only capitalised keys
	[ "$(grep -oE '"[A-Z][A-Za-z]*":' "$HOOKS/hooks.json")" = '"UserPromptSubmit":' ]
	grep -qF 'bash \"${CLAUDE_PLUGIN_ROOT}/hooks/desktop-buttons.sh\"' "$HOOKS/hooks.json"
	[ "$(grep -c '"command":' "$HOOKS/hooks.json")" = 1 ]
	! grep -q matcher "$HOOKS/hooks.json"
}
