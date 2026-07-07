const priorityLabels = {
  high: 'High',
  normal: 'Normal',
  low: 'Low'
};

const typeLabels = {
  urgent: 'Urgent',
  important: 'Needs Attention',
  normal: 'Normal',
  low: 'Notification',
  newsletter: 'Newsletter',
  marketing: 'Marketing',
  billing: 'Billing',
  suspicious: 'Suspicious'
};

const legacyLabels = [
  'High Priority',
  'Low Priority',
  'Priority/High',
  'Priority/Normal',
  'Priority/Low',
  'Type/Urgent',
  'Type/Important',
  'Important',
  'Type/Normal',
  'Type/Notification',
  'Type/Newsletter',
  'Type/Marketing',
  'Type/Billing',
  'Type/Suspicious'
];
const currentLabels = [...new Set([...Object.values(priorityLabels), ...Object.values(typeLabels)])];
const managedLabels = [...currentLabels, ...legacyLabels];

function priorityLabelForCategory(category) {
  if (['urgent', 'important', 'suspicious'].includes(category)) return priorityLabels.high;
  if (category === 'normal') return priorityLabels.normal;
  return priorityLabels.low;
}

export function labelsForClassification(classification) {
  return [...new Set([
    priorityLabelForCategory(classification.category),
    typeLabels[classification.category] || typeLabels.normal
  ])];
}

export async function ensureLabels(gmail) {
  const existing = await gmail.users.labels.list({ userId: 'me' });
  const byName = new Map((existing.data.labels || []).map((label) => [label.name, label.id]));

  for (const name of currentLabels) {
    if (!byName.has(name)) {
      const created = await gmail.users.labels.create({
        userId: 'me',
        requestBody: {
          name,
          labelListVisibility: 'labelShow',
          messageListVisibility: 'show'
        }
      });
      byName.set(name, created.data.id);
    }
  }

  return byName;
}

export async function applyClassification(gmail, store, messageId, classification, options = {}) {
  const labelNames = labelsForClassification(classification);
  const existingState = store.getLabelState(messageId);
  const archived = Boolean(options.archive);
  if (
    JSON.stringify(existingState?.applied_labels) === JSON.stringify(labelNames) &&
    existingState?.archived === archived
  ) {
    return existingState;
  }

  const labels = await ensureLabels(gmail);
  const addLabelIds = labelNames.map((name) => labels.get(name)).filter(Boolean);
  const addLabelIdSet = new Set(addLabelIds);
  const removeLabelIds = managedLabels
    .map((name) => labels.get(name))
    .filter((id) => id && !addLabelIdSet.has(id));
  if (options.archive) removeLabelIds.push('INBOX');

  await gmail.users.messages.modify({
    userId: 'me',
    id: messageId,
    requestBody: { addLabelIds, removeLabelIds }
  });

  const nextState = { applied_label: null, applied_labels: labelNames, archived };
  await store.saveLabelState(messageId, nextState);
  return nextState;
}
