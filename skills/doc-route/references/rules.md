# doc-route design rules

These rules decide where every piece of agent documentation lives and how an agent reaches it. They apply to scaffold and retrofit alike.

## R1. Three tiers

| Tier | What | Who reads it | Examples |
|---|---|---|---|
| Always-loaded | `AGENTS.md` (root and scoped), `CLAUDE.md` | Every session, automatically | Scope map, precedence, hard rules, routing table |
| Routed | Topic docs and checklists | Only tasks whose routing row points there | API rules, UI conventions, migration checklist |
| Human | Rationale, evidence, decisions, history, changelog, runbooks, release notes | People; agents only when a task explicitly needs it | ADRs, compliance mapping, deploy history |

- Agents are never told to read a human-tier doc "before working".
- Rationale and evidence for a rule live in the human tier. The routed rule links to them.

## R2. Route by task, to sections

- Replace blanket instructions ("read the architecture, coding rules and workflow before working") with a routing table.
- One row per task type that happens often: add endpoint, new screen, schema change, bug fix, dependency bump.
- Each row points to `doc.md#heading` anchors or a checklist, not just a file. A task that needs one paragraph of a 500-line file must not load the whole file.
- Add a **Skip** column for large docs the task does not need. Agents tend to over-read when unsure.
- Always end with a fallback row: "Anything else: no extra reading; follow this file and ask when unsure."
- The root table routes to scopes. Each scope table routes to sections. Keep each table under ~12 rows. Split by scope when it grows.

## R3. One canonical home per rule

- Each rule is written in full exactly once: in the most specific doc of the scope that owns it.
- Every other mention is a single-line pointer: `Pagination: see [Pagination](docs/agents/web/ui.md#pagination).`
- AGENTS.md holds only rules that apply to every task in its scope. Task-specific rules live in routed docs.
- Do not restate what tooling already enforces (lint, formatter, compiler, CI). Name the command instead.

## R4. Declare precedence

Every root AGENTS.md states the order. The default:

1. The user's request in the current session.
2. The nearest scoped `AGENTS.md`.
3. Parent `AGENTS.md` files, up to the root.
4. Routed docs.
5. Human docs.

- List each known override by name, for example: "`web/AGENTS.md` overrides the root rule 'add tests for new code' with 'no new test files; verify with typecheck, lint, build'."
- When two rules conflict and precedence does not settle it, record it as an open decision in the doc and ask the owner. Never pick a side silently.

## R5. Isolate scopes

- A scope is a module, app or service with its own stack or owners (`backend/`, `web/`, `infra/`).
- A task route for one scope never passes through another scope's rules. Shared docs are split per scope, either as separate files or as clearly headed sections that routes point at.
- The root AGENTS.md maps scopes and points to them. It does not carry scope rules.
- Rules that are truly shared (approval before code, commit policy, evidence standards) stay short in the root.

## R6. Stay inside the repository

- Every doc on a route lives inside the repository root. A required read that points outside the repo breaks when the repo is cloned on its own.
- If a rule comes from an external standard (quality profile, security policy), keep a repo-local summary of what applies and link the external source as reference.

## R7. Verifiable links

- Use relative paths and heading anchors. Never use line-number anchors (`#L120`): they drift with every edit. Name the symbol instead (`OrderService#cancel`).
- Do not keep inventories of files agents can find by searching. Name the entry point and the pattern instead.
- Run `scripts/check-links.mjs` after every doc change, and in CI if the team agrees.

## R8. Wire the harnesses

- `AGENTS.md` is the source of truth. Agents that read AGENTS.md get everything.
- Every folder with an `AGENTS.md` also has a `CLAUDE.md` whose first line is `@AGENTS.md`, so Claude Code loads the same rules. Claude-only notes may follow, kept short.
- No project rule exists only in `CLAUDE.md`.
- Personal preferences ("when I say X, look in Y") belong in personal memory or user-level config, not in the repo.
- Which files a harness loads automatically depends on the tool and its version. For example, Claude Code's docs say it reads `AGENTS.md` only when no `CLAUDE.md` exists, and they recommend a `CLAUDE.md` that imports `@AGENTS.md` ([memory docs](https://code.claude.com/docs/en/memory)). After wiring, ask the user to confirm in a fresh session that the expected files were loaded.

## R9. Task checklists

- Write a checklist for each frequent multi-step task, at most 2,000 characters ([template](../templates/checklist.md)).
- It contains:
  - the reference sample;
  - files to create;
  - registration points (routes, menus, DI, migrations, permissions);
  - components to reuse;
  - rule pointers;
  - verify commands;
  - when to stop and ask.
- A checklist replaces exploration. If agents keep searching for the same registration points, those points belong in a checklist.

## R10. Reference samples with known deviations

- Name one sample per task type (an existing feature, endpoint or module).
- List where the sample breaks current rules: "`units` compares status with string literals; use the status enum instead." Agents copy samples literally.
- When a rule changes, re-check the samples that the rule names.

## R11. Always-loaded text must be true

- Every factual claim in an always-loaded file (paths, field names, deletion strategy, commands, owners) is checked against the code when it is written or changed.
- A wrong rule in an always-loaded file is the most damaging doc defect. Agents apply it confidently in every session.
- Prioritize retrofit work by position:

| Priority | Location of the defect |
|---|---|
| 1 | Always-loaded files |
| 2 | Routed docs on common task routes |
| 3 | Routed docs on rare routes |
| 4 | Human docs |

## R12. Write for agents

- Use imperative, one-line bullets. One rule per bullet.
- No dated meta notes in agent routes ("checked on 2026-10-23", "this review found…").
- No evidence labels, rationale or audit trails in agent routes. Link to the human doc.
- Use the compact [rule entry](../templates/rule-entry.md): rule, do, don't, check. Four short lines beat ten fields.
- Prefer examples from the repo over generic ones.

## R13. Budgets

| Layer | Default budget | Measure |
|---|---|---|
| Each always-loaded file | 120–150 lines, ~1,500 tokens | `measure.mjs <file> --max-lines 150 --max-tokens 1500` |
| Always-loaded total for a folder | 3,000–5,000 tokens | `measure.mjs <root>/AGENTS.md <scope>/AGENTS.md --max-total 5000` |
| One task route | target ≤ 10,000 tokens, hard cap 20,000 | `measure.mjs "<doc>#<section>" <checklist> --max-total 20000` |
| One checklist | ≤ 2,000 characters | `measure.mjs <checklist> --max-chars 2000` |

- When a route exceeds its target, check these in order:
  - Does the row point to whole files instead of sections?
  - Is a rule copied instead of pointed to?
  - Is human-tier material on the route?
  - Is another scope's material on the route?
- The numbers are estimates. State them with their method.
