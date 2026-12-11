#!/usr/bin/env node
// Builds tree/ from a mattpocock/skills checkout plus adapter/orca.md.
// Usage: node scripts/build-tree.mjs <mattpocock-skills-checkout> [--check]
// The checkout needs its history: VERSION records the last commit that changed the copied files.

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, posix, relative, resolve as resolvePath } from "node:path";
import { fileURLToPath } from "node:url";
import { REVISIONS, skillDigest } from "../skill-placement.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const MATT = process.argv[2] && !process.argv[2].startsWith("--") ? resolvePath(process.argv[2]) : undefined;
if (!MATT || !existsSync(join(MATT, "skills")) || !existsSync(join(MATT, "LICENSE"))) {
  console.log("Usage: node scripts/build-tree.mjs <mattpocock-skills-checkout> [--check]");
  process.exit(1);
}
// The skills this plugin is for. Every skill they call through the Skill tool comes with them.
const WANTED = ["grill-me", "grilling", "grill-with-docs"];
const OUT = join(ROOT, "tree");
const ADAPTER = "docs/harness/orca.md";
const adapter = readFileSync(join(ROOT, "adapter", "orca.md"), "utf8");
const LINK = /\]\(([^)\s]+)\)/g;
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
// Phrases the adapter must map, for any copied skill that uses them.
const TERMS = [
  { key: "Skill tool", re: /\bSkill tool\b/ },
  { key: "sub-agent", re: /\bsub-?agents?\b/i },
];
const problems = [];

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    if (name === ".DS_Store" || name === "node_modules") return [];
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

// mattpocock/skills groups skills by category: skills/<category>/<name>/SKILL.md.
const index = new Map();
for (const category of readdirSync(join(MATT, "skills"))) {
  const dir = join(MATT, "skills", category);
  if (!statSync(dir).isDirectory()) continue;
  for (const name of readdirSync(dir)) {
    if (!existsSync(join(dir, name, "SKILL.md"))) continue;
    if (index.has(name)) problems.push(`${name} is in both ${index.get(name)} and skills/${category}/${name}`);
    index.set(name, `skills/${category}/${name}`);
  }
}

const chosen = [];
const queue = WANTED.map((name) => ({ name, from: "this plugin" }));
while (queue.length > 0) {
  const { name, from } = queue.shift();
  if (chosen.includes(name)) continue;
  if (!index.has(name)) {
    problems.push(`${from} calls the ${name} skill, which mattpocock/skills does not have`);
    continue;
  }
  chosen.push(name);
  const text = readFileSync(join(MATT, index.get(name), "SKILL.md"), "utf8");
  const frontmatter = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "";
  const declared = frontmatter.match(/^name:(.*)$/m)?.[1].trim().replace(/^(["'])(.*)\1$/, "$2");
  if (declared !== name) problems.push(`${index.get(name)}/SKILL.md has name ${JSON.stringify(declared ?? "")}, not its folder name ${name}`);
  if (!SKILL_NAME.test(name) || name.length > 64) problems.push(`${name} is not a valid skill name`);
  for (const line of text.split("\n").filter((line) => /\bSkill tool\b/.test(line))) {
    for (const [, called] of line.matchAll(/"([a-z0-9-]+)"/g)) queue.push({ name: called, from: name });
  }
}

const files = new Map();
for (const name of chosen) {
  const dir = join(MATT, index.get(name));
  for (const path of walk(dir)) files.set(`skills/${name}/${relative(dir, path).split("\\").join("/")}`, readFileSync(path));
}
for (const [path, bytes] of files) {
  if (!path.endsWith(".md")) continue;
  const text = bytes.toString("utf8");
  for (const term of TERMS) {
    if (term.re.test(text) && !adapter.includes(term.key)) problems.push(`Orca adapter has no row for ${term.key}, used by ${path}`);
  }
  // Why: the text is copied unchanged, so a link that leaves the copied skills cannot be repaired here.
  // Links inside fenced code blocks are examples, not links.
  const prose = text.replace(/^(```|~~~)[^\n]*\n[\s\S]*?^\1[^\n]*$/gm, "");
  for (const [, href] of prose.matchAll(LINK)) {
    const target = href.replace(/[#?].*/, "");
    if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
    const resolved = posix.join(posix.dirname(path), target).replace(/\/$/, "");
    if (!files.has(resolved) && ![...files.keys()].some((key) => key.startsWith(`${resolved}/`))) problems.push(`tree/${path} links to ${href}, which is not in the tree`);
  }
}
for (const problem of problems) console.log(`FAIL ${problem}`);
if (problems.length > 0) process.exit(1);

// Why the last commit that changed the copied files: other mattpocock/skills commits change nothing here and must not cut a release.
const paths = [...chosen.map((name) => index.get(name)), "LICENSE"];
const lastChange = (paths, format = "%H") => execFileSync("git", ["-C", MATT, "log", "-1", `--format=${format}`, "HEAD", "--", ...paths], { encoding: "utf8" }).trim();
const revision = lastChange(paths);
// Why per skill: a plugin that shares a skill with grill-me compares these to decide whose copy an agent gets.
const revisions = {};
for (const name of chosen) {
  const [commit, date] = lastChange([index.get(name)], "%H %cI").split(" ");
  const prefix = `skills/${name}/`;
  const own = [...files].filter(([path]) => path.startsWith(prefix)).map(([path, bytes]) => [path.slice(prefix.length), bytes]);
  revisions[name] = { repository: "mattpocock/skills", commit, date: new Date(date).toISOString(), sha256: skillDigest(own) };
}
files.set(REVISIONS, Buffer.from(`${JSON.stringify(revisions, null, 2)}
`));
files.set(ADAPTER, Buffer.from(adapter));
files.set("LICENSE.mattpocock-skills", readFileSync(join(MATT, "LICENSE")));
files.set("VERSION", Buffer.from(`grill-me ${revision.slice(0, 7)}\nmattpocock/skills ${revision}\n`));

if (process.argv.includes("--check")) {
  const onDisk = new Map(existsSync(OUT) ? walk(OUT).map((path) => [relative(OUT, path).split("\\").join("/"), readFileSync(path)]) : []);
  const drifted = [...new Set([...files.keys(), ...onDisk.keys()])].sort().filter((path) => {
    const [want, have] = [files.get(path), onDisk.get(path)];
    return !want || !have || !want.equals(have);
  });
  for (const path of drifted.slice(0, 20)) console.log(`tree/${path}`);
  if (drifted.length > 0) {
    console.log("tree/ is out of date. Run scripts/build-tree.mjs and commit the result.");
    process.exit(1);
  }
  console.log("tree/ is up to date.");
} else {
  rmSync(OUT, { recursive: true, force: true });
  for (const [path, bytes] of files) {
    mkdirSync(dirname(join(OUT, path)), { recursive: true });
    writeFileSync(join(OUT, path), bytes);
  }
  console.log(`${chosen.length} mattpocock skills (${chosen.join(", ")}), ${files.size} files`);
}
