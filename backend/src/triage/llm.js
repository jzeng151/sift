import { config } from '../config.js';
import { categoryScoreBounds, groupKey, recommendedActionForCategory, scoreForCategory } from './engine.js';

const categories = ['urgent', 'important', 'normal', 'newsletter', 'notification', 'marketing', 'billing', 'suspicious'];

const responseFormat = {
  type: 'json_schema',
  name: 'email_classification',
  strict: true,
  schema: {
    type: 'object',
    additionalProperties: false,
    properties: {
      category: { type: 'string', enum: categories },
      priority_score: { type: 'integer', minimum: 0, maximum: 100 },
      risk_score: { type: 'integer', minimum: 0, maximum: 100 },
      urgency_score: { type: 'integer', minimum: 0, maximum: 100 },
      confidence: { type: 'number', minimum: 0, maximum: 1 },
      reason: { type: 'string', maxLength: 220 }
    },
    required: ['category', 'priority_score', 'risk_score', 'urgency_score', 'confidence', 'reason']
  }
};

function emailPayload(email, baseClassification) {
  return {
    from: email.from,
    sender_email: email.sender_email,
    subject: email.subject,
    snippet: email.snippet,
    body_preview: (email.body || email.body_preview || '').slice(0, 4000),
    rule_category: baseClassification.category,
    score_bounds: categoryScoreBounds,
    rule_explanation: baseClassification.explanation
  };
}

function normalizeCategory(category) {
  return category === 'notification' ? 'low' : category;
}

function scoreOrFallback(score, fallback) {
  return Number.isFinite(score) ? Math.max(0, Math.min(100, Math.round(score))) : fallback;
}

function explanationFromLlm(decision, fallback) {
  return decision.reason?.trim() ? [decision.reason.trim()] : fallback;
}

function extractOutputText(data) {
  if (data.output_text) return data.output_text;
  for (const item of data.output || []) {
    for (const content of item.content || []) {
      if (content.type === 'output_text' && content.text) return content.text;
      if (content.text) return content.text;
    }
  }
  return '';
}

export function applyLlmDecision(baseClassification, decision) {
  if (!decision || !categories.includes(decision.category)) return baseClassification;
  if (baseClassification.category === 'suspicious' && baseClassification.risk_score >= 65) {
    return {
      ...baseClassification,
      llm_category: normalizeCategory(decision.category),
      llm_confidence: decision.confidence,
      llm_reason: decision.reason,
      explanation: baseClassification.explanation
    };
  }

  const category = normalizeCategory(decision.category);
  const priority_score = scoreForCategory(category, decision.priority_score ?? baseClassification.priority_score);
  const risk_score = scoreOrFallback(decision.risk_score, baseClassification.risk_score);
  const urgency_score = scoreOrFallback(decision.urgency_score, baseClassification.urgency_score);
  return {
    ...baseClassification,
    category,
    priority_score,
    risk_score,
    urgency_score,
    recommended_action: recommendedActionForCategory(category),
    group_key: groupKey(category),
    llm_category: category,
    llm_priority_score: priority_score,
    llm_risk_score: risk_score,
    llm_urgency_score: urgency_score,
    llm_confidence: decision.confidence,
    llm_reason: decision.reason,
    explanation: explanationFromLlm(decision, baseClassification.explanation)
  };
}

export async function classifyEmailWithLlm(email, baseClassification) {
  if (!config.openai.classify) return baseClassification;

  try {
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.openai.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: config.openai.model,
        reasoning: { effort: 'none' },
        text: { format: responseFormat, verbosity: 'low' },
        input: [
          {
            role: 'system',
            content:
              'Classify one email for an inbox triage app. Pick the category that best describes the sender intent, not just keywords. Newsletter is recurring editorial/digest content. Notification is automated account, workflow, document sharing, scheduling, or status mail. Marketing is promotional, sales, product activation, or re-engagement mail. Billing is receipts, invoices, statements, charges, subscription, or payment confirmations. Urgent and important require human attention. Suspicious is likely phishing or unsafe. Return JSON only. Set priority_score within the supplied score_bounds for the chosen category. Set risk_score and urgency_score from 0 to 100. Write reason as the user-facing explanation for why this email belongs in the chosen category.'
          },
          {
            role: 'user',
            content: JSON.stringify(emailPayload(email, baseClassification))
          }
        ]
      })
    });

    if (!response.ok) throw new Error(`OpenAI classification failed: ${response.status}`);

    const data = await response.json();
    return applyLlmDecision(baseClassification, JSON.parse(extractOutputText(data)));
  } catch (error) {
    console.warn(error.message);
    return {
      ...baseClassification,
      llm_error: error.message,
      explanation: [...baseClassification.explanation, 'LLM classification unavailable; used rules']
    };
  }
}
