# ReachInbox – Email Job Scheduler

A full-stack email scheduling application built with React, TypeScript, Express, PostgreSQL, Redis, BullMQ, Ethereal SMTP, and Elasticsearch.

## Current implementation status

- [x] Phase 1 scaffold: monorepo, TypeScript configurations, React/Vite, Express health endpoint, Docker infrastructure definitions.
- [ ] Phase 2: PostgreSQL schema, Prisma, Google OAuth.
- [ ] Phase 3: BullMQ scheduling and Ethereal SMTP worker.
- [ ] Phase 4: distributed throttling, rate limiting, idempotency, recovery.
- [ ] Phase 5: Slack OAuth, notifications, Elasticsearch, Bull Board.
- [ ] Phase 6: dashboard and API integration.
- [ ] Phase 7: tests and production documentation.

## Prerequisites

- Node.js 20 or newer
- npm 10 or newer
- Docker Desktop (or Docker Engine) with Compose plugin

## Setup

```bash
npm install
cp .env.example server/.env
cp client/.env.example client/.env
```

Start infrastructure:

```bash
docker compose up -d
```

Start frontend and backend:

```bash
npm run dev
```
Frontend: http://localhost:5173
Backend health: http://localhost:4000/api/health

## Notes

The Docker Compose file is configured for local development. Elasticsearch security is disabled only for local development; do not expose this configuration publicly. The sample PostgreSQL password is for local development only. Replace it before any shared or deployed environment.
