import assert from 'node:assert/strict';
import { classifyEmail, recommendedActionForCategory } from './engine.js';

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

const discountOffer = classifyEmail({
  from: 'Acme Offers <deals@acme.test>',
  sender_email: 'deals@acme.test',
  subject: 'Limited offer: 20% discount',
  snippet: 'Download now before the sale ends',
  body: ''
});

assert.equal(discountOffer.category, 'marketing');
assert.equal(discountOffer.group_key, 'marketing');

const cohortPairings = classifyEmail({
  from: 'Afiya Augustine <afiya@pursuit.org>',
  sender_email: 'afiya@pursuit.org',
  subject: "Cycle 3: Your Pairings, Working Agreements + What's Ahead (Jul 5-15)",
  snippet: "Hi Builders, Cycle 3 is officially underway! Below you'll find your partner(s) for the next two weeks, your first action item, and a high-level look at what's ahead.",
  body: 'Teams were grouped by work styles and presentation strengths. Upcoming workshops include a webinar.'
}, { senderHistory: true });

assert.equal(cohortPairings.category, 'low');
assert.equal(cohortPairings.group_key, 'notifications');

const duoReminder = classifyEmail({
  from: 'Duolingo <hello@duolingo.com>',
  sender_email: 'hello@duolingo.com',
  subject: "Duo's not getting any younger...",
  snippet: "It's been 18 days since your last lesson...",
  body: ''
}, { senderHistory: true });

assert.equal(duoReminder.category, 'marketing');

const canvaPrompt = classifyEmail({
  from: 'Canva <marketing@engage.canva.com>',
  sender_email: 'marketing@engage.canva.com',
  subject: 'Hey, we have a question for you',
  snippet: 'It only takes seconds to personalize your experience',
  body: ''
}, { senderHistory: true });

assert.equal(canvaPrompt.category, 'marketing');

const cardReceipt = classifyEmail({
  from: 'Stripe <receipts@stripe.com>',
  sender_email: 'receipts@stripe.com',
  subject: 'Your receipt from Acme',
  snippet: 'Your card was charged for your subscription.',
  body: ''
});

assert.equal(cardReceipt.category, 'billing');
assert.equal(cardReceipt.group_key, 'billing');

const overdueInvoice = classifyEmail({
  from: 'Accounting <billing@vendor.test>',
  sender_email: 'billing@vendor.test',
  subject: 'Overdue invoice',
  snippet: 'Payment due today',
  body: ''
});

assert.equal(overdueInvoice.category, 'urgent');
assert.equal(recommendedActionForCategory('marketing'), 'archive');
