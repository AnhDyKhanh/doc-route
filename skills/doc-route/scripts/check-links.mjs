#!/usr/bin/env node
// Checks internal links of a repo's Markdown docs and the CLAUDE.md <-> AGENTS.md wiring.
//
// Usage:
//   node check-links.mjs [--root <repo>] [<file-or-folder>...] [--exclude <folder>]... [--no-claude] [--strict] [--json]
//
// Exit code: 0 = no errors, 1 = errors (or warnings with --strict), 2 = bad usage.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { extractHeadings, extractImports, extractLinks } from "./lib/markdown.mjs";

const DOC_EXTENSIONS = new Set([".md", ".mdx", ".markdown"]);
const SKIP_DIRS = new Set([".git", "node_modules", "dist", "build", "target", "out", ".next", "coverage", "vendor"]);
const LINE_ANCHOR = /^L\d+(-L?\d+)?$/i;

const toPosix = (p) => p.split(path.sep).join("/");

function isInside(root, target) {
    const relative = path.relative(root, target);
    return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
}

function isExternal(target) {
    return /^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("//");
}

function safeDecode(value) {
    try {
        return decodeURIComponent(value);
    } catch {
        return value;
    }
}

function walk(dir, out, excluded = []) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            if (!SKIP_DIRS.has(entry.name) && !excluded.some((ex) => isInside(ex, full))) {
                walk(full, out, excluded);
            }
        } else if (DOC_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
            out.push(full);
        }
    }
    return out;
}

function collectDocs(root, targets, excluded) {
    if (targets.length === 0) {
        return walk(root, [], excluded);
    }
    const files = [];
    for (const target of targets) {
        const full = path.resolve(root, target);
        if (!existsSync(full)) {
            throw new Error(`Not found: ${target}`);
        }
        if (statSync(full).isDirectory()) {
            walk(full, files, excluded);
        } else {
            files.push(full);
        }
    }
    return [...new Set(files)];
}

function createReader() {
    const cache = new Map();
    return (file) => {
        if (!cache.has(file)) {
            cache.set(file, readFileSync(file, "utf8"));
        }
        return cache.get(file);
    };
}

function checkFileLinks(root, file, read, issues) {
    const rel = toPosix(path.relative(root, file));
    for (const link of extractLinks(read(file))) {
        const target = link.target.trim();
        if (isExternal(target)) {
            continue;
        }
        const at = `${rel}:${link.line}`;
        const [pathPart, anchorPart] = target.split("#");
        const resolved = pathPart ? path.resolve(path.dirname(file), safeDecode(pathPart)) : file;
        const anchor = anchorPart ? safeDecode(anchorPart) : null;
        if (!isInside(root, resolved)) {
            issues.push({ level: "error", type: "outside-root", at, target, message: "Link leaves the repository; it breaks when the repo is used on its own." });
            continue;
        }
        if (!existsSync(resolved)) {
            issues.push({ level: "error", type: "broken-link", at, target, message: "Target does not exist." });
            continue;
        }
        if (!anchor) {
            continue;
        }
        if (LINE_ANCHOR.test(anchor)) {
            issues.push({ level: "warning", type: "line-anchor", at, target, message: "Line-number anchors drift; link to a heading or name the symbol." });
            continue;
        }
        if (!DOC_EXTENSIONS.has(path.extname(resolved).toLowerCase()) || statSync(resolved).isDirectory()) {
            continue;
        }
        const slugs = new Set(extractHeadings(read(resolved)).map((h) => h.slug));
        if (!slugs.has(anchor.toLowerCase())) {
            issues.push({ level: "error", type: "missing-anchor", at, target, message: "No heading in the target matches this anchor." });
        }
    }
}

function checkWiring(root, docs, read, { claude }, issues) {
    const dirs = new Set(
        docs.filter((f) => ["AGENTS.md", "CLAUDE.md"].includes(path.basename(f))).map((f) => path.dirname(f)),
    );
    for (const dir of [...dirs].sort()) {
        const rel = toPosix(path.relative(root, dir)) || ".";
        const agents = path.join(dir, "AGENTS.md");
        const claudeFile = path.join(dir, "CLAUDE.md");
        const hasAgents = existsSync(agents);
        const hasClaude = existsSync(claudeFile);
        if (hasClaude) {
            const text = read(claudeFile);
            for (const ref of extractImports(text)) {
                const target = path.resolve(dir, ref.target);
                if (!existsSync(target)) {
                    issues.push({ level: "error", type: "broken-import", at: `${rel}/CLAUDE.md:${ref.line}`, target: ref.target, message: "@import target does not exist." });
                }
            }
            const importsAgents = extractImports(text).some((ref) => path.resolve(dir, ref.target) === agents);
            if (hasAgents && !importsAgents) {
                issues.push({
                    level: "error",
                    type: "unwired-agents",
                    at: `${rel}/CLAUDE.md`,
                    message: "CLAUDE.md does not import @AGENTS.md. Claude Code loads CLAUDE.md, so the AGENTS.md rules here may never be loaded.",
                });
            }
            if (!hasAgents) {
                issues.push({
                    level: "warning",
                    type: "claude-only",
                    at: `${rel}/CLAUDE.md`,
                    message: "Rules live only in CLAUDE.md; agents that read AGENTS.md miss them. Move shared rules to AGENTS.md and import it.",
                });
            }
        } else if (hasAgents && claude) {
            issues.push({
                level: "warning",
                type: "missing-claude",
                at: `${rel}/AGENTS.md`,
                message: "No CLAUDE.md next to AGENTS.md. Add one containing \"@AGENTS.md\" so Claude Code loads these rules (use --no-claude if Claude Code is not used).",
            });
        }
    }
}

export function checkDocs({ root = ".", targets = [], exclude = [], claude = true } = {}) {
    const absoluteRoot = path.resolve(root);
    const read = createReader();
    const excluded = exclude.map((dir) => path.resolve(absoluteRoot, dir));
    const docs = collectDocs(absoluteRoot, targets, excluded);
    const issues = [];
    for (const file of docs) {
        checkFileLinks(absoluteRoot, file, read, issues);
    }
    checkWiring(absoluteRoot, docs, read, { claude }, issues);
    return {
        root: toPosix(absoluteRoot),
        filesChecked: docs.length,
        errors: issues.filter((i) => i.level === "error").length,
        warnings: issues.filter((i) => i.level === "warning").length,
        issues,
    };
}

function render(result) {
    const lines = [`Checked ${result.filesChecked} Markdown files under ${result.root}`];
    for (const issue of result.issues) {
        const target = issue.target ? ` -> ${issue.target}` : "";
        lines.push(`${issue.level.toUpperCase().padEnd(7)} ${issue.type.padEnd(15)} ${issue.at}${target}  ${issue.message}`);
    }
    lines.push(`${result.errors} error(s), ${result.warnings} warning(s)`);
    return lines.join("\n");
}

function main() {
    const argv = process.argv.slice(2);
    const options = { root: ".", targets: [], exclude: [], claude: true };
    let json = false;
    let strict = false;
    for (let i = 0; i < argv.length; i++) {
        const arg = argv[i];
        if (arg === "--root") {
            options.root = argv[++i];
        } else if (arg === "--exclude") {
            options.exclude.push(argv[++i]);
        } else if (arg === "--no-claude") {
            options.claude = false;
        } else if (arg === "--strict") {
            strict = true;
        } else if (arg === "--json") {
            json = true;
        } else if (arg === "--help" || arg === "-h") {
            console.log(readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(1, 7).join("\n").replace(/^\/\/ ?/gm, ""));
            return 0;
        } else if (arg.startsWith("--")) {
            throw new Error(`Unknown argument: ${arg}`);
        } else {
            options.targets.push(arg);
        }
    }
    const result = checkDocs(options);
    console.log(json ? JSON.stringify(result, null, 2) : render(result));
    return result.errors > 0 || (strict && result.warnings > 0) ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
    try {
        process.exitCode = main();
    } catch (error) {
        console.error(`check-links: ${error.message}`);
        process.exitCode = 2;
    }
}
