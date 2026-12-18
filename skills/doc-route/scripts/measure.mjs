#!/usr/bin/env node
// Estimates the token cost of documentation files, folders or sections.
//
// Usage:
//   node measure.mjs <target...> [--ext .md,.mdx] [--ratios <file.json>] [--json]
//
// A target is a file, a folder (scanned recursively for --ext files),
// "file.md:10-40" (a line range) or "file.md#heading-slug" (one section).

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { addTokens, estimateTokens, formatTokens, loadRatios, ZERO_TOKENS } from "./lib/estimate.mjs";
import { sectionText } from "./lib/markdown.mjs";

const SKIP_DIRS = new Set([".git", "node_modules", "dist", "build", "target", ".next", "coverage"]);

function walk(dir, extensions, out) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            if (!SKIP_DIRS.has(entry.name)) {
                walk(full, extensions, out);
            }
        } else if (extensions.has(path.extname(entry.name).toLowerCase())) {
            out.push(full);
        }
    }
    return out;
}

export function resolveTarget(target, extensions) {
    const range = target.match(/^(.*):(\d+)-(\d+)$/);
    if (range && existsSync(range[1])) {
        return [{ file: range[1], label: target, select: (text) => text.split(/\r?\n/).slice(Number(range[2]) - 1, Number(range[3])).join("\n") }];
    }
    const hash = target.lastIndexOf("#");
    if (hash > 0 && existsSync(target.slice(0, hash))) {
        const slug = decodeURIComponent(target.slice(hash + 1)).toLowerCase();
        return [{
            file: target.slice(0, hash),
            label: target,
            select: (text) => {
                const part = sectionText(text, slug);
                if (part === null) {
                    throw new Error(`No heading with slug "${slug}" in ${target.slice(0, hash)}`);
                }
                return part;
            },
        }];
    }
    if (!existsSync(target)) {
        throw new Error(`Not found: ${target}`);
    }
    if (statSync(target).isDirectory()) {
        return walk(target, extensions, []).map((file) => ({ file, label: file, select: (text) => text }));
    }
    return [{ file: target, label: target, select: (text) => text }];
}

export function measure(targets, { extensions = new Set([".md"]), ratios } = {}) {
    const rows = [];
    let total = ZERO_TOKENS;
    let chars = 0;
    for (const target of targets) {
        for (const item of resolveTarget(target, extensions)) {
            const text = item.select(readFileSync(item.file, "utf8"));
            const estimate = estimateTokens(text, ratios);
            rows.push({ target: item.label.split(path.sep).join("/"), ...estimate });
            total = addTokens(total, estimate.tokens);
            chars += estimate.chars;
        }
    }
    rows.sort((a, b) => b.tokens.mid - a.tokens.mid);
    return { rows, total: { chars, tokens: total } };
}

function main() {
    const argv = process.argv.slice(2);
    const targets = [];
    let extensions = new Set([".md"]);
    let ratiosFile;
    let json = false;
    for (let i = 0; i < argv.length; i++) {
        if (argv[i] === "--ext") {
            extensions = new Set(argv[++i].split(",").map((e) => (e.startsWith(".") ? e : `.${e}`).toLowerCase()));
        } else if (argv[i] === "--ratios") {
            ratiosFile = argv[++i];
        } else if (argv[i] === "--json") {
            json = true;
        } else if (argv[i] === "--help" || argv[i] === "-h") {
            targets.length = 0;
            break;
        } else {
            targets.push(argv[i]);
        }
    }
    if (targets.length === 0) {
        console.log(readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(1, 8).join("\n").replace(/^\/\/ ?/gm, ""));
        process.exit(1);
    }
    const result = measure(targets, { extensions, ratios: loadRatios(ratiosFile) });
    if (json) {
        console.log(JSON.stringify(result, null, 2));
        return;
    }
    console.log("| Target | Lines | Chars | prose / diacritic / code chars | Tokens ~mid (min–max) |");
    console.log("|---|---|---|---|---|");
    for (const row of result.rows) {
        const c = row.classes;
        console.log(`| \`${row.target}\` | ${row.lines} | ${row.chars} | ${c.prose} / ${c.diacritic} / ${c.code} | ${formatTokens(row.tokens)} |`);
    }
    console.log(`| **Total** | | ${result.total.chars} | | **${formatTokens(result.total.tokens)}** |`);
    console.log("\nHeuristic estimate (chars per token ranges), not a tokenizer count.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
    try {
        main();
    } catch (error) {
        console.error(`measure: ${error.message}`);
        process.exit(2);
    }
}
