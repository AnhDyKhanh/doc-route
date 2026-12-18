# Web: agent guide

<!-- doc-route example: always-loaded inside web/. Fictional project; code paths are illustrative. -->

Applies to `web/`. The root rules in [../AGENTS.md](../AGENTS.md) still apply. Where this file differs, this file wins (see Overrides).

## Commands

Run from `web/`.

| Purpose | Command |
|---|---|
| Install | `pnpm install --frozen-lockfile` |
| Typecheck and lint | `pnpm typecheck && pnpm lint` |
| Unit tests | `pnpm test` |
| Stories | `pnpm storybook:test` |
| Build | `pnpm build` |

## Scope rules

- Import UI primitives from `web/src/shared/ui`. Never import the component library directly in a feature.
- A feature never imports another feature. Shared code moves to `web/src/shared`.
- Never edit `pnpm-lock.yaml` by hand.

## Overrides of root rules

- Root rule: "Add or update unit tests for code you change." In this scope, presentational components get a Storybook story instead of a unit test. Hooks and utilities still need unit tests.

## Read by task

| Task | Read | Checklist | Skip |
|---|---|---|---|
| New list screen | [Feature structure](../docs/agents/web/ui.md#feature-structure), [Data fetching](../docs/agents/web/ui.md#data-fetching), [Tables](../docs/agents/web/ui.md#tables) | [New list screen](../docs/agents/web/checklists/new-list-screen.md) | Backend docs |
| Show a date or time | [Dates and times](../docs/agents/web/ui.md#dates-and-times) | — | Tables |
| Bug fix | The section for the code you touch, found through this table | — | Everything else |
| Anything else | Nothing extra | — | |

## Reference samples

| Task | Sample | Known deviation (do not copy) |
|---|---|---|
| New list screen | `web/src/features/marinas/` | Compares `status === "OPEN"` with a string literal. Use the `MarinaStatus` constants instead ([UI-2](../docs/agents/web/ui.md#ui-2-use-status-constants-not-literals)). |

## Open decisions

None yet.
