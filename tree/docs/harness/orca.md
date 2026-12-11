# grill-me in Orca

These skills come from mattpocock/skills and name tools by their Claude Code names. In an agent running inside Orca (Claude Code, Codex, Antigravity, Cursor, Grok, or any other), read this file once per session, then map each name with the table below. `<bundle>` means the folder that holds `skills/` and `docs/`, which is the folder two levels above this file.

| In the skill | In Orca |
| --- | --- |
| "Call the Skill tool with" a skill name, or "Call the Skill tool twice, for" two names | For each name, in the order given, read `<bundle>/skills/<name>/SKILL.md` in full and follow it. Every skill these name ships in this bundle. Relative links in that file resolve from its own folder. |
| "dispatch a sub-agent with a fresh context window" to find a fact | Your own subagent tool, if you have one. Otherwise look the fact up yourself in this turn. Finding a fact only reads, so it stays with you: do not start an Orca worker for it. |
