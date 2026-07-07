import { AlertTriangle, Check, ChevronDown, ChevronRight, ExternalLink, Flag, FolderInput, MailOpen, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { FeedbackButtons } from './FeedbackButtons.jsx';

const categoryOptions = [
  ['urgent', 'Urgent'],
  ['suspicious', 'Suspicious'],
  ['important', 'Important'],
  ['low', 'Notification'],
  ['newsletter', 'Newsletter'],
  ['marketing', 'Marketing'],
  ['billing', 'Billing'],
  ['normal', 'Normal']
];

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

export function EmailCard({ email, onFeedback, onDelete, onMove, onOpen, compact = false }) {
  const [open, setOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [moving, setMoving] = useState(false);
  const date = email.timestamp ? new Date(email.timestamp) : null;
  const gmailUrl = `https://mail.google.com/mail/u/0/#all/${email.thread_id || email.id}`;

  async function deleteEmail() {
    if (!window.confirm('Move this email to Gmail trash?')) return;
    setDeleting(true);
    try {
      await onDelete(email.id);
    } finally {
      setDeleting(false);
    }
  }

  async function moveEmail(category) {
    setMoving(true);
    try {
      await onMove(email.id, category);
      setMoveOpen(false);
    } finally {
      setMoving(false);
    }
  }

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
        <div className="cardActionGroup">
          <button className="explainButton" type="button" onClick={() => setOpen((value) => !value)}>
            {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            Why
          </button>
          <button className="actionButton" type="button" onClick={() => onOpen(email.id)}>
            <MailOpen size={16} />
            Open
          </button>
          {['urgent', 'important'].includes(email.category) && (
            <button className="actionButton" type="button" onClick={() => moveEmail('normal')}>
              <Check size={16} />
              Done
            </button>
          )}
          <div className="moveWrap">
            <button className="actionButton" type="button" disabled={moving} onClick={() => setMoveOpen((value) => !value)}>
              <FolderInput size={16} />
              Move
            </button>
            {moveOpen && (
              <div className="movePanel">
                <div className="settingsLabel">Move to</div>
                {categoryOptions
                  .filter(([category]) => category !== email.category)
                  .map(([category, label]) => (
                    <button className="moveOption" type="button" key={category} onClick={() => moveEmail(category)}>
                      <span className={`categoryDot ${category}`} />
                      {label}
                    </button>
                  ))}
              </div>
            )}
          </div>
          <a className="iconButton" href={gmailUrl} target="_blank" rel="noreferrer" aria-label="Open in Gmail" title="Open in Gmail">
            <ExternalLink size={16} />
          </a>
          <button className="iconButton danger" type="button" disabled={deleting} aria-label="Delete email" title="Delete email" onClick={deleteEmail}>
            <Trash2 size={16} />
          </button>
        </div>
        <div className="cardRightActions">
          <FeedbackButtons messageId={email.id} onFeedback={onFeedback} />
          <button className="actionButton danger" type="button" disabled={moving || email.category === 'suspicious'} onClick={() => moveEmail('suspicious')}>
            <Flag size={16} />
            Report
          </button>
        </div>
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
