---
name: doc-route
description: Design or restructure the docs AI coding agents read (AGENTS.md, CLAUDE.md and the docs they point to) so each task reads only what it needs. Use when scaffolding agent docs for a new repo, or retrofitting a repo where AGENTS.md makes agents read many files before working, rules are copied across docs, instruction layers conflict, internal links are broken, or CLAUDE.md and AGENTS.md are not wired together. Provides templates and rules; it does not audit repos or simulate tasks.
---

# doc-route

Build agent documentation that routes reading by task: a small always-loaded layer, a routing table that points each task type to the exact doc sections it needs, one canonical home per rule, and links that can be checked.

## Pick a mode

- **Scaffold**: the repo has no agent docs, or the user wants a fresh structure. Follow [references/scaffold.md](references/scaffold.md).
- **Retrofit**: agent docs already exist. Follow [references/retrofit.md](references/retrofit.md).

Read [references/rules.md](references/rules.md) before writing or moving any doc. The summary below is not a substitute.

## Design rules (summary)

1. **Three tiers.** Always-loaded (AGENTS.md, CLAUDE.md), routed (read only for a matching task), human (rationale, evidence, history, runbooks). Agents are never told to read the human tier before working.
2. **Route by task, to sections.** Replace "read X, Y and Z before working" with a table: task type → `doc.md#section` or a checklist. Include what to skip.
3. **One canonical home per rule.** Everywhere else gets a one-line pointer.
4. **Declare precedence.** User request > nearest scoped AGENTS.md > parent AGENTS.md > routed docs. List known overrides by name.
5. **Isolate scopes.** A task route never passes through another scope's rules.
6. **Stay inside the repo.** No required read outside the repository root.
7. **Verifiable links.** Relative paths, heading anchors, no `#L12` anchors, no file inventories agents can search for.
8. **AGENTS.md is the source of truth.** Every folder with an AGENTS.md also gets a CLAUDE.md that imports it (`@AGENTS.md`). No rules exist only in CLAUDE.md.
9. **Checklists for frequent tasks.** At most 2,000 characters each: sample, files, registration points, reuse, rule pointers, verify commands.
10. **Name reference samples and their known deviations.** That way agents copy the pattern, not the mistakes.
11. **Always-loaded text must be true.** Verify every factual claim in it against the code.

## Budgets (defaults, the user may change them)

| Layer | Budget |
|---|---|
| Each always-loaded file | 120–150 lines, ~1,500 tokens |
| All always-loaded files for one folder | 3,000–5,000 tokens |
| Reading for one task type (route total) | target ≤ 10,000 tokens, hard cap 20,000 |
| One task checklist | ≤ 2,000 characters |

Measure with the scripts below. Report numbers as estimates.

## What you may change

- **Scaffold**: create the files after the user approves the proposed tree.
- **Retrofit**: after the user approves the proposal, you may:
  - add routing tables, checklists, sample lists, precedence sections and CLAUDE.md wiring;
  - move a rule verbatim to its canonical home and leave a pointer behind;
  - fix internal links;
  - move human-only material out of agent routes.
- **Never**:
  - delete knowledge;
  - change what a rule means;
  - pick a winner between conflicting rules;
  - "fix" a factual claim without the user's decision;
  - invent commands, samples or registration points. Find them in the repo or ask.
- Do not run audits, task simulations or dry-runs. If the user wants evidence, point to the optional external check in [references/retrofit.md](references/retrofit.md#optional-verify-in-a-fresh-session).

## Scripts

Optional. The rules and templates work without them. They need Node.js 18+ and have no dependencies. Run them from this skill's folder (`scripts/`), passing paths from the target repo.

```bash
# Budget of always-loaded files (fails with exit code 1 when over budget)
node scripts/measure.mjs <repo>/AGENTS.md <repo>/web/AGENTS.md --max-lines 150 --max-tokens 1500

# Cost of one task route: sections and checklist it reads
node scripts/measure.mjs "<repo>/docs/agents/api.md#controllers" <repo>/docs/agents/checklists/new-endpoint.md --max-total 10000

# Checklist size
node scripts/measure.mjs <repo>/docs/agents/checklists/new-endpoint.md --max-chars 2000

# Internal links, anchors and CLAUDE.md <-> AGENTS.md wiring (exit code 1 on errors)
node scripts/check-links.mjs --root <repo>
```

- Token numbers are heuristic. They come from chars-per-token ranges split into prose, diacritic-heavy prose and code. They are not tokenizer counts. Pass `--ratios file.json` to use calibrated ranges.
- `check-links.mjs` ignores external URLs. Use `--no-claude` when the team does not use Claude Code.

## Templates

All templates are in [templates/](templates/). Copy them, replace every `<placeholder>`, and delete sections that do not apply.

| File | Use |
|---|---|
| [AGENTS.root.md](templates/AGENTS.root.md) | Repo root: scope map, precedence, hard rules, task routing |
| [AGENTS.scope.md](templates/AGENTS.scope.md) | One module/app: scope rules, task routing, samples |
| [CLAUDE.md](templates/CLAUDE.md) | Next to every AGENTS.md |
| [routed-doc.md](templates/routed-doc.md) | Canonical rules for one topic, one heading per rule group |
| [rule-entry.md](templates/rule-entry.md) | Compact format for a single rule |
| [checklist.md](templates/checklist.md) | Frequent multi-step task |

## Self-check before you report

Go through every item. Fix what fails, or name it in the report:

- [ ] Every routing row points to `doc.md#section` anchors or a checklist, not to whole long files.
- [ ] No `<placeholder>` is left in the files you wrote: `grep -rn "<[a-z][^>]*>" --include=*.md`, ignoring HTML comments and real code.
- [ ] Each rule is written once; every other mention is a one-line pointer.
- [ ] A precedence section exists and names the known overrides.
- [ ] Every checklist is under 2,000 characters (`measure.mjs --max-chars 2000`).
- [ ] Always-loaded files are within budget (`measure.mjs --max-lines 150 --max-tokens 1500`).
- [ ] `check-links.mjs` passes, or you list why it does not.
- [ ] The tree is no bigger than the repo needs ([profiles](references/scaffold.md#choose-the-smallest-profile-that-fits)).
- [ ] Every open decision (conflicts, doubtful facts, owners) is listed and nothing was decided for the user.
- [ ] Without Node.js: say that measurements and link checks were not run, instead of estimating silently.

## Finish

Report back:
- the files created, moved or changed;
- the budget measurements, before and after for a retrofit;
- the `check-links.mjs` result;
- every open decision you did not make (conflicts, doubtful facts, ownership).

Do not commit or push unless the user asks.

For problems this skill does not cover, suggest:
- [instrlint](https://github.com/jed1978/instrlint): rules that config already enforces;
- [context-budget](https://github.com/mxrsv/agents-skills/blob/HEAD/skills/context-budget/SKILL.md): harness and MCP cost.
