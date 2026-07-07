import 'dotenv/config';

const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5174';

export const config = {
  port: Number(process.env.PORT || 4000),
  host: process.env.HOST || '127.0.0.1',
  frontendUrl,
  frontendOrigins: [...new Set([frontendUrl, 'http://localhost:5174', 'http://127.0.0.1:5174'])],
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    redirectUri:
      process.env.GOOGLE_REDIRECT_URI ||
      'http://localhost:4000/api/auth/google/callback',
    watchTopic: process.env.GMAIL_WATCH_TOPIC
  },
  openai: {
    apiKey: process.env.OPENAI_API_KEY,
    model: process.env.OPENAI_CLASSIFIER_MODEL || 'gpt-5.5',
    classify: process.env.OPENAI_CLASSIFY !== 'false' && Boolean(process.env.OPENAI_API_KEY)
  },
  syncMaxMessages: Number(process.env.SYNC_MAX_MESSAGES || 25),
  archiveLowPriority: process.env.ARCHIVE_LOW_PRIORITY === 'true',
  storePath: process.env.STORE_PATH || './data/store.json'
};

export function requireGoogleConfig() {
  const missing = [];
  if (!config.google.clientId) missing.push('GOOGLE_CLIENT_ID');
  if (!config.google.clientSecret) missing.push('GOOGLE_CLIENT_SECRET');
  if (missing.length) {
    throw new Error(`Missing Google OAuth env vars: ${missing.join(', ')}`);
  }
}
