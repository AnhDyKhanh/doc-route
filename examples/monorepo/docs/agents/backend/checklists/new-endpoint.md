# Checklist: new backend endpoint

<!-- doc-route example: routed checklist, under 2,000 characters. -->

**Sample:** `backend/src/main/java/com/harbor/boat/BoatController.java`. Do not copy `getBoat`, which returns the entity. Return `BoatDto` instead.

**Create** (example for a `trips` resource in `com.harbor.trip`)

- `web/TripController.java`: thin controller
- `service/TripService.java`: business logic
- `dto/TripDto.java`, `dto/CreateTripRequest.java`: response and request records
- `src/test/java/com/harbor/trip/TripControllerTest.java`: happy path, validation error, not found

**Register**

- `ErrorCode.java`: new codes such as `TRIP_NOT_FOUND`
- `docs/api/openapi.yaml`: path, schemas and error codes (see CON-1)
- `SecurityConfig.java`: path rule for the endpoint's role

**Reuse**

- `PageResponse.from(...)` for lists
- `HarborException` and the global error handler

**Rules:** [Controllers](../api.md#controllers), [Validation](../api.md#validation), [Errors](../api.md#errors), [Pagination](../api.md#pagination), [Changing a contract](../../shared/contracts.md#changing-a-contract)

**Verify** (from `backend/`): `./gradlew test`, `./gradlew spotlessCheck`

**Ask first when:** the endpoint needs a new table or column, a new role, or a money field (see the backend open decision).
