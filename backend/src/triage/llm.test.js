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
  confidence: 0.92,
  reason: 'A document was shared with the recipient.'
});

assert.equal(sharedDoc.category, 'low');
assert.equal(sharedDoc.group_key, 'notifications');
assert.equal(sharedDoc.recommended_action, 'archive');
assert.equal(sharedDoc.llm_category, 'low');

const suspicious = applyLlmDecision(
  { ...base, category: 'suspicious', risk_score: 80, recommended_action: 'quarantine' },
  { category: 'normal', confidence: 0.7, reason: 'Looks routine.' }
);

assert.equal(suspicious.category, 'suspicious');
assert.equal(suspicious.recommended_action, 'quarantine');
