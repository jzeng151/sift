import { Inbox, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from './api.js';
import { EmailCard } from './components/EmailCard.jsx';
import { Section } from './components/Section.jsx';

function EmptyState({ text }) {
  return <div className="emptyState">{text}</div>;
}

function sortEmails(emails, sortBy, sortDir) {
  const direction = sortDir === 'asc' ? 1 : -1;
  return [...emails].sort((a, b) => {
    const left = sortBy === 'score' ? a.priority_score : new Date(a.timestamp).getTime();
    const right = sortBy === 'score' ? b.priority_score : new Date(b.timestamp).getTime();
    return (left - right) * direction;
  });
}

const groupLabels = {
  important: 'Important',
  newsletters: 'Newsletters',
  notifications: 'Notifications',
  marketing: 'Marketing',
  billing: 'Billing'
};

export default function App() {
  const [auth, setAuth] = useState({ connected: false });
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');
  const [sortBy, setSortBy] = useState('time');
  const [sortDir, setSortDir] = useState('desc');
  const [viewer, setViewer] = useState({ open: false, loading: false, email: null });

  async function load() {
    setError('');
    const [authStatus, dashboardData] = await Promise.all([api.authStatus(), api.dashboard()]);
    setAuth(authStatus);
    setDashboard(dashboardData);
  }

  useEffect(() => {
    load()
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function sync() {
    setSyncing(true);
    setError('');
    try {
      await api.sync();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSyncing(false);
    }
  }

  async function onFeedback(messageId, vote) {
    try {
      await api.feedback(messageId, vote);
    } catch (err) {
      setError(err.message);
    }
  }

  async function onDelete(messageId) {
    try {
      await api.deleteMessage(messageId);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function onOpen(messageId) {
    setViewer({ open: true, loading: true, email: null });
    setError('');
    try {
      const email = await api.message(messageId);
      setViewer({ open: true, loading: false, email });
    } catch (err) {
      setViewer({ open: false, loading: false, email: null });
      setError(err.message);
    }
  }

  const summary = dashboard?.summary || {};
  const todayQueue = sortEmails(dashboard?.todayQueue || [], sortBy, sortDir);
  const suspiciousReview = sortEmails(dashboard?.suspiciousReview || [], sortBy, sortDir);
  const groupedNoise = (dashboard?.groupedNoise || []).map((group) => ({
    ...group,
    items: sortEmails(group.items, sortBy, sortDir)
  }));

  return (
    <div className="appShell">
      <header className="topBar">
        <div className="brand">
          <Inbox size={24} />
          <div>
            <h1>Inbox Signal</h1>
            <p>Decision layer for Gmail attention triage</p>
          </div>
        </div>
        <div className="topActions">
          <div className="summary">
            <span>{summary.todayQueue || 0} today</span>
            <span>{summary.groupedNoise || 0} noise</span>
            <span>{summary.suspiciousReview || 0} review</span>
          </div>
          <label className="sortControl">
            <span>Sort</span>
            <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
              <option value="time">Chronological</option>
              <option value="score">Score</option>
            </select>
          </label>
          <label className="sortControl">
            <span>Order</span>
            <select value={sortDir} onChange={(event) => setSortDir(event.target.value)}>
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>
          </label>
          {!auth.connected && (
            <a className="button secondary" href={api.googleAuthUrl}>
              Connect Gmail
            </a>
          )}
          <button className="button" type="button" disabled={!auth.connected || syncing} onClick={sync}>
            <RefreshCw size={16} className={syncing ? 'spin' : ''} />
            {syncing ? 'Syncing' : 'Sync'}
          </button>
        </div>
      </header>

      {error && <div className="notice error">{error}</div>}
      {loading && <div className="notice">Loading dashboard...</div>}

      {!loading && (
        <main className="dashboardGrid">
          <Section title="Today Queue" count={todayQueue.length} tone="primary">
            {todayQueue.length ? (
              <div className="emailList">
                {todayQueue.map((email) => (
                  <EmailCard key={email.id} email={email} onFeedback={onFeedback} onDelete={onDelete} onOpen={onOpen} />
                ))}
              </div>
            ) : (
              <EmptyState text="No high-signal messages for today." />
            )}
          </Section>

          <Section
            title="Suspicious / Review"
            count={dashboard?.suspiciousReview?.length || 0}
            tone="danger"
          >
            {suspiciousReview.length ? (
              <div className="emailList">
                {suspiciousReview.map((email) => (
                  <EmailCard key={email.id} email={email} onFeedback={onFeedback} onDelete={onDelete} onOpen={onOpen} compact />
                ))}
              </div>
            ) : (
              <EmptyState text="No risky messages flagged." />
            )}
          </Section>

          <Section title="Grouped Noise" count={dashboard?.groupedNoise?.length || 0} tone="quiet">
            {groupedNoise.length ? (
              <div className="noiseGroups">
                {groupedNoise.map((group) => (
                  <details className="noiseGroup" key={group.key} open>
                    <summary>
                      <span>{groupLabels[group.key] || group.key}</span>
                      <strong>{group.count}</strong>
                    </summary>
                    <div className="emailList compact">
                      {group.items.map((email) => (
                        <EmailCard key={email.id} email={email} onFeedback={onFeedback} onDelete={onDelete} onOpen={onOpen} compact />
                      ))}
                    </div>
                  </details>
                ))}
              </div>
            ) : (
              <EmptyState text="No grouped low-priority mail yet." />
            )}
          </Section>
        </main>
      )}

      {viewer.open && (
        <div className="modalBackdrop" role="presentation" onClick={() => setViewer({ open: false, loading: false, email: null })}>
          <section className="emailModal" role="dialog" aria-modal="true" aria-label="Email message" onClick={(event) => event.stopPropagation()}>
            {viewer.loading ? (
              <div className="notice">Loading email...</div>
            ) : (
              <>
                <header className="modalHeader">
                  <div>
                    <h2>{viewer.email.subject}</h2>
                    <p>{viewer.email.from}</p>
                    <p>{new Date(viewer.email.timestamp).toLocaleString()}</p>
                  </div>
                  <button className="button secondary" type="button" onClick={() => setViewer({ open: false, loading: false, email: null })}>
                    Close
                  </button>
                </header>
                <pre className="emailBody">{viewer.email.body || viewer.email.snippet || 'No plain-text body available.'}</pre>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
