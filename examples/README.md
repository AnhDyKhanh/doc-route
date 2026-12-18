# doc-route examples

These are filled-in versions of the doc-route templates (`skills/doc-route/templates/`). The projects, teams and code paths are **fictional**. Paths in backticks show the shape of a real repo; no such code exists here.

| Example | Shows |
|---|---|
| [minimal/](minimal/AGENTS.md) | One-scope repo: root `AGENTS.md` with a routing table, `CLAUDE.md` importing it, one routed doc, one checklist |
| [monorepo/](monorepo/AGENTS.md) | Backend and web scopes: precedence with a named override, scope guides, routed docs per scope, a shared contract doc, checklists, reference samples with known deviations, an open decision, and a human-tier decision record |
| [retrofit-proposal.md](retrofit-proposal.md) | A filled retrofit proposal (sections A–H) for a fictional existing repo, before anything is changed |

Each example follows the skill's rules and budgets (`skills/doc-route/references/rules.md`). To check them again, run from the repo root:

```bash
node skills/doc-route/scripts/check-links.mjs --root examples
node skills/doc-route/scripts/measure.mjs examples/minimal/AGENTS.md examples/monorepo/AGENTS.md examples/monorepo/backend/AGENTS.md examples/monorepo/web/AGENTS.md --max-lines 150 --max-tokens 1500
```

Links inside `examples/` stay inside `examples/`, so this folder also passes the link check on its own.
