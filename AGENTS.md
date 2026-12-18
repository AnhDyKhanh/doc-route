# doc-route: agent guide

<!-- doc-route: always-loaded. This repo follows its own rules. -->

This repo ships one agent skill, [skills/doc-route](skills/doc-route/SKILL.md): templates and rules for agent docs that route reading by task. The repo also holds two zero-dependency Node.js scripts.

## Precedence

1. The user's request in the current session.
2. This file.
3. The skill's [rules](skills/doc-route/references/rules.md).

## Rules for every task

- Keep `SKILL.md` under 150 lines. Detail goes to `references/`.
- Scripts use only the Node.js standard library (Node 18+). Do not add dependencies.
- Templates stay generic: placeholders in `<angle brackets>`, no stack-specific content, no company data.
- Never put real project docs or data in `tests/fixtures/`. Use small invented fixtures.
- Do not commit or push unless asked.

## Read by task

| Task | Read | Skip |
|---|---|---|
| Change a design rule | [rules.md](skills/doc-route/references/rules.md), then update every template and summary that points to it | Scripts |
| Change scaffold or retrofit steps | [scaffold.md](skills/doc-route/references/scaffold.md) or [retrofit.md](skills/doc-route/references/retrofit.md) | Scripts |
| Edit a template | [rules.md](skills/doc-route/references/rules.md) section named in the template comment | Scripts |
| Change a script | The script, its helpers in `scripts/lib/`, [tests](tests/doc-route.test.mjs) | References |
| Anything else | Nothing extra | |

## Verify

```bash
npm test          # unit and CLI tests
npm run check     # internal links + CLAUDE.md/AGENTS.md wiring of this repo
npm run budget    # line and character budgets of SKILL.md and templates
```
