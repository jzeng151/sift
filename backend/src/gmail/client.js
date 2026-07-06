import { google } from 'googleapis';
import { authClientFromTokens } from './oauth.js';

export function gmailClient(tokens) {
  return google.gmail({ version: 'v1', auth: authClientFromTokens(tokens) });
}

export async function listRecentInboxMessages(gmail, maxResults) {
  const response = await gmail.users.messages.list({
    userId: 'me',
    labelIds: ['INBOX'],
    maxResults,
    q: 'newer_than:14d'
  });
  return response.data.messages || [];
}

export async function getMessage(gmail, id) {
  const response = await gmail.users.messages.get({
    userId: 'me',
    id,
    format: 'full'
  });
  return response.data;
}

