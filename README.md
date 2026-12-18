# doc-route

[![CI](https://github.com/AnhDyKhanh/doc-route/actions/workflows/ci.yml/badge.svg)](https://github.com/AnhDyKhanh/doc-route/actions/workflows/ci.yml)

**Agent docs that route reading by task.** doc-route is a skill for AI coding agents. It provides templates and rules for `AGENTS.md`, `CLAUDE.md` and the docs they point to. The goal: each task reads only what it needs, every rule has one home, and links can be checked.

- **Scaffold**: set up the agent docs of a new repo properly from day one.
- **Retrofit**: add the missing structure to an existing repo (routing tables, canonical rules, precedence, checklists, wiring). The agent first writes a proposal and waits for your approval. It moves content and never deletes knowledge.

doc-route is not an auditing tool. It does not simulate tasks, and it does not edit your code.

## The problem

A common pattern in team repos: `AGENTS.md` says *"before working, read the architecture, coding rules and workflow"*. Each of those docs links to more docs. Rules get copied between files, and links rot.

One real backend + frontend repo with Vietnamese docs (anonymized) looked like this. The **Before** column holds estimates measured on that repo. The **Target** column holds the budgets doc-route aims for. The rules have **not yet been applied to that repo**, so no result after applying is reported here.

| Measure | Before (estimated) | Target (doc-route budget, not a measured result) |
|---|---|---|
| Backend task: tokens read before the first line of code | ~55–77k | ≤ 10k per task route (hard cap 20k), plus 3–5k always-loaded |
| Frontend task: tokens read before the first line of code | ~40–62k | same budgets |
| Same rule repeated | in 5–9 files, read 3–4 times per task | one canonical home plus one-line pointers |
| Broken links in agent docs | 3 of 9 in one guide, 7 of 14 in another | 0, checked by `check-links.mjs` |
| Wrong rule in an always-loaded file | yes (a deletion strategy that no longer matched the code) | always-loaded facts verified against code |
| `CLAUDE.md` and `AGENTS.md` | not wired; the frontend rules were not loaded by Claude Code | `CLAUDE.md` imports `@AGENTS.md` |

A dry-run of one frontend task in a fresh session read about 86k characters (~28.6k tokens, estimated) before writing any code. Roughly a third of that was content the task did not need. Another large share went to searching for things no doc mentioned: which feature to copy, and where to register a new screen. Routing tables, checklists and reference samples target exactly those costs.

## Install

The skill is the folder `skills/doc-route/`. Every install method below places that folder where the agent looks for skills. The paths come from each tool's official docs (links given).

### Claude Code: plugin

```text
/plugin marketplace add AnhDyKhanh/doc-route
/plugin install doc-route@doc-route
```

Plugin skills are namespaced, so you can also invoke it as `/doc-route:doc-route`. See [Claude Code: install plugins](https://code.claude.com/docs/en/plugins/install.md).

### Claude Code: personal or project skill

Personal skills live in `~/.claude/skills/<name>/`. Project skills live in `.claude/skills/<name>/` ([Claude Code skills](https://code.claude.com/docs/en/skills)).

```bash
git clone https://github.com/AnhDyKhanh/doc-route.git
mkdir -p ~/.claude/skills && cp -r doc-route/skills/doc-route ~/.claude/skills/
```

```powershell
git clone https://github.com/AnhDyKhanh/doc-route.git
New-Item -ItemType Directory -Force "$HOME\.claude\skills" | Out-Null
Copy-Item -Recurse doc-route\skills\doc-route "$HOME\.claude\skills\"
```

### Codex

User skills live in `~/.agents/skills/`. Repo skills live in `.agents/skills/` in the repo, and Codex scans every folder from the working directory up to the repo root ([Codex: build skills](https://developers.openai.com/codex/skills)).

```bash
mkdir -p ~/.agents/skills && cp -r doc-route/skills/doc-route ~/.agents/skills/
```

```powershell
New-Item -ItemType Directory -Force "$HOME\.agents\skills" | Out-Null
Copy-Item -Recurse doc-route\skills\doc-route "$HOME\.agents\skills\"
```

### Antigravity

Workspace skills live in `<workspace-root>/.agents/skills/`. Global skills live in `~/.gemini/config/skills/` ([Antigravity skills](https://antigravity.google/docs/skills)).

```bash
mkdir -p .agents/skills && cp -r ../doc-route/skills/doc-route .agents/skills/
```

```powershell
New-Item -ItemType Directory -Force ".agents\skills" | Out-Null
Copy-Item -Recurse ..\doc-route\skills\doc-route ".agents\skills\"
```

### Any other agent (no skill system)

Clone the repo and tell the agent: *"Read `doc-route/skills/doc-route/SKILL.md` and follow it."* The skill is plain Markdown. The agent opens `references/` and `templates/` when SKILL.md points to them.

## Quickstart (5 minutes)

1. **Install** with one of the methods above.
2. **Scaffold** a new repo. Open the agent in it and say:

   > Use doc-route to scaffold agent docs for this repo. Pick the smallest profile that fits, propose the tree and routing rows first, and wait for my OK.

   Expected: the agent inspects the repo and proposes a tree (often just `AGENTS.md` + `CLAUDE.md` for a small repo), the routing rows and the samples. It then waits.
3. **Retrofit** an existing repo instead. Say:

   > Use doc-route to retrofit the agent docs of this repo. Write the retrofit proposal (sections A–H) and stop. Do not edit any file yet.

   Expected: a proposal like [examples/retrofit-proposal.md](examples/retrofit-proposal.md), with budgets now and projected, routing tables, canonical moves, link fixes, wiring, human-tier moves, checklists and samples, precedence, and open decisions. **No file is changed** until you approve all or part of it.
4. **Compare** with the filled [examples](examples/README.md): a [minimal one-scope repo](examples/minimal/AGENTS.md) and a [backend + web monorepo](examples/monorepo/AGENTS.md).

## What the skill enforces

1. Three tiers: always-loaded, routed and human. Rationale and history never sit on a reading route.
2. Routing tables: task type → `doc.md#section` or a checklist, with a Skip column.
3. One canonical home per rule. Everywhere else gets a pointer.
4. A declared precedence order with named overrides. Conflicts become open decisions.
5. Scope isolation: a frontend task never reads backend rules, and the reverse.
6. No required read outside the repo.
7. Relative links with heading anchors, no line-number anchors, checked by script.
8. `AGENTS.md` is the source of truth. Every folder with one gets a `CLAUDE.md` that imports `@AGENTS.md`.
9. Task checklists of at most 2,000 characters.
10. Reference samples, with their known deviations listed.
11. Every fact in always-loaded files is verified against the code.

Default budgets:
- each always-loaded file: 120–150 lines and ~1.5k tokens;
- always-loaded total: 3–5k tokens;
- one task route: ≤ 10k tokens (hard cap 20k);
- one checklist: ≤ 2,000 characters.

Full rules: [skills/doc-route/references/rules.md](skills/doc-route/references/rules.md).

## Optional scripts

The templates and rules work without Node.js. The two helper scripts need Node.js 18+ and have no dependencies.

```bash
# Token estimate and budget check (exit code 1 when over budget)
node skills/doc-route/scripts/measure.mjs path/to/AGENTS.md --max-lines 150 --max-tokens 1500
node skills/doc-route/scripts/measure.mjs "docs/agents/api.md#controllers" docs/agents/checklists/new-endpoint.md --max-total 10000

# Internal links, heading anchors, line anchors, links leaving the repo, CLAUDE.md/AGENTS.md wiring
node skills/doc-route/scripts/check-links.mjs --root path/to/repo
```

```powershell
node skills\doc-route\scripts\measure.mjs path\to\AGENTS.md --max-lines 150 --max-tokens 1500
node skills\doc-route\scripts\measure.mjs "docs\agents\api.md#controllers" docs\agents\checklists\new-endpoint.md --max-total 10000
node skills\doc-route\scripts\check-links.mjs --root path\to\repo
```

`check-links.mjs` also accepts `--exclude <folder>` (repeatable), `--no-claude` (skip CLAUDE.md checks) and `--strict` (fail on warnings).

**About the token numbers:** they are heuristic estimates, not tokenizer counts. Text is split into three classes, each with its own characters-per-token range:
- Latin prose: 3.5–4.5;
- prose heavy in diacritics, such as Vietnamese: 2.0–3.0;
- fenced code: 2.8–3.8.

The ranges are uncalibrated. Pass `--ratios ratios.json` with your own values after comparing against a real tokenizer.

## When not to use doc-route

- **Your only instruction file is a short personal `CLAUDE.md`.** A trimming tool such as [trim-context](https://github.com/denisraison/claude-plugins/blob/HEAD/plugins/workflow-tools/skills/trim-context/SKILL.md) fits better.
- **You want a score, an audit report or real tokenizer counts.** See [instrlint](https://github.com/jed1978/instrlint).
- **Your cost problem is the harness itself** (MCP servers, many skills, hooks). See [context-budget](https://github.com/mxrsv/agents-skills/blob/HEAD/skills/context-budget/SKILL.md).
- **The repo is tiny and its agents already read under ~10k tokens before coding.** doc-route will propose little or nothing, which is the intended result.
- **You expect the tool to fix code, or to resolve conflicting team rules for you.** doc-route lists conflicts as open decisions. People decide.

## FAQ

**Do I need Claude Code?** No. `AGENTS.md` is the source of truth, and it is read by Codex, Antigravity and other agents. `CLAUDE.md` exists only so Claude Code loads the same rules. Skip it if nobody uses Claude Code.

**Does it change my code?** No. It only creates or edits agent documentation. Scaffold writes files after you approve the tree. Retrofit writes after you approve the proposal.

**Does retrofit delete docs?** No. Rules move verbatim to one canonical home, with a pointer left behind. Human-only material (rationale, history, runbooks) moves to a human-tier folder unchanged.

**Can I use it with Vietnamese (or other non-English) docs?** Yes. The rules are language-neutral, heading slugs keep Unicode letters, and the token estimate has a separate range for diacritic-heavy text. The skill keeps your wording and language when it moves rules.

**Can I change the token budgets?** Yes. The budgets are defaults. Tell the agent your numbers, and pass them to `measure.mjs` with `--max-lines`, `--max-tokens`, `--max-chars` and `--max-total`.

## Layout

```text
skills/doc-route/
├── SKILL.md                 # entry point (< 150 lines), ends with a self-check list
├── references/
│   ├── rules.md             # design rules R1–R13 and budgets
│   ├── scaffold.md          # new repo workflow, repo profiles, mapping onto existing layouts
│   └── retrofit.md          # existing repo workflow, permission level, proposal template
├── templates/               # AGENTS.root.md, AGENTS.scope.md, CLAUDE.md, routed-doc.md, rule-entry.md, checklist.md
└── scripts/                 # optional: measure.mjs, check-links.mjs, lib/
examples/                    # filled minimal repo, monorepo and retrofit proposal (fictional)
```

## Relation to other tools

doc-route covers the structure of the documentation graph: what lives where, and how an agent reaches it. [instrlint](https://github.com/jed1978/instrlint), [context-budget](https://github.com/mxrsv/agents-skills/blob/HEAD/skills/context-budget/SKILL.md) and [trim-context](https://github.com/denisraison/claude-plugins/blob/HEAD/plugins/workflow-tools/skills/trim-context/SKILL.md) cover other layers. Use them alongside doc-route.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and [CHANGELOG.md](CHANGELOG.md).

## License

[MIT](LICENSE)
