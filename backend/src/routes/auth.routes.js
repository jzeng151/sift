import { Router } from 'express';
import { config } from '../config.js';
import { exchangeCodeForTokens, getAuthUrl } from '../gmail/oauth.js';

export function createAuthRouter(store) {
  const router = Router();

  router.get('/google', (_req, res, next) => {
    try {
      res.redirect(getAuthUrl());
    } catch (error) {
      next(error);
    }
  });

  router.get('/google/callback', async (req, res, next) => {
    try {
      const { code } = req.query;
      if (!code) return res.status(400).json({ error: 'Missing OAuth code' });
      const tokens = await exchangeCodeForTokens(code);
      await store.saveTokens(tokens);
      res.redirect(`${config.frontendUrl}?connected=1`);
    } catch (error) {
      next(error);
    }
  });

  router.get('/status', (req, res) => {
    res.json({ connected: Boolean(store.getTokens()) });
  });

  return router;
}

