#!/usr/bin/env node
// Generates skills/transitions-ds/ (the design-system motion skill).
//
// Free recipes are copied from the transitions-dev skill reference files,
// which build/extract.mjs generates from index.html, so a fix in the
// library reaches both skills. On top of each copy this script:
//   1. rewires the recipe's :root variables to the semantic --motion-*
//      tokens listed in build/ds/recipes.mjs (and checks every wired
//      token resolves to the recipe's own default, so no value changes),
//   2. appends a "Design system notes" section (hooks, adapter, tokens),
//   3. normalises dashes to the house style (no em or en dashes).
// Pro recipes become stubs that point to the transitions-pro skill.
//
// Usage:
//   node build/extract-ds.mjs                  # reads skills/transitions-dev
//   TD_SKILL=path/to/transitions-dev node build/extract-ds.mjs
//   DS_REF=origin/main node build/extract-ds.mjs   # reads the files from a git ref
//
// Output: skills/transitions-ds/ (replaced on every run).

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { CATEGORIES, RECIPES, RELATED, RELATED_PRO } from "./ds/recipes.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "..");
const dsDir = path.join(here, "ds");
const outDir = path.join(repo, "skills", "transitions-ds");
const srcDir = path.resolve(repo, process.env.TD_SKILL || "skills/transitions-dev");
const ref = process.env.DS_REF;

function readSource(name) {
  if (ref) {
    return execFileSync("git", ["show", `${ref}:skills/transitions-dev/${name}`], { cwd: repo, encoding: "utf8" });
  }
  const p = path.join(srcDir, name);
  if (!fs.existsSync(p)) {
    throw new Error(`Missing ${p}. Regenerate transitions-dev (node build/extract.mjs), point TD_SKILL at a skill folder that has it, or set DS_REF=origin/main.`);
  }
  return fs.readFileSync(p, "utf8");
}

// ── House style: no em or en dashes ────────────────────────────
function undash(text) {
  return text.split("\n").map((line) => {
    const n = (line.match(/ — /g) || []).length;
    if (n >= 2) line = line.replace(/ — /g, ", ");
    else line = line.replace(/ — /g, ": ");
    return line.replace(/—/g, ", ").replace(/ – /g, " to ").replace(/–/g, "-");
  }).join("\n");
}

// ── Tokens: primitives from the library + semantic layer ───────
const rootCss = readSource("_root.css");
const primStart = rootCss.indexOf("/* ── Motion tokens");
const primEnd = rootCss.indexOf("\n\n", rootCss.indexOf("--blur-large"));
if (primStart < 0 || primEnd < 0) throw new Error("Could not find the motion token block in _root.css");
const primitives = rootCss.slice(primStart, primEnd).split("\n").map((l) => "  " + l.trimStart()).join("\n")
  .replace(/^  \/\* ── Motion tokens[\s\S]*?\*\/\n/, "  /* ── Primitive scale (same as transitions-dev _root.css) ───────── */\n");
const semantic = fs.readFileSync(path.join(dsDir, "static", "_semantic.css"), "utf8");
const tokensCss = `/* transitions-ds tokens. Import once, before any recipe variables.
   Primitive scale (same names and values as transitions-dev _root.css),
   then the semantic --motion-* layer that the recipes read. */
:root {
${primitives}
${semantic}`;

// Resolve var() chains against the token file for the wiring check.
const tokenMap = {};
for (const m of tokensCss.split("@media")[0].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) tokenMap[m[1]] = m[2].trim();
const norm = (v) => v.replace(/\s+/g, "").toLowerCase();
function resolve(v, depth = 0) {
  if (depth > 10) throw new Error(`var() cycle at ${v}`);
  return v.replace(/var\((--[\w-]+)\)/g, (_, k) => {
    if (!(k in tokenMap)) throw new Error(`Unknown token ${k}`);
    return resolve(tokenMap[k], depth + 1);
  });
}

// ── Recipe files ───────────────────────────────────────────────
const catName = Object.fromEntries(CATEGORIES);
const errors = [];
const built = [];

function dsNotes(r, wired) {
  const out = ["", "## Design system notes", ""];
  out.push(`**Serves:** ${r.components}. **Category:** ${catName[r.cat]}.`, "");
  out.push("### States and hooks", "", ...r.hooks.map((h) => `- ${h}`), "");
  out.push("### Radix / shadcn", "", r.adapter, "", "Library-wide rules (the exit rule, keyframe forms, `data-slot` overrides) are in [`_adapters.md`](../../_adapters.md).", "");
  out.push("### Semantic tokens", "");
  if (wired.length) {
    out.push("These variables read tokens from [`_tokens.css`](../../_tokens.css). The tokens equal the tuned defaults, so nothing changes until a token does:", "");
    out.push("| Variable | Token | Value |", "| --- | --- | --- |");
    for (const [v, t, val] of wired) out.push(`| \`${v}\` | \`${t}\` | \`${val}\` |`);
  } else {
    out.push("None. This recipe keeps its own tuned values; they have no shared intent with the `--motion-*` layer.");
  }
  out.push("", "Rules for anything this recipe does not cover: [`_motion-rules.md`](../../_motion-rules.md).", "");
  return out.join("\n");
}

for (const r of RECIPES) {
  const file = path.join(outDir, "recipes", r.cat, `${r.slug}.md`);
  let md;
  if (r.pro) {
    md = [
      `# ${r.title} (Pro)`, "",
      `**Serves:** ${r.components}. **Category:** ${catName[r.cat]}.`, "",
      "## When to use", "", r.summary, "",
      "## States", "", r.states, "",
      "## Hooks", "", ...r.hooks.map((h) => `- ${h}`), "",
      "## Radix / shadcn", "", r.adapter, "",
      "## Get the code", "",
      "This recipe is part of Transitions Pro. With a Pro plan, install the Pro skill:", "",
      "```bash", "npx transitions-dev skill", "```", "",
      `The first run signs you in through the browser (device flow) and installs the \`transitions-pro\` skill to \`~/.claude/skills/transitions-pro/\` (\`--dir <path>\` for a repo-scoped install). Then open \`recipes/${r.pro}/\` for the CSS, React and TypeScript variants. The live demo is on [transitions.dev](https://transitions.dev).`, "",
      "Without Pro, build the motion from [`_motion-rules.md`](../../_motion-rules.md) and the tokens in [`_tokens.css`](../../_tokens.css); do not copy the demo's source.", "",
    ].join("\n");
  } else {
    let src = readSource(r.src);
    const wired = [];
    // Rewire the per-recipe :root block (the first ```css block that starts with :root).
    src = src.replace(/```css\n:root \{\n([\s\S]*?)\n\}\n```/, (block, body) => {
      const lines = body.split("\n").map((line) => {
        const m = line.match(/^(\s*)(--[\w-]+):\s*(.+);\s*$/);
        if (!m || !r.wire?.[m[2]]) return line;
        const token = r.wire[m[2]];
        const value = m[3];
        let resolved;
        try { resolved = resolve(`var(${token})`); } catch (e) { errors.push(`${r.slug}: ${e.message}`); return line; }
        if (norm(resolved) !== norm(value)) {
          errors.push(`${r.slug}: ${m[2]} is ${value} but ${token} resolves to ${resolved}`);
          return line;
        }
        wired.push([m[2], token, value]);
        return `${m[1]}${m[2]}: var(${token}); /* ${value} */`;
      });
      return "```css\n:root {\n" + lines.join("\n") + "\n}\n```";
    });
    for (const v of Object.keys(r.wire || {})) {
      if (!wired.some(([w]) => w === v) && !errors.some((e) => e.includes(v))) errors.push(`${r.slug}: ${v} not found in the recipe's :root block`);
    }
    src = src.replace(/^# (.+)\n/, `<!-- Generated from transitions-dev ${r.src} by build/extract-ds.mjs. Edit the library source, not this file. -->\n# $1\n`);
    md = src.trimEnd() + "\n" + dsNotes(r, wired);
    r.title = src.match(/^# (.+)$/m)[1];
  }
  built.push({ r, file, md: undash(md) });
}

if (errors.length) {
  console.error("Wiring errors:\n  " + errors.join("\n  "));
  process.exit(1);
}

// ── SKILL.md ───────────────────────────────────────────────────
const quick = CATEGORIES.map(([id, name]) => {
  const rows = built.filter((b) => b.r.cat === id).map(({ r }) =>
    `| **${r.title}${r.pro ? " (Pro)" : ""}** | ${r.components} | ${r.summary} | [${r.slug}.md](./recipes/${id}/${r.slug}.md) |`);
  return [`### ${name}`, "", "| Recipe | Components | Motion | File |", "| --- | --- | --- | --- |", ...rows, ""].join("\n");
}).join("\n").trimEnd();
const refs = built.map(({ r }) => `- [recipes/${r.cat}/${r.slug}.md](./recipes/${r.cat}/${r.slug}.md): ${r.title}${r.pro ? " (Pro)" : ""}`)
  .concat(["- [_tokens.css](./_tokens.css): primitive scale and semantic tokens", "- [_motion-rules.md](./_motion-rules.md): the 14 rule groups", "- [_state-matrix.md](./_state-matrix.md): component x state table", "- [_adapters.md](./_adapters.md): library adapters", "- [_related.md](./_related.md): related library transitions"]).join("\n");
const words = ["zero", "one", "two", "three", "four", "five"];
const skill = fs.readFileSync(path.join(dsDir, "SKILL.template.md"), "utf8")
  .replace("{{COUNT}}", String(built.length).replace(/^4(\d)$/, (n) => ({ "40": "Forty", "41": "Forty-one", "42": "Forty-two" })[n] || n))
  .replace("{{PRO_COUNT}}", (words[built.filter((b) => b.r.pro).length] || "Some").replace(/^./, (c) => c.toUpperCase()))
  .replace("{{QUICK_REFERENCE}}", quick)
  .replace("{{REFERENCE_FILES}}", refs);

// ── _related.md ────────────────────────────────────────────────
const related = [
  "# Related transitions", "",
  "Transitions from the transitions.dev library that sit next to design-system components but are not part of this skill. Each is in the `transitions-dev` skill (free) or the `transitions-pro` skill (Pro, installed with `npx transitions-dev skill`); see the live demos on [transitions.dev](https://transitions.dev).", "",
  "| Transition | Where | When it fits |", "| --- | --- | --- |",
  ...RELATED.map(([f, n, w]) => `| ${n} | transitions-dev \`${f}\` | ${w} |`),
  ...RELATED_PRO.map(([id, n, w]) => `| ${n} (Pro) | transitions-pro \`recipes/${id}/\` | ${w} |`), "",
].join("\n");

// ── Write ──────────────────────────────────────────────────────
fs.rmSync(outDir, { recursive: true, force: true });
for (const { file, md } of built) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, md);
}
const write = (name, text) => fs.writeFileSync(path.join(outDir, name), undash(text));
write("SKILL.md", skill);
write("_tokens.css", tokensCss);
write("_related.md", related);
for (const f of ["_motion-rules.md", "_state-matrix.md", "_adapters.md"]) write(f, fs.readFileSync(path.join(dsDir, "static", f), "utf8"));
write("LICENSE.txt", readSource("LICENSE.txt"));

const wiredCount = built.reduce((n, b) => n + (b.md.match(/: var\(--motion-|: var\(--blur-/g) || []).length, 0);
console.log(`transitions-ds: ${built.length} recipes (${built.filter((b) => b.r.pro).length} Pro stubs), ${wiredCount} variables wired to tokens, written to ${path.relative(repo, outDir)}/`);
