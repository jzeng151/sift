import { Inbox, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api } from './api.js';
import { EmailCard } from './components/EmailCard.jsx';
import { Section } from './components/Section.jsx';

function EmptyState({ text }) {
  return <div className="emptyState">{text}</div>;
}

export default function App() {
  const [auth, setAuth] = useState({ connected: false });
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');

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

  const summary = dashboard?.summary || {};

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
          <Section title="Today Queue" count={dashboard?.todayQueue?.length || 0} tone="primary">
            {dashboard?.todayQueue?.length ? (
              <div className="emailList">
                {dashboard.todayQueue.map((email) => (
                  <EmailCard key={email.id} email={email} onFeedback={onFeedback} />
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
            {dashboard?.suspiciousReview?.length ? (
              <div className="emailList">
                {dashboard.suspiciousReview.map((email) => (
                  <EmailCard key={email.id} email={email} onFeedback={onFeedback} compact />
                ))}
              </div>
            ) : (
              <EmptyState text="No risky messages flagged." />
            )}
          </Section>

          <Section title="Grouped Noise" count={dashboard?.groupedNoise?.length || 0} tone="quiet">
            {dashboard?.groupedNoise?.length ? (
              <div className="noiseGroups">
                {dashboard.groupedNoise.map((group) => (
                  <details className="noiseGroup" key={group.key}>
                    <summary>
                      <span>{group.key}</span>
                      <strong>{group.count}</strong>
                    </summary>
                    <div className="emailList compact">
                      {group.items.map((email) => (
                        <EmailCard key={email.id} email={email} onFeedback={onFeedback} compact />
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
    </div>
  );
}

