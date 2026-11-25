# ReachInbox — Full-Stack Email Scheduler

ReachInbox is a full-stack email scheduling application that allows users to create email campaigns, upload recipient lists, schedule emails, and track email activity through a dashboard.

The application uses background job processing, Redis-based rate limiting, and Elasticsearch-powered email search.

## Features

- **Google Authentication:** Sign in securely using Google OAuth.
- **Email Campaigns:** Create campaigns with subject, body, sender, recipients, and scheduling preferences.
- **Recipient Upload:** Import recipient email addresses from CSV and TXT files.
- **Background Scheduling:** Schedule emails using BullMQ and Redis delayed jobs.
- **Rate Limiting:** Enforce configurable hourly email limits and minimum sending intervals.
- **Automatic Rescheduling:** Reschedule emails when rate limits are reached instead of dropping them.
- **Slack Notifications:** Receive notifications when campaign rate limits are reached.
- **Email Tracking:** View scheduled and sent emails through separate dashboard tabs.
- **Email Search:** Search email records using Elasticsearch.
- **Queue Monitoring:** Monitor background jobs through Bull Board.

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| Backend | Node.js, Express, TypeScript |
| Database | PostgreSQL, Prisma |
| Queue | BullMQ, Redis |
| Search | Elasticsearch |
| Authentication | Google OAuth |
| Email Service | Nodemailer, Ethereal SMTP |
| Notifications | Slack API |
| Queue Dashboard | Bull Board |

## Architecture

1. The user authenticates using Google OAuth.
2. The frontend sends campaign details and recipient information to the Express backend.
3. Campaign and email records are stored in PostgreSQL.
4. BullMQ schedules delayed email jobs using Redis.
5. Workers process jobs and send emails through Nodemailer.
6. Redis-based rate limiting controls email sending frequency.
7. Emails that exceed configured limits are rescheduled.
8. Slack notifications are triggered when rate limits are reached.
9. Email records are indexed in Elasticsearch for searching.
10. The dashboard retrieves scheduled and sent email information from the backend.

## Project Structure

```text
reachinbox/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── middleware/
│   │   ├── queues/
│   │   ├── routes/
│   │   ├── scripts/
│   │   ├── services/
│   │   └── workers/
│   └── prisma/
│
├── frontend/
│   └── src/
│       ├── components/
│       ├── App.tsx
│       └── ComposeCampaign.tsx
│
└── README.md
```

## Getting Started

### Prerequisites

- Node.js
- PostgreSQL
- Redis
- Elasticsearch
- Google OAuth credentials
- Slack OAuth credentials
- Ethereal SMTP credentials

### Installation

Clone the repository:

```bash
git clone <your-private-repository-url>
cd reachinbox
```

Install backend dependencies:

```bash
cd backend
npm install
```

Configure backend environment variables in `backend/.env`.

Run database migrations and generate the Prisma client:

```bash
npx prisma migrate deploy
npx prisma generate
```

Start the backend:

```bash
npm run dev
```

In another terminal, install and start the frontend:

```bash
cd frontend
npm install
npm run dev
```

Open the frontend at `http://localhost:5173`.

## Environment Configuration

Configure the following values in your local environment files. Never commit actual credentials or API keys.

- Database connection strings
- Redis connection URL
- Elasticsearch endpoint and API key
- SMTP configuration
- Google OAuth client credentials
- Slack OAuth client credentials
- JWT secret
- Worker concurrency and hourly rate limits

Refer to the project's environment configuration for the exact variable names.

## Testing

The following functionality has been implemented and tested during development:

- Google OAuth login
- Campaign creation and email scheduling
- Multiple sender accounts
- BullMQ delayed job processing
- Redis-based hourly rate limiting
- Automatic rescheduling
- Slack rate-limit notifications
- Bull Board queue monitoring
- Elasticsearch indexing and search
- Frontend search and dashboard integration
- Frontend production build

## Design Decisions and Trade-offs

- PostgreSQL acts as the primary source of truth for campaign and email records.
- Redis and BullMQ handle delayed background jobs.
- Stable job identifiers and database idempotency keys help prevent duplicate scheduling.
- Rate-limited jobs are rescheduled rather than discarded.
- Elasticsearch provides searchable email records without making it the primary database.
- Ethereal SMTP is used for testing. Emails are captured in the Ethereal test inbox and are not delivered to real recipients.

## Future Improvements

- Production deployment and monitoring.
- More comprehensive automated tests.
- Improved retry and failure recovery workflows.
- Enhanced campaign analytics and reporting.
