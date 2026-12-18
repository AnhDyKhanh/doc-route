#!/usr/bin/env node
// Estimates the token cost of documentation files, folders or sections, and checks budgets.
//
// Usage:
//   node measure.mjs <target...> [--ext .md,.mdx] [--ratios <file.json>] [--json]
//                    [--max-lines N] [--max-chars N] [--max-tokens N] [--max-total N]
//
// A target is a file, a folder (scanned recursively for --ext files),
// "file.md:10-40" (a line range) or "file.md#heading-slug" (one section).
// --max-lines/--max-chars/--max-tokens apply to each target; --max-total to the sum.
// Token budgets compare the mid estimate. Exit code 1 when a budget is exceeded.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { addTokens, estimateTokens, formatTokens, loadRatios, ZERO_TOKENS } from "./lib/estimate.mjs";
import { sectionText } from "./lib/markdown.mjs";

const SKIP_DIRS = new Set([".git", "node_modules", "dist", "build", "target", "out", ".next", "coverage", "vendor"]);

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

const whole = (text) => text;

export function resolveTarget(target, extensions = new Set([".md"])) {
    const range = target.match(/^(.*):(\d+)-(\d+)$/);
    if (range && existsSync(range[1])) {
        const [from, to] = [Number(range[2]), Number(range[3])];
        return [{ file: range[1], label: target, select: (text) => text.split(/\r?\n/).slice(from - 1, to).join("\n") }];
    }
    const hash = target.lastIndexOf("#");
    if (hash > 0 && existsSync(target.slice(0, hash))) {
        const file = target.slice(0, hash);
        const slug = decodeURIComponent(target.slice(hash + 1)).toLowerCase();
        const select = (text) => {
            const part = sectionText(text, slug);
            if (part === null) {
                throw new Error(`No heading with slug "${slug}" in ${file}`);
            }
            return part;
        };
        return [{ file, label: target, select }];
    }
    if (!existsSync(target)) {
        throw new Error(`Not found: ${target}`);
    }
    if (statSync(target).isDirectory()) {
        return walk(target, extensions, []).map((file) => ({ file, label: file, select: whole }));
    }
    return [{ file: target, label: target, select: whole }];
}

export function measure(targets, { extensions = new Set([".md"]), ratios, budget = {} } = {}) {
    const rows = [];
    let tokens = ZERO_TOKENS;
    let chars = 0;
    for (const target of targets) {
        for (const item of resolveTarget(target, extensions)) {
            const estimate = estimateTokens(item.select(readFileSync(item.file, "utf8")), ratios);
            const over = [];
            if (budget.maxLines && estimate.lines > budget.maxLines) {
                over.push(`lines ${estimate.lines} > ${budget.maxLines}`);
            }
            if (budget.maxChars && estimate.chars > budget.maxChars) {
                over.push(`chars ${estimate.chars} > ${budget.maxChars}`);
            }
            if (budget.maxTokens && estimate.tokens.mid > budget.maxTokens) {
                over.push(`tokens ~${estimate.tokens.mid} > ${budget.maxTokens}`);
            }
            rows.push({ target: item.label.split(path.sep).join("/"), ...estimate, over });
            tokens = addTokens(tokens, estimate.tokens);
            chars += estimate.chars;
        }
    }
    rows.sort((a, b) => b.tokens.mid - a.tokens.mid);
    const totalOver = budget.maxTotal && tokens.mid > budget.maxTotal ? [`total tokens ~${tokens.mid} > ${budget.maxTotal}`] : [];
    const withinBudget = totalOver.length === 0 && rows.every((row) => row.over.length === 0);
    return { rows, total: { chars, tokens, over: totalOver }, withinBudget };
}

function render(result) {
    const lines = [
        "| Target | Lines | Chars | prose / diacritic / code chars | Tokens ~mid (min–max) | Budget |",
        "|---|---|---|---|---|---|",
    ];
    for (const row of result.rows) {
        const c = row.classes;
        const status = row.over.length ? `OVER: ${row.over.join("; ")}` : "ok";
        lines.push(`| \`${row.target}\` | ${row.lines} | ${row.chars} | ${c.prose} / ${c.diacritic} / ${c.code} | ${formatTokens(row.tokens)} | ${status} |`);
    }
    const totalStatus = result.total.over.length ? `OVER: ${result.total.over.join("; ")}` : "ok";
    lines.push(`| **Total** | | ${result.total.chars} | | **${formatTokens(result.total.tokens)}** | ${totalStatus} |`);
    lines.push("", "Heuristic estimate (chars-per-token ranges), not a tokenizer count.");
    return lines.join("\n");
}

function main() {
    const argv = process.argv.slice(2);
    const targets = [];
    const budget = {};
    let extensions = new Set([".md"]);
    let ratiosFile;
    let json = false;
    const numberArg = (name, value) => {
        const n = Number(value);
        if (!Number.isFinite(n) || n <= 0) {
            throw new Error(`${name} needs a positive number`);
        }
        return n;
    };
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        switch (arg) {
            case "--ext":
                extensions = new Set(argv[++i].split(",").map((e) => (e.startsWith(".") ? e : `.${e}`).toLowerCase()));
                break;
            case "--ratios":
                ratiosFile = argv[++i];
                break;
            case "--json":
                json = true;
                break;
            case "--max-lines":
                budget.maxLines = numberArg(arg, argv[++i]);
                break;
            case "--max-chars":
                budget.maxChars = numberArg(arg, argv[++i]);
                break;
            case "--max-tokens":
                budget.maxTokens = numberArg(arg, argv[++i]);
                break;
            case "--max-total":
                budget.maxTotal = numberArg(arg, argv[++i]);
                break;
            case "--help":
            case "-h":
                targets.length = 0;
                i = argv.length;
                break;
            default:
                if (arg.startsWith("--")) {
                    throw new Error(`Unknown argument: ${arg}`);
                }
                targets.push(arg);
        }
    }
    if (targets.length === 0) {
        console.log(readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(1, 11).join("\n").replace(/^\/\/ ?/gm, ""));
        return 2;
    }
    const result = measure(targets, { extensions, ratios: loadRatios(ratiosFile), budget });
    console.log(json ? JSON.stringify(result, null, 2) : render(result));
    return result.withinBudget ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
    try {
        process.exitCode = main();
    } catch (error) {
        console.error(`measure: ${error.message}`);
        process.exitCode = 2;
    }
}
