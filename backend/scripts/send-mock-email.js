import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { google } from 'googleapis';
import { config } from '../src/config.js';
import { authClientFromTokens } from '../src/gmail/oauth.js';

function usage() {
  console.log(`Usage:
  npm run send:mock-email --workspace backend -- --from "Duolingo Accounts <accounts@duo1ingo-security.invalid>" --subject "Action required for your account" --body-file ./message.txt

Options:
  --from       Sender header. Required.
  --to         Recipient header. Defaults to "Account Holder <user@local.invalid>".
  --subject    Subject header. Required.
  --body       Plain-text body.
  --body-file  Path to a plain-text body file.
`);
}

function args() {
  const values = {};
  for (let i = 2; i < process.argv.length; i += 1) {
    const key = process.argv[i];
    if (key === '--help' || key === '-h') return { help: true };
    if (!key.startsWith('--')) throw new Error(`Unexpected argument: ${key}`);
    values[key.slice(2)] = process.argv[++i];
  }
  return values;
}

async function bodyFor(options) {
  if (options.bodyFile) return readFile(resolve(options.bodyFile), 'utf8');
  if (options['body-file']) return readFile(resolve(options['body-file']), 'utf8');
  return options.body || '';
}

const options = args();
if (options.help) {
  usage();
  process.exit(0);
}

if (!options.from || !options.subject) {
  usage();
  throw new Error('--from and --subject are required');
}

const body = await bodyFor(options);
if (!body.trim()) throw new Error('--body or --body-file is required');

const store = JSON.parse(await readFile(config.storePath, 'utf8'));
if (!store.tokens) throw new Error('Gmail is not connected. Visit /api/auth/google first.');

const raw = [
  `From: ${options.from}`,
  `To: ${options.to || 'Account Holder <user@local.invalid>'}`,
  `Subject: ${options.subject}`,
  `Date: ${new Date().toUTCString()}`,
  `Message-ID: <manual-${Date.now()}@inbox-signal.local>`,
  'Content-Type: text/plain; charset=UTF-8',
  '',
  body.trim()
].join('\r\n');

const gmail = google.gmail({ version: 'v1', auth: authClientFromTokens(store.tokens) });
const response = await gmail.users.messages.insert({
  userId: 'me',
  requestBody: {
    raw: Buffer.from(raw).toString('base64url'),
    labelIds: ['INBOX', 'UNREAD']
  }
});

console.log(JSON.stringify({ inserted: response.data.id, threadId: response.data.threadId }, null, 2));
