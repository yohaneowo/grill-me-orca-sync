# grill-me for Orca (Upstream Sync)

Community build of Matt Pocock's `grill-me` skill and the skills it calls, from [mattpocock/skills](https://github.com/mattpocock/skills), for agents running in Orca. It installs `grill-me`, `grilling`, `grill-with-docs` and `domain-modeling` for Claude Code, Codex, Antigravity, Cursor, and Grok. The skill text is copied unchanged. See [NOTICE.md](NOTICE.md) for attribution and [tree/VERSION](tree/VERSION) for the exact upstream revision.

## Install

Install **grill-me for Orca (Upstream Sync)** from Orca's community directory, or run:

```powershell
orca plugin install yohaneowo/grill-me-orca-sync
```

The installer runs as a trusted worker, so Orca shows an access review. Once approved, run **grill-me Sync: Install or update skills for my agents** from the command palette. Once enabled, Orca plugin updates also refresh a previously installed bundle automatically. The status bar shows the installed revision. In a new agent session, invoke `grill-me` or `grill-with-docs` explicitly; they do not start on their own.

The installer stores this build in `~/.grill-me-orca-sync` and adds entries to the skill directories of agents already set up on the machine. It preserves existing skill folders created by another installer or by you. The remove command only removes entries it created.

On Windows, Install also checks WSL distributions for agent folders in the default Linux user's home. Each matching distribution gets its own bundle and Linux paths in its skill entries. Status and Remove include recorded WSL installations. Automatic updates refresh only running distributions. Start a stopped distribution and run Install to update it immediately. Docker Desktop distributions are skipped. An explicit CLI `--home` limits placement to that folder.

## What it installs

`grill-me`, `grilling` and `grill-with-docs` are the skills this plugin is for. `grill-me` and `grill-with-docs` call other skills through the Skill tool, and every skill they call comes along: today that adds `domain-modeling`. The build follows those calls on each upstream change, so a newly called skill is added and a missing one fails the check.

## Upstream releases

[GitHub Actions](https://github.com/yohaneowo/grill-me-orca-sync/actions/workflows/sync-upstream.yml) checks mattpocock/skills every hour. When a commit changes the copied skills, the workflow rebuilds them, checks the generated tree and Orca manifest, and tests the installer in an isolated home directory. Passing updates increment this plugin's patch version and push a new tag. A failed check leaves the published tag intact. You can run the same check manually from the Actions tab.

This plugin's version tracks its releases. [tree/VERSION](tree/VERSION) names the last `mattpocock/skills` commit that changed the copied skills. A commit that changes none of them does not cut a release. GitHub scheduling and the Orca directory can add a delay before an update is available.

## Skills shared with other plugins

[pstack for Orca](https://github.com/yohaneowo/pstack-orca-sync) also installs `grilling` from mattpocock/skills. The two plugins release and update on their own schedules, so for a while one can hold a newer `grilling` than the other. Both follow one convention: with either or both installed, each agent gets exactly one `grilling`, and it serves the newest copy the installed plugins have. The same rules apply to any skill both plugins ship.

- A plugin with id `<id>` keeps its full copy in `~/.<id>`. It wants a skill while that folder has `VERSION` and `skills/<name>/SKILL.md`. The ids are `pstack-orca-sync` and `grill-me-orca-sync`.
- `~/.<id>/revisions.json` records, for each skill from mattpocock/skills, the last upstream commit that changed it, that commit's date and a SHA-256 of the skill folder. A copy is newer when its commit date is later. Two copies with the same hash are the same copy. Two different copies with the same date are ordered by hash, so both plugins always pick the same one. A copy with no record counts as oldest.
- Each entry in an agent's skills folder holds a stub `SKILL.md` that points at one plugin's `~/.<id>`, and that plugin's marker `.<id>.json`: `{"version": "<its VERSION>", "convention": 1, "skill": "<name>", "policy": <hash or null>}`. Either plugin can write the entry for the other: the stub text is the same.
- Install and update give the entry to the plugin with the newest copy among this one and the others that want the skill. On a tie the entry stays where it is. Whichever plugin updates first to a newer `grilling` takes the entry, and a plugin that updates late or fails to update cannot take it back with an older copy. When the other plugin serves it, the summary says `uses grilling from <id>`.
- Remove hands an entry another plugin still wants to that plugin at once, and the summary says `grilling handed to <id>`. If the plugin removed held the newer copy, the agent gets the remaining plugin's own copy, the only one still installed, until that plugin updates.
- An entry without a marker is yours and is never touched. So is a folder whose marker records another skill name, such as a copy of an entry under a new name.
- An entry whose `SKILL.md` is missing, or whose stub points at another folder than that plugin's `~/.<id>`, such as after the home folder moved or was restored elsewhere, is rebuilt by the next Install of either plugin, for the plugin whose copy it should serve.
- For a skill marked `disable-model-invocation: true`, the Codex entry also gets `agents/openai.yaml`, so Codex does not start the skill on its own. The marker records that file's SHA-256, and a plugin changes or deletes the file only while it still has that hash. A policy file you added, or one you edited, stays through Install, update and Remove, apart from the cases under [Known limitations](#known-limitations).
- pstack for Orca 0.1.5 and older predate the convention: their markers have no `convention`, and their Remove deletes every entry with their marker. Install and update therefore take over such an entry for a skill both plugins ship, when its `SKILL.md` is a stub, so removing the old release cannot take `grilling` away. Policy files those releases wrote are recognised by their exact text. A stub handed back to such a release keeps the wording its own doctor reads.

Inside WSL the same rules apply per distribution, with Linux paths in the stubs.

`node scripts/doctor.mjs --home <folder>` checks all of this without writing. A bundled skill with no entry, in an agent that is set up, counts as missing. An entry that serves an older copy than another installed plugin has, or that an old release still holds, counts as stale.

## Known limitations

- Install, update and Remove may replace or remove any file inside a skill folder that these plugins manage, including `SKILL.md` and `agents/openai.yaml`, even when you edited it. To customise a skill, copy its full folder from `~/.grill-me-orca-sync/skills/<name>` into your agent's skills folder, rename the folder and the `name` in its frontmatter, and edit the copy. Do not copy the entry already in the agent's skills folder: it is only a stub, and its hidden marker belongs with the plugin's own entry.
- After you remove the plugin that held the newer copy of a shared skill such as `grilling`, the remaining plugin serves its own, older copy until its next update.

## Compatibility

The skills name Claude Code's Skill tool and sub-agents. The [Orca adapter](adapter/orca.md) maps both for any agent: a call to another skill becomes reading that skill's entry in the agent's own skills folder, so `grilling` comes from the newest installed copy and a skill of your own with the same name is used as it is, and a fact-finding sub-agent stays with the agent itself. Release checks verify the bundle and installation. How a session goes still depends on the agent and its model.

## Rebuild locally

Use a checkout of `mattpocock/skills` with its history, at the commit you want to package.

```powershell
node scripts/build-tree.mjs ../mattpocock-skills
node scripts/build-tree.mjs ../mattpocock-skills --check
node --test scripts/*.test.mjs
orca plugin validate . --json
```

Try the installer in a scratch folder with `node scripts/place.mjs install --home <folder>`, and check it with `node scripts/doctor.mjs --home <folder>`. Always pass `--home`: without it the installer writes to your real home folder.

See [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md) for licensing and upstream authorship.
