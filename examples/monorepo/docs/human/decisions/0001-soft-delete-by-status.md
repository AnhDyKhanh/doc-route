# Decision 0001: soft delete by status

<!-- doc-route example: human tier. Rationale and history live here; agents reach it only through a "Why" link. -->

- **Status:** accepted
- **Date:** 2026-03-02
- **Deciders:** backend lead, product owner

## Context

Bookings reference boats and marinas for years after a boat leaves the fleet. Finance reports need the old names and prices. Physical deletes broke those reports twice during the first season.

## Decision

Boats and marinas are retired by setting `status = RETIRED`. Active queries exclude retired rows. A retired row is never physically deleted, and it cannot be edited.

## Consequences

- Every repository query for active data filters on status.
- Retired rows grow over time. The archive job reviews this yearly.
- The rule agents follow is DATA-2 in `docs/agents/backend/data.md`. This record only explains why.
