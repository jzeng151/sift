# Inbox Signal

Inbox Signal is an AI-assisted Gmail decision layer. It ingests recent Gmail messages, classifies priority and risk with explainable heuristic rules, writes Gmail labels, and shows a focused dashboard with Today Queue, Grouped Noise, and Suspicious / Review sections.

This MVP is intentionally not a full email client. It does not send, reply to, or compose email. Dashboard delete actions move messages to Gmail trash.

## Project Structure

```text
docs/
  PRD.md
  TECHNICAL_ARCHITECTURE.md
  APP_DATA_FLOW.md
  DESIGN_SCHEME.md
backend/
  src/
    gmail/
    routes/
    store/
    triage/
frontend/
  src/
    components/
```

## Requirements

- Node.js 20+
- A Google Cloud OAuth client
- Gmail API enabled
- Optional: Google Pub/Sub topic for Gmail watch notifications

## Setup

```bash
npm install
cp backend/.env.example backend/.env
npm run dev
```

Update `backend/.env` with Google OAuth credentials:

```bash
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_REDIRECT_URI=http://localhost:4000/api/auth/google/callback
FRONTEND_URL=http://localhost:5174
HOST=127.0.0.1
```

Then open:

- Frontend: `http://localhost:5174`
- Backend health: `http://localhost:4000/api/health`

## Google OAuth Notes

Configure the OAuth consent screen and add this authorized redirect URI:

```text
http://localhost:4000/api/auth/google/callback
```

The MVP requests Gmail read and modify scopes so it can read recent messages and apply labels. Production should use encrypted token storage and a reviewed OAuth consent screen.

## Running the MVP

1. Start the app with `npm run dev`.
2. Click `Connect Gmail`.
3. Complete Google OAuth.
4. Click `Sync`.
5. Review classified messages in the dashboard.
6. Use thumbs up/down feedback on classification correctness.

## Demo Email Tools

Insert a plain-text mock email into the connected Gmail inbox:

```bash
npm run send:mock-email --workspace backend -- \
  --from "Duolingo Accounts <accounts@duo1ingo-security.invalid>" \
  --subject "Action required for your account" \
  --body-file backend/message.txt
```

Then click `Sync` in the dashboard.

Start a local SMTP sink for testing SMTP clients without sending real mail:

```bash
npm run smtp:mock --workspace backend
```

It listens on `127.0.0.1:2525` and prints received messages to the terminal. Override the port with:

```bash
SMTP_PORT=2526 npm run smtp:mock --workspace backend
```

## Gmail Labels

The backend creates priority and type labels if missing:

- High
- Normal
- Low
- Urgent
- Needs Attention
- Notification
- Newsletter
- Marketing
- Billing
- Suspicious

Labeling is idempotent. Reprocessing the same message removes stale app-managed labels and applies the current priority and type labels. Messages are never deleted.

## Archiving

Low-priority and newsletter messages are only archived when this environment variable is enabled:

```bash
ARCHIVE_LOW_PRIORITY=true
```

The default is `false`.

## Data Storage

The MVP stores local development data in `backend/data/store.json`. Full email body text is not persisted. The backend stores metadata, snippets, bounded body previews, scores, explanations, label state, sender history, and feedback.

See [Technical Architecture](docs/TECHNICAL_ARCHITECTURE.md) for the production-oriented schema.

## API Endpoints

- `GET /api/health`
- `GET /api/auth/status`
- `GET /api/auth/google`
- `GET /api/auth/google/callback`
- `POST /api/gmail/sync`
- `POST /api/gmail/watch`
- `POST /api/gmail/webhook`
- `GET /api/dashboard`
- `POST /api/feedback`

## Triage Rules

Rules live in `backend/src/triage/rules.json`. The engine uses deterministic scores for urgency, importance, novelty, and risk. This boundary is designed so an ML classifier can later replace or augment the heuristic module without changing ingestion or UI contracts.

Set `OPENAI_API_KEY` to enable the OpenAI classification layer. It runs after the deterministic rules and can correct noisy categories while preserving high-risk suspicious rule matches. Set `OPENAI_CLASSIFY=false` to disable it.
