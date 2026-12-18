# Harbor Rentals: agent guide

<!-- doc-route example: always-loaded. Harbor Rentals is fictional; code paths are illustrative. -->

Harbor Rentals books boats at marinas. The repo has two scopes that share one HTTP contract.

## Scopes

| Scope | Folder | Stack | Guide |
|---|---|---|---|
| Backend | `backend/` | Java 21, Spring Boot 3, Gradle, PostgreSQL | [backend/AGENTS.md](backend/AGENTS.md) |
| Web | `web/` | React 19, TypeScript, Vite, pnpm | [web/AGENTS.md](web/AGENTS.md) |

Work in one scope at a time. Do not read the other scope's docs unless the task changes the shared contract.

## Precedence

1. The user's request in the current session.
2. The nearest scoped `AGENTS.md`: `backend/AGENTS.md` or `web/AGENTS.md`.
3. This file.
4. Routed docs in `docs/agents/`.
5. Human docs in `docs/human/`. Read them only when a task needs rationale or history.

Known overrides:

- `web/AGENTS.md` changes the rule "add or update unit tests for code you change": presentational components get a Storybook story instead. See [web overrides](web/AGENTS.md#overrides-of-root-rules).

When this order does not settle a conflict, the conflict goes under the scope's Open decisions. Ask the owner; do not choose.

## Rules for every task

- Before you edit, list the files you will change and any contract impact. Wait for approval.
- Do not change the shared HTTP contract, the database schema or authentication without approval.
- Add or update unit tests for code you change.
- Do not commit, push or deploy unless asked.
- Report the commands you ran, their results, and what you did not verify.

## Read by task

Read only the row that matches your task. Each scope guide has its own detailed table.

| Task | Read | Skip |
|---|---|---|
| Change inside one scope | That scope's `AGENTS.md` | The other scope |
| Change a request or response shape | [Changing a contract](docs/agents/shared/contracts.md#changing-a-contract), then both scope guides | Internals you do not touch |
| Anything else | Nothing extra. Follow this file and ask when unsure. | |

## Where rules live

- Each rule is written once, in `docs/agents/backend/`, `docs/agents/web/` or `docs/agents/shared/`. Other docs link to it in one line.
- Rationale and history live in `docs/human/` and are not on any reading route.
- Links are relative and use heading anchors. Run the link check after you edit docs.
