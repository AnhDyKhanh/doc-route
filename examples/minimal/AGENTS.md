# Larkspur: agent guide

<!-- doc-route example: always-loaded. Larkspur is fictional; code paths are illustrative. -->

Larkspur is an HTTP API for a neighborhood book-swap club. Code lives in `src/`, SQL migrations live in `migrations/`. Stack: Node.js 20, TypeScript, Fastify, PostgreSQL.

## Precedence

1. The user's request in the current session.
2. This file.
3. Routed docs in `docs/agents/`.

There are no overrides yet. If two rules conflict, add the conflict under Open decisions and ask the maintainer.

## Rules for every task

- Before you edit, list the files you will change. Wait for approval if the request or response shape of an endpoint changes.
- Never edit a migration that is already merged. Add a new migration instead.
- Do not commit or push unless asked.
- Report the commands you ran and their results.

## Commands

| Purpose | Command |
|---|---|
| Install | `npm ci` |
| Test | `npm test` |
| Lint and typecheck | `npm run lint && npm run typecheck` |

## Read by task

| Task | Read | Checklist | Skip |
|---|---|---|---|
| New endpoint | [Endpoints](docs/agents/api.md#endpoints), [Validation](docs/agents/api.md#validation) | [New endpoint](docs/agents/checklists/new-endpoint.md) | [Errors](docs/agents/api.md#errors), unless you add an error code |
| New error code | [Errors](docs/agents/api.md#errors) | — | Endpoints and Validation |
| Bug fix | The section of [api.md](docs/agents/api.md) for the code you touch | — | Everything else |
| Anything else | Nothing extra | — | |

## Reference sample

| Task | Sample | Known deviation (do not copy) |
|---|---|---|
| New endpoint | `src/routes/books.ts` | Parses `limit` with an inline `parseInt`. Use the shared `pageQuery` schema instead ([VAL-2](docs/agents/api.md#val-2-paginate-with-the-shared-page-query)). |

## Open decisions

None yet.
