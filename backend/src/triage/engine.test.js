import assert from 'node:assert/strict';
import { classifyEmail } from './engine.js';

const substackPost = classifyEmail({
  from: 'The AI Corner <theaicorner1@substack.com>',
  sender_email: 'theaicorner1@substack.com',
  subject: "OpenAI's $122B masterclass: 10 takeaways from Sarah Friar",
  snippet: 'Compute scarcity, the pricing ceiling, and the memory moat.',
  body: 'View this post on the web at https://www.the-ai-corner.com/p/openai-sarah-friar'
});

assert.equal(substackPost.category, 'newsletter');
assert.equal(substackPost.group_key, 'newsletters');

const substackNotes = classifyEmail({
  from: 'Substack <no-reply@substack.com>',
  sender_email: 'no-reply@substack.com',
  subject: 'a16z posted new notes',
  snippet: 'a16z, Ruben Dominguez, and Guillermo Flor posted new notes',
  body: ''
});

assert.equal(substackNotes.category, 'newsletter');
assert.equal(substackNotes.group_key, 'newsletters');
