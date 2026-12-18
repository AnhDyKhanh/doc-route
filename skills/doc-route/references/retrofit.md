# Retrofit: restructure existing agent docs

## Permission level

You may only do these, and only after the user approves the proposal:

| Allowed | Not allowed |
|---|---|
| Add routing tables, checklists, sample lists and precedence sections | Delete knowledge |
| Add a `CLAUDE.md` with `@AGENTS.md`, or add the import to an existing one | Change what a rule means, or merge two rules into a new one |
| Move a rule verbatim to its canonical home and leave a one-line pointer | Pick a winner between conflicting rules |
| Fix internal links and anchors | Correct a factual claim without the user's decision |
| Move human-only material (rationale, evidence, history, runbooks) to the human tier, unchanged | Edit source code, configs or build files |
| Split a doc into headed sections so routes can point at them | Commit, push or open a PR unless asked |

When unsure whether a change alters meaning, treat it as not allowed and list it as an open decision.

## 1. Inventory (read-only)

- List every instruction file: `AGENTS.md`, `CLAUDE.md` and nested copies, plus any other tool-specific instruction files the repo uses. Note which folders have AGENTS.md without CLAUDE.md, or the reverse.
- Collect every read instruction: lines that tell agents to read, apply or follow another doc. Note whether each one is unconditional or tied to a task.
- Measure the always-loaded files and the docs they make agents read:

  ```bash
  node scripts/measure.mjs <repo>/AGENTS.md <repo>/<scope>/AGENTS.md <each doc they require>
  ```

- Check links and wiring: `node scripts/check-links.mjs --root <repo>`.

## 2. Check always-loaded facts against the code

- For each factual claim in an always-loaded file (paths, class or field names, deletion or status strategy, commands), search the code to confirm it.
- Record each mismatch with the doc `file:line` and the code location. Do not edit it yet: it becomes an open decision ([R11](rules.md#r11-always-loaded-text-must-be-true)).

## 3. Map rules to canonical homes

- For each rule that appears in more than one place, list every location.
- Choose the canonical home: the most specific routed doc of the scope that owns the rule. When ownership is unclear, make it an open decision.
- Find human-tier material on agent routes: rationale, evidence labels, dated review notes, changelogs, deploy history, file inventories.
- Find samples that agents copy and that break current rules.

## 4. Write the proposal, then stop

Use this structure and wait for approval. The user may approve part of it.

```markdown
# Retrofit proposal: <repo>

## Budget now (estimate, method: measure.mjs heuristic)
| Layer / route | Now | Target |

## A. Routing tables
<per scope: rows task → doc#section / checklist, plus Skip>

## B. Canonical moves (verbatim; pointer left behind)
| Rule | From (file:line) | To (file#section) | Pointer text |

## C. Link and anchor fixes
| file:line | Now | Fixed |

## D. Wiring
<CLAUDE.md files to add or update with @AGENTS.md; claude-only rules to move>

## E. Human-tier moves (unchanged text)
| Content | From | To |

## F. Checklists and samples to add
<task → checklist path, sample, known deviations found>

## G. Precedence section
<order + named overrides found>

## H. Open decisions (owner must choose)
| # | Issue | Sources (file:line) | Code evidence | Options |

## Budget after (projected)
| Layer / route | Projected |
```

## 5. Apply what was approved

- Work in small batches, one letter of the proposal at a time.
- **Moves:** copy the text verbatim to the canonical home first, then replace the original with the pointer. Keep the user's wording and language.
- **Open decisions:** apply only after the user decides, and only as decided.
- Do not reformat or rewrite untouched content.

## 6. Verify and report

- Re-run `measure.mjs` for every always-loaded file and every route in the proposal.
- Re-run `check-links.mjs`.
- Report:
  - the files changed;
  - a before/after budget table;
  - the remaining issues;
  - the open decisions still waiting.
- Remind the user to confirm in a fresh session that each harness loads the expected files.

## Optional: verify in a fresh session

This happens outside the skill. Run it only if the user wants evidence for the team. Start a new session in the target repo and paste:

```text
Dry-run a realistic task in this repo without editing files: <task>. Follow the repo's agent docs as you
normally would. Log every step: purpose, file or command, characters read (measure them), estimated tokens
(chars/3), which doc sent you there, needed / partly needed / not needed, problems (broken or outside links,
missing guidance you had to guess, duplicated or conflicting rules, stale facts). Stop before writing code.
Report: the step table, totals, problems by severity with file:line, and what the docs should add or move.
```

Compare the totals and problems before and after the retrofit. This is evidence for people, not a step of the skill.
