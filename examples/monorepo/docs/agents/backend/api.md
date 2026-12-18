# Backend: API rules

<!-- doc-route example: routed doc. One heading per rule group; routing tables link to these headings. -->

Applies to `backend/src/main/java/com/harbor/**/web` and `**/service`. Owner: backend lead.

## Controllers

### API-1 Keep controllers thin

- **Rule:** A controller maps HTTP to one service call. Business logic stays in the service.
- **Do:** `return boatService.findBoat(id);`
- **Don't:** Query a repository, or branch on business state, inside a controller.
- **Check:** Search controllers for imports from `..repository..`.

### API-2 Return DTOs, never entities

- **Rule:** Endpoints return records from the feature's `dto` package. JPA entities never leave the service layer.
- **Do:** `public BoatDto getBoat(...)`.
- **Don't:** `public Boat getBoat(...)`.
- **Check:** Search controller return types for `@Entity` classes.

## Validation

### VAL-1 Validate requests with Bean Validation

- **Rule:** Request records carry constraint annotations, and controller parameters use `@Valid`. Validation errors map to `INVALID_REQUEST`.
- **Do:** `record CreateBoatRequest(@NotBlank String name, @Positive int seats)`.
- **Don't:** `if (request.name() == null) throw ...` inside a controller.
- **Check:** Each request record has at least one constraint, and each `@RequestBody` has `@Valid`.

## Errors

### ERR-1 Throw domain errors with registered codes

- **Rule:** Throw `HarborException` with a value of the `ErrorCode` enum. The global handler renders the shared error body ([CON-4](../shared/contracts.md#errors)).
- **Do:** `throw new HarborException(ErrorCode.BOAT_NOT_FOUND);`
- **Don't:** `return ResponseEntity.status(404).body("not found");`
- **Check:** `./gradlew test` runs the error code mapping test.

## Pagination

Page parameters and the response envelope: see [CON-3](../shared/contracts.md#pagination).

### PAG-1 Map pages through the shared helper

- **Rule:** Convert Spring `Page` results with `PageResponse.from(page, mapper)`.
- **Do:** `return PageResponse.from(boats, BoatDto::from);`
- **Don't:** Build the envelope by hand in each service.
- **Check:** Search for `new PageResponse(` outside the helper.
