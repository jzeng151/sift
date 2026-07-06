const labelNames = {
  urgent: 'High Priority',
  important: 'High Priority',
  normal: 'Normal',
  low: 'Low Priority',
  newsletter: 'Newsletter',
  suspicious: 'Suspicious'
};

export function labelForCategory(category) {
  return labelNames[category] || 'Normal';
}

export async function ensureLabels(gmail) {
  const existing = await gmail.users.labels.list({ userId: 'me' });
  const byName = new Map((existing.data.labels || []).map((label) => [label.name, label.id]));

  for (const name of new Set(Object.values(labelNames))) {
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
  const labelName = labelForCategory(classification.category);
  const existingState = store.getLabelState(messageId);
  if (existingState?.applied_label === labelName && existingState?.archived === Boolean(options.archive)) {
    return existingState;
  }

  const labels = await ensureLabels(gmail);
  const addLabelIds = [labels.get(labelName)].filter(Boolean);
  const removeLabelIds = [];
  if (options.archive) removeLabelIds.push('INBOX');

  await gmail.users.messages.modify({
    userId: 'me',
    id: messageId,
    requestBody: { addLabelIds, removeLabelIds }
  });

  const nextState = { applied_label: labelName, archived: Boolean(options.archive) };
  await store.saveLabelState(messageId, nextState);
  return nextState;
}

