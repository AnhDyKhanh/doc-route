// Heuristic token estimation for documentation files.
//
// These ranges are NOT tokenizer counts. They split text into three classes and
// divide each class by a chars-per-token range. Override the ranges with a JSON
// file (see loadRatios) after calibrating against a real tokenizer.

import { readFileSync } from "node:fs";

const FENCE = /^\s*(```|~~~)/;
const LETTER = /\p{L}/gu;
const DIACRITIC_THRESHOLD = 0.05;

export const DEFAULT_RATIOS = Object.freeze({
    // Latin-script prose without diacritics (typical English).
    prose: Object.freeze({ min: 3.5, max: 4.5 }),
    // Prose lines where at least 5% of letters are non-ASCII (e.g. Vietnamese).
    diacritic: Object.freeze({ min: 2.0, max: 3.0 }),
    // Fenced code blocks.
    code: Object.freeze({ min: 2.8, max: 3.8 }),
});

export function loadRatios(file) {
    if (!file) {
        return DEFAULT_RATIOS;
    }
    const custom = JSON.parse(readFileSync(file, "utf8"));
    const merged = {};
    for (const key of Object.keys(DEFAULT_RATIOS)) {
        merged[key] = { ...DEFAULT_RATIOS[key], ...(custom[key] ?? {}) };
        if (!(merged[key].min > 0) || !(merged[key].max >= merged[key].min)) {
            throw new Error(`Invalid ratio for "${key}": expected 0 < min <= max`);
        }
    }
    return merged;
}

function isDiacriticHeavy(line) {
    const letters = line.match(LETTER);
    if (!letters) {
        return false;
    }
    let nonAscii = 0;
    for (const ch of letters) {
        if (ch.codePointAt(0) > 0x7f) {
            nonAscii++;
        }
    }
    return nonAscii / letters.length >= DIACRITIC_THRESHOLD;
}

export function classifyChars(text) {
    const counts = { prose: 0, diacritic: 0, code: 0 };
    const lines = text.split(/\r?\n/);
    let inFence = false;
    lines.forEach((line, index) => {
        const length = [...line].length + (index < lines.length - 1 ? 1 : 0);
        if (FENCE.test(line)) {
            inFence = !inFence;
            counts.code += length;
            return;
        }
        if (inFence) {
            counts.code += length;
            return;
        }
        counts[isDiacriticHeavy(line) ? "diacritic" : "prose"] += length;
    });
    return counts;
}

export function estimateTokens(text, ratios = DEFAULT_RATIOS) {
    const classes = classifyChars(text);
    let chars = 0;
    let min = 0;
    let mid = 0;
    let max = 0;
    for (const [key, count] of Object.entries(classes)) {
        const ratio = ratios[key];
        chars += count;
        min += count / ratio.max;
        max += count / ratio.min;
        mid += count / ((ratio.min + ratio.max) / 2);
    }
    return {
        chars,
        lines: text === "" ? 0 : text.split(/\r?\n/).length,
        classes,
        tokens: { min: Math.round(min), mid: Math.round(mid), max: Math.round(max) },
    };
}

export function addTokens(a, b) {
    return { min: a.min + b.min, mid: a.mid + b.mid, max: a.max + b.max };
}

export const ZERO_TOKENS = Object.freeze({ min: 0, mid: 0, max: 0 });

export function formatTokens(tokens) {
    const k = (n) => (n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n));
    return `~${k(tokens.mid)} (${k(tokens.min)}–${k(tokens.max)})`;
}
