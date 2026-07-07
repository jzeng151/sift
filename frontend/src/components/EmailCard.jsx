import { AlertTriangle, ChevronDown, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { FeedbackButtons } from './FeedbackButtons.jsx';

const categoryLabels = {
  urgent: 'Urgent',
  important: 'Important',
  normal: 'Normal',
  low: 'Notification',
  newsletter: 'Newsletter',
  marketing: 'Marketing',
  billing: 'Billing',
  suspicious: 'Suspicious'
};

export function EmailCard({ email, onFeedback, compact = false }) {
  const [open, setOpen] = useState(false);
  const date = email.timestamp ? new Date(email.timestamp) : null;

  return (
    <article className={`emailCard ${email.category}`}>
      <div className="emailTopline">
        <div className="senderBlock">
          <span className="sender">{email.from || email.sender_email || 'Unknown sender'}</span>
          <span className="timestamp">{date ? date.toLocaleString() : ''}</span>
        </div>
        <div className="scoreCluster">
          {email.category === 'suspicious' && <AlertTriangle size={16} aria-hidden="true" />}
          <span className="score">{email.priority_score}</span>
        </div>
      </div>

      <h3>{email.subject}</h3>

      {!compact && <p className="snippet">{email.snippet}</p>}

      <div className="emailMeta">
        <span className="pill">{categoryLabels[email.category] || email.category}</span>
        <span>Risk {email.risk_score}</span>
        <span>Urgency {email.urgency_score}</span>
      </div>

      <div className="emailActions">
        <button className="explainButton" type="button" onClick={() => setOpen((value) => !value)}>
          {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          Why
        </button>
        <FeedbackButtons messageId={email.id} onFeedback={onFeedback} />
      </div>

      {open && (
        <ul className="explanations">
          {(email.explanation || []).map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      )}
    </article>
  );
}
