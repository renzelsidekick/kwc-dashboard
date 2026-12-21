import { useEffect, useRef, useState } from 'react';
import { useStore } from './store.jsx';
import Overview from './pages/Overview.jsx';
import Pipeline from './pages/Pipeline.jsx';
import Members from './pages/Members.jsx';
import Team from './pages/Team.jsx';
import Settings from './pages/Settings.jsx';
import Account from './pages/Account.jsx';
import SignIn from './pages/SignIn.jsx';
import Connect from './pages/Connect.jsx';
import Activity from './pages/Activity.jsx';
import RedFlags from './pages/RedFlags.jsx';
import Calls from './pages/Calls.jsx';
import BottomScroller from './components/BottomScroller.jsx';
import { callsDue, dueReminders } from './reminders.js';
import { localDate } from './utils.js';

const PAGES = [
  { id: 'overview', label: 'Overview', icon: '◎', Component: Overview, allowed: (p) => p.overview === 'view' },
  { id: 'pipeline', label: 'Pipeline', icon: '▤', Component: Pipeline, allowed: (p) => p.pipeline !== 'none' },
  { id: 'calls', label: 'Calls', icon: '☏', Component: Calls, allowed: (p) => p.pipeline !== 'none' },
  { id: 'members', label: 'Members', icon: '☺', Component: Members, allowed: (p) => p.members !== 'none' },
  { id: 'redflags', label: 'Red flags', icon: '⚐', Component: RedFlags, allowed: (p) => !!p.redflags && p.redflags !== 'none' },
  { id: 'team', label: 'Team', icon: '⚑', Component: Team, admin: true },
  { id: 'activity', label: 'Activity', icon: '☰', Component: Activity, admin: true },
  { id: 'settings', label: 'Settings', icon: '⚙', Component: Settings, admin: true },
  { id: 'account', label: 'My account', icon: '●', Component: Account, allowed: () => true },
];

// #/redflags/clients opens the Red flags page on its Clients tab
const hashPage = () => window.location.hash.replace(/^#\/?/, '').split('/')[0];

function Toast() {
  const { toast } = useStore();
  if (!toast) return null;
  return (
    <div className={`toast ${toast.kind === 'error' ? 'toast-error' : ''}`} role="status" aria-live="polite">
      {toast.text}
    </div>
  );
}

function Shell() {
  const { data, user, perms, isAdmin, logout } = useStore();
  const [hash, setHash] = useState(hashPage);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onHash = () => setHash(hashPage());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Follow-up reminders: a count on Pipeline, and one phone/computer notification a day while the dashboard is open.
  const seesPipeline = perms.pipeline && perms.pipeline !== 'none';
  const due = seesPipeline ? dueReminders(data.leads, data.settings) : [];
  // calls due today or overdue: your own if your login is linked to a staff name, otherwise everyone's
  const myCalls = seesPipeline ? callsDue(data.leads, user.staffId || '') : [];
  const dueKey = [...due.map((d) => d.lead.id), ...myCalls.map((l) => `call-${l.id}`)].join(',');
  useEffect(() => {
    if (!dueKey || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const storeKey = 'kwc-dashboard-notified';
    let seen = {};
    try {
      seen = JSON.parse(localStorage.getItem(storeKey) || '{}');
    } catch {
      /* start fresh */
    }
    const today = localDate();
    const already = new Set(seen.date === today ? seen.ids : []);
    const items = [
      ...myCalls.map((l) => ({ id: `call-${l.id}`, text: `Call ${l.name}${l.callNote ? `: ${l.callNote}` : ''}` })),
      ...due.map((d) => ({ id: d.lead.id, text: `${d.lead.name}: ${d.r.text}` })),
    ];
    const fresh = items.filter((d) => !already.has(d.id));
    if (!fresh.length) return;
    try {
      const n = new Notification(`${fresh.length} reminder${fresh.length === 1 ? '' : 's'} for today`, {
        body: fresh.slice(0, 4).map((d) => d.text).join('\n') + (fresh.length > 4 ? `\n…and ${fresh.length - 4} more` : ''),
        tag: 'kwc-follow-ups',
      });
      n.onclick = () => {
        window.focus();
        window.location.hash = fresh[0].id.startsWith('call-') ? '#/calls' : '#/pipeline';
        n.close();
      };
      localStorage.setItem(storeKey, JSON.stringify({ date: today, ids: [...already, ...fresh.map((d) => d.id)] }));
    } catch {
      /* some phones only allow notifications from an installed app */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dueKey]);

  const pages = PAGES.filter((p) => (p.admin ? isAdmin : p.allowed(perms)));
  const page = pages.find((p) => p.id === hash) || pages[0];

  useEffect(() => {
    document.title = data.settings.studioName || 'Dashboard';
  }, [data.settings.studioName]);

  // Brand colours from Settings drive the whole theme.
  const { brand } = data.settings;
  const themeVars = { '--navy': brand.navy, '--coral': brand.coral, '--peach': brand.peach, '--charcoal': brand.charcoal };
  const { Component } = page;
  const mainRef = useRef(null);

  return (
    <div className="app" style={themeVars}>
      <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="logo">{data.settings.studioName || 'Dashboard'}</div>
          {data.settings.tagline && <div className="tagline">{data.settings.tagline}</div>}
        </div>
        <button className="menu-toggle" onClick={() => setMenuOpen((o) => !o)} aria-label="Menu" aria-expanded={menuOpen}>
          {menuOpen ? '×' : '☰'}
        </button>
        <nav>
          {pages.map((p) => (
            <a
              key={p.id}
              href={`#/${p.id}`}
              className={`nav-item ${p.id === page.id ? 'active' : ''}`}
              aria-current={p.id === page.id ? 'page' : undefined}
              onClick={() => setMenuOpen(false)}
            >
              <span className="nav-icon" aria-hidden>{p.icon}</span>
              {p.label}
              {p.id === 'calls' && myCalls.length > 0 && <span className="nav-badge" aria-label={`${myCalls.length} calls due`}>{myCalls.length}</span>}
              {p.id === 'pipeline' && due.length > 0 && <span className="nav-badge" aria-label={`${due.length} follow-ups due`}>{due.length}</span>}
            </a>
          ))}
          <div className="sidebar-user">
            <div className="small">{user.name || user.username}</div>
            <div className="tagline">{isAdmin ? 'Admin' : 'Staff'}</div>
            <button className="btn btn-small btn-sidebar" onClick={logout}>Sign out</button>
          </div>
        </nav>
      </aside>
      <main className="main" ref={mainRef}>
        <Component />
      </main>
      <BottomScroller rootRef={mainRef} watch={page.id} />
    </div>
  );
}

export default function App() {
  const { status, retry } = useStore();
  let content;
  if (status === 'loading') content = <div className="center-screen"><div className="spinner" aria-label="Loading" /></div>;
  else if (status === 'error')
    content = (
      <div className="center-screen">
        <div className="card auth-card">
          <h1 className="title-italic">Can't load the dashboard</h1>
          <p className="muted">The Google Sheet didn't answer. Check your connection and try again.</p>
          <button className="btn btn-coral" onClick={retry}>Try again</button>
        </div>
      </div>
    );
  else if (status === 'connect') content = <Connect />;
  else if (status === 'setup' || status === 'login') content = <SignIn mode={status} />;
  else content = <Shell />;
  return (
    <>
      {content}
      <Toast />
    </>
  );
}
