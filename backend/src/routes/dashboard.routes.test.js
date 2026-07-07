import assert from 'node:assert/strict';
import { isTodayQueueMessage } from './dashboard.routes.js';

const today = new Date().toISOString();
const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

assert.equal(isTodayQueueMessage({ timestamp: today, category: 'important' }), true);
assert.equal(isTodayQueueMessage({ timestamp: today, category: 'urgent' }), true);
assert.equal(isTodayQueueMessage({ timestamp: today, category: 'normal' }), true);
assert.equal(isTodayQueueMessage({ timestamp: today, category: 'newsletter' }), false);
assert.equal(isTodayQueueMessage({ timestamp: yesterday, category: 'important' }), false);
