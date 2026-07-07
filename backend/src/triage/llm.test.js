import assert from 'node:assert/strict';
import { applyLlmDecision } from './llm.js';

const base = {
  category: 'marketing',
  priority_score: 11,
  risk_score: 0,
  importance_score: 20,
  urgency_score: 10,
  novelty_score: 5,
  explanation: ['Marketing language detected'],
  recommended_action: 'archive',
  group_key: 'marketing'
};

const sharedDoc = applyLlmDecision(base, {
  category: 'notification',
  priority_score: 45,
  risk_score: 8,
  urgency_score: 22,
  confidence: 0.92,
  reason: 'A document was shared with the recipient.'
});

assert.equal(sharedDoc.category, 'low');
assert.equal(sharedDoc.priority_score, 30);
assert.equal(sharedDoc.group_key, 'notifications');
assert.equal(sharedDoc.recommended_action, 'archive');
assert.equal(sharedDoc.llm_category, 'low');
assert.equal(sharedDoc.risk_score, 8);
assert.equal(sharedDoc.urgency_score, 22);
assert.equal(sharedDoc.llm_risk_score, 8);
assert.equal(sharedDoc.llm_urgency_score, 22);
assert.deepEqual(sharedDoc.explanation, ['A document was shared with the recipient.']);

const important = applyLlmDecision(base, {
  category: 'important',
  priority_score: 6,
  confidence: 0.86,
  reason: 'Needs a human decision.'
});

assert.equal(important.category, 'important');
assert.equal(important.priority_score, 60);
assert.equal(important.risk_score, base.risk_score);
assert.equal(important.urgency_score, base.urgency_score);
assert.equal(important.llm_priority_score, 60);
assert.deepEqual(important.explanation, ['Needs a human decision.']);

const noReason = applyLlmDecision(base, {
  category: 'important',
  priority_score: 66,
  confidence: 0.86,
  reason: '  '
});

assert.deepEqual(noReason.explanation, base.explanation);

const suspicious = applyLlmDecision(
  { ...base, category: 'suspicious', risk_score: 80, recommended_action: 'quarantine' },
  { category: 'normal', priority_score: 20, confidence: 0.7, reason: 'Looks routine.' }
);

assert.equal(suspicious.category, 'suspicious');
assert.equal(suspicious.recommended_action, 'quarantine');
assert.deepEqual(suspicious.explanation, base.explanation);
