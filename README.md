# ReachInbox – Email Scheduling Platform

ReachInbox is a full-stack email scheduling platform that allows users to create email campaigns, schedule bulk emails, manage delivery limits, and track email status through a dashboard.

## Live Demo

- **Frontend:** https://reachinbox-fawn.vercel.app
- **Backend:** https://reachinbox-backend-d51w.onrender.com
- **API Health:** https://reachinbox-backend-d51w.onrender.com/api/health
- **GitHub:** https://github.com/heyasandhya/ReachInbox

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS
- **Backend:** Node.js, Express.js, TypeScript
- **Database:** PostgreSQL, Prisma ORM
- **Queue:** BullMQ, Redis
- **Search:** Elasticsearch
- **Authentication:** Google OAuth 2.0, JWT
- **Email:** Nodemailer, Ethereal SMTP
- **Notifications:** Slack API
- **Monitoring:** Bull Board
- **Deployment:** Vercel, Render

## Features

- Google OAuth authentication and protected routes.
- Create and manage email campaigns.
- Upload recipients using CSV/TXT files with validation and duplicate removal.
- Schedule emails with configurable start time and sending delay.
- Background email processing using BullMQ delayed jobs.
- Configurable global, sender-level, and campaign-level hourly limits.
- Automatic email rescheduling when rate limits are reached.
- Slack notifications for rate-limit events.
- Scheduled and Sent email tracking with pagination.
- Elasticsearch-powered email search.
- Bull Board dashboard for monitoring background jobs.
- PostgreSQL persistence and stable job IDs for duplicate scheduling protection.

## Architecture

1. Users authenticate and create campaigns through the React dashboard.
2. Campaign and email records are stored in PostgreSQL.
3. BullMQ schedules delayed jobs using Redis.
4. Workers process emails and check rate limits before sending.
5. Emails exceeding limits are rescheduled instead of dropped.
6. Successful email records are updated in PostgreSQL and indexed in Elasticsearch.
7. Slack notifications are triggered when rate limits are reached.

## Project Structure

```text
ReachInbox/
├── backend/
│   ├── prisma/
│   └── src/
│       ├── config/
│       ├── middleware/
│       ├── routes/
│       ├── services/
│       ├── workers/
│       └── scripts/
│
├── frontend/
│   └── src/
│       ├── components/
│       ├── App.tsx
│       └── main.tsx
│
└── README.md
```

## Getting Started

### Prerequisites
- Node.js and npm
- PostgreSQL
- Redis
- Elasticsearch
- Google OAuth credentials
- Slack OAuth credentials
- SMTP credentials

### Backend

```bash
cd backend
npm install
```

Create `backend/.env` using `.env.example` and configure the required environment variables.

```bash
npx prisma generate
npx prisma migrate deploy
npm run dev
```

Backend runs at `http://localhost:5000`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`.

## Environment Variables

Configure the following in `backend/.env`:

- `DATABASE_URL`, `DIRECT_URL`
- `REDIS_URL`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
- `WORKER_CONCURRENCY`
- `GLOBAL_HOURLY_LIMIT`
- `ELASTICSEARCH_URL`, `ELASTICSEARCH_API_KEY`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`
- `JWT_SECRET`, `FRONTEND_URL`
- `SLACK_CLIENT_ID`, `SLACK_CLIENT_SECRET`, `SLACK_REDIRECT_URI`

Never commit environment files or credentials.

## Deployment

| Service | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| PostgreSQL | Neon |
| Redis | Upstash |
| Elasticsearch | Elastic Cloud |
| SMTP | Ethereal |

## Assumptions & Trade-offs

- Ethereal SMTP is used for testing; emails are captured for preview and are not delivered to real recipient inboxes.
- PostgreSQL is the source of truth; Elasticsearch is used for search indexing.
- Stable job IDs and database idempotency keys help prevent duplicate scheduling.
- SMTP cannot guarantee exactly-once delivery if a crash occurs after SMTP accepts an email but before the database records success.
- Delayed-job persistence depends on Redis retaining its queue data.
- Emails exceeding rate limits are rescheduled rather than discarded.

## Author

**ReachInbox – Full Stack Email Scheduling Platform**

GitHub: https://github.com/heyasandhya/ReachInbox
