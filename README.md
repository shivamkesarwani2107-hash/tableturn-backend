# TableTurn Backend — Sunset Shacks LLP

This repository contains only the backend API and database implementation. The frontend is maintained separately in `shivamkesarwani2107-hash/tableturn`.

## Stack

Node.js 22, TypeScript, Express 5, PostgreSQL, Prisma 7, Redis, BullMQ and Socket.IO.

## Structure

- `src/app.ts`, `src/server.ts`: Express application and HTTP server.
- `src/config/`: environment, Prisma and Redis configuration.
- `src/middleware/`: authentication, tenant, outlet authorization, validation and error handling.
- `src/modules/`: business modules.
- `src/sockets/`: Socket.IO server and authorized room helpers.
- `src/queues/`: BullMQ menu import jobs.
- `prisma/`: schema, migrations and seed.
- `tests/`: unit, integration and end-to-end tests.

## Local setup

Requirements: Node.js 22, npm 10+ and Docker Desktop.

1. Copy `.env.example` to `.env` and keep secrets local.
2. Start PostgreSQL and Redis: `docker compose up -d`.
3. Install dependencies: `npm install --legacy-peer-deps`.
4. Start API: `npm run dev`.
5. Health check: `http://localhost:5000/api/v1/health`.

## Commands

- `npm run dev`: development server.
- `npm run typecheck`: TypeScript check.
- `npm run build`: production build.
- `npm run prisma:generate`: generate Prisma client.
- `npm run prisma:migrate`: apply development migration.
- `npm run test`: tests.

## Important

PostgreSQL is the source of truth. Browser-submitted prices/totals/roles/company IDs are never trusted. All tenant data access must be company-scoped; outlet operations also require explicit outlet membership. Socket.IO sends authorized notifications only after database commit. Business models and migrations will be implemented after the schema design is finalized.
