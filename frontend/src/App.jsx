import { Bell, CalendarClock, Check, ChevronDown, Columns3, Filter, List, Megaphone, Menu, Moon, Newspaper, ReceiptText, RefreshCw, Rows3, Settings, ShieldAlert, Star, Sun } from 'lucide-react';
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

const sectionDetails = {
  today: { description: 'Fresh messages worth handling today', Icon: CalendarClock },
  review: { description: 'Possible phishing or spam', Icon: ShieldAlert },
  important: { description: 'Personal & worth your attention', Icon: Star },
  notifications: { description: 'Automated updates & receipts', Icon: Bell },
  newsletters: { description: 'Subscriptions to read later', Icon: Newspaper },
  marketing: { description: 'Promotions & offers', Icon: Megaphone },
  billing: { description: 'Receipts, invoices, and statements', Icon: ReceiptText }
};

const groupOrder = ['important', 'notifications', 'newsletters', 'marketing', 'billing'];

const layoutOptions = [
  { key: 'stacked', label: 'Stacked list', Icon: Rows3 },
  { key: 'columns', label: 'Columns', Icon: Columns3 },
  { key: 'accordion', label: 'Accordion', Icon: Menu }
];

const densityOptions = [
  { key: 'card', label: 'Comfortable cards', Icon: Rows3 },
  { key: 'list', label: 'Compact list', Icon: List }
];

const sortOptions = [
  { key: 'score-desc', label: 'Urgency - high to low', sortBy: 'score', sortDir: 'desc' },
  { key: 'score-asc', label: 'Urgency - low to high', sortBy: 'score', sortDir: 'asc' },
  { key: 'time-desc', label: 'Newest first', sortBy: 'time', sortDir: 'desc' },
  { key: 'time-asc', label: 'Oldest first', sortBy: 'time', sortDir: 'asc' }
];

function lastSyncLabel(timestamp, syncing) {
  if (syncing) return 'now...';
  if (!timestamp) return 'never';
  const seconds = Math.floor((Date.now() - new Date(timestamp).getTime()) / 1000);
  if (seconds < 12) return 'just now';
  if (seconds < 60) return 'moments ago';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return new Date(timestamp).toLocaleDateString();
}

export default function App() {
  const [auth, setAuth] = useState({ connected: false });
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');
  const [sortBy, setSortBy] = useState('time');
  const [sortDir, setSortDir] = useState('desc');
  const [theme, setTheme] = useState('dark');
  const [layout, setLayout] = useState('stacked');
  const [density, setDensity] = useState('card');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [collapsed, setCollapsed] = useState({});
  const [viewer, setViewer] = useState({ open: false, loading: false, email: null });
  const [, setClock] = useState(Date.now());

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

  useEffect(() => {
    const timer = setInterval(() => setClock(Date.now()), 30000);
    return () => clearInterval(timer);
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

  async function onMove(messageId, category) {
    try {
      await api.moveMessage(messageId, category);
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
  const synced = lastSyncLabel(dashboard?.lastSyncedAt, syncing);
  const todayQueue = sortEmails(dashboard?.todayQueue || [], sortBy, sortDir);
  const suspiciousReview = sortEmails(dashboard?.suspiciousReview || [], sortBy, sortDir);
  const groupedNoise = (dashboard?.groupedNoise || []).map((group) => ({
    ...group,
    items: sortEmails(group.items, sortBy, sortDir)
  })).sort((a, b) => groupOrder.indexOf(a.key) - groupOrder.indexOf(b.key));
  const sortKey = `${sortBy}-${sortDir}`;
  const sortLabel = sortOptions.find((option) => option.key === sortKey)?.label || 'Newest first';
  const layoutLabel = layoutOptions.find((option) => option.key === layout)?.label || 'Stacked list';
  const densityLabel = density === 'card' ? 'Comfortable' : 'Compact';
  const compactCards = density === 'list';
  const collapsible = layout === 'accordion';
  const sectionToggle = (key) =>
    collapsible ? () => setCollapsed((value) => ({ ...value, [key]: !value[key] })) : undefined;

  return (
    <div className={`appShell layout-${layout}`} data-theme={theme}>
      <header className="topBar">
        <div className="brand">
          <div className="brandMark">
            <Filter size={19} />
          </div>
          <div>
            <h1>Sift</h1>
            <p>Decision layer for Gmail attention triage</p>
          </div>
        </div>
        <div className="topActions">
          <span className="syncStatus">Synced {synced}</span>
          <button className="iconButton" type="button" disabled={!auth.connected || syncing} title="Sync inbox" aria-label="Sync inbox" onClick={sync}>
            <RefreshCw size={17} className={syncing ? 'spin' : ''} />
          </button>
          <button className="iconButton" type="button" title="Toggle theme" aria-label="Toggle theme" onClick={() => setTheme((value) => (value === 'dark' ? 'light' : 'dark'))}>
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <div className="settingsWrap">
            <button className={settingsOpen ? 'iconButton active' : 'iconButton'} type="button" title="Layout & settings" aria-label="Layout and settings" aria-expanded={settingsOpen} onClick={() => setSettingsOpen((value) => !value)}>
              <Settings size={17} />
            </button>
            {settingsOpen && (
              <div className="settingsPanel">
                <div className="settingsLabel">Layout</div>
                <div className="settingsGroup">
                  {layoutOptions.map(({ key, label, Icon }) => (
                    <button className={layout === key ? 'settingsOption active' : 'settingsOption'} type="button" key={key} onClick={() => setLayout(key)}>
                      <span><Icon size={17} />{label}</span>
                      {layout === key && <Check size={15} />}
                    </button>
                  ))}
                </div>
                <div className="settingsLabel">Density</div>
                <div className="settingsGroup">
                  {densityOptions.map(({ key, label, Icon }) => (
                    <button className={density === key ? 'settingsOption active' : 'settingsOption'} type="button" key={key} onClick={() => setDensity(key)}>
                      <span><Icon size={17} />{label}</span>
                      {density === key && <Check size={15} />}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          {!auth.connected && (
            <a className="button secondary" href={api.googleAuthUrl}>
              Connect Gmail
            </a>
          )}
        </div>
      </header>

      {error && <div className="notice error">{error}</div>}
      {loading && <div className="notice">Loading dashboard...</div>}

      {!loading && (
        <>
          <div className="dashboardIntro">
            <div>
              <h2>Triaged inbox</h2>
              <p>
                {summary.total || 0} messages · <strong>{(summary.todayQueue || 0) + (summary.suspiciousReview || 0)} need attention</strong>
              </p>
            </div>
            <div className="dashboardControls">
              <span className="layoutStatus">{layoutLabel} · {densityLabel}</span>
              <div className="sortWrap">
                <button className={sortOpen ? 'sortButton active' : 'sortButton'} type="button" aria-expanded={sortOpen} onClick={() => setSortOpen((value) => !value)}>
                  <span>{sortLabel}</span>
                  <ChevronDown size={13} />
                </button>
                {sortOpen && (
                  <div className="sortPanel">
                    <div className="settingsLabel">Sort by</div>
                    <div className="settingsGroup">
                      {sortOptions.map((option) => (
                        <button
                          className={sortKey === option.key ? 'settingsOption active' : 'settingsOption'}
                          type="button"
                          key={option.key}
                          onClick={() => {
                            setSortBy(option.sortBy);
                            setSortDir(option.sortDir);
                            setSortOpen(false);
                          }}
                        >
                          <span>{option.label}</span>
                          {sortKey === option.key && <Check size={15} />}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
          <main className="dashboardGrid">
          <Section title="Today's Queue" count={todayQueue.length} tone="primary" collapsed={Boolean(collapsed.today)} onToggle={sectionToggle('today')} {...sectionDetails.today}>
            {todayQueue.length ? (
              <div className="emailList">
                {todayQueue.map((email) => (
                  <EmailCard key={email.id} email={email} onFeedback={onFeedback} onDelete={onDelete} onMove={onMove} onOpen={onOpen} compact={compactCards} />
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
            collapsed={Boolean(collapsed.review)}
            onToggle={sectionToggle('review')}
            {...sectionDetails.review}
          >
            {suspiciousReview.length ? (
              <div className="emailList">
                {suspiciousReview.map((email) => (
                  <EmailCard key={email.id} email={email} onFeedback={onFeedback} onDelete={onDelete} onMove={onMove} onOpen={onOpen} compact={compactCards} />
                ))}
              </div>
            ) : (
              <EmptyState text="No risky messages flagged." />
            )}
          </Section>

          {groupedNoise.map((group) => (
            <Section
              key={group.key}
              title={groupLabels[group.key] || group.key}
              count={group.count}
              tone={group.key}
              collapsed={Boolean(collapsed[group.key])}
              onToggle={sectionToggle(group.key)}
              {...sectionDetails[group.key]}
            >
              <div className="emailList">
                {group.items.map((email) => (
                  <EmailCard key={email.id} email={email} onFeedback={onFeedback} onDelete={onDelete} onMove={onMove} onOpen={onOpen} compact={compactCards} />
                ))}
              </div>
            </Section>
          ))}
          </main>
        </>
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
