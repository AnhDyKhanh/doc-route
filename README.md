# doc-route

**Agent docs that route reading by task.** doc-route is a skill for AI coding agents. It gives you templates and rules for `AGENTS.md`, `CLAUDE.md` and the docs they point to, so that each task reads only what it needs, and every rule has one home and links that can be checked.

It has two modes:

- **Scaffold.** Set up the agent docs of a new repo the right way from day one.
- **Retrofit.** Add the missing structure to an existing repo: routing tables, canonical rules, precedence, checklists and wiring. It moves content and never deletes knowledge.

doc-route is not an auditing tool, and it does not simulate tasks.

## The problem

A common pattern in team repos is that `AGENTS.md` says *"before working, read the architecture, the coding rules and the workflow"*. Each of those docs links to more docs. Rules get copied between files, and links rot.

One real backend + frontend repo with Vietnamese docs (anonymized; all numbers are estimates) looked like this:

| Measure | Before | Target with doc-route rules |
|---|---|---|
| Backend task: tokens read before the first line of code | ~55–77k | ≤ 10k target, 20k cap, plus 3–5k always-loaded |
| Frontend task: tokens read before the first line of code | ~40–62k | same |
| Same rule repeated | 5–9 files, read 3–4 times per task | one canonical home plus one-line pointers |
| Broken links in agent docs | 3 of 9 in one guide, 7 of 14 in another | checked by `check-links.mjs` |
| Wrong rule in an always-loaded file | yes (a deletion strategy that no longer matched the code) | always-loaded facts verified against code |
| `CLAUDE.md` vs `AGENTS.md` | not wired, so Claude Code never loaded the frontend rules | `CLAUDE.md` imports `@AGENTS.md` |

A dry-run of one frontend task in a fresh session read about 86k characters (~28.6k tokens) before coding. Around a third of that was content the task did not need. Another large share went to searching for things no doc mentioned: which feature to copy, and where to register a new screen. The routing tables, checklists and reference samples in doc-route target exactly those two costs.

## What the skill enforces

1. Three tiers: always-loaded, routed and human. Rationale and history never sit on a reading route.
2. Routing tables: task type → `doc.md#section` or a checklist, with a Skip column.
3. One canonical home per rule. Everywhere else gets a pointer.
4. A declared precedence order and named overrides. Conflicts become open decisions.
5. Scope isolation: a frontend task never reads backend rules, and the reverse.
6. No required read outside the repo.
7. Relative links with heading anchors and no line-number anchors, checked by script.
8. `AGENTS.md` is the source of truth, and every folder with one gets `CLAUDE.md` → `@AGENTS.md`.
9. Task checklists of at most 2,000 characters.
10. Reference samples with their known deviations listed.
11. Every fact in always-loaded files verified against the code.

Default budgets: each always-loaded file 120–150 lines and ~1.5k tokens; always-loaded total 3–5k; one task route ≤ 10k target with a 20k hard cap; one checklist ≤ 2,000 characters.

Full rules: [skills/doc-route/references/rules.md](skills/doc-route/references/rules.md).

## Layout

```text
skills/doc-route/
├── SKILL.md                 # entry point (< 150 lines)
├── references/
│   ├── rules.md             # design rules R1–R13 and budgets
│   ├── scaffold.md          # new repo workflow
│   └── retrofit.md          # existing repo workflow, permission level, proposal template
├── templates/               # AGENTS.root.md, AGENTS.scope.md, CLAUDE.md, routed-doc.md, rule-entry.md, checklist.md
└── scripts/
    ├── measure.mjs          # token estimates per file / folder / section / line range, with budget checks
    ├── check-links.mjs      # internal links, anchors, CLAUDE.md <-> AGENTS.md wiring
    └── lib/                 # shared helpers
```

## Install

**Claude Code (plugin):** this repo is a plugin marketplace with one plugin.

```text
/plugin marketplace add <path-or-git-url-of-this-repo>
/plugin install doc-route@doc-route
```

**Claude Code (personal skill):** copy `skills/doc-route` to `~/.claude/skills/doc-route`.

**Other agents that read AGENTS.md:** copy `skills/doc-route` into the agent's skills folder. If the agent has no skill system, point it at `skills/doc-route/SKILL.md`.

Then ask the agent, for example: *"Use doc-route to retrofit the agent docs of this repo"* or *"Scaffold agent docs with doc-route for this new repo"*.

## Scripts

Node.js 18+ and no dependencies.

```bash
# Token estimate and budget check (exit code 1 when over budget)
node skills/doc-route/scripts/measure.mjs path/to/AGENTS.md --max-lines 150 --max-tokens 1500
node skills/doc-route/scripts/measure.mjs "docs/agents/api.md#controllers" docs/agents/checklists/new-endpoint.md --max-total 10000

# Internal links, heading anchors, line anchors, links leaving the repo, CLAUDE.md/AGENTS.md wiring
node skills/doc-route/scripts/check-links.mjs --root path/to/repo [--exclude folder] [--no-claude] [--strict]
```

**About the token numbers.** They are heuristic estimates, not tokenizer counts. Text is split into three classes: Latin prose (3.5–4.5 chars per token), prose heavy in diacritics such as Vietnamese (2.0–3.0) and fenced code (2.8–3.8). The output shows a min–max range. These ranges are uncalibrated. Pass `--ratios ratios.json` with your own values after comparing against a real tokenizer.

## Relation to other tools

doc-route covers the structure of the documentation graph. For other layers, use:

- [instrlint](https://github.com/jed1978/instrlint): real token counts of instruction files, rules already enforced by config, auto-fix and CI.
- [context-budget](https://github.com/mxrsv/agents-skills/blob/HEAD/skills/context-budget/SKILL.md): always-loaded cost of the harness itself (MCP servers, skills, hooks).
- [trim-context](https://github.com/denisraison/claude-plugins/blob/HEAD/plugins/workflow-tools/skills/trim-context/SKILL.md): aggressive trimming of personal instruction files.

## Development

```bash
npm test         # node --test
npm run check    # link + wiring check of this repo
npm run budget   # SKILL.md and template budgets
```

## License

[MIT](LICENSE)
