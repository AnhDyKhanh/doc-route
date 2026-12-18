# Web: UI rules

<!-- doc-route example: routed doc. One heading per rule group; routing tables link to these headings. -->

Applies to `web/src/`. Owner: web lead.

## Feature structure

### UI-1 One folder per feature

- **Rule:** A feature lives in its own folder under `web/src/features/`, named after the feature, with `api/`, `hooks/`, `components/`, `pages/` and `routes.tsx`. Create only the folders you need.
- **Do:** `web/src/features/trips/hooks/use-trips-query.ts`.
- **Don't:** Put a feature hook in `web/src/shared/hooks`, unless two features use it.
- **Check:** Review the new files against this layout.

## Domain values

### UI-2 Use status constants, not literals

- **Rule:** Compare domain values through the constants in `web/src/shared/constants/status.ts`.
- **Do:** `status === MarinaStatus.OPEN`.
- **Don't:** `status === "OPEN"`.
- **Check:** Search features for quoted upper-case status strings.

## Data fetching

### UI-3 Queries and mutations live in hooks

- **Rule:** Each `useQuery` and `useMutation` sits in a feature hook. Pages and components only call hooks. Query keys come from the feature's `query-keys.ts`.
- **Do:** `const { data } = useTripsQuery(params);`
- **Don't:** Call `useQuery` inside a page component.
- **Check:** Search `pages/` and `components/` for `useQuery(` and `useMutation(`.

## Tables

Page parameters and the response envelope: see [CON-3](../shared/contracts.md#pagination).

### UI-4 Server tables use the pagination hook

- **Rule:** Tables backed by a list endpoint use `useServerPagination()`, and pass its `page` and `size` into the query.
- **Do:** `const { page, size, tableProps } = useServerPagination();`
- **Don't:** Keep your own page state in the page component.
- **Check:** Search tables that receive `pagination` props without the hook.

## Dates and times

### UI-5 Format through the shared date helpers

- **Rule:** Render instants with `formatDateTime()` from `web/src/shared/utils/date-time.ts`, in the marina's time zone.
- **Do:** `formatDateTime(trip.startsAt, marina.timeZone)`.
- **Don't:** `new Date(trip.startsAt).toLocaleString()`.
- **Check:** Search features for `toLocaleString(` and `toLocaleDateString(`.
