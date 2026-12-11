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

[pstack for Orca](https://github.com/yohaneowo/pstack-orca-sync) also installs `grilling` from mattpocock/skills and follows it on the same hourly schedule. Both plugins follow one convention, so an agent gets exactly one `grilling` with either or both installed. The same rules apply to any skill name both plugins ship.

- A plugin with id `<id>` keeps its full copy in `~/.<id>`. It wants a skill while that folder has `VERSION` and `skills/<name>/SKILL.md`. The ids are `pstack-orca-sync` and `grill-me-orca-sync`.
- Each entry it places in an agent's skills folder holds a stub `SKILL.md` and the marker `.<id>.json`, which records `{"version": "<that plugin's VERSION>"}`. Both plugins write the same stub text, pointing at `~/.<id>`.
- Install and update: when the entry already carries the other plugin's marker and that plugin still wants the skill, it is left as it is, and the summary says `uses grilling from <id>`. When that plugin no longer wants it, the entry is replaced. An entry with no marker is yours and is never touched.
- Remove: an entry the other plugin still wants is handed over at once. The stub is rewritten to point at the other plugin's copy and gets its marker and version, and the summary says `grilling handed to <id>`. Everything else is removed as before.

Inside WSL the same rules apply per distribution, with Linux paths in the stubs.

## Compatibility

The skills name Claude Code's Skill tool and sub-agents. The [Orca adapter](adapter/orca.md) maps both for any agent: a call to another skill becomes reading that skill from the bundle, and a fact-finding sub-agent stays with the agent itself. Release checks verify the bundle and installation. How a session goes still depends on the agent and its model.

## Rebuild locally

Use a checkout of `mattpocock/skills` with its history, at the commit you want to package.

```powershell
node scripts/build-tree.mjs ../mattpocock-skills
node scripts/build-tree.mjs ../mattpocock-skills --check
node --test scripts/refresh.test.mjs
orca plugin validate . --json
```

Try the installer in a scratch folder with `node scripts/place.mjs install --home <folder>`, and check it with `node scripts/doctor.mjs --home <folder>`. Always pass `--home`: without it the installer writes to your real home folder.

See [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md) for licensing and upstream authorship.
