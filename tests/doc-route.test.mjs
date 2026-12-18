import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { checkDocs } from "../skills/doc-route/scripts/check-links.mjs";
import { classifyChars, DEFAULT_RATIOS, estimateTokens } from "../skills/doc-route/scripts/lib/estimate.mjs";
import { extractHeadings, extractImports, extractLinks, githubSlug, sectionText } from "../skills/doc-route/scripts/lib/markdown.mjs";
import { measure } from "../skills/doc-route/scripts/measure.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..");
const skillDir = path.join(repoRoot, "skills", "doc-route");
const scripts = path.join(skillDir, "scripts");
const fixture = path.join(here, "fixtures", "repo");

const run = (script, args) => spawnSync(process.execPath, [path.join(scripts, script), ...args], { encoding: "utf8" });

test("estimate: classes and ranges", () => {
    const text = "Plain English line\nDòng tiếng Việt có dấu đầy đủ\n```\nconst x = 1;\n```";
    const classes = classifyChars(text);
    assert.ok(classes.prose > 0);
    assert.ok(classes.diacritic > 0);
    assert.ok(classes.code > 0);
    const { tokens, chars } = estimateTokens(text);
    assert.equal(chars, [...text].length);
    assert.ok(tokens.min <= tokens.mid && tokens.mid <= tokens.max);
});

test("estimate: diacritic prose costs more than ASCII prose of the same length", () => {
    const ascii = "a".repeat(300);
    const vietnamese = "đặt tên lớp ".repeat(25);
    const asciiTokens = estimateTokens(ascii).tokens.mid;
    const viTokens = estimateTokens(vietnamese.slice(0, 300)).tokens.mid;
    assert.ok(viTokens > asciiTokens);
    assert.ok(DEFAULT_RATIOS.diacritic.max <= DEFAULT_RATIOS.prose.min);
});

test("markdown: GitHub slugs keep Unicode letters and drop punctuation", () => {
    assert.equal(githubSlug("Quy tắc đặt tên"), "quy-tắc-đặt-tên");
    assert.equal(githubSlug("R3. One canonical home per rule"), "r3-one-canonical-home-per-rule");
    assert.equal(githubSlug("Optional: verify in a fresh session"), "optional-verify-in-a-fresh-session");
    const slugs = extractHeadings("# A\n## Same\n## Same\n").map((h) => h.slug);
    assert.deepEqual(slugs, ["a", "same", "same-1"]);
});

test("markdown: links skip code, include reference definitions; imports parsed", () => {
    const text = "[a](a.md) `[b](b.md)`\n```\n[c](c.md)\n```\n[d]: d.md\n![img](i.png)";
    const targets = extractLinks(text).map((l) => l.target);
    assert.deepEqual(targets, ["a.md", "d.md", "i.png"]);
    assert.deepEqual(extractImports("@AGENTS.md\nmail me@x\n`@skip.md`").map((i) => i.target), ["AGENTS.md"]);
});

test("markdown: sectionText stops at the next heading of same or higher level", () => {
    const text = "# T\n## A\na\n### A1\nx\n## B\nb";
    assert.equal(sectionText(text, "a"), "## A\na\n### A1\nx");
    assert.equal(sectionText(text, "missing"), null);
});

test("check-links: finds broken, outside, anchor and wiring issues", () => {
    const result = checkDocs({ root: fixture });
    const found = result.issues.map((i) => `${i.type}@${i.at}`).sort();
    assert.deepEqual(found, [
        "broken-import@notes/CLAUDE.md:2",
        "broken-link@AGENTS.md:8",
        "claude-only@notes/CLAUDE.md",
        "line-anchor@AGENTS.md:10",
        "missing-anchor@AGENTS.md:7",
        "missing-claude@api/AGENTS.md",
        "outside-root@AGENTS.md:9",
        "unwired-agents@web/CLAUDE.md",
    ]);
    assert.equal(result.errors, 5);
    assert.equal(result.warnings, 3);
});

test("check-links: --no-claude drops the missing CLAUDE.md warning", () => {
    const result = checkDocs({ root: fixture, claude: false });
    assert.ok(!result.issues.some((i) => i.type === "missing-claude"));
});

test("check-links CLI: exit code 1 on errors, 0 on a clean target", () => {
    assert.equal(run("check-links.mjs", ["--root", fixture]).status, 1);
    assert.equal(run("check-links.mjs", ["--root", fixture, "docs"]).status, 0);
});

test("measure: sections, line ranges and budgets", () => {
    const guide = path.join(fixture, "docs", "guide.md");
    const section = measure([`${guide}#quy-tắc-đặt-tên`]);
    const whole = measure([guide]);
    assert.ok(section.total.chars < whole.total.chars);
    const range = measure([`${guide}:1-3`]);
    assert.equal(range.rows[0].lines, 3);
    const over = measure([guide], { budget: { maxChars: 10, maxTotal: 1 } });
    assert.equal(over.withinBudget, false);
    assert.ok(over.rows[0].over[0].startsWith("chars"));
    assert.ok(over.total.over.length === 1);
});

test("measure CLI: exit code 1 when over budget", () => {
    const guide = path.join(fixture, "docs", "guide.md");
    assert.equal(run("measure.mjs", [guide, "--max-chars", "10"]).status, 1);
    assert.equal(run("measure.mjs", [guide, "--max-chars", "100000"]).status, 0);
});

test("examples: links pass, budgets hold, no leftover placeholders", () => {
    const examples = path.join(repoRoot, "examples");
    const links = checkDocs({ root: examples });
    assert.equal(links.errors + links.warnings, 0, JSON.stringify(links.issues, null, 2));

    const alwaysLoaded = ["minimal/AGENTS.md", "monorepo/AGENTS.md", "monorepo/backend/AGENTS.md", "monorepo/web/AGENTS.md"];
    const guides = measure(alwaysLoaded.map((f) => path.join(examples, f)), { budget: { maxLines: 150, maxTokens: 1500 } });
    assert.ok(guides.withinBudget, JSON.stringify(guides.rows.map((r) => [r.target, r.over])));

    const checklists = measure(
        ["minimal/docs/agents/checklists", "monorepo/docs/agents/backend/checklists", "monorepo/docs/agents/web/checklists"].map((d) => path.join(examples, d)),
        { budget: { maxChars: 2000 } },
    );
    assert.ok(checklists.rows.length >= 3);
    assert.ok(checklists.withinBudget);

    const all = measure([examples]).rows.map((r) => r.target);
    for (const file of all) {
        const text = readFileSync(file, "utf8").replace(/<!--[\s\S]*?-->/g, "");
        assert.doesNotMatch(text, /<[A-Za-z][^>\n]*>/, `placeholder left in ${file}`);
    }
});

test("the skill keeps its own budgets", () => {
    const lines = (file) => readFileSync(path.join(skillDir, file), "utf8").split(/\r?\n/).length;
    assert.ok(lines("SKILL.md") < 150, "SKILL.md must stay under 150 lines");
    assert.ok(lines("templates/AGENTS.root.md") <= 150);
    assert.ok(lines("templates/AGENTS.scope.md") <= 150);
    assert.ok([...readFileSync(path.join(skillDir, "templates/checklist.md"), "utf8")].length <= 2000);
});
