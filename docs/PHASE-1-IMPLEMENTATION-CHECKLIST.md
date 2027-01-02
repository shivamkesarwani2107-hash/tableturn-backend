# Phase 1 Implementation Checklist — Sunset Shacks

This checklist tracks implementation against the approved Phase 1 scope. Checkboxes are intentionally open until code and tests exist.

## Slice 0 — Client confirmation and design approval
- [ ] Obtain approved Business Requirements Document (BRD).
- [ ] Obtain season menu file and stable item identifiers.
- [ ] Obtain current bill / kitchen slip / cashier slip formats.
- [ ] Confirm Happy Hour windows, eligible Bar items, fallback-price rule and Goa timezone.
- [ ] Confirm outlet-specific table/sunbed inventory.
- [ ] Confirm exact role-to-outlet and role-to-station permission matrix.
- [ ] Confirm GST treatment, inclusive/exclusive pricing and rounding rules.
- [ ] Send one consolidated client question list.
- [ ] Obtain written design approval before proceeding beyond the first slice.

## Slice 1 — Ordering and kitchen core
- [ ] Add Prisma schema and first PostgreSQL migration.
- [ ] Add company, outlet, staff, membership, role, service-place, menu, tab, order, order-line and kitchen-ticket models.
- [ ] Add validated environment configuration and database lifecycle handling.
- [ ] Add authentication, password hashing, secure session/cookie handling and logout.
- [ ] Add tenant and outlet authorization middleware; test cross-tenant not-found behavior.
- [ ] Add outlet and service-place APIs.
- [ ] Implement race-safe open-or-resume tab (one open tab per place).
- [ ] Implement idempotent add-order API with server-owned pricing and tax snapshots.
- [ ] Route order lines to station tickets in the same database transaction.
- [ ] Add Socket.IO authentication and outlet/station-scoped rooms.
- [ ] Persist ticket state before broadcast; add reconnect catch-up endpoint/cursor.
- [ ] Build Captain flow: login → outlet → table/sunbed → tab → menu → send order.
- [ ] Build station queue: new → preparing → ready; validate transitions server-side.
- [ ] Add integration tests for concurrent tab open, concurrent order, tenant isolation, pricing and station routing.

## Slice 2 — Payments and tab operations
- [ ] Add partial payments with idempotency and outstanding-balance enforcement.
- [ ] Add cashier UI and receipt/settlement view.
- [ ] Add tab transfer, join and split as audited operations.
- [ ] Preserve order-time price, discount, tax and original timestamps through all tab operations.
- [ ] Add cash-session and payment reconciliation tests.

## Slice 3 — Menu and sold-out
- [ ] Add menu import upload and BullMQ worker.
- [ ] Add per-row import result report (loaded/corrected/skipped/failed).
- [ ] Make re-import deterministic and idempotent.
- [ ] Add outlet prices, time slots, choices/portions, combos where client-approved.
- [ ] Add outlet-wide sold-out and atomic limits.
- [ ] Test two simultaneous orders against the same final available quantity.

## Slice 4 — Close and reporting
- [ ] Add business-day boundaries and immutable outlet day-close snapshots.
- [ ] Add outlet close and group report.
- [ ] Add audit history and controlled correction workflow.

## Slice 5 — Release and client operations
- [ ] Add Docker configuration for API, PostgreSQL and Redis.
- [ ] Complete frontend/backend GitHub Actions checks.
- [ ] Deploy to Render with managed PostgreSQL/Redis and production secrets.
- [ ] Create a least-privilege test login per role.
- [ ] Run unit, integration, tenant-isolation and security scans.
- [ ] Produce menu import row report, design approval, release note and staff guide.
- [ ] Record demo video (maximum 8 minutes).
- [ ] Complete client acceptance test and final walkthrough.
- [ ] Tag source as v1.0.0 only after release gates pass.

## Client-facing cadence
- [ ] Consolidated questions sent to Marissa Fernandes.
- [ ] Friday written status note.
- [ ] Week-2 change request answered within two working days with impact, effort and risk.
- [ ] Acceptance test date confirmed (brief says 5 January; confirm year).
