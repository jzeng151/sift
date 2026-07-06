# Inbox Signal PRD

## Product Summary

Inbox Signal is an AI-assisted decision layer for Gmail. It is not an email client. The product ingests recent Gmail messages, classifies attention priority and risk, applies explanatory Gmail labels, and shows a focused dashboard organized around actionability.

The MVP goal is to reduce inbox cognitive load by surfacing only the messages that deserve attention today while safely collapsing newsletters, notifications, marketing, and suspicious mail into explicit review areas.

## Target Users

- Busy professionals who receive high email volume.
- Operators, founders, executives, sales, support, and knowledge workers who need fast prioritization.
- Users who want explainable automation without losing Gmail as the system of record.

## Core Jobs

- Identify messages that need attention today.
- Explain why each message was classified.
- Label Gmail consistently so the inbox remains navigable.
- Collapse repetitive low-value mail into grouped noise.
- Flag risky messages for cautious review.

## MVP Scope

### Gmail Authentication

- Authenticate with Gmail using OAuth.
- Request the least practical permissions for reading metadata/content snippets and applying labels.
- Store refresh tokens locally for the MVP with clear production migration notes.

### Gmail Ingestion

- Fetch recent inbox messages.
- Normalize each message to:

```json
{
  "id": "",
  "thread_id": "",
  "from": "",
  "subject": "",
  "timestamp": "",
  "snippet": "",
  "body": ""
}
```

- Support Gmail watch registration for new message notifications.
- Support webhook intake for Gmail Pub/Sub notifications.

### Triage Engine

- Compute:
  - `risk_score`
  - `importance_score`
  - `urgency_score`
  - `novelty_score`
  - `priority_score`

- Classify category:
  - `urgent`
  - `important`
  - `normal`
  - `low`
  - `newsletter`
  - `suspicious`

- Explain each classification with human-readable reasons.
- Recommend action:
  - `inbox`
  - `archive`
  - `quarantine`
  - `highlight`

### Gmail Write-Back

- Create and reuse labels:
  - `High Priority`
  - `Normal`
  - `Low Priority`
  - `Newsletter`
  - `Suspicious`

- Apply labels idempotently.
- Optionally archive low-priority and newsletter messages when enabled.
- Never delete messages.

### Dashboard

- Today Queue: ranked high-priority messages.
- Grouped Noise: collapsed newsletters, notifications, marketing, and low-priority groups.
- Suspicious / Review: risky messages.
- Every message exposes classification reasons.
- Feedback controls capture thumbs up/down for classification correctness.

## Non-Goals

- Full email client behavior.
- Sending, replying, composing, or deleting email.
- Long-term storage of full email body content.
- ML model training in the MVP.
- Replacing Gmail labels, filters, or search.

## Functional Requirements

- Users can connect Gmail.
- Users can fetch and process recent mail.
- Users can view classified results on the dashboard.
- Users can see explanations for every classification.
- Users can submit feedback on classification quality.
- The backend can apply Gmail labels without duplicating them.
- The backend can archive low-priority messages only when explicitly enabled.

## Data Retention Requirements

- Persist message metadata, classification, label state, grouping, and feedback.
- Do not persist full message bodies long-term.
- Store snippets and bounded previews only.
- Keep raw Gmail body text in memory only during classification.

## Success Metrics

- Percentage of inbox messages collapsed into Grouped Noise.
- Percentage of urgent/important messages surfaced in Today Queue.
- User feedback approval rate.
- Number of duplicate label operations avoided.
- Time from fetch to classified dashboard availability.

## MVP Risks

- Heuristic scoring can misclassify important edge cases.
- Gmail OAuth setup and Pub/Sub watch configuration add operational friction.
- First-time sender novelty is useful but can over-rank benign messages.
- Phishing detection is only a proxy until better models and threat feeds are added.

## Future Enhancements

- ML-based classifier module.
- User-specific sender importance learning.
- Domain reputation enrichment.
- Thread-level incident clustering.
- Calendar and CRM signal enrichment.
- Configurable organization policies.

