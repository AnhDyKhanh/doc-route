# Larkspur: API rules

<!-- doc-route example: routed doc. One heading per rule group; routing tables link to these headings. -->

Applies to `src/routes/`, `src/schemas/` and `src/errors/`. Owner: Larkspur maintainers.

## Endpoints

### API-1 Register routes in one place

- **Rule:** Each route file exports a plugin, and the plugin is registered in `src/app.ts`.
- **Do:** `app.register(bookRoutes, { prefix: "/books" })`.
- **Don't:** Call `app.get(...)` directly in `src/app.ts`.
- **Check:** `npm test` runs the route snapshot test, which lists every registered route.

### API-2 Return the response envelope

- **Rule:** Responses use `{ data, page }`, where `page` appears only on lists. Never return a database row.
- **Do:** `return { data: toBookDto(row) }`.
- **Don't:** `return row`.
- **Check:** The route's response schema rejects extra fields.

## Validation

### VAL-1 Validate with route schemas

- **Rule:** Declare the `body`, `querystring` and `params` schemas on the route. Do not validate by hand inside the handler.
- **Do:** `schema: { body: createBookBody }`.
- **Don't:** `if (!req.body.title) reply.code(400)`.
- **Check:** Search handlers for manual checks on `req.body` or `req.query`.

### VAL-2 Paginate with the shared page query

- **Rule:** List endpoints use `pageQuery`: `page` starts at 1, `size` is 1–100 and defaults to 20.
- **Do:** `schema: { querystring: pageQuery }`.
- **Don't:** `const limit = parseInt(req.query.limit)`.
- **Check:** Every list route references `pageQuery`.

## Errors

### ERR-1 Use registered error codes

- **Rule:** Throw `AppError` with a code from `src/errors/codes.ts`. Add each new code there together with its HTTP status.
- **Do:** `throw new AppError("BOOK_NOT_FOUND")`.
- **Don't:** `reply.code(404).send({ message: "not found" })`.
- **Check:** `npm test` includes the error code table test.
