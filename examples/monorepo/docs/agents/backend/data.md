# Backend: data rules

<!-- doc-route example: routed doc. Rationale lives in docs/human and is linked, not copied. -->

Applies to `backend/src/main/resources/db/migration` and the entity and repository packages. Owner: backend lead.

## Migrations

### DATA-1 One forward-only migration per change

- **Rule:** Each schema change is a new file: `V`, the next free number, two underscores, a snake_case summary, `.sql`. Never edit or delete an applied migration.
- **Do:** `V42__add_boat_seats.sql`.
- **Don't:** Change `V41__create_boat.sql` after it is merged.
- **Check:** CI runs `./gradlew flywayValidate` against a fresh database.

## Soft delete

### DATA-2 Delete by status

- **Rule:** Deleting a boat or a marina sets `status = RETIRED`. Queries for active data filter out `RETIRED`. Rows are never physically deleted.
- **Do:** `boat.retire(); boatRepository.save(boat);`
- **Don't:** `boatRepository.delete(boat)`.
- **Check:** Search repositories and services for `.delete(` and `deleteById(`.
- **Why:** [Decision 0001](../../human/decisions/0001-soft-delete-by-status.md)
