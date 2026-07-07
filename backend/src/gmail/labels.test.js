import assert from 'node:assert/strict';
import { applyClassification, labelsForClassification } from './labels.js';

const idFor = (name) => `id:${name}`;
const labels = [
  { name: 'High Priority', id: idFor('High Priority') },
  { name: 'Newsletter', id: idFor('Newsletter') }
];
let modifyRequest;

const gmail = {
  users: {
    labels: {
      list: async () => ({ data: { labels } }),
      create: async ({ requestBody }) => {
        const label = { name: requestBody.name, id: idFor(requestBody.name) };
        labels.push(label);
        return { data: label };
      }
    },
    messages: {
      modify: async (request) => {
        modifyRequest = request;
      }
    }
  }
};

const store = {
  state: { applied_label: 'High Priority', archived: false },
  getLabelState: () => store.state,
  saveLabelState: async (_messageId, nextState) => {
    store.state = { ...store.state, ...nextState };
  }
};

const classification = { category: 'newsletter' };

assert.deepEqual(labelsForClassification(classification), ['Low', 'Newsletter']);
assert.deepEqual(labelsForClassification({ category: 'normal' }), ['Normal']);
assert.deepEqual(labelsForClassification({ category: 'important' }), ['High', 'Needs Attention']);

await applyClassification(gmail, store, 'message-1', classification);

assert.deepEqual(modifyRequest.requestBody.addLabelIds, [
  idFor('Low'),
  idFor('Newsletter')
]);
assert(modifyRequest.requestBody.removeLabelIds.includes(idFor('High Priority')));
assert(!modifyRequest.requestBody.removeLabelIds.includes(idFor('Newsletter')));
assert(!modifyRequest.requestBody.removeLabelIds.includes(idFor('Low')));
assert.deepEqual(store.state.applied_labels, ['Low', 'Newsletter']);
