#!/usr/bin/env node
// Builds the read graph an agent follows before touching code, per task scenario,
// and reports its estimated token cost plus link, wiring, scope and duplication findings.
//
// Usage:
//   node read-graph.mjs --root <repo> [--cwd <dir>] [--scenarios <file.json>]
//                       [--depth 2] [--autoload CLAUDE.md,AGENTS.md] [--autoload-mode first|all]
//                       [--budget 20000] [--ratios <file.json>] [--json]

import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { addTokens, estimateTokens, formatTokens, loadRatios, ZERO_TOKENS } from "./lib/estimate.mjs";
import {
    classifyEdge,
    extractHeadings,
    extractImports,
    extractLinks,
    extractPathMentions,
    extractTerms,
    normalizeLine,
    proseLines,
    sectionText,
} from "./lib/markdown.mjs";

const DOC_EXTENSIONS = new Set([".md", ".mdx", ".markdown", ".txt"]);
const TIER_RANK = { auto: 3, required: 2, conditional: 1 };
const SEVERITY_ORDER = ["critical", "high", "medium", "low"];
const AUTOLOAD_MAX_LINES = 200;
const AUTOLOAD_MAX_TOKENS = 2500;
const DUPLICATE_TERM_MIN_FILES = 4;
const DUPLICATE_LINE_MIN_LENGTH = 60;
const LIST_LIMIT = 15;

export const DEFAULTS = Object.freeze({
    depth: 2,
    autoload: ["CLAUDE.md", "AGENTS.md"],
    autoloadMode: "first",
    budget: 20000,
});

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

function createContext(options) {
    const root = path.resolve(options.root);
    const cache = new Map();
    const ratios = options.ratios ?? loadRatios(options.ratiosFile);
    const read = (file) => {
        if (!cache.has(file)) {
            cache.set(file, readFileSync(file, "utf8"));
        }
        return cache.get(file);
    };
    const rel = (file) => toPosix(path.relative(root, file)) || ".";
    return { root, read, rel, ratios, options };
}

function directoriesFromRoot(root, cwd) {
    const dirs = [];
    let current = cwd;
    while (isInside(root, current)) {
        dirs.unshift(current);
        if (current === root) {
            break;
        }
        current = path.dirname(current);
    }
    return dirs;
}

function computeAutoload(ctx, cwd, findings) {
    const { autoload, autoloadMode } = ctx.options;
    const loaded = [];
    for (const dir of directoriesFromRoot(ctx.root, cwd)) {
        const present = autoload.map((name) => path.join(dir, name)).filter((file) => existsSync(file));
        const chosen = autoloadMode === "all" ? present : present.slice(0, 1);
        loaded.push(...chosen);
        const claude = present.find((f) => path.basename(f) === "CLAUDE.md");
        const agents = present.find((f) => path.basename(f) === "AGENTS.md");
        if (claude && agents && !/AGENTS\.md/.test(ctx.read(claude))) {
            findings.push({
                type: "unwired-agents",
                severity: autoloadMode === "first" ? "high" : "medium",
                source: ctx.rel(claude),
                message:
                    "CLAUDE.md and AGENTS.md sit in the same folder but CLAUDE.md never mentions AGENTS.md. " +
                    "Harnesses that load only CLAUDE.md will skip every rule in AGENTS.md.",
            });
        }
    }
    // Follow @imports of loaded CLAUDE.md files (recursively): imported files are loaded too.
    const queue = loaded.filter((file) => path.basename(file) === "CLAUDE.md");
    const seen = new Set(loaded);
    while (queue.length > 0) {
        const file = queue.shift();
        for (const ref of extractImports(ctx.read(file))) {
            const target = path.resolve(path.dirname(file), ref.target);
            if (!existsSync(target) || !statSync(target).isFile() || seen.has(target)) {
                continue;
            }
            seen.add(target);
            loaded.push(target);
            if (isInside(ctx.root, target)) {
                queue.push(target);
            }
        }
    }
    return loaded;
}

function resolveLink(ctx, sourceFile, rawTarget) {
    const target = rawTarget.trim();
    if (target.startsWith("#")) {
        return { kind: "anchor", file: sourceFile, anchor: safeDecode(target.slice(1)) };
    }
    if (isExternal(target)) {
        return { kind: "external" };
    }
    const [pathPart, anchorPart] = target.split("#");
    const file = path.resolve(path.dirname(sourceFile), safeDecode(pathPart));
    return { kind: "local", file, anchor: anchorPart ? safeDecode(anchorPart) : null };
}

function nodeCost(ctx, node) {
    const text = ctx.read(node.file);
    if (node.full || node.sections.size === 0) {
        return estimateTokens(text, ctx.ratios).tokens;
    }
    let total = ZERO_TOKENS;
    for (const slug of node.sections) {
        const part = sectionText(text, slug);
        total = addTokens(total, estimateTokens(part ?? text, ctx.ratios).tokens);
    }
    const whole = estimateTokens(text, ctx.ratios).tokens;
    return total.mid > whole.mid ? whole : total;
}

function addFinding(findings, finding) {
    findings.push(finding);
}

function checkLink(ctx, sourceNode, link, resolved, edgeKind, findings) {
    const source = `${ctx.rel(sourceNode.file)}:${link.line}`;
    const tierSeverity = (high, low) => (sourceNode.tier === "conditional" ? low : high);
    if (resolved.kind === "external") {
        if (edgeKind === "required" && sourceNode.tier !== "conditional") {
            addFinding(findings, {
                type: "external-required-read",
                severity: "medium",
                source,
                target: link.target,
                message: "A required read points to a URL. Agents may not be able to open it; keep required rules in the repo.",
            });
        }
        return;
    }
    if (resolved.kind === "local" && !isInside(ctx.root, resolved.file)) {
        addFinding(findings, {
            type: "outside-root",
            severity: edgeKind === "reference" ? "medium" : tierSeverity("high", "medium"),
            source,
            target: link.target,
            message: `Link leaves the repository root (${edgeKind} read). It breaks when this repo is used on its own.`,
        });
        return;
    }
    if (resolved.kind === "local" && !existsSync(resolved.file)) {
        const severity = edgeKind === "reference" ? "low" : sourceNode.tier === "conditional" ? "medium" : "high";
        addFinding(findings, {
            type: "broken-link",
            severity,
            source,
            target: link.target,
            message: `Target does not exist (${edgeKind} read).`,
        });
        return;
    }
    const anchor = resolved.anchor;
    if (!anchor) {
        return;
    }
    if (/^L\d+(-L?\d+)?$/i.test(anchor)) {
        addFinding(findings, {
            type: "line-anchor",
            severity: "low",
            source,
            target: link.target,
            message: "Line-number anchor drifts as the file changes. Link to a heading or name the symbol instead.",
        });
        return;
    }
    const targetFile = resolved.file;
    if (!DOC_EXTENSIONS.has(path.extname(targetFile).toLowerCase()) || statSync(targetFile).isDirectory()) {
        return;
    }
    const slugs = new Set(extractHeadings(ctx.read(targetFile)).map((h) => h.slug));
    if (!slugs.has(anchor.toLowerCase()) && !slugs.has(anchor)) {
        addFinding(findings, {
            type: "missing-anchor",
            severity: edgeKind === "reference" ? "low" : "medium",
            source,
            target: link.target,
            message: "No heading matches this anchor; agents will read the whole file or miss the section.",
        });
    }
}

function isDoc(file) {
    return DOC_EXTENSIONS.has(path.extname(file).toLowerCase()) && existsSync(file) && statSync(file).isFile();
}

function matchesKeyword(text, keywords) {
    const lower = text.toLowerCase();
    return keywords.some((k) => lower.includes(k.toLowerCase()));
}

function buildScenario(ctx, scenario) {
    const findings = [];
    const cwd = path.resolve(ctx.root, scenario.cwd ?? ".");
    const keywords = scenario.keywords ?? [];
    const exclude = new Set((scenario.exclude ?? []).map((p) => path.resolve(ctx.root, p)));
    const nodes = new Map();
    const edges = [];

    const upsert = (file, tier, depth, from, anchor) => {
        let node = nodes.get(file);
        if (!node) {
            node = { file, tier, depth, from: new Set(), full: false, sections: new Set() };
            nodes.set(file, node);
        } else {
            if (TIER_RANK[tier] > TIER_RANK[node.tier]) {
                node.tier = tier;
            }
            node.depth = Math.min(node.depth, depth);
        }
        if (from) {
            node.from.add(from);
        }
        if (anchor && !/^L\d+/i.test(anchor)) {
            node.sections.add(anchor.toLowerCase());
        } else {
            node.full = true;
        }
        return node;
    };

    for (const file of computeAutoload(ctx, cwd, findings)) {
        upsert(file, "auto", 0, null, null);
    }
    for (const forced of scenario.include ?? []) {
        const file = path.resolve(ctx.root, forced.split("#")[0]);
        if (isDoc(file)) {
            upsert(file, "required", 1, "scenario.include", forced.split("#")[1] ?? null);
        }
    }

    const queue = [...nodes.values()];
    const expanded = new Set();
    while (queue.length > 0) {
        const node = queue.shift();
        if (expanded.has(node.file) || !isInside(ctx.root, node.file)) {
            continue;
        }
        expanded.add(node.file);
        const text = ctx.read(node.file);
        for (const link of extractLinks(text)) {
            const resolved = resolveLink(ctx, node.file, link.target);
            const edgeKind = classifyEdge(link.lineText);
            checkLink(ctx, node, link, resolved, edgeKind, findings);
            if (resolved.kind !== "local" || resolved.file === node.file) {
                continue;
            }
            const followable =
                isInside(ctx.root, resolved.file) && isDoc(resolved.file) && !exclude.has(resolved.file);
            const wanted =
                edgeKind === "required" || (edgeKind === "conditional" && matchesKeyword(link.lineText, keywords));
            const follow = followable && wanted && node.depth < ctx.options.depth;
            edges.push({
                from: ctx.rel(node.file),
                line: link.line,
                to: ctx.rel(resolved.file) + (resolved.anchor ? `#${resolved.anchor}` : ""),
                kind: edgeKind,
                followed: follow,
            });
            if (!follow) {
                continue;
            }
            const tier = edgeKind === "conditional" || node.tier === "conditional" ? "conditional" : "required";
            const target = upsert(resolved.file, tier, node.depth + 1, `${ctx.rel(node.file)}:${link.line}`, resolved.anchor);
            queue.push(target);
        }
    }

    // Re-check depth-limited nodes: they were added but not expanded; their links still need checking.
    for (const node of nodes.values()) {
        if (expanded.has(node.file) || !isInside(ctx.root, node.file)) {
            continue;
        }
        for (const link of extractLinks(ctx.read(node.file))) {
            checkLink(ctx, node, link, resolveLink(ctx, node.file, link.target), classifyEdge(link.lineText), findings);
        }
    }

    const nodeList = [...nodes.values()].map((node) => ({
        file: ctx.rel(node.file),
        absolute: node.file,
        tier: node.tier,
        depth: node.depth,
        part: node.full || node.sections.size === 0 ? "whole" : [...node.sections].map((s) => `#${s}`).join(", "),
        from: [...node.from],
        lines: ctx.read(node.file).split(/\r?\n/).length,
        tokens: nodeCost(ctx, node),
        wholeTokens: estimateTokens(ctx.read(node.file), ctx.ratios).tokens,
    }));
    nodeList.sort((a, b) => TIER_RANK[b.tier] - TIER_RANK[a.tier] || a.depth - b.depth || b.tokens.mid - a.tokens.mid);

    const totals = { auto: ZERO_TOKENS, required: ZERO_TOKENS, conditional: ZERO_TOKENS };
    for (const node of nodeList) {
        totals[node.tier] = addTokens(totals[node.tier], node.tokens);
    }
    const total = addTokens(addTokens(totals.auto, totals.required), totals.conditional);

    for (const node of nodeList.filter((n) => n.tier === "auto")) {
        if (node.lines > AUTOLOAD_MAX_LINES || node.tokens.mid > AUTOLOAD_MAX_TOKENS) {
            findings.push({
                type: "oversized-autoload",
                severity: "medium",
                source: node.file,
                message: `Always-loaded file is ${node.lines} lines, ${formatTokens(node.tokens)} tokens. Move task-specific detail to routed docs.`,
            });
        }
    }
    if (total.mid > ctx.options.budget) {
        findings.push({
            type: "heavy-route",
            severity: "medium",
            source: `scenario:${scenario.name}`,
            message: `Reading cost before code is ${formatTokens(total)} tokens, above the ${ctx.options.budget} budget.`,
        });
    }
    for (const prefix of scenario.foreign ?? []) {
        const foreignRoot = path.resolve(ctx.root, prefix);
        for (const node of nodeList.filter((n) => n.tier !== "auto" && isInside(foreignRoot, n.absolute))) {
            findings.push({
                type: "scope-leak",
                severity: "medium",
                source: node.from.join(", ") || node.file,
                target: node.file,
                message: `Scenario "${scenario.name}" must read ${node.file}, which belongs to another scope (${prefix}).`,
            });
        }
    }

    findings.push(...pathFindings(ctx, nodeList), ...duplicateFindings(ctx, nodeList));
    for (const finding of findings) {
        finding.scenarios = [scenario.name];
    }

    return {
        name: scenario.name,
        cwd: ctx.rel(cwd),
        keywords,
        nodes: nodeList.map(({ absolute, ...rest }) => rest),
        edges,
        totals: { ...totals, total },
        findings,
    };
}

function pathFindings(ctx, nodeList) {
    const findings = [];
    for (const node of nodeList) {
        if (!isInside(ctx.root, node.absolute)) {
            continue;
        }
        const unresolved = [];
        for (const mention of extractPathMentions(ctx.read(node.absolute))) {
            const bases = [];
            let dir = path.dirname(node.absolute);
            while (isInside(ctx.root, dir)) {
                bases.push(dir);
                if (dir === ctx.root) {
                    break;
                }
                dir = path.dirname(dir);
            }
            if (!bases.some((base) => existsSync(path.resolve(base, mention.path)))) {
                unresolved.push(`${mention.path} (line ${mention.line})`);
            }
        }
        if (unresolved.length > 0) {
            findings.push({
                type: "unresolved-path",
                severity: node.tier === "auto" ? "medium" : "low",
                source: node.file,
                message: `Path mentions not found from this file or its parent folders: ${unresolved.slice(0, 8).join("; ")}${unresolved.length > 8 ? `; +${unresolved.length - 8} more` : ""}. Check for stale paths.`,
            });
        }
    }
    return findings;
}

function duplicateFindings(ctx, nodeList) {
    const local = nodeList.filter((n) => isInside(ctx.root, n.absolute));
    const termFiles = new Map();
    const lineFiles = new Map();
    for (const node of local) {
        const text = ctx.read(node.absolute);
        for (const term of extractTerms(text)) {
            if (!termFiles.has(term)) {
                termFiles.set(term, new Set());
            }
            termFiles.get(term).add(node.file);
        }
        for (const { line } of proseLines(text)) {
            const normalized = normalizeLine(line);
            if (normalized.length < DUPLICATE_LINE_MIN_LENGTH) {
                continue;
            }
            if (!lineFiles.has(normalized)) {
                lineFiles.set(normalized, new Set());
            }
            lineFiles.get(normalized).add(node.file);
        }
    }
    const findings = [];
    const terms = [...termFiles.entries()]
        .filter(([, files]) => files.size >= DUPLICATE_TERM_MIN_FILES)
        .sort((a, b) => b[1].size - a[1].size)
        .slice(0, LIST_LIMIT);
    if (terms.length > 0) {
        findings.push({
            type: "duplicate-term",
            severity: "low",
            source: "scenario read set",
            message:
                "Terms repeated across many docs on this route (possible duplicated rules; confirm by reading): " +
                terms.map(([term, files]) => `\`${term}\` ×${files.size}`).join(", "),
            details: terms.map(([term, files]) => ({ term, files: [...files] })),
        });
    }
    const lines = [...lineFiles.entries()]
        .filter(([, files]) => files.size >= 2)
        .sort((a, b) => b[1].size - a[1].size)
        .slice(0, LIST_LIMIT);
    for (const [line, files] of lines) {
        findings.push({
            type: "duplicate-line",
            severity: "low",
            source: [...files].join(", "),
            message: `Same sentence in ${files.size} docs: "${line.slice(0, 90)}${line.length > 90 ? "…" : ""}"`,
        });
    }
    return findings;
}

function mergeFindings(scenarios) {
    const merged = new Map();
    for (const scenario of scenarios) {
        for (const finding of scenario.findings) {
            const key = `${finding.type}|${finding.source}|${finding.target ?? ""}|${finding.message}`;
            if (merged.has(key)) {
                merged.get(key).scenarios.push(scenario.name);
            } else {
                merged.set(key, { ...finding, scenarios: [...finding.scenarios] });
            }
        }
    }
    return [...merged.values()].sort(
        (a, b) => SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity) || a.type.localeCompare(b.type),
    );
}

export function buildReport(input) {
    const options = { ...DEFAULTS, ...input };
    const ctx = createContext(options);
    const scenarios = (options.scenarios?.length ? options.scenarios : [{ name: "default", cwd: options.cwd ?? "." }]).map(
        (scenario) => buildScenario(ctx, scenario),
    );
    return {
        root: toPosix(ctx.root),
        autoload: { names: options.autoload, mode: options.autoloadMode },
        depth: options.depth,
        budget: options.budget,
        ratios: ctx.ratios,
        scenarios: scenarios.map(({ findings, ...rest }) => rest),
        findings: mergeFindings(scenarios),
    };
}

export function renderMarkdown(report) {
    const out = [];
    out.push("# doc-route read-graph report", "");
    out.push(`- Root: \`${report.root}\``);
    out.push(
        `- Auto-load model: ${report.autoload.mode === "first" ? "first existing of" : "all of"} ${report.autoload.names.join(", ")} in each folder from root to cwd, plus @imports. Harness-dependent: confirm against what your session actually loaded.`,
    );
    out.push(`- Follow depth: ${report.depth}. Budget: ${report.budget} tokens.`);
    out.push("- Token numbers are heuristic estimates (chars per token ranges), not tokenizer counts.", "");
    for (const scenario of report.scenarios) {
        out.push(`## Scenario: ${scenario.name}`, "");
        out.push(`cwd \`${scenario.cwd}\`${scenario.keywords.length ? `, keywords: ${scenario.keywords.join(", ")}` : ""}`, "");
        out.push("| Tier | Files | Tokens ~mid (min–max) |", "|---|---|---|");
        for (const tier of ["auto", "required", "conditional"]) {
            const count = scenario.nodes.filter((n) => n.tier === tier).length;
            out.push(`| ${tier} | ${count} | ${formatTokens(scenario.totals[tier])} |`);
        }
        out.push(`| **total before code** | ${scenario.nodes.length} | **${formatTokens(scenario.totals.total)}** |`, "");
        out.push("| Tier | Depth | File | Part | Lines | Tokens | Reached from |", "|---|---|---|---|---|---|---|");
        for (const node of scenario.nodes) {
            out.push(
                `| ${node.tier} | ${node.depth} | \`${node.file}\` | ${node.part} | ${node.lines} | ${formatTokens(node.tokens)} | ${node.from.join("<br>") || "auto-load"} |`,
            );
        }
        const skipped = scenario.edges.filter((e) => !e.followed && e.kind !== "reference" && /\.(md|mdx|markdown|txt)(#|$)/i.test(e.to));
        if (skipped.length > 0) {
            out.push("", `Read instructions not followed (conditional without keyword match, depth limit, excluded or missing): ${skipped.length}.`);
        }
        out.push("");
    }
    out.push("## Findings", "");
    if (report.findings.length === 0) {
        out.push("No findings.");
    }
    for (const severity of SEVERITY_ORDER) {
        const group = report.findings.filter((f) => f.severity === severity);
        if (group.length === 0) {
            continue;
        }
        out.push(`### ${severity[0].toUpperCase()}${severity.slice(1)} (${group.length})`, "");
        for (const f of group) {
            const target = f.target ? ` → \`${f.target}\`` : "";
            out.push(`- **${f.type}** \`${f.source}\`${target}: ${f.message} _(scenarios: ${f.scenarios.join(", ")})_`);
        }
        out.push("");
    }
    return out.join("\n");
}

function parseArgs(argv) {
    const args = { autoload: DEFAULTS.autoload, autoloadMode: DEFAULTS.autoloadMode, depth: DEFAULTS.depth, budget: DEFAULTS.budget };
    for (let i = 0; i < argv.length; i++) {
        const key = argv[i];
        const value = () => {
            if (i + 1 >= argv.length) {
                throw new Error(`Missing value for ${key}`);
            }
            return argv[++i];
        };
        switch (key) {
            case "--root":
                args.root = value();
                break;
            case "--cwd":
                args.cwd = value();
                break;
            case "--scenarios":
                args.scenariosFile = value();
                break;
            case "--depth":
                args.depth = Number(value());
                break;
            case "--autoload":
                args.autoload = value().split(",").map((s) => s.trim()).filter(Boolean);
                break;
            case "--autoload-mode":
                args.autoloadMode = value();
                break;
            case "--budget":
                args.budget = Number(value());
                break;
            case "--ratios":
                args.ratiosFile = value();
                break;
            case "--json":
                args.json = true;
                break;
            case "--help":
            case "-h":
                args.help = true;
                break;
            default:
                throw new Error(`Unknown argument: ${key}`);
        }
    }
    return args;
}

function main() {
    const args = parseArgs(process.argv.slice(2));
    if (args.help || !args.root) {
        console.log(readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(1, 9).join("\n").replace(/^\/\/ ?/gm, ""));
        process.exit(args.help ? 0 : 1);
    }
    if (!["first", "all"].includes(args.autoloadMode)) {
        throw new Error("--autoload-mode must be first or all");
    }
    if (args.scenariosFile) {
        args.scenarios = JSON.parse(readFileSync(args.scenariosFile, "utf8")).scenarios;
    }
    const report = buildReport(args);
    console.log(args.json ? JSON.stringify(report, null, 2) : renderMarkdown(report));
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
    try {
        main();
    } catch (error) {
        console.error(`read-graph: ${error.message}`);
        process.exit(2);
    }
}
