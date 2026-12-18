// Markdown helpers: links, @imports, headings and sections.

const FENCE = /^\s*(```|~~~)/;
const INLINE_CODE = /`[^`]*`/g;
const INLINE_LINK = /(!?)\[([^\]]*)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g;
const REFERENCE_DEF = /^\s{0,3}\[([^\]]+)\]:\s*<?(\S+?)>?(?:\s+"[^"]*")?\s*$/;
const IMPORT = /(^|\s)@((?:\.{1,2}\/|\/)?[\w.\-/]+)/g;
const HEADING = /^(#{1,6})\s+(.*?)\s*#*\s*$/;

// Lines outside fenced code blocks, with 1-based line numbers.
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

// Inline links, image links and reference definitions outside code.
export function extractLinks(text) {
    const links = [];
    for (const { line, number } of proseLines(text)) {
        const stripped = blankInlineCode(line);
        const definition = stripped.match(REFERENCE_DEF);
        if (definition) {
            links.push({ target: definition[2], line: number, image: false });
            continue;
        }
        for (const match of stripped.matchAll(INLINE_LINK)) {
            links.push({ target: match[3], line: number, image: match[1] === "!" });
        }
    }
    return links;
}

// Claude Code style imports ("@path/to/file.md"), outside code.
export function extractImports(text) {
    const imports = [];
    for (const { line, number } of proseLines(text)) {
        for (const match of blankInlineCode(line).matchAll(IMPORT)) {
            const target = match[2];
            if (/[./]/.test(target) && !target.endsWith(".")) {
                imports.push({ target, line: number });
            }
        }
    }
    return imports;
}

// GitHub-style heading slug; keeps Unicode letters (e.g. Vietnamese).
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

// Text of the section under the heading with this slug, or null when absent.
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
