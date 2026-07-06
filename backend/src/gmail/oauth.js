import { google } from 'googleapis';
import { config, requireGoogleConfig } from '../config.js';

export const gmailScopes = [
  'https://www.googleapis.com/auth/gmail.modify',
  'https://www.googleapis.com/auth/gmail.readonly'
];

export function createOAuthClient() {
  requireGoogleConfig();
  return new google.auth.OAuth2(
    config.google.clientId,
    config.google.clientSecret,
    config.google.redirectUri
  );
}

export function getAuthUrl() {
  const client = createOAuthClient();
  return client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: gmailScopes
  });
}

export async function exchangeCodeForTokens(code) {
  const client = createOAuthClient();
  const { tokens } = await client.getToken(code);
  return tokens;
}

export function authClientFromTokens(tokens) {
  const client = createOAuthClient();
  client.setCredentials(tokens);
  return client;
}

