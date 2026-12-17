import { useState } from 'react';
import { ConfirmDialog } from '../components/Modal.jsx';
import { MAX_WEEKS, fmt, isDay } from './logic.js';

// One-off move of the red flag weeks, clients and follow-ups saved by KWC Hub.
// The Hub link and passcode are only used in this browser to read the Hub's Google Sheet.

const splitList = (v) => String(v || '').split(/\s*;\s*/).filter(Boolean);

async function hubList(url, pin, table) {
  let res;
  try {
    res = await fetch(url, { method: 'POST', body: JSON.stringify({ action: 'list', table, pin }) });
  } catch {
    throw new Error('Could not reach KWC Hub’s Google Sheet. Check the link.');
  }
  let body;
  try {
    body = await res.json();
  } catch {
    throw new Error('KWC Hub’s Google Sheet sent back something unexpected. Check the link ends in /exec.');
  }
  if (!body.ok) throw new Error(/pin/i.test(body.error || '') ? 'KWC Hub says that passcode is wrong.' : body.error || 'KWC Hub refused the request.');
  return body.data || [];
}

// Hub rows -> one payload per week for rfImportWeek.
export function mapHubData(weeks, clients, follows, outcomes) {
  const out = {};
  weeks.forEach((r) => {
    if (!isDay(r.weekStart)) return;
    let groups = {};
    try {
      groups = JSON.parse(r.groups || '{}');
    } catch {
      /* no groups */
    }
    out[r.weekStart] = { week: r.weekStart, file: r.file || 'From KWC Hub', total: Number(r.total) || 0, groups, clients: [], follow: {} };
  });
  clients.forEach((r) => {
    const w = out[r.weekStart];
    if (!w) return;
    w.clients.push({
      id: r.memberId || '', name: r.name || '', groups: splitList(r.groups), options: splitList(r.options), from: r.from, to: r.to,
      auto: r.auto === 'Yes', lastVisit: r.lastVisit, visits: Number(r.visits) || 0, cat: r.cat, vtype: r.vtype, lastOpt: r.lastOpt,
      expiry: r.expiry, phone: r.phone, email: r.email, notes: r.notes,
    });
  });
  const byName = new Map(outcomes.map((o) => [o.name.trim().toLowerCase(), o]));
  follows.forEach((r) => {
    const w = out[r.weekStart];
    if (!w || !r.client) return;
    const text = String(r.outcome || '').trim();
    const match = byName.get(text.toLowerCase());
    const removed = /^Removed /.test(r.done || '') ? r.done.slice(8) : '';
    w.follow[r.client] = {
      sms: r.sms || '', email: r.email || '', call: r.call || '', note: r.note || '', removed, at: r.updated || '',
      outcome: match ? match.id : text, outcomeName: match ? match.name : text,
    };
  });
  return Object.values(out)
    .filter((w) => w.clients.length)
    .sort((a, b) => b.week.localeCompare(a.week))
    .slice(0, MAX_WEEKS);
}

export default function HubTransfer({ rf, outcomes, notify }) {
  const [url, setUrl] = useState('');
  const [pin, setPin] = useState('');
  const [found, setFound] = useState(null);
  const [progress, setProgress] = useState('');
  const [error, setError] = useState('');

  const read = async (e) => {
    e.preventDefault();
    setError('');
    const link = url.trim();
    if (!/^https:\/\/script\.google(usercontent)?\.com\/.+\/exec$/.test(link)) return setError('Paste KWC Hub’s Google Sheet link. It starts with https://script.google.com and ends in /exec.');
    if (!pin) return setError('Enter the KWC Hub passcode.');
    setProgress('Reading KWC Hub…');
    try {
      const [w, c, f] = await Promise.all(['rfweeks', 'rfclients', 'rffollow'].map((t) => hubList(link, pin, t)));
      const weeks = mapHubData(w, c, f, outcomes);
      if (!weeks.length) throw new Error('KWC Hub has no red flag weeks saved in its Google Sheet.');
      setFound(weeks);
    } catch (err) {
      setError(err.message);
    } finally {
      setProgress('');
    }
  };

  const run = async () => {
    const weeks = found;
    setFound(null);
    let done = 0;
    try {
      // oldest first, so the newest weeks are the ones kept
      for (const w of [...weeks].reverse()) {
        setProgress(`Copying week ${done + 1} of ${weeks.length}: week of ${fmt(w.week)}…`);
        await rf.importQuietly(w);
        done++;
      }
      await rf.loadWeek('');
      setPin('');
      notify(`Moved ${weeks.length} weeks from KWC Hub.`);
    } catch (err) {
      setError(`Stopped after ${done} of ${weeks.length} weeks: ${err.message} You can run it again safely.`);
      rf.loadWeek('').catch(() => {});
    } finally {
      setProgress('');
    }
  };

  const existing = new Set(rf.weeks.map((w) => w.start));
  return (
    <section className="card">
      <div className="label">Move the report over from KWC Hub</div>
      <p className="muted small">
        Copies every red flag week, client and follow-up saved in KWC Hub into this dashboard. KWC Hub keeps its copy. Find the link in KWC Hub under
        Settings. The passcode is your KWC Hub PIN. Both are only used in this browser to read KWC Hub, and aren’t saved.
      </p>
      <form className="form-grid" onSubmit={read}>
        <div className="field">
          <label className="label" htmlFor="hub-url">KWC Hub Google Sheet link</label>
          <input id="hub-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://script.google.com/macros/s/…/exec" autoComplete="off" />
        </div>
        <div className="field">
          <label className="label" htmlFor="hub-pin">KWC Hub passcode</label>
          <input id="hub-pin" type="password" value={pin} onChange={(e) => setPin(e.target.value)} autoComplete="off" />
        </div>
        <div className="field full">
          <button className="btn btn-navy" type="submit" disabled={!!progress}>{progress || 'Find the weeks in KWC Hub'}</button>
        </div>
      </form>
      {error && <p className="error" role="alert">{error}</p>}
      {found && (
        <ConfirmDialog
          title="Copy these weeks?"
          confirmLabel={`Copy ${found.length} weeks`}
          confirmClass="btn-coral"
          message={`Found ${found.length} weeks in KWC Hub, from the week of ${fmt(found[found.length - 1].week)} to the week of ${fmt(found[0].week)}, with ${found.reduce((n, w) => n + w.clients.length, 0)} client rows and ${found.reduce((n, w) => n + Object.keys(w.follow).length, 0)} follow-ups.${found.some((w) => existing.has(w.week)) ? ' Weeks already in the dashboard are replaced with KWC Hub’s copy.' : ''}`}
          onConfirm={run}
          onCancel={() => setFound(null)}
        />
      )}
    </section>
  );
}
