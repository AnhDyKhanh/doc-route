# Shared: HTTP contract rules

<!-- doc-route example: routed doc shared by both scopes. Each scope's docs point here instead of repeating these rules. -->

Applies to every endpoint under `/api/v1` and every web call to it. Owners: backend and web leads together.

## Changing a contract

### CON-1 Contract changes need both scopes

- **Rule:** A change to a request or response shape updates `docs/api/openapi.yaml`, the backend DTO and the web type in the same change, after approval.
- **Do:** Add the new optional field to OpenAPI, `BoatDto` and `web/src/features/boats/types.ts` together.
- **Don't:** Ship a backend field and leave the web type for later.
- **Check:** `./gradlew test` runs the OpenAPI drift test, and `pnpm typecheck` passes against the regenerated types.

### CON-2 No breaking changes inside v1

- **Rule:** Inside `/api/v1`, you may add optional fields. Never rename, remove or retype existing fields.
- **Do:** Add `displayName` next to `name`.
- **Don't:** Rename `name` to `displayName`.
- **Check:** Review the OpenAPI diff.

## Pagination

### CON-3 Page parameters and envelope

- **Rule:** List endpoints take `page` (starting at 0) and `size` (1–100, default 20). They return `{ items, page, size, totalItems }`.
- **Do:** `GET /api/v1/boats?page=0&size=20`.
- **Don't:** Use `offset`/`limit` or a page that starts at 1.
- **Check:** The list endpoint's contract test covers page 0 and an empty page.

## Errors

### CON-4 Error body

- **Rule:** Errors return `{ code, message }` with a stable upper-snake `code`. Clients branch on `code`, never on `message`.
- **Do:** `{ "code": "BOAT_NOT_FOUND", "message": "Boat not found" }`.
- **Don't:** Return a bare string, or branch the UI on message text.
- **Check:** The error contract test.
