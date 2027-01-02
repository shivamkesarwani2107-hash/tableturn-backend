# TableTurn API — Sunset Shacks Phase 1

Node.js 22 + Express + TypeScript + PostgreSQL + Prisma + Socket.IO. This repository is a backend implementation branch; the LogicVeda BRD Annexure A.4 requires one repository for the final submission, so merge/move this backend under the team's agreed monorepo before release.

## Local setup

1. Use Node.js 22.18 or later (Prisma 7 runtime requirement).
2. Create PostgreSQL database `tableturn`.
3. Copy `.env.example` to `.env` and set `DATABASE_URL`, `JWT_SECRET` (32+ characters), `CORS_ORIGIN`, and seed admin values.
4. Install dependencies and generate Prisma Client:

```bash
npm install
npm run db:generate
npm run db:push
npm run db:seed
npm run dev
```

For production, run `npm install`, `npm run db:generate`, `npm run db:push`, `npm run build`, then `npm start`. Configure a persistent PostgreSQL service and secrets in Render. Do not commit `.env`.

## Current implemented API slice

- `GET /api/v1/health` — checks database connectivity.
- `POST /api/v1/auth/login` and `POST /api/v1/auth/logout` — bcrypt password verification and HttpOnly session cookie.
- `GET /api/v1/outlets` — returns outlets assigned to the signed-in user.
- `GET /api/v1/outlets/:outletId/menu` — outlet-scoped active menu; Happy Hour is 16:00–18:59 Asia/Kolkata and only uses a configured Bar HH price.
- `POST /api/v1/tabs/open-or-resume` and `GET /api/v1/tabs/:id` — open/resume tab, protected by a partial unique index created by seed.
- `POST /api/v1/orders` and `GET /api/v1/orders/:id` — server-side price/tax snapshot and station ticket creation; accepts an idempotency key.
- `GET /api/v1/kitchen/tickets?station=BAR` — persisted station queue.
- `POST /api/v1/kitchen/tickets/:id/ready` — guarded ticket transition.

All money is stored in integer paise. Missing GST is currently represented as 0 in the order calculation and MUST be blocked/confirmed before live use; the BRD has GST as an open point. The menu import source rows must not be activated until ambiguous prices, HH rows and GST values have an approved correction mapping.

## Client data facts and unresolved rows

The supplied workbook contains 128 MENU rows and 74 STAFF rows. It contains repeated item codes, missing prices, `HH` markers without numeric HH prices, and GST values such as `GST`, blank, 5%, 18%, and numeric 5/18. Preserve all raw values and obtain client approval for each correction. Do not assume GST=0 or invent HH prices. Workbook's Read me sheet states Baga and Calangute food/bar are ₹40 more; the workbook already lists per-shack prices, so do not add ₹40 a second time.

The supplied BRD says Happy Hour is 4:00–6:59 pm, bar only, by item-add time; prices exclude GST; sunbed full-day rental must not be charged again when moving to a table; no record is deleted. GST rates and HH-without-price rows are open points.

## Important release gaps

This branch is not a completed v1.0.0 release. Still required:
- complete menu/staff import worker and row-by-row report (BullMQ/Redis);
- payment/part payment, tab transfer, split and join with audit history;
- sold-out atomic stock controls and manager-approved voids;
- immutable outlet/group day close and reports;
- authenticated Socket.IO rooms, broadcast-after-commit and reconnect cursor recovery;
- full frontend integration, role-specific screens, tests/security scans, Docker, CI verification and release deliverables.
