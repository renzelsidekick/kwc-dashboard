import { useEffect, useState } from 'react';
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

const PAGES = [
  { id: 'overview', label: 'Overview', icon: '◎', Component: Overview, allowed: (p) => p.overview === 'view' },
  { id: 'pipeline', label: 'Pipeline', icon: '▤', Component: Pipeline, allowed: (p) => p.pipeline !== 'none' },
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

  const pages = PAGES.filter((p) => (p.admin ? isAdmin : p.allowed(perms)));
  const page = pages.find((p) => p.id === hash) || pages[0];

  useEffect(() => {
    document.title = data.settings.studioName || 'Dashboard';
  }, [data.settings.studioName]);

  // Brand colours from Settings drive the whole theme.
  const { brand } = data.settings;
  const themeVars = { '--navy': brand.navy, '--coral': brand.coral, '--peach': brand.peach, '--charcoal': brand.charcoal };
  const { Component } = page;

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
            </a>
          ))}
          <div className="sidebar-user">
            <div className="small">{user.name || user.username}</div>
            <div className="tagline">{isAdmin ? 'Admin' : 'Staff'}</div>
            <button className="btn btn-small btn-sidebar" onClick={logout}>Sign out</button>
          </div>
        </nav>
      </aside>
      <main className="main">
        <Component />
      </main>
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
