import { useEffect, useState } from 'react';
import { useStore } from './store.jsx';
import Overview from './pages/Overview.jsx';
import Pipeline from './pages/Pipeline.jsx';
import Members from './pages/Members.jsx';
import Settings from './pages/Settings.jsx';

const PAGES = [
  { id: 'overview', label: 'Overview', icon: '◎', Component: Overview },
  { id: 'pipeline', label: 'Pipeline', icon: '▤', Component: Pipeline },
  { id: 'members', label: 'Members', icon: '☺', Component: Members },
  { id: 'settings', label: 'Settings', icon: '⚙', Component: Settings },
];

const currentPage = () => {
  const id = window.location.hash.replace('#/', '');
  return PAGES.some((p) => p.id === id) ? id : 'overview';
};

export default function App() {
  const { data } = useStore();
  const [page, setPage] = useState(currentPage);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onHash = () => {
      setPage(currentPage());
      setMenuOpen(false);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Brand colours from Settings drive the whole theme.
  const { brand } = data.settings;
  const themeVars = {
    '--navy': brand.navy,
    '--coral': brand.coral,
    '--peach': brand.peach,
    '--charcoal': brand.charcoal,
  };

  const { Component } = PAGES.find((p) => p.id === page);

  return (
    <div className="app" style={themeVars}>
      <aside className={`sidebar ${menuOpen ? 'open' : ''}`}>
        <div className="brand">
          <div className="logo">{data.settings.studioName || 'Dashboard'}</div>
          {data.settings.tagline && <div className="tagline">{data.settings.tagline}</div>}
        </div>
        <button className="menu-toggle" onClick={() => setMenuOpen((o) => !o)} aria-label="Menu">☰</button>
        <nav>
          {PAGES.map((p) => (
            <a key={p.id} href={`#/${p.id}`} className={`nav-item ${p.id === page ? 'active' : ''}`}>
              <span className="nav-icon" aria-hidden>{p.icon}</span>
              {p.label}
            </a>
          ))}
        </nav>
      </aside>
      <main className="main">
        <Component />
      </main>
    </div>
  );
}
