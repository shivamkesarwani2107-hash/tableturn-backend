# TableTurn Backend — Sunset Shacks

Express + TypeScript API repository for the TableTurn client project.

## Runtime

- Node.js 22.x
- Express 5
- TypeScript
- Planned persistence: PostgreSQL + Prisma
- Planned realtime/workers: Socket.IO + Redis + BullMQ

## Run locally

```bash
npm ci
npm run dev
```

The API listens on `http://localhost:5000` by default. Set `PORT`, `NODE_ENV` and `CORS_ORIGIN` in the environment when needed. `CORS_ORIGIN` accepts a comma-separated allowlist and defaults to the Vite development origin.

## Health check

```http
GET /api/v1/health/
```

This is a process liveness check only. It does not claim that PostgreSQL or Redis is reachable.

## Quality checks

```bash
npm run typecheck
npm run build
```

## Current implementation status

This repository currently contains only the Express application/server and a versioned process health endpoint. Prisma models/migrations, database connection, authentication, multi-tenant authorization, outlet access, menu, tabs, orders, kitchen tickets, payments, menu imports, reports, audit events, Redis queues and Socket.IO rooms are not implemented. This scaffold is not ready for live restaurant operations.

## Client scope to implement

- Four outlets: Calangute, Baga, Anjuna and Morjim.
- Roles: Admin, Manager, Captain, Cashier, Station and Viewer.
- Stations: Bar, Kitchen, Tandoor, Pizza and Beach.
- One open tab per table or sunbed; totals and taxes calculated server-side.
- Happy Hour evaluated at item-add time for eligible Bar menu entries.
- GST separated by item section: Food 5%, Bar 18%, Beach rentals 18%.
- Part payments preserve an open balance.
- Orders create station-grouped kitchen tickets inside one transaction.
- Kitchen changes are persisted before Socket.IO broadcasts; reconnects re-fetch server state.
- Tenant and outlet access checks are mandatory on every business query.
