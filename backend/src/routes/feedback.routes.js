import { Router } from 'express';

export function createFeedbackRouter(store) {
  const router = Router();

  router.post('/', async (req, res) => {
    const { messageId, vote, note } = req.body || {};
    if (!messageId || !['up', 'down'].includes(vote)) {
      return res.status(400).json({ error: 'messageId and vote up/down are required' });
    }
    if (!store.getMessage(messageId)) {
      return res.status(404).json({ error: 'Message not found' });
    }
    const feedback = await store.saveFeedback({ messageId, vote, note });
    res.status(201).json(feedback);
  });

  return router;
}

