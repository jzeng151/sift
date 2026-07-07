import { Router } from 'express';
import { scoreForCategory } from '../triage/engine.js';

function isToday(timestamp) {
  const date = new Date(timestamp);
  const now = new Date();
  return date.toDateString() === now.toDateString();
}

export function isTodayQueueMessage(message) {
  return isToday(message.timestamp) && ['urgent', 'important', 'normal'].includes(message.category);
}

function groupNoise(messages) {
  const groups = new Map();
  for (const message of messages) {
    const key = message.group_key || message.category;
    const group = groups.get(key) || { key, count: 0, items: [] };
    group.count += 1;
    group.items.push(message);
    groups.set(key, group);
  }
  return Array.from(groups.values())
    .map((group) => ({
      ...group,
      items: group.items.sort((a, b) => {
        return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      })
    }))
    .sort((a, b) => {
      if (a.key === 'important') return -1;
      if (b.key === 'important') return 1;
      return 0;
    });
}

export function createDashboardRouter(store) {
  const router = Router();

  router.get('/', (_req, res) => {
    const messages = store
      .getMessages()
      .map((message) => ({
        ...message,
        priority_score: scoreForCategory(message.category, message.priority_score)
      }))
      .sort((a, b) => {
        return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      });

    const suspiciousReview = messages
      .filter((message) => message.category === 'suspicious')
      .sort((a, b) => b.risk_score - a.risk_score);

    const todayQueue = messages
      .filter(isTodayQueueMessage)
      .sort((a, b) => b.priority_score - a.priority_score);

    const noiseMessages = messages.filter((message) =>
      !isTodayQueueMessage(message) &&
      ['important', 'newsletter', 'low', 'marketing', 'billing'].includes(message.category)
    );

    res.json({
      lastSyncedAt: store.getLastSyncedAt(),
      summary: {
        total: messages.length,
        todayQueue: todayQueue.length,
        groupedNoise: noiseMessages.length,
        suspiciousReview: suspiciousReview.length
      },
      todayQueue,
      groupedNoise: groupNoise(noiseMessages),
      suspiciousReview
    });
  });

  return router;
}
