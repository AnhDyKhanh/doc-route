# Checklist: new endpoint

<!-- doc-route example: routed checklist, under 2,000 characters. -->

**Sample:** `src/routes/books.ts`. Do not copy its inline `parseInt` for `limit`. Use `pageQuery`.

**Create** (example for a `loans` resource)

- `src/routes/loans.ts`: route plugin with handlers
- `src/schemas/loans.ts`: body, query and response schemas
- `src/dto/loans.ts`: maps database rows to response objects
- `test/routes/loans.test.ts`: happy path, validation error, not found

**Register**

- `src/app.ts`: `app.register(loanRoutes, { prefix: "/loans" })`
- `src/errors/codes.ts`: new codes such as `LOAN_NOT_FOUND`, if any

**Reuse**

- `pageQuery` from `src/schemas/common.ts` for lists
- `AppError` from `src/errors/app-error.ts`

**Rules:** [API-1, API-2](../api.md#endpoints), [VAL-1, VAL-2](../api.md#validation), [ERR-1](../api.md#errors)

**Verify:** `npm test`, `npm run lint && npm run typecheck`

**Ask first when:** the endpoint changes an existing response shape, or needs a new table (that means a migration).
