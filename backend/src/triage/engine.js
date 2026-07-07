import rules from './rules.json' with { type: 'json' };

function clamp(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export const categoryScoreBounds = {
  urgent: { min: 80 },
  important: { min: 60 },
  newsletter: { max: 35 },
  marketing: { max: 35 },
  billing: { max: 55 },
  low: { max: 30 },
  suspicious: { min: 75 }
};

export function scoreForCategory(category, score) {
  const bounds = categoryScoreBounds[category] || {};
  return clamp(Math.max(bounds.min ?? 0, Math.min(bounds.max ?? 100, score)));
}

function includesAny(text, keywords) {
  return keywords.filter((keyword) => text.includes(keyword.toLowerCase()));
}

function domainFromEmail(email = '') {
  return email.split('@')[1]?.toLowerCase() || '';
}

function scoreKeywordMatches(matches, weight, max) {
  return Math.min(max, matches.length * weight);
}

function explainMatches(prefix, matches) {
  return matches.map((match) => `${prefix}: ${match}`);
}

export function classifyEmail(email, context = {}) {
  const text = `${email.from} ${email.subject} ${email.snippet} ${email.body || ''}`.toLowerCase();
  const senderDomain = domainFromEmail(email.sender_email);
  const senderSeen = Boolean(context.senderHistory);

  const urgentMatches = includesAny(text, rules.urgentKeywords);
  const importantMatches = includesAny(text, rules.importantKeywords);
  const newsletterMatches = includesAny(text, rules.newsletterKeywords);
  const notificationMatches = includesAny(text, rules.notificationKeywords);
  const marketingMatches = includesAny(text, rules.marketingKeywords);
  const billingMatches = includesAny(text, rules.billingKeywords);
  const suspiciousMatches = includesAny(text, rules.suspiciousKeywords);

  const suspiciousTld = rules.suspiciousTlds.find((tld) => senderDomain.endsWith(tld));
  const trustedDomain = rules.trustedDomains.some((domain) => senderDomain === domain || senderDomain.endsWith(`.${domain}`));
  const displayNameMentionsTrustedBrand =
    /google|microsoft|apple|amazon|stripe|github/.test(email.from.toLowerCase()) && !trustedDomain;

  const novelty_score = senderSeen ? 5 : 35;
  let urgency_score = 10 + scoreKeywordMatches(urgentMatches, 18, 70);
  let importance_score = 20 + scoreKeywordMatches(importantMatches, 12, 60);
  let risk_score = scoreKeywordMatches(suspiciousMatches, 18, 72);

  const explanation = [];
  explanation.push(...explainMatches('Urgency signal', urgentMatches));
  explanation.push(...explainMatches('Importance signal', importantMatches));
  explanation.push(...explainMatches('Risk signal', suspiciousMatches));

  if (!senderSeen) explanation.push('First-time sender increases novelty');
  if (newsletterMatches.length) explanation.push('Newsletter pattern detected');
  if (notificationMatches.length) explanation.push('Automated notification pattern detected');
  if (marketingMatches.length) explanation.push('Marketing language detected');
  if (billingMatches.length) explanation.push('Billing pattern detected');
  if (suspiciousTld) {
    risk_score += 25;
    explanation.push(`Sender domain uses suspicious TLD: ${suspiciousTld}`);
  }
  if (displayNameMentionsTrustedBrand) {
    risk_score += 35;
    explanation.push('Sender name references a trusted brand but domain does not match');
  }

  if (newsletterMatches.length || marketingMatches.length || billingMatches.length) {
    urgency_score -= 10;
    importance_score -= 15;
  }
  if (notificationMatches.length) importance_score -= 8;

  risk_score = clamp(risk_score);
  urgency_score = clamp(urgency_score);
  importance_score = clamp(importance_score);

  let priority_score = clamp(
    urgency_score * 0.36 +
      importance_score * 0.34 +
      novelty_score * 0.12 +
      risk_score * 0.18
  );

  let category = 'normal';
  let recommended_action = 'inbox';

  if (risk_score >= 65) {
    category = 'suspicious';
    recommended_action = 'quarantine';
  } else if (priority_score >= 72 || urgency_score >= 72 || (billingMatches.length && urgentMatches.length)) {
    category = 'urgent';
    recommended_action = 'highlight';
  } else if (priority_score >= 55 || importance_score >= 55) {
    category = 'important';
    recommended_action = 'highlight';
  } else if (newsletterMatches.length) {
    category = 'newsletter';
    recommended_action = 'archive';
  } else if (marketingMatches.length) {
    category = 'marketing';
    recommended_action = 'archive';
  } else if (billingMatches.length) {
    category = 'billing';
    recommended_action = 'archive';
  } else if (notificationMatches.length || priority_score < 28) {
    category = 'low';
    recommended_action = 'archive';
  }

  if (!explanation.length) explanation.push('No strong urgency, risk, or newsletter signals detected');

  return {
    category,
    priority_score: scoreForCategory(category, priority_score),
    risk_score,
    importance_score,
    urgency_score,
    novelty_score,
    explanation,
    recommended_action,
    group_key: groupKey(category)
  };
}

export function recommendedActionForCategory(category) {
  if (category === 'suspicious') return 'quarantine';
  if (['urgent', 'important'].includes(category)) return 'highlight';
  if (category === 'normal') return 'inbox';
  return 'archive';
}

export function groupKey(category) {
  if (category === 'newsletter') return 'newsletters';
  if (category === 'low') return 'notifications';
  return category;
}
