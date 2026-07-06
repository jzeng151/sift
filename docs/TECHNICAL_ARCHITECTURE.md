# Technical Architecture

## Overview

Inbox Signal is organized into four layers:

1. Ingestion layer: Gmail OAuth, fetch, watch, and normalization.
2. Processing layer: deterministic triage engine with pluggable rules.
3. Action layer: Gmail label creation, idempotent label application, optional archive.
4. UI layer: React dashboard for triage review and feedback.

The MVP uses a Node.js backend, React frontend, and local JSON persistence for development. The data model is documented so local persistence can be replaced with Postgres, SQLite, or managed storage without changing the API contracts.

## Backend Modules

```text
backend/src
  config.js
  server.js
  routes/
    auth.routes.js
    dashboard.routes.js
    gmail.routes.js
    feedback.routes.js
  gmail/
    oauth.js
    client.js
    normalize.js
    labels.js
  triage/
    engine.js
    rules.json
  store/
    fileStore.js
```

## Frontend Modules

```text
frontend/src
  App.jsx
  api.js
  components/
    EmailCard.jsx
    Section.jsx
    FeedbackButtons.jsx
  styles.css
```

## API Surface

- `GET /api/health`
- `GET /api/auth/google`
- `GET /api/auth/google/callback`
- `POST /api/gmail/sync`
- `POST /api/gmail/watch`
- `POST /api/gmail/webhook`
- `GET /api/dashboard`
- `POST /api/feedback`

## Triage Contract

Input:

```json
{
  "id": "gmail-message-id",
  "thread_id": "gmail-thread-id",
  "from": "Sender <sender@example.com>",
  "subject": "Invoice due today",
  "timestamp": "2026-07-05T13:00:00.000Z",
  "snippet": "Please pay invoice...",
  "body": "Full text available only during processing"
}
```

Output:

```json
{
  "category": "urgent",
  "priority_score": 87,
  "risk_score": 15,
  "importance_score": 62,
  "urgency_score": 80,
  "novelty_score": 25,
  "explanation": ["Contains urgent keyword: due today"],
  "recommended_action": "highlight"
}
```

## Minimal Database Schema

This is the production-oriented relational shape. The MVP local store mirrors these records in JSON.

```sql
create table users (
  id text primary key,
  email text,
  created_at timestamptz not null default now()
);

create table oauth_tokens (
  user_id text primary key references users(id),
  access_token text,
  refresh_token text,
  scope text,
  token_type text,
  expiry_date bigint,
  updated_at timestamptz not null default now()
);

create table messages (
  id text primary key,
  user_id text not null references users(id),
  thread_id text not null,
  sender text not null,
  sender_email text,
  subject text,
  timestamp timestamptz,
  snippet text,
  body_preview text,
  category text not null,
  priority_score integer not null,
  risk_score integer not null,
  importance_score integer not null,
  urgency_score integer not null,
  novelty_score integer not null,
  recommended_action text not null,
  explanations jsonb not null,
  group_key text,
  processed_at timestamptz not null default now()
);

create table gmail_label_state (
  message_id text primary key references messages(id),
  applied_label text not null,
  archived boolean not null default false,
  updated_at timestamptz not null default now()
);

create table sender_history (
  user_id text not null references users(id),
  sender_email text not null,
  first_seen_at timestamptz not null,
  last_seen_at timestamptz not null,
  message_count integer not null default 1,
  primary key (user_id, sender_email)
);

create table feedback (
  id text primary key,
  user_id text not null references users(id),
  message_id text not null references messages(id),
  vote text not null check (vote in ('up', 'down')),
  note text,
  created_at timestamptz not null default now()
);
```

## Gmail Rate Limit Strategy

- Fetch message IDs first, then hydrate only the bounded recent window.
- Use `metadata` or `full` format only when needed for processing.
- Keep sync limits configurable.
- Store processed message IDs to avoid repeated classification and label operations.
- Apply labels in a single modify call per message.

## Security Notes

- Do not log full message bodies.
- Do not store full bodies long-term.
- Use HTTPS and encrypted token storage in production.
- Use separate OAuth credentials per environment.
- Validate Gmail webhook payloads in production using Pub/Sub verification.

