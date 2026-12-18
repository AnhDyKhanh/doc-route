# Backend: agent guide

<!-- doc-route example: always-loaded inside backend/. Fictional project; code paths are illustrative. -->

Applies to `backend/`. The root rules in [../AGENTS.md](../AGENTS.md) still apply. This scope has no overrides of them.

## Commands

Run from `backend/`.

| Purpose | Command |
|---|---|
| Build | `./gradlew build` |
| Test | `./gradlew test` |
| Format check | `./gradlew spotlessCheck` |

## Scope rules

- Use constructor injection. Do not use field injection.
- Controllers call services, and services call repositories. Controllers never touch repositories.
- Each schema change is a new Flyway migration. Never edit an applied migration.

## Read by task

| Task | Read | Checklist | Skip |
|---|---|---|---|
| New endpoint | [Controllers](../docs/agents/backend/api.md#controllers), [Validation](../docs/agents/backend/api.md#validation), [Pagination](../docs/agents/backend/api.md#pagination) | [New endpoint](../docs/agents/backend/checklists/new-endpoint.md) | [Data rules](../docs/agents/backend/data.md), unless the endpoint deletes |
| Schema change | [Migrations](../docs/agents/backend/data.md#migrations) | — | API rules |
| Delete a resource | [Soft delete](../docs/agents/backend/data.md#soft-delete) | — | Migrations, unless you add a column |
| New error code | [Errors](../docs/agents/backend/api.md#errors) | — | Data rules |
| Bug fix | The section for the code you touch, found through this table | — | Everything else |
| Anything else | Nothing extra | — | |

## Reference samples

| Task | Sample | Known deviation (do not copy) |
|---|---|---|
| New endpoint | `backend/src/main/java/com/harbor/boat/BoatController.java` | `getBoat` returns the `Boat` entity. Return `BoatDto` instead ([API-2](../docs/agents/backend/api.md#api-2-return-dtos-never-entities)). |

## Open decisions

- TODO(platform-team): should money in API responses be integer minor units (`amountCents`) or decimal strings? Until it is decided, keep the existing `amountCents` integers, and ask before adding a new money field.
