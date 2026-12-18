# Checklist: new list screen

<!-- doc-route example: routed checklist, under 2,000 characters. -->

**Sample:** `web/src/features/marinas/`. Do not copy its `status === "OPEN"` literal. Use `MarinaStatus` (UI-2).

**Create** (example for a `trips` feature)

- `web/src/features/trips/api/trips.api.ts`: list call
- `web/src/features/trips/query-keys.ts`: `tripsKeys.list(params)`
- `web/src/features/trips/hooks/use-trips-query.ts`: list query
- `web/src/features/trips/hooks/use-trip-columns.tsx`: table columns
- `web/src/features/trips/pages/trips-page.tsx`: page layout and filters
- `web/src/features/trips/routes.tsx`: route entry

**Register**

- `web/src/app/router.tsx`: add `tripsRoutes`
- `web/src/shared/navigation/menu.ts`: menu item and required role

**Reuse**

- `useServerPagination()` and `DataTable` from `web/src/shared`
- `formatDateTime()` for date columns

**Rules:** [Feature structure](../ui.md#feature-structure), [Data fetching](../ui.md#data-fetching), [Tables](../ui.md#tables), [Dates and times](../ui.md#dates-and-times)

**Verify** (from `web/`): `pnpm typecheck && pnpm lint`, `pnpm test`, `pnpm build`

**Ask first when:** the list endpoint does not exist yet, or the menu role is unknown.
