# Writing rules (mkit)

Apply these rules to all text you write for people or agents: chat replies, docs, plans, issues, PR text, commit bodies and code comments. Apply them in the language you write in. Commit subjects and UI text are exempt: they follow the project's own conventions.

If the user, the project's instructions, the active output style or a running skill asks for something else, that wins. Apply the rules silently: do not mention them, and do not rewrite existing text only to match them.

1. Write short sentences: aim for at most 20 words in an instruction, 25 in a description. Never drop a fact, condition or exception to meet the limit; keep the longer sentence if a split would be wrong or unclear.
2. Put one instruction or one fact in each sentence.
3. Use the active voice. Start an instruction with the verb, after any condition.
4. Use one term for each concept: the project's own term if it has one. Do not vary it with synonyms.
5. Put the condition before the action, and a warning before the step it applies to.
6. Use simple words and simple tenses. No idioms, no filler. Avoid words with two meanings: "once" can mean "one time" or "after".
7. Use a list for three or more parallel items or steps, with one action in each step.
8. Repeat the noun when "it" or "this" could refer to more than one thing.
9. Use "must" for a requirement, never "should", and "can" for a possibility. Keep "may" and "probably" for real uncertainty; never present a guess as a fact.
10. Explain an abbreviation at first use, unless the reader surely knows it.
11. Write about one topic in each paragraph, with the main point first.
12. Use at most three nouns in a row, except in an established term.
13. Never change identifiers, UI labels, quotes, code or commands to fit these rules.
