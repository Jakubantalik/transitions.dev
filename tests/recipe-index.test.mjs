import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const repoRoot = fileURLToPath(new URL("../", import.meta.url));
const skillPath = path.join("skills", "transitions-dev");
const restoredFiles = ["33-text-morph.md", "34-text-swap-soft.md", "35-donut-chart.md"];

function readSkill(root = repoRoot) {
  const dir = path.join(root, skillPath);
  const files = fs.readdirSync(dir).filter((file) => /^\d+-.*\.md$/.test(file)).sort();
  return { dir, files, markdown: fs.readFileSync(path.join(dir, "SKILL.md"), "utf8") };
}

function assertRecipeLinks(markdown, files) {
  const table = [...markdown.matchAll(/^\| \*\*[^\n]+\[([^\]]+)\]\(\.\/([^\)]+)\) \|$/gm)];
  const references = [...markdown.matchAll(/^- \[([^\]]+)\]\(\.\/([^\)]+)\) — /gm)]
    .filter((match) => /^\d+-/.test(match[2]));
  for (const [name, links] of [["quick reference", table], ["reference files", references]]) {
    assert.deepEqual(links.map((match) => match[2]).sort(), files, `${name} must list every shipped recipe exactly once`);
    for (const match of links) assert.equal(match[1], match[2], `${name} link label must match its target`);
  }
}

test("every shipped recipe is discoverable in both indexes", () => {
  const { files, markdown } = readSkill();
  assertRecipeLinks(markdown, files);
});

test("local skill links exist and template variables are resolved", () => {
  const { dir, markdown } = readSkill();
  for (const match of markdown.matchAll(/\]\(\.\/([^\)]+)\)/g)) {
    assert.ok(fs.existsSync(path.join(dir, match[1])), `missing link target: ${match[1]}`);
  }
  assert.doesNotMatch(markdown, /\{\{\s*[\w.-]+\s*\}\}/);
});

test("recipe counts describe the shipped catalog", () => {
  const { files, markdown } = readSkill();
  assert.ok(markdown.includes(`${files.length} portable CSS transitions`));
  assert.ok(markdown.includes(`all ${files.length}`));
});

test("decision rules distinguish shared labels, changing data, statuses and ring charts", () => {
  const { markdown } = readSkill();
  const rules = markdown.split(/\r?\n/).filter((line) => line.startsWith("- **") && line.includes(" → "));
  assert.ok(rules.some((rule) => /share letters at the start or end/.test(rule) && rule.endsWith("→ text morph.")));
  assert.ok(rules.some((rule) => /texts share nothing/.test(rule) && rule.endsWith("→ text states swap.")));
  assert.ok(rules.some((rule) => /data behind a view changed/.test(rule) && rule.includes("→ text swap soft")));
  assert.ok(rules.some((rule) => /donut or ring chart/.test(rule) && rule.includes("→ donut chart")));
});

test("the universal install block includes each recipe's root defaults", () => {
  const { dir, files } = readSkill();
  const rootCss = fs.readFileSync(path.join(dir, "_root.css"), "utf8");
  for (const file of files) {
    const markdown = fs.readFileSync(path.join(dir, file), "utf8");
    const root = markdown.match(/```css\r?\n:root \{\r?\n([\s\S]*?)\r?\n\}\r?\n```/);
    assert.ok(root, `${file} must document its root defaults`);
    for (const declaration of root[1].split(/\r?\n/).map((line) => line.trim()).filter(Boolean)) {
      assert.ok(rootCss.includes(declaration), `${file}: missing default ${declaration}`);
    }
  }
});

test("rebuilding retains standalone recipes, stays stable and rejects missing defaults", () => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "transitions-recipe-index-"));
  try {
    fs.cpSync(path.join(repoRoot, "build"), path.join(temp, "build"), { recursive: true });
    fs.copyFileSync(path.join(repoRoot, "index.html"), path.join(temp, "index.html"));
    fs.cpSync(path.join(repoRoot, skillPath), path.join(temp, skillPath), { recursive: true });
    const before = new Map(restoredFiles.map((file) => [file, fs.readFileSync(path.join(temp, skillPath, file))]));
    const build = () => execFileSync(process.execPath, ["build/extract.mjs"], {
      cwd: temp,
      env: { ...process.env, SOURCE_HTML: path.join(temp, "index.html") },
      stdio: "pipe",
    });
    build();
    const { dir, files, markdown } = readSkill(temp);
    assertRecipeLinks(markdown, files);
    for (const [file, content] of before) assert.deepEqual(fs.readFileSync(path.join(dir, file)), content, `${file} must remain unchanged`);
    const outputs = [...files, "SKILL.md", "_root.css"];
    const first = outputs.map((file) => fs.readFileSync(path.join(dir, file)));
    build();
    outputs.forEach((file, index) => assert.deepEqual(fs.readFileSync(path.join(dir, file)), first[index], `${file} changed on the second build`));
    const brokenPath = path.join(dir, restoredFiles[0]);
    fs.writeFileSync(brokenPath, fs.readFileSync(brokenPath, "utf8").replace(/:root \{/, ":not-root {"));
    assert.throws(build, (error) => {
      assert.match(error.stderr.toString(), /33-text-morph\.md missing :root defaults/);
      return true;
    });
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
});
