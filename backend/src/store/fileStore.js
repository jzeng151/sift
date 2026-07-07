import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';

const emptyState = {
  tokens: null,
  lastSyncedAt: null,
  messages: {},
  senderHistory: {},
  labelState: {},
  feedback: []
};

export class FileStore {
  constructor(path) {
    this.path = resolve(path);
    this.state = structuredClone(emptyState);
  }

  async init() {
    await mkdir(dirname(this.path), { recursive: true });
    try {
      this.state = JSON.parse(await readFile(this.path, 'utf8'));
    } catch {
      await this.flush();
    }
  }

  async flush() {
    await writeFile(this.path, JSON.stringify(this.state, null, 2));
  }

  getTokens() {
    return this.state.tokens;
  }

  async saveTokens(tokens) {
    this.state.tokens = { ...tokens, updated_at: new Date().toISOString() };
    await this.flush();
  }

  getMessages() {
    return Object.values(this.state.messages);
  }

  getLastSyncedAt() {
    return this.state.lastSyncedAt || null;
  }

  async markSynced() {
    this.state.lastSyncedAt = new Date().toISOString();
    await this.flush();
    return this.state.lastSyncedAt;
  }

  getMessage(id) {
    return this.state.messages[id];
  }

  async deleteMessage(id) {
    delete this.state.messages[id];
    delete this.state.labelState[id];
    await this.flush();
  }

  async upsertMessage(message) {
    const persisted = {
      ...message,
      body: undefined,
      body_preview: message.body ? message.body.slice(0, 500) : message.body_preview || ''
    };
    this.state.messages[message.id] = persisted;
    await this.flush();
    return persisted;
  }

  async updateMessage(id, patch) {
    if (!this.state.messages[id]) return null;
    this.state.messages[id] = {
      ...this.state.messages[id],
      ...patch,
      updated_at: new Date().toISOString()
    };
    await this.flush();
    return this.state.messages[id];
  }

  getSenderHistory(senderEmail) {
    if (!senderEmail) return null;
    return this.state.senderHistory[senderEmail.toLowerCase()] || null;
  }

  async recordSender(senderEmail) {
    if (!senderEmail) return;
    const key = senderEmail.toLowerCase();
    const now = new Date().toISOString();
    const existing = this.state.senderHistory[key];
    this.state.senderHistory[key] = existing
      ? { ...existing, last_seen_at: now, message_count: existing.message_count + 1 }
      : { sender_email: key, first_seen_at: now, last_seen_at: now, message_count: 1 };
    await this.flush();
  }

  getLabelState(messageId) {
    return this.state.labelState[messageId] || null;
  }

  async saveLabelState(messageId, labelState) {
    this.state.labelState[messageId] = {
      ...this.state.labelState[messageId],
      ...labelState,
      updated_at: new Date().toISOString()
    };
    await this.flush();
  }

  async saveFeedback({ messageId, vote, note }) {
    const feedback = {
      id: randomUUID(),
      message_id: messageId,
      vote,
      note: note || '',
      created_at: new Date().toISOString()
    };
    this.state.feedback.push(feedback);
    await this.flush();
    return feedback;
  }
}
