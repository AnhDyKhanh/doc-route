# <Project name>: agent guide

<!-- doc-route: always-loaded. Budget 120–150 lines, ~1,500 tokens. Every fact here must match the code. -->

<One sentence: what this repository is and where the code lives.>

## Scopes

| Scope | Folder | Stack | Guide |
|---|---|---|---|
| <backend> | `<backend/>` | <language, framework> | [<backend>/AGENTS.md](<backend>/AGENTS.md) |
| <web> | `<web/>` | <language, framework> | [<web>/AGENTS.md](<web>/AGENTS.md) |

Work in one scope at a time. Do not read another scope's docs unless the task crosses scopes.

## Precedence

1. The user's request in the current session.
2. The nearest scoped `AGENTS.md`.
3. This file.
4. Routed docs in `docs/agents/`.
5. Human docs in `docs/human/`. Read them only when a task needs rationale or history.

Known overrides:

- `<web/AGENTS.md>` replaces "<root rule>" with "<scope rule>".

Conflicts not settled by this order are listed as open decisions. Ask the owner, do not choose.

## Rules for every task

- <Propose scope, files and contract impact before changing code; wait for approval.>
- <Do not change public APIs, database schema or security without approval.>
- <Do not commit, push or deploy unless asked.>
- <Report commands run, results, and what was not verified.>

## Read by task

Read only the row that matches your task. Each scope guide has its own detailed table.

| Task | Read | Skip |
|---|---|---|
| <Change inside one scope> | That scope's `AGENTS.md` | Other scopes |
| <Cross-scope contract change> | [<Contract rules>](docs/agents/<shared>/contracts.md#<section>) | Internals of scopes you do not touch |
| Anything else | Nothing extra. Follow this file and ask when unsure. | |

## Where rules live

- Each rule is written once, in `docs/agents/<scope>/`. Other docs link to it with one line.
- Rationale, decisions and history live in `docs/human/` and sit on no reading route.
- Links are relative with heading anchors. Check them after editing docs: `<link check command>`.
