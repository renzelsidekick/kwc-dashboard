import { useCallback, useEffect, useState } from 'react';
import { call, useStore } from '../store.jsx';
import PageHeader from '../components/PageHeader.jsx';

const when = (ms) =>
  new Date(ms).toLocaleString('en-AU', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

// Admin only: who signed in and who changed what.
export default function Activity() {
  const { notify } = useStore();
  const [entries, setEntries] = useState(null);
  const [person, setPerson] = useState('');
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      setEntries((await call('activity', { limit: 500 })).entries);
    } catch (err) {
      notify(err.message, 'error');
      setEntries((e) => e || []);
    } finally {
      setBusy(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const people = [...new Set((entries || []).map((e) => e.username).filter(Boolean))].sort();
  const q = query.trim().toLowerCase();
  const rows = (entries || []).filter(
    (e) => (!person || e.username === person) && (!q || `${e.action} ${e.details}`.toLowerCase().includes(q))
  );

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="Activity"
        subtitle="Sign-ins and changes, newest first. Also saved in the Log tab of the Google Sheet."
        actions={<button className="btn btn-light" onClick={load} disabled={busy}>{busy ? 'Loading…' : 'Refresh'}</button>}
      />
      <div className="toolbar card">
        <input className="search" type="search" aria-label="Search activity" placeholder="Search what happened" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select value={person} onChange={(e) => setPerson(e.target.value)} aria-label="Filter by person">
          <option value="">Everyone</option>
          {people.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      <section className="card">
        {!entries ? (
          <p className="muted">Loading…</p>
        ) : rows.length === 0 ? (
          <p className="muted">Nothing here yet.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>When</th><th>Who</th><th>What</th><th>Details</th></tr>
              </thead>
              <tbody>
                {rows.map((e, i) => (
                  <tr key={`${e.time}-${i}`}>
                    <td className="nowrap">{when(e.time)}</td>
                    <td className="strong">{e.username || '—'}</td>
                    <td>
                      <span className={`pill-tag ${e.action.startsWith('Failed') ? 'warn' : e.action.startsWith('Deleted') || e.action.startsWith('Removed') ? 'warn' : ''}`}>
                        {e.action}
                      </span>
                    </td>
                    <td className="small">{e.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
