import { Router } from 'express';
import { config } from '../config.js';
import { gmailClient, getMessage, listRecentInboxMessages } from '../gmail/client.js';
import { applyClassification } from '../gmail/labels.js';
import { normalizeGmailMessage } from '../gmail/normalize.js';
import { classifyEmail, groupKey, recommendedActionForCategory, scoreForCategory } from '../triage/engine.js';
import { classifyEmailWithLlm } from '../triage/llm.js';

const categories = ['urgent', 'important', 'normal', 'low', 'newsletter', 'marketing', 'billing', 'suspicious'];

function requireTokens(store) {
  const tokens = store.getTokens();
  if (!tokens) {
    const error = new Error('Gmail is not connected. Visit /api/auth/google first.');
    error.status = 401;
    throw error;
  }
  return tokens;
}

async function processRecentMessages(store) {
  const gmail = gmailClient(requireTokens(store));
  const messageRefs = await listRecentInboxMessages(gmail, config.syncMaxMessages);
  const processed = [];
  const skipped = [];

  for (const ref of messageRefs) {
    if (store.getMessage(ref.id)) {
      skipped.push(ref.id);
      continue;
    }

    const raw = await getMessage(gmail, ref.id);
    const normalized = normalizeGmailMessage(raw);
    const ruleClassification = classifyEmail(normalized, {
      senderHistory: store.getSenderHistory(normalized.sender_email)
    });
    const classification = await classifyEmailWithLlm(normalized, ruleClassification);

    const persisted = await store.upsertMessage({
      ...normalized,
      ...classification,
      processed_at: new Date().toISOString()
    });

    const shouldArchive =
      config.archiveLowPriority &&
      ['archive'].includes(classification.recommended_action) &&
      !['suspicious'].includes(classification.category);

    await applyClassification(gmail, store, normalized.id, classification, {
      archive: shouldArchive
    });
    await store.recordSender(normalized.sender_email);
    processed.push(persisted);
  }

  const lastSyncedAt = await store.markSynced();
  return { processed, skipped, total: messageRefs.length, lastSyncedAt };
}

export function createGmailRouter(store) {
  const router = Router();

  router.get('/messages/:id', async (req, res) => {
    try {
      if (!store.getMessage(req.params.id)) {
        return res.status(404).json({ error: 'Message not found' });
      }
      const gmail = gmailClient(requireTokens(store));
      const raw = await getMessage(gmail, req.params.id);
      res.json(normalizeGmailMessage(raw));
    } catch (error) {
      res.status(error.status || 500).json({ error: error.message });
    }
  });

  router.delete('/messages/:id', async (req, res) => {
    try {
      if (!store.getMessage(req.params.id)) {
        return res.status(404).json({ error: 'Message not found' });
      }
      const gmail = gmailClient(requireTokens(store));
      await gmail.users.messages.trash({ userId: 'me', id: req.params.id });
      await store.deleteMessage(req.params.id);
      res.json({ deleted: true });
    } catch (error) {
      res.status(error.status || 500).json({ error: error.message });
    }
  });

  router.patch('/messages/:id/category', async (req, res) => {
    try {
      const message = store.getMessage(req.params.id);
      if (!message) {
        return res.status(404).json({ error: 'Message not found' });
      }
      const { category } = req.body || {};
      if (!categories.includes(category)) {
        return res.status(400).json({ error: 'Valid category is required' });
      }
      const updated = await store.updateMessage(req.params.id, {
        category,
        group_key: groupKey(category),
        recommended_action: recommendedActionForCategory(category),
        priority_score: scoreForCategory(category, message.priority_score),
        reclassified_at: new Date().toISOString()
      });
      res.json(updated);
    } catch (error) {
      res.status(error.status || 500).json({ error: error.message });
    }
  });

  router.post('/sync', async (req, res, next) => {
    try {
      const result = await processRecentMessages(store);
      res.json(result);
    } catch (error) {
      res.status(error.status || 500).json({ error: error.message });
    }
  });

  router.post('/watch', async (_req, res, next) => {
    try {
      if (!config.google.watchTopic) {
        return res.status(400).json({ error: 'GMAIL_WATCH_TOPIC is not configured' });
      }
      const gmail = gmailClient(requireTokens(store));
      const response = await gmail.users.watch({
        userId: 'me',
        requestBody: {
          labelIds: ['INBOX'],
          topicName: config.google.watchTopic
        }
      });
      res.json(response.data);
    } catch (error) {
      next(error);
    }
  });

  router.post('/webhook', async (req, res, next) => {
    try {
      res.status(202).json({ accepted: true });
      setImmediate(() => {
        processRecentMessages(store).catch((error) => {
          console.error('Webhook sync failed:', error.message);
        });
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}
