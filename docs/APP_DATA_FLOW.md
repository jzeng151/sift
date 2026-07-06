# App Data Flow

## Sync Flow

1. User opens the dashboard.
2. User connects Gmail via OAuth.
3. Backend stores OAuth token metadata.
4. User triggers sync or backend receives a Gmail watch notification.
5. Gmail ingestion fetches recent inbox message IDs.
6. Gmail ingestion hydrates each message into the normalized schema.
7. Triage engine computes scores, category, explanation, and recommended action.
8. Store persists metadata, scores, explanations, group keys, and sender history.
9. Gmail action layer ensures labels exist.
10. Gmail action layer applies the target label idempotently.
11. Gmail action layer archives low-priority messages only when enabled.
12. Dashboard reads classified messages and groups them into sections.

## Dashboard Flow

1. Frontend calls `GET /api/dashboard`.
2. Backend returns:
   - `todayQueue`
   - `groupedNoise`
   - `suspiciousReview`
   - summary counts
3. User expands an email card to see explanations.
4. User submits thumbs up/down feedback.
5. Backend stores feedback against the message classification.

## Processing Rules

The deterministic triage path is:

```text
normalized email
  -> sender/domain extraction
  -> newsletter and notification detection
  -> suspicious signal detection
  -> urgency keyword scoring
  -> importance keyword scoring
  -> first-time sender novelty scoring
  -> priority aggregation
  -> category and action selection
```

## Idempotency

- Message ID is the primary processing key.
- Previously processed messages are skipped unless forced.
- Gmail label names are resolved to label IDs and cached.
- Gmail `users.messages.modify` is safe to repeat with the same label IDs.
- Archive is tracked in local label state to avoid surprise repeated mutations.

## Storage Boundary

Full Gmail body text is used only in memory during classification. Persisted records use:

- subject
- sender
- timestamp
- snippet
- bounded body preview
- computed scores
- explanations
- feedback

