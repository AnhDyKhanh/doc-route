# Retrofit proposal: Quayside Ledger

<!-- doc-route example: a filled retrofit proposal for a fictional repo. Paths are plain text because the repo does not exist; nothing has been changed yet. -->

Quayside Ledger is a fictional invoicing app with two scopes: `server/` (Python, Django) and `client/` (TypeScript, Vue). The inventory below was read-only. **No file has been edited.** Every change waits for approval, and the open decisions in H wait for the owners.

## Budget now (estimate, method: measure.mjs heuristic)

| Layer / route | Now | Target |
|---|---|---|
| `AGENTS.md` (root, always-loaded) | 212 lines, ~4.1k tokens | ≤ 150 lines, ~1.5k |
| `server/AGENTS.md` (always-loaded) | 96 lines, ~2.6k tokens | ≤ 150 lines, ~1.5k |
| `client/AGENTS.md` (always-loaded) | none (rules only in `client/CLAUDE.md`, ~1.9k) | ≤ 150 lines, ~1.5k |
| Route "server: new endpoint" | ~38k (root says to read `docs/architecture.md`, `docs/standards.md` and `docs/workflow.md` in full) | ≤ 10k |
| Route "client: new page" | ~31k (same three docs, plus `client/README.md`) | ≤ 10k |

## A. Routing tables

Root `AGENTS.md`: replace "Before working, read architecture, standards and workflow" with:

| Task | Read | Skip |
|---|---|---|
| Change inside one scope | That scope's `AGENTS.md` | The other scope |
| Change an API shape | `docs/agents/shared/api-contract.md#changing-the-contract` | Scope internals you do not touch |
| Anything else | Nothing extra | |

`server/AGENTS.md`, new table:

| Task | Read | Checklist | Skip |
|---|---|---|---|
| New endpoint | `docs/agents/server/api.md#views`, `#serializers` | `docs/agents/server/checklists/new-endpoint.md` | `docs/agents/server/data.md` |
| Model or migration change | `docs/agents/server/data.md#migrations` | — | API rules |
| Anything else | Nothing extra | — | |

`client/AGENTS.md`, new file, table:

| Task | Read | Checklist | Skip |
|---|---|---|---|
| New page | `docs/agents/client/ui.md#pages`, `#data-loading` | `docs/agents/client/checklists/new-page.md` | Server docs |
| Anything else | Nothing extra | — | |

## B. Canonical moves (verbatim; pointer left behind)

| Rule | From (file:line) | To (file#section) | Pointer text |
|---|---|---|---|
| Money is stored as integer cents | `docs/standards.md:88`, `server/AGENTS.md:41`, `docs/architecture.md:203` | `docs/agents/shared/api-contract.md#money` | "Money: see the Money section of the shared API contract." |
| Serializers never expose model ids of other tenants | `docs/standards.md:120`, `server/AGENTS.md:57` | `docs/agents/server/api.md#serializers` | "Tenant isolation in serializers: see server API rules, Serializers." |
| Pages load data through composables | `client/CLAUDE.md:12`, `docs/standards.md:301` | `docs/agents/client/ui.md#data-loading` | "Data loading: see client UI rules, Data loading." |
| Release checklist (14 steps) | `AGENTS.md:150-198` | `docs/human/runbooks/release.md` (human tier) | "Releases: maintainers only; runbook in docs/human." |

## C. Link and anchor fixes

| file:line | Now | Fixed |
|---|---|---|
| `AGENTS.md:23` | `docs/standard.md` (missing file) | `docs/standards.md` |
| `server/AGENTS.md:12` | `../docs/architecture.md#L140` (line anchor) | `../docs/architecture.md#request-lifecycle` |
| `client/CLAUDE.md:5` | `../../shared-docs/style.md` (outside the repo) | Summarize the 6 rules that apply into `docs/agents/client/ui.md#styling`; keep the external doc as a reference URL |
| `docs/workflow.md:31` | `#code-review` (no such heading) | `#reviews` |

## D. Wiring

- Create `client/AGENTS.md` from the rules now in `client/CLAUDE.md` (moved verbatim). Reduce `client/CLAUDE.md` to `@AGENTS.md`.
- Add `server/CLAUDE.md` containing `@AGENTS.md`. Today Claude Code sessions in `server/` load only the root `CLAUDE.md`.
- Move the personal line in `client/CLAUDE.md:2` ("when I say 'the old app', look in legacy-portal") to the author's user-level memory. Ask the author first.

## E. Human-tier moves (unchanged text)

| Content | From | To |
|---|---|---|
| Rationale for every standard (about 40% of the file) | `docs/standards.md` "Why" paragraphs | `docs/human/rationale/standards.md`, linked from each rule |
| Review log with dates ("checked 2026-04-11 …") | `docs/architecture.md:1-30` | `docs/human/history/architecture-reviews.md` |
| File inventory (180 paths) | `docs/architecture.md:210-395` | Removed from the agent route, kept in `docs/human/inventory.md`; agents search instead |

## F. Checklists and samples to add

| Task | Checklist | Sample | Known deviations found |
|---|---|---|---|
| Server: new endpoint | `docs/agents/server/checklists/new-endpoint.md` | `server/invoices/views.py` | Builds a queryset without the tenant filter in `export_csv`; use `TenantQuerySet.for_request(request)` |
| Client: new page | `docs/agents/client/checklists/new-page.md` | `client/src/pages/InvoicesPage.vue` | Formats dates with `toLocaleDateString`; use `formatDate()` |

## G. Precedence section

Proposed for root `AGENTS.md`: user request > nearest scoped `AGENTS.md` > root `AGENTS.md` > `docs/agents/` > `docs/human/`.

Overrides found:

- `client/CLAUDE.md:8` says "no snapshot tests". Root `AGENTS.md:61` says "add tests for new code". Proposed wording: "client overrides 'add tests for new code': component tests yes, snapshot tests no". This needs confirmation (see H2).

## H. Open decisions (owner must choose)

| # | Issue | Sources (file:line) | Code evidence | Options |
|---|---|---|---|---|
| H1 | Invoice deletion strategy | `server/AGENTS.md:33` says "hard delete drafts"; `docs/standards.md:142` says "never hard delete" | `server/invoices/services.py` `delete_draft()` calls `invoice.delete()` | (a) Keep hard delete for drafts and fix the standards doc; (b) switch drafts to soft delete (a code change, out of scope here) |
| H2 | Client test policy | `client/CLAUDE.md:8` vs `AGENTS.md:61` | `client/` has 23 component tests and 0 snapshot tests | Confirm the override wording in G |
| H3 | Owner of the shared API contract | Rules on money and pagination sit in both scopes' docs | — | Name an owner for `docs/agents/shared/api-contract.md` |

## Budget after (projected)

| Layer / route | Projected |
|---|---|
| Root `AGENTS.md` | ~70 lines, ~1.3k tokens |
| `server/AGENTS.md` | ~60 lines, ~1.2k tokens |
| `client/AGENTS.md` | ~50 lines, ~1.0k tokens |
| Route "server: new endpoint" | ~7k (two sections and one checklist) |
| Route "client: new page" | ~6k (two sections and one checklist) |

These projections are estimates from `measure.mjs` on the proposed files. They are not measured results.
