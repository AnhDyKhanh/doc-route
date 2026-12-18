# Contributing to doc-route

Thanks for helping. doc-route is deliberately small: templates and rules for agent docs, plus two optional helper scripts.

## Before you open a pull request

You need Node.js 18 or newer. There is nothing to install.

```bash
npm test         # unit and CLI tests (node --test)
npm run check    # internal links and CLAUDE.md/AGENTS.md wiring, including examples/
npm run budget   # line, token and character budgets of SKILL.md, templates and examples
```

On Windows, the same commands work in PowerShell.

All three must pass. CI runs them on Node 18 and the current LTS.

## Conventions

- **Templates stay generic.** Use `<angle bracket>` placeholders only. No stack-specific rules, and no data from real projects or companies.
- **Examples use invented projects only.** No real product, company or person names. Every link inside `examples/` stays inside `examples/`, and no `<placeholder>` may be left in it.
- **Follow the skill's own rules.** One canonical home per rule; routing points to sections; budgets hold. Keep `SKILL.md` under 150 lines.
- **Scripts use only the Node.js standard library.** Node 18+ syntax, no dependencies.
- **Changing a rule?** Update `skills/doc-route/references/rules.md` first, then every template, example and summary that points to it.
- Add an entry under `Unreleased` in [CHANGELOG.md](CHANGELOG.md).

## Out of scope

These will not be accepted:

- Audits, scoring or task simulation (dry-runs) inside the skill.
- New CLIs, scaffolding generators or dependencies.
- Stack-specific checklists inside the core templates. Put stack examples in `examples/` instead, with invented data.

For problems outside this scope, the README links to tools that cover them.
