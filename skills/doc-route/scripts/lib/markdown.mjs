// Markdown helpers: links, imports, headings, sections and read-edge classes.

const FENCE = /^\s*(```|~~~)/;
const INLINE_CODE = /`[^`]*`/g;
const INLINE_LINK = /(!?)\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g;
const REFERENCE_DEF = /^\s{0,3}\[([^\]]+)\]:\s*<?(\S+?)>?(?:\s+"[^"]*")?\s*$/;
const IMPORT = /(^|\s)@((?:\.{1,2}\/|\/)?[\w.\-/]+)/g;
const HEADING = /^(#{1,6})\s+(.*?)\s*#*\s*$/;

export function proseLines(text) {
    const result = [];
    let inFence = false;
    text.split(/\r?\n/).forEach((line, index) => {
        if (FENCE.test(line)) {
            inFence = !inFence;
            return;
        }
        if (!inFence) {
            result.push({ line, number: index + 1 });
        }
    });
    return result;
}

function blankInlineCode(line) {
    return line.replace(INLINE_CODE, (m) => " ".repeat(m.length));
}

export function extractLinks(text) {
    const links = [];
    for (const { line, number } of proseLines(text)) {
        const stripped = blankInlineCode(line);
        const definition = stripped.match(REFERENCE_DEF);
        if (definition) {
            links.push({ label: definition[1], target: definition[2], line: number, lineText: line });
            continue;
        }
        for (const match of stripped.matchAll(INLINE_LINK)) {
            if (match[1] === "!") {
                continue;
            }
            links.push({ label: match[2], target: match[3], line: number, lineText: line });
        }
    }
    return links;
}

// Claude Code style imports ("@path/to/file.md") in CLAUDE.md files.
export function extractImports(text) {
    const imports = [];
    for (const { line, number } of proseLines(text)) {
        const stripped = blankInlineCode(line);
        for (const match of stripped.matchAll(IMPORT)) {
            const target = match[2];
            if (!/[./]/.test(target) || target.endsWith(".")) {
                continue;
            }
            imports.push({ label: "@import", target, line: number, lineText: line });
        }
    }
    return imports;
}

export function githubSlug(title) {
    return title
        .trim()
        .toLowerCase()
        .replace(/<[^>]+>/g, "")
        .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, "")
        .replace(/ /g, "-");
}

export function extractHeadings(text) {
    const headings = [];
    const seen = new Map();
    for (const { line, number } of proseLines(text)) {
        const match = line.match(HEADING);
        if (!match) {
            continue;
        }
        const base = githubSlug(match[2]);
        const count = seen.get(base) ?? 0;
        seen.set(base, count + 1);
        headings.push({
            level: match[1].length,
            title: match[2],
            slug: count === 0 ? base : `${base}-${count}`,
            line: number,
        });
    }
    return headings;
}

// Returns the text of the section under the heading with this slug, or null.
export function sectionText(text, slug) {
    const headings = extractHeadings(text);
    const index = headings.findIndex((h) => h.slug === slug);
    if (index === -1) {
        return null;
    }
    const start = headings[index];
    const next = headings.slice(index + 1).find((h) => h.level <= start.level);
    const lines = text.split(/\r?\n/);
    return lines.slice(start.line - 1, next ? next.line - 1 : lines.length).join("\n");
}

const word = (w) => new RegExp(`(^|[^\\p{L}\\p{N}])${w}(?=$|[^\\p{L}\\p{N}])`, "u");

const READ_CUES = [
    word("read"),
    word("reads"),
    word("consult"),
    word("apply"),
    word("follow"),
    word("load"),
    word("đọc"),
    word("áp dụng"),
    word("tuân thủ"),
];

const ALWAYS_CUES = [
    /before (you )?(start|begin|work|any)/u,
    word("first"),
    word("always"),
    /at the start/u,
    /every task/u,
    word("trước khi làm việc"),
    word("trước khi bắt đầu"),
    word("đầu tiên"),
    word("luôn"),
    word("mọi task"),
];

const CONDITION_CUES = [
    word("when"),
    word("whenever"),
    word("if"),
    word("unless"),
    /before (?!(you )?(start|begin|work|any))[a-z]+ing/u,
    word("khi"),
    word("nếu"),
];

// Classifies the read obligation a line puts on its links:
// "required"    - an unconditional read instruction ("Read X", "Before you start, read X")
// "conditional" - a read instruction tied to a task ("When you change the API, read X")
// "reference"   - a link without a read instruction ("See X", plain lists)
export function classifyEdge(lineText) {
    const text = lineText.normalize("NFC").toLowerCase();
    if (!READ_CUES.some((cue) => cue.test(text))) {
        return "reference";
    }
    if (ALWAYS_CUES.some((cue) => cue.test(text))) {
        return "required";
    }
    if (CONDITION_CUES.some((cue) => cue.test(text))) {
        return "conditional";
    }
    return "required";
}

const BACKTICK = /`([^`\n]+)`/g;
const CAMEL = /\b[A-Z][a-z0-9]+(?:[A-Z][a-z0-9]+)+\b/g;
const SNAKE_CAPS = /\b[A-Z][A-Z0-9]*_[A-Z0-9_]+\b/g;

// Identifiers likely to name the same rule or symbol across documents.
export function extractTerms(text) {
    const terms = new Set();
    for (const { line } of proseLines(text)) {
        for (const match of line.matchAll(BACKTICK)) {
            const value = match[1].trim();
            if (value.length >= 3 && value.length <= 60 && /[\p{L}]/u.test(value)) {
                terms.add(value);
            }
        }
        for (const pattern of [CAMEL, SNAKE_CAPS]) {
            for (const match of line.matchAll(pattern)) {
                terms.add(match[0]);
            }
        }
    }
    return terms;
}

const PATH_LIKE = /^(?:\.{1,2}\/)?[\w.\-]+(?:\/[\w.\-]+)+(?:\/|\.[A-Za-z0-9]{1,8})$/;

export function extractPathMentions(text) {
    const mentions = [];
    for (const { line, number } of proseLines(text)) {
        for (const match of line.matchAll(BACKTICK)) {
            const value = match[1].trim();
            if (PATH_LIKE.test(value)) {
                mentions.push({ path: value, line: number });
            }
        }
    }
    return mentions;
}

export function normalizeLine(line) {
    return line
        .toLowerCase()
        .replace(/[`*_>#|[\]()-]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}
