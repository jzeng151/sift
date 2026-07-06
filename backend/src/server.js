import cors from 'cors';
import express from 'express';
import morgan from 'morgan';
import { config } from './config.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { createDashboardRouter } from './routes/dashboard.routes.js';
import { createFeedbackRouter } from './routes/feedback.routes.js';
import { createGmailRouter } from './routes/gmail.routes.js';
import { FileStore } from './store/fileStore.js';

const app = express();
const store = new FileStore(config.storePath);
await store.init();

app.use(
  cors({
    origin: (origin, callback) => {
      callback(null, !origin || config.frontendOrigins.includes(origin));
    },
    credentials: true
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'Inbox Signal API' });
});

app.use('/api/auth', createAuthRouter(store));
app.use('/api/gmail', createGmailRouter(store));
app.use('/api/dashboard', createDashboardRouter(store));
app.use('/api/feedback', createFeedbackRouter(store));

app.use((err, _req, res, _next) => {
  console.error(err.message);
  res.status(500).json({ error: err.message });
});

app.listen(config.port, config.host, () => {
  console.log(`Inbox Signal API listening on http://${config.host}:${config.port}`);
});
