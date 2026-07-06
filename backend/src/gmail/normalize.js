function header(headers, name) {
  return headers.find((item) => item.name.toLowerCase() === name.toLowerCase())?.value || '';
}

function decodeBase64Url(data = '') {
  const normalized = data.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(normalized, 'base64').toString('utf8');
}

function collectTextParts(payload, parts = []) {
  if (!payload) return parts;
  if (payload.mimeType === 'text/plain' && payload.body?.data) {
    parts.push(decodeBase64Url(payload.body.data));
  }
  for (const part of payload.parts || []) collectTextParts(part, parts);
  return parts;
}

export function extractSenderEmail(from = '') {
  const match = from.match(/<([^>]+)>/) || from.match(/([^\s<>]+@[^\s<>]+)/);
  return match ? match[1].toLowerCase() : '';
}

export function normalizeGmailMessage(message) {
  const headers = message.payload?.headers || [];
  const body = collectTextParts(message.payload).join('\n').slice(0, 12000);
  const internalDate = Number(message.internalDate || Date.now());

  return {
    id: message.id,
    thread_id: message.threadId,
    from: header(headers, 'From'),
    sender_email: extractSenderEmail(header(headers, 'From')),
    subject: header(headers, 'Subject') || '(no subject)',
    timestamp: new Date(internalDate).toISOString(),
    snippet: message.snippet || '',
    body
  };
}

