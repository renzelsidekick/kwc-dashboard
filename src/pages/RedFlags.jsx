import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../store.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Modal, { ConfirmDialog } from '../components/Modal.jsx';
import ClientDrawer, { ChannelChips, RepeatTag, StatusPill } from '../redflag/ClientDrawer.jsx';
import HubTransfer from '../redflag/HubTransfer.jsx';
import DeleteButton from '../components/DeleteButton.jsx';
import CameBackFields, { remindState } from '../redflag/CameBackFields.jsx';
import { localDate } from '../utils.js';
import { enrichWeek, useRedFlags, weekCounts } from '../redflag/useRedFlags.js';
import { downloadSheet, readReport } from '../redflag/excel.js';
import { copyText } from '../redflag/copy.js';
import { sendSms, useMessengerLink } from '../redflag/messenger.js';
import { CHANNELS, MAX_WEEKS, STATUS, addDays, contacted, displayName, fillTemplate, fmt, fmtNum, isDay, templateFits, templatesFor, weekLabel } from '../redflag/logic.js';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'clients', label: 'Clients' },
  { id: 'followups', label: 'Follow-ups' },
  { id: 'cameback', label: 'Came back' },
  { id: 'staff', label: 'Staff' },
  { id: 'history', label: 'History' },
];
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const blankFilters = () => ({ q: '', group: '', cls: '', status: '', fu: '' });
const membershipKeys = (c) => (c.groups.length ? c.groups : ['No membership group']);
const classKey = (c) => c.cat || 'No visits in 12 months';

function groupBy(list, keysOf, active = {}) {
  const map = new Map();
  list.forEach((c) => keysOf(c).forEach((k) => (map.has(k) ? map.get(k).push(c) : map.set(k, [c]))));
  return [...map.entries()]
    .map(([name, items]) => ({ name, items, active: active[name] || 0 }))
    .sort((a, b) => b.items.length - a.items.length || a.name.localeCompare(b.name));
}
const counts = (list) => list.reduce((o, c) => (o[c.status]++, o), { away: 0, back: 0, none: 0 });

const BUCKETS = [
  ['1–2 wks', (d) => d >= 7 && d < 14],
  ['2–4 wks', (d) => d >= 14 && d < 28],
  ['1–2 mths', (d) => d >= 28 && d < 60],
  ['2–3 mths', (d) => d >= 60 && d < 90],
  ['3+ mths', (d) => d >= 90],
];

const subTab = () => {
  const t = window.location.hash.replace(/^#\/?/, '').split('/')[1] || 'overview';
  return TABS.some((x) => x.id === t) ? t : 'overview';
};

function Bars({ groups, onPick, showPct }) {
  const max = Math.max(1, ...groups.map((g) => g.items.length));
  if (!groups.length) return <p className="muted">Nobody on the list.</p>;
  return (
    <div className="bars">
      {groups.map((g) => (
        <button type="button" className="bar-row rf-bar" key={g.name} onClick={() => onPick(g.name)} title={`${g.name}: ${plural(g.items.length, 'client')}`}>
          <span className="bar-label">{g.name}</span>
          <span className="bar-track"><span className="bar-fill" style={{ width: `${(g.items.length / max) * 100}%` }} /></span>
          <span className="bar-num">
            {g.items.length}
            {showPct && g.active ? <span className="muted small"> · {pct(g.items.length, g.active)}%</span> : null}
          </span>
        </button>
      ))}
    </div>
  );
}

export default function RedFlags() {
  const { data, user, perms, isAdmin, notify } = useStore();
  const rf = useRedFlags();
  const [tab, setTab] = useState(subTab);
  const [filters, setFilters] = useState(blankFilters);
  const [sort, setSort] = useState({ key: 'days', dir: -1 });
  const [fuTab, setFuTab] = useState('todo');
  const [openKey, setOpenKey] = useState(null);
  const [upload, setUpload] = useState(null); // parsed report waiting for a yes
  const [busy, setBusy] = useState('');
  const [deleting, setDeleting] = useState(null);
  const [removing, setRemoving] = useState(null); // one client, or a list of ticked clients
  const [picked, setPicked] = useState(() => new Set()); // ticked client keys
  const [copyBox, setCopyBox] = useState(null); // { text, client, channel }
  const [dragging, setDragging] = useState(false);
  const [smsBox, setSmsBox] = useState(null); // { client, text } waiting for Send
  const [sending, setSending] = useState(() => new Set()); // client keys with a text on its way
  const sendingRef = useRef(new Set());
  const canSend = useMessengerLink();
  const [emailBox, setEmailBox] = useState(null); // { client, subject, body } waiting for Send
  const [emailing, setEmailing] = useState(() => new Set()); // client keys with an email on its way
  const emailingRef = useRef(new Set());
  const fileRef = useRef(null);

  const level = perms.redflags;
  const canEdit = level === 'edit';
  const canFollow = canEdit || level === 'followup';
  const s = data.settings;
  const templates = s.rfTemplates || [];
  const outcomes = s.rfOutcomes || [];
  const goodOutcomes = new Set(outcomes.filter((o) => o.good).map((o) => o.id));
  const sender = s.rfSender || user.name || user.username;
  const canEmail = rf.canEmail && !!s.rfFrom; // the Google script can send, and an admin has chosen the sender
  const hideContacts = !perms.contactDetails;

  useEffect(() => {
    const onHash = () => setTab(subTab());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => setPicked(new Set()), [rf.week]);
  const go = (t, f) => {
    if (f) setFilters({ ...blankFilters(), ...f });
    window.location.hash = `#/redflags/${t}`;
  };

  const { status: rfStatus, week: rfWeek, weeks: rfWeeks, clients: rfClients, follow: rfFollow } = rf;
  const week = useMemo(
    () => (rfStatus === 'ready' ? enrichWeek({ week: rfWeek, weeks: rfWeeks, clients: rfClients, follow: rfFollow }) : null),
    [rfStatus, rfWeek, rfWeeks, rfClients, rfFollow]
  );
  const open = week && openKey ? week.all.find((c) => c.key === openKey) : null;

  // ----- Follow-ups -----
  const save = (c, patch, isRemove) => {
    rf.saveFollow(rf.week, c.key, patch);
    if (isRemove) {
      setOpenKey(null);
      notify(patch.removed ? `${displayName(c)} was taken off this week’s list.` : `${displayName(c)} is back on the list.`);
    }
  };
  // Bin button before a client's name: takes them off this week's list (after a check),
  // or puts a removed client back.
  const binFor = (c) =>
    canEdit && (
      <DeleteButton
        name={displayName(c)}
        label="Remove"
        restore={!!c.follow.removed}
        onClick={() => (c.follow.removed ? save(c, { removed: '' }, true) : setRemoving(c))}
      />
    );
  // ----- Ticks and "came back" -----
  const isPicked = (c) => picked.has(c.key);
  const flip = (c) => setPicked((cur) => { const n = new Set(cur); n.has(c.key) ? n.delete(c.key) : n.add(c.key); return n; });
  const clearPicked = () => setPicked(new Set());
  const tickFor = (c) =>
    canFollow && (
      <input
        type="checkbox"
        className="rf-tick"
        checked={isPicked(c)}
        onChange={() => flip(c)}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
        aria-label={`Tick ${displayName(c)}`}
      />
    );
  // Saves the same change for one client or many.
  const saveAll = (list, patch) => {
    if (list.length === 1) return rf.saveFollow(rf.week, list[0].key, patch);
    return rf.saveFollowMany(rf.week, list.map((c) => c.key), patch);
  };
  const markCameBack = (list) => {
    const todo = list.filter((c) => !c.follow.cameBack);
    if (!todo.length) return;
    saveAll(todo, { cameBack: localDate(), cameBackRemind: localDate(7) });
    setOpenKey(null);
    clearPicked();
    notify(todo.length === 1 ? `${displayName(todo[0])} moved to Came back, with a reminder in a week.` : `${todo.length} clients moved to Came back, with a reminder in a week.`);
  };
  const unCameBack = (list) => {
    const todo = list.filter((c) => c.follow.cameBack);
    if (!todo.length) return;
    saveAll(todo, { cameBack: '', cameBackRemind: '' });
    clearPicked();
    notify(todo.length === 1 ? `${displayName(todo[0])} is back on the red flag list.` : `${todo.length} clients are back on the red flag list.`);
  };
  const putBack = (list) => {
    saveAll(list, { removed: '' });
    clearPicked();
    notify(list.length === 1 ? `${displayName(list[0])} is back on the list.` : `${list.length} clients are back on the list.`);
  };
  const toStaff = (list, yes = true) => {
    const todo = list.filter((c) => c.staff !== yes);
    if (!todo.length) return;
    saveAll(todo, { staff: yes ? 'yes' : 'no' });
    setOpenKey(null);
    clearPicked();
    const who = todo.length === 1 ? displayName(todo[0]) : `${todo.length} clients`;
    notify(yes ? `${who} moved to Staff. They’ll stay off the list in later weeks too.` : `${who} back on the red flag list.`);
  };
  const staffFor = (c) =>
    canEdit && !c.staff && (
      <button
        type="button"
        className="del-btn staff-btn"
        title="Move to staff"
        aria-label={`Move to staff ${displayName(c)}`}
        onClick={(e) => { e.stopPropagation(); toStaff([c]); }}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" /></svg>
      </button>
    );
  const backFor = (c) =>
    canFollow && !c.follow.removed && !c.follow.cameBack && (
      <button
        type="button"
        className="del-btn came-back-btn"
        title="Came back"
        aria-label={`Came back ${displayName(c)}`}
        onClick={(e) => { e.stopPropagation(); markCameBack([c]); }}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" d="M5 12.5l4.5 4.5L19 7.5" /></svg>
      </button>
    );
  // "Select all" and what to do with the ticked clients, at the top of a list.
  const bulkBar = (list, mode = 'live') => {
    if (!canFollow || !list.length) return null;
    const ticked = list.filter(isPicked);
    const all = ticked.length === list.length;
    const setAll = () => setPicked((cur) => {
      const n = new Set(cur);
      list.forEach((c) => (all ? n.delete(c.key) : n.add(c.key)));
      return n;
    });
    return (
      <div className="rf-bulk">
        <label className="rf-bulk-all">
          <input
            type="checkbox"
            className="rf-tick"
            checked={all}
            ref={(el) => el && (el.indeterminate = ticked.length > 0 && !all)}
            onChange={setAll}
            aria-label="Select all"
          />
          <span>{ticked.length ? `${ticked.length} ticked` : 'Select all'}</span>
        </label>
        {ticked.length > 0 && (
          <div className="rf-row">
            {mode === 'live' && <button type="button" className="btn btn-small btn-good" onClick={() => markCameBack(ticked)}>✓ Came back</button>}
            {mode === 'cameback' && <button type="button" className="btn btn-small btn-outline" onClick={() => unCameBack(ticked)}>Move back to the list</button>}
            {mode === 'removed' && canEdit && <button type="button" className="btn btn-small btn-outline" onClick={() => putBack(ticked)}>Put back on the list</button>}
            {mode === 'staff' && canEdit && <button type="button" className="btn btn-small btn-outline" onClick={() => toStaff(ticked, false)}>Not staff, move back</button>}
            {mode !== 'staff' && canEdit && <button type="button" className="btn btn-small btn-staff" onClick={() => toStaff(ticked)}>Move to staff</button>}
            {mode !== 'removed' && mode !== 'staff' && canEdit && <button type="button" className="btn btn-small btn-danger-ghost" onClick={() => setRemoving(ticked)}>Remove from list</button>}
            <button type="button" className="link-btn small" onClick={clearPicked}>Clear ticks</button>
          </div>
        )}
      </div>
    );
  };

  const toggle = (c, ch) => {
    const on = !c.follow[ch];
    save(c, { [ch]: on ? new Date().toISOString() : '' });
    notify(on ? `${CHANNELS[ch].label} for ${displayName(c)}` : `${CHANNELS[ch].label} cleared`);
  };
  const markSent = (c, ch) => {
    if (c && ch && canFollow && !c.follow[ch]) {
      save(c, { [ch]: new Date().toISOString() });
      notify(`Copied and marked ${CHANNELS[ch].label.toLowerCase()} for ${displayName(c)}.`);
    } else notify('Copied. Paste it into Mindbody.');
  };
  const doCopy = (text, c, ch) => {
    copyText(text).then(
      () => markSent(c, ch),
      () => setCopyBox({ text, client: c, channel: ch })
    );
  };
  // Sends through Mindbody Messenger. Marked as sent only once Messenger shows it.
  const sendText = async (c, text) => {
    if (!canFollow || !c.phone || !text.trim() || sendingRef.current.has(c.key)) return;
    const { week: inWeek } = rf;
    sendingRef.current.add(c.key);
    setSending(new Set(sendingRef.current));
    notify(`Sending to ${displayName(c)}…`);
    const r = await sendSms({ phone: c.phone, name: displayName(c), text });
    sendingRef.current.delete(c.key);
    setSending(new Set(sendingRef.current));
    if (r.status === 'sent') {
      rf.saveFollow(inWeek, c.key, { sms: new Date().toISOString() });
      notify(`SMS sent to ${displayName(c)}.`);
    } else notify(`${displayName(c)}: ${r.message}`, 'error');
  };
  const smsFor = (c) => {
    const t = templatesFor(templates, c, 'sms')[0];
    return t ? fillTemplate(t.body, c, sender) : '';
  };
  // Sends from the Google account that runs the dashboard's script.
  const sendEmail = async (c, subject, body) => {
    if (!canFollow || !c.email || !subject.trim() || !body.trim() || emailingRef.current.has(c.key)) return;
    emailingRef.current.add(c.key);
    setEmailing(new Set(emailingRef.current));
    notify(`Emailing ${displayName(c)}…`);
    const r = await rf.sendEmail(rf.week, c.key, { subject, body, seen: c.follow.email || '' });
    emailingRef.current.delete(c.key);
    setEmailing(new Set(emailingRef.current));
    notify(r.ok ? `Email sent to ${displayName(c)}.` : `${displayName(c)}: ${r.message}`, r.ok ? 'info' : 'error');
  };
  const emailFor = (c) => {
    const t = templatesFor(templates, c, 'email').find((x) => templateFits(x, c));
    return { client: c, subject: t ? fillTemplate(t.subject, c, sender) : '', body: t ? fillTemplate(t.body, c, sender) : '' };
  };
  const emailButton = (c) =>
    canEmail && canFollow && c.email ? (
      <button
        type="button"
        className={`rf-copy ${c.follow.email ? 'sent' : ''}`}
        title={c.follow.email ? 'Already emailed. Click to send another.' : 'Check the email, then send it'}
        disabled={emailing.has(c.key)}
        onClick={(e) => {
          e.stopPropagation();
          setEmailBox(emailFor(c));
        }}
      >
        {emailing.has(c.key) ? 'Sending…' : c.follow.email ? 'Email sent' : 'Send email'}
      </button>
    ) : null;
  const copySms = (c) =>
    canSend && canFollow && c.phone && smsFor(c) ? (
      <button
        type="button"
        className={`rf-copy ${c.follow.sms ? 'sent' : ''}`}
        title={c.follow.sms ? 'Already sent. Click to send another.' : 'Check the message, then send it'}
        disabled={sending.has(c.key)}
        onClick={(e) => {
          e.stopPropagation();
          setSmsBox({ client: c, text: smsFor(c) });
        }}
      >
        {sending.has(c.key) ? 'Sending…' : c.follow.sms ? 'SMS sent' : 'Send SMS'}
      </button>
    ) : smsFor(c) ? (
      <button
        type="button"
        className={`rf-copy ${c.follow.sms ? 'sent' : ''}`}
        title={smsFor(c)}
        onClick={(e) => {
          e.stopPropagation();
          doCopy(smsFor(c), c, 'sms');
        }}
      >
        {c.follow.sms ? 'SMS sent' : 'Copy SMS'}
      </button>
    ) : null;

  // ----- Upload -----
  const pickFile = async (file) => {
    if (!file || !canEdit) return;
    setBusy('Reading the Excel…');
    try {
      const report = await readReport(file);
      setUpload({ ...report, start: report.week.start });
    } catch (err) {
      notify(err.message || 'Could not read that file.', 'error');
    } finally {
      setBusy('');
    }
  };
  const confirmUpload = async () => {
    const u = upload;
    if (!isDay(u.start)) return notify('Pick the Monday the report starts on.', 'error');
    setUpload(null);
    setBusy(`Saving ${plural(u.clients.length, 'client')} to the Google Sheet…`);
    try {
      const r = await rf.importWeek({ week: u.start, file: u.file, total: u.total, groups: u.groups, clients: u.clients });
      notify(`${r.replaced ? 'Replaced' : 'Loaded'} ${plural(r.count, 'client')} for ${weekLabel({ start: u.start, end: addDays(u.start, 6) })}.`);
      go('overview');
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy('');
    }
  };
  const dropProps = canEdit
    ? {
        onDragOver: (e) => {
          if ([...(e.dataTransfer?.types || [])].includes('Files')) {
            e.preventDefault();
            setDragging(true);
          }
        },
        onDragLeave: (e) => !e.currentTarget.contains(e.relatedTarget) && setDragging(false),
        onDrop: (e) => {
          e.preventDefault();
          setDragging(false);
          pickFile(e.dataTransfer.files?.[0]);
        },
      }
    : {};

  // ----- Export -----
  const exportList = async (list, label) => {
    const head = ['Member ID', 'Name', 'Membership Group(s)', 'Pricing Option(s)', 'Member From', 'Member To', 'Auto Renewing', 'Last Visit', 'Days Since Last Visit', 'Visits (12 months)', 'Last Class Type', 'Last Visit Type', 'Last Pricing Option Used', 'Pricing Option Expiry', ...(hideContacts ? [] : ['Phone', 'Email']), 'Status', 'Weeks Flagged In A Row', 'SMS Sent', 'Email Sent', 'Called', 'Outcome', 'Follow-up Notes'];
    const d = (v) => (v ? new Date(v).toLocaleDateString('en-AU') : '');
    const rows = list.map((c) => [
      c.id, displayName(c), c.groups.join('; '), c.options.join('; '), fmtNum(c.from), fmtNum(c.to), c.auto ? 'Yes' : 'No', fmtNum(c.lastVisit), c.days ?? '', c.visits, c.cat, c.vtype, c.lastOpt, fmtNum(c.expiry),
      ...(hideContacts ? [] : [c.phone, c.email]),
      STATUS[c.status].label, c.streak, d(c.follow.sms), d(c.follow.email), d(c.follow.call), outcomeName(c.follow), c.follow.note || '',
    ]);
    try {
      await downloadSheet([head, ...rows], `KWC Red Flag ${label} ${fmt(week.info.start, { noYear: true })} - ${fmt(week.info.end)}.xlsx`);
    } catch (err) {
      notify(err.message, 'error');
    }
  };
  const outcomeName = (f) => (f.outcome ? outcomes.find((o) => o.id === f.outcome)?.name || f.outcomeName || f.outcome : '');

  // ----- Header -----
  const weekPicker = rf.weeks.length > 0 && (
    <select className="rf-week" value={rf.week} onChange={(e) => { setOpenKey(null); rf.pickWeek(e.target.value); }} aria-label="Week">
      {rf.weeks.map((w) => <option key={w.start} value={w.start}>{weekLabel(w)}</option>)}
    </select>
  );
  const header = (
    <PageHeader
      eyebrow={week ? `Monday red flag report · ${weekLabel(week.info)}` : 'Monday red flag report'}
      title="Red flags"
      subtitle="Members with zero sessions last week, and who has been followed up."
      actions={
        <>
          {weekPicker}
          {canEdit && <button className="btn btn-coral" onClick={() => fileRef.current?.click()} disabled={!!busy}>Upload Excel</button>}
        </>
      }
    />
  );

  let body;
  if (rf.status === 'loading' || rf.status === 'switching') body = <div className="card center"><div className="spinner" style={{ margin: '20px auto' }} aria-label="Loading" /></div>;
  else if (rf.status === 'error') body = (
    <div className="card">
      <p className="error">{rf.error}</p>
      <button className="btn btn-outline" onClick={() => rf.reload()}>Try again</button>
    </div>
  );
  else if (!week && tab !== 'history') body = (
    <div className="card rf-empty">
      {canEdit ? (
        <>
          <h2 className="title-italic">Upload this Monday’s red flag report</h2>
          <p className="muted">Choose or drop the <b>KWC Zero Sessions Red Flag</b> Excel file. The page builds itself from it.</p>
          <button className="btn btn-coral" onClick={() => fileRef.current?.click()}>Choose the Excel file</button>
          {isAdmin && <p className="muted small">Moving over from KWC Hub? Open <a className="link" href="#/redflags/history">History</a> to bring your weeks across.</p>}
        </>
      ) : (
        <>
          <h2 className="title-italic">No report yet</h2>
          <p className="muted">Nobody has uploaded a red flag report yet. Check back on Monday.</p>
        </>
      )}
    </div>
  );
  else if (tab === 'clients') body = ClientsView();
  else if (tab === 'followups') body = FollowupsView();
  else if (tab === 'cameback') body = CameBackView();
  else if (tab === 'staff') body = StaffView();
  else if (tab === 'history') body = HistoryView();
  else body = OverviewView();

  function OverviewView() {
    const L = [...week.live, ...week.cameBack];
    const n = L.length;
    const ct = counts(L);
    const total = week.info.total;
    const repeat = L.filter((c) => c.streak > 1).length;
    const fresh = L.filter((c) => c.isNew).length;
    const done = L.filter((c) => contacted(c.follow)).length;
    const prevCount = week.prev ? weekCounts(week.prev, rf.follow, rf.weeks).total : null;
    const delta = prevCount == null ? 0 : n - prevCount;
    const priority = L.filter((c) => c.status !== 'back')
      .sort((a, b) => b.auto - a.auto || b.streak - a.streak || (b.days ?? 999) - (a.days ?? 999))
      .slice(0, 8);
    const away = L.filter((c) => c.status === 'away');
    const buckets = [...BUCKETS.map(([l, f]) => ({ name: l, items: away.filter((c) => f(c.days)) })), { name: 'None in 12 mths', items: L.filter((c) => c.status === 'none') }];
    const bucketMax = Math.max(1, ...buckets.map((b) => b.items.length));
    return (
      <>
        <section className="card rf-summary">
          <p>
            <span className="rf-big">{n}</span> {n === 1 ? 'member' : 'members'} didn’t come in last week.{' '}
            {total ? `That’s ${pct(n, total)}% of ${total} active members. ` : ''}
            {ct.back ? `${ct.back} ${ct.back === 1 ? 'has' : 'have'} already come back since Sunday. ` : ''}
            {week.prev ? `${repeat} ${repeat === 1 ? 'was' : 'were'} also on last week’s list${delta ? `, and the list is ${delta > 0 ? 'up' : 'down'} ${Math.abs(delta)} on last week` : ''}.` : ''}
          </p>
        </section>
        <section className="kpi-grid">
          <div className="card kpi">
            <div className="label">Zero sessions</div>
            <div className="kpi-value">{n}</div>
            {total > 0 && <div className="progress"><span style={{ width: `${Math.min(100, pct(n, total))}%` }} /></div>}
            <div className="muted small">{total ? `${pct(n, total)}% of ${total} active members` : 'Active members not in the file'}</div>
          </div>
          <button type="button" className="card kpi rf-kpi" onClick={() => go('clients', { status: 'away' })}>
            <div className="label">Still no visit</div><div className="kpi-value">{ct.away}</div><div className="muted small">Need a follow-up this week</div>
          </button>
          <button type="button" className="card kpi rf-kpi" onClick={() => go('cameback')}>
            <div className="label">Came back</div><div className="kpi-value">{ct.back}</div><div className="muted small">Visited after Sunday {fmt(week.info.end, { noYear: true })}</div>
          </button>
          <button type="button" className="card kpi rf-kpi" onClick={() => go('clients', { status: 'none' })}>
            <div className="label">No visit in 12 months</div><div className="kpi-value">{ct.none}</div>
            <div className="muted small">{week.prev ? `${fresh} new to the list · ${repeat} repeat` : 'Upload weekly to see repeats'}</div>
          </button>
        </section>
        <section className="grid-2">
          <div className="card">
            <div className="card-head"><div><div className="label">By membership</div><p className="muted small">{total ? 'Count · % of that group’s active members' : 'Members with zero sessions'}</p></div></div>
            <Bars groups={groupBy(L, membershipKeys, week.info.groups).slice(0, 12)} showPct onPick={(g) => go('clients', { group: g })} />
          </div>
          <div className="card">
            <div className="card-head"><div><div className="label">How long since they came</div><p className="muted small">Last visit, counted to Sunday {fmt(week.info.end, { noYear: true })}</p></div></div>
            <div className="bars">
              {buckets.map((b, i) => (
                <button type="button" className="bar-row rf-bar" key={b.name} onClick={() => go('clients', { status: i === 5 ? 'none' : 'away' })}>
                  <span className="bar-label">{b.name}</span>
                  <span className="bar-track"><span className={`bar-fill ${i === 5 ? 'type-lost' : 'peach'}`} style={{ width: `${(b.items.length / bucketMax) * 100}%` }} /></span>
                  <span className="bar-num">{b.items.length}</span>
                </button>
              ))}
            </div>
          </div>
        </section>
        <section className="grid-2">
          <div className="card">
            <div className="card-head"><div><div className="label">By class type</div><p className="muted small">Service category of each client’s last visit</p></div></div>
            <Bars groups={groupBy(L, (c) => [classKey(c)]).slice(0, 12)} onPick={(g) => go('clients', { cls: g })} />
          </div>
          <div className="card">
            <div className="card-head">
              <div><div className="label">Call these first</div><p className="muted small">Auto-renewing and longest away · {done} of {n} contacted</p></div>
              <a className="link" href="#/redflags/followups">Follow-ups →</a>
            </div>
            {priority.length === 0 ? <p className="muted">Everyone has come back. Nice.</p> : (
              <>
              {bulkBar(priority)}
              <ul className="rf-list">
                {priority.map((c) => (
                  <li key={c.key} onClick={() => setOpenKey(c.key)} onKeyDown={(e) => e.key === 'Enter' && setOpenKey(c.key)} tabIndex={0}>
                    {tickFor(c)}
                    {binFor(c)}
                    {backFor(c)}
                    {staffFor(c)}
                    <div className="grow"><div className="strong">{displayName(c)}</div><div className="muted small">{c.groups.join(', ') || '—'}{c.auto ? ' · auto-renew' : ''}</div></div>
                    {copySms(c)} {emailButton(c)} <RepeatTag c={c} />
                    <span className="nowrap">{c.days != null ? <><b>{c.days}</b> <span className="muted small">days</span></> : <span className="muted small">none in 12m</span>}</span>
                  </li>
                ))}
              </ul>
              </>
            )}
          </div>
        </section>
      </>
    );
  }

  function ClientsView() {
    const f = filters;
    const set = (k) => (e) => setFilters({ ...f, [k]: e.target.value });
    const q = f.q.toLowerCase().trim();
    const base = f.fu === 'removed' ? week.removed : week.live;
    const list = base.filter(
      (c) =>
        (!q || [c.name, displayName(c), c.id, c.email, c.phone, c.groups.join(' '), c.options.join(' ')].join(' ').toLowerCase().includes(q)) &&
        (!f.group || membershipKeys(c).includes(f.group)) &&
        (!f.cls || classKey(c) === f.cls) &&
        (!f.status || c.status === f.status) &&
        (!f.fu || f.fu === 'removed' || (f.fu === 'done') === contacted(c.follow))
    );
    const cols = [
      ['name', 'Client', (c) => displayName(c)],
      ['group', 'Membership', (c) => c.groups.join(', ')],
      ['last', 'Last visit', (c) => c.lastVisit || ''],
      ['days', 'Days', (c) => c.days ?? 9999],
      ['visits', 'Visits', (c) => c.visits],
      ['cls', 'Class type', (c) => c.cat],
      ['status', 'Status', (c) => c.status],
      ...(hideContacts ? [] : [['phone', 'Phone', (c) => c.phone], ['email', 'Email', (c) => c.email]]),
      ['fu', 'Contacted', (c) => (contacted(c.follow) ? 1 : 0)],
    ];
    const col = cols.find((x) => x[0] === sort.key) || cols[3];
    const sorted = [...list].sort((a, b) => {
      const x = col[2](a);
      const y = col[2](b);
      return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y))) * sort.dir || displayName(a).localeCompare(displayName(b));
    });
    const sortBy = (k) => setSort((st) => ({ key: k, dir: st.key === k ? -st.dir : k === 'days' || k === 'visits' ? -1 : 1 }));
    const opt = (v, l) => <option key={v} value={v}>{l}</option>;
    return (
      <section className="card flush">
        <div className="toolbar">
          <input className="search" placeholder="Search name, ID, phone, email, membership…" value={f.q} onChange={set('q')} aria-label="Search" />
          <select value={f.group} onChange={set('group')} aria-label="Membership">{opt('', 'All memberships')}{groupBy(week.all, membershipKeys).map((g) => opt(g.name, g.name))}</select>
          <select value={f.cls} onChange={set('cls')} aria-label="Class type">{opt('', 'All class types')}{groupBy(week.all, (c) => [classKey(c)]).map((g) => opt(g.name, g.name))}</select>
          <select value={f.status} onChange={set('status')} aria-label="Status">{opt('', 'Any status')}{Object.entries(STATUS).map(([k, x]) => opt(k, x.label))}</select>
          <select value={f.fu} onChange={set('fu')} aria-label="Follow-up">{opt('', 'Any follow-up')}{opt('todo', 'Not contacted yet')}{opt('done', 'Contacted')}{opt('removed', `Removed from list (${week.removed.length})`)}</select>
          <button className="btn btn-outline" onClick={() => exportList(sorted, 'clients')} disabled={!sorted.length}>Download Excel</button>
        </div>
        {bulkBar(sorted, f.fu === 'removed' ? 'removed' : 'live')}
        <div className="table-wrap">
          <table className="rf-table">
            <thead>
              <tr>
                {cols.map(([k, label]) => (
                  <th key={k} className="sortable" onClick={() => sortBy(k)} aria-sort={sort.key === k ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'}>
                    {label} {sort.key === k ? (sort.dir > 0 ? '↑' : '↓') : ''}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sorted.map((c) => (
                <tr key={c.key} className="clickable" tabIndex={0} onClick={() => setOpenKey(c.key)} onKeyDown={(e) => e.key === 'Enter' && setOpenKey(c.key)}>
                  <td>
                    <div className="name-cell">
                      {tickFor(c)}
                      {binFor(c)}
                      {backFor(c)}
                    {staffFor(c)}
                      <div className="grow">
                        <div className="strong">{displayName(c)}</div>
                        <div className="muted small nowrap">{c.id ? `#${c.id} ` : ''}<RepeatTag c={c} /> {copySms(c)} {emailButton(c)}</div>
                      </div>
                    </div>
                  </td>
                  <td><div>{c.groups.join(', ') || '—'}</div><div className="muted small">{c.options.join(', ')}</div></td>
                  <td className="nowrap">{c.lastVisit ? fmtNum(c.lastVisit) : '—'}</td>
                  <td>{c.status === 'away' ? c.days : '—'}</td>
                  <td>{c.visits}</td>
                  <td>{c.cat || '—'}</td>
                  <td><StatusPill c={c} /></td>
                  {!hideContacts && <td className="nowrap">{c.phone ? <a className="link" href={`tel:${c.phone.replace(/[^\d+]/g, '')}`} onClick={(e) => e.stopPropagation()}>{c.phone}</a> : '—'}</td>}
                  {!hideContacts && <td>{c.email ? <a className="link" href={`mailto:${c.email}`} onClick={(e) => e.stopPropagation()}>{c.email}</a> : '—'}</td>}
                  <td><ChannelChips c={c} canFollow={canFollow} onToggle={toggle} small /></td>
                </tr>
              ))}
              {!sorted.length && <tr><td colSpan={cols.length} className="muted center">No clients match.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="rf-foot muted small">
          <span>{plural(sorted.length, 'client')} of {week.live.length}</span>
          <span>From {week.info.file || 'the uploaded Excel'}{week.info.importedBy ? `, uploaded by ${week.info.importedBy}` : ''}</span>
        </div>
      </section>
    );
  }

  function FollowupsView() {
    const L = week.live;
    const n = L.length;
    const done = L.filter((c) => contacted(c.follow));
    const good = L.filter((c) => goodOutcomes.has(c.follow.outcome));
    const cnt = (ch) => L.filter((c) => c.follow[ch]).length;
    const rank = (c) => (c.status === 'back') * 1e6 - c.auto * 1e4 - c.streak * 1e3 - (c.days ?? 999);
    const lists = {
      todo: L.filter((c) => !contacted(c.follow)).sort((a, b) => rank(a) - rank(b)),
      wait: done.filter((c) => !goodOutcomes.has(c.follow.outcome)),
      good,
    };
    const tabs = [['todo', 'To contact'], ['wait', 'Contacted, waiting'], ['good', 'Replied or booked']];
    const list = lists[fuTab] || lists.todo;
    return (
      <>
        <section className="kpi-grid">
          <div className="card kpi"><div className="label">Contacted</div><div className="kpi-value">{done.length}<span className="muted small"> of {n}</span></div>
            <div className="progress"><span style={{ width: `${pct(done.length, n)}%` }} /></div><div className="muted small">{pct(done.length, n)}% of this week’s list</div></div>
          <div className="card kpi"><div className="label">SMS sent</div><div className="kpi-value">{cnt('sms')}</div><div className="muted small">{cnt('call')} called</div></div>
          <div className="card kpi"><div className="label">Email sent</div><div className="kpi-value">{cnt('email')}</div><div className="muted small">Follow-up emails this week</div></div>
          <div className="card kpi"><div className="label">Replied or booked</div><div className="kpi-value">{good.length}</div><div className="muted small">Outcomes marked as good in Settings</div></div>
        </section>
        <section className="card flush">
          <div className="toolbar">
            <div className="seg">
              {tabs.map(([k, l]) => <button key={k} type="button" className={k === fuTab ? 'on' : ''} onClick={() => setFuTab(k)}>{l} <b>{lists[k].length}</b></button>)}
            </div>
          </div>
          {list.length === 0 ? (
            <p className="muted center rf-pad">{fuTab === 'todo' ? 'Everyone on the list has been contacted. 🎉' : 'Nobody here yet.'}</p>
          ) : (
            <>
            {bulkBar(list)}
            <ul className="rf-list rf-fu">
              {list.map((c) => (
                <li key={c.key} onClick={() => setOpenKey(c.key)} onKeyDown={(e) => e.key === 'Enter' && setOpenKey(c.key)} tabIndex={0}>
                  {tickFor(c)}
                  {binFor(c)}
                  {backFor(c)}
                    {staffFor(c)}
                  <div className="grow"><div className="strong">{displayName(c)}</div><div className="muted small">{c.groups.join(', ') || '—'}{c.options[0] ? ` · ${c.options[0]}` : ''}</div></div>
                  <div><StatusPill c={c} /> <RepeatTag c={c} /></div>
                  {!hideContacts && <div className="small rf-contact">{c.phone || <span className="muted">No phone</span>}<br /><span className="muted">{c.email || 'No email'}</span></div>}
                  <div className="rf-row" onClick={(e) => e.stopPropagation()}>
                    {copySms(c)} {emailButton(c)}
                    <ChannelChips c={c} canFollow={canFollow} onToggle={toggle} small />
                    {outcomeName(c.follow) && <span className="pill-tag">{outcomeName(c.follow)}</span>}
                  </div>
                </li>
              ))}
            </ul>
            </>
          )}
        </section>
      </>
    );
  }

  function CameBackView() {
    const today = localDate();
    const list = [...week.cameBack].sort((a, b) => {
      const ra = a.follow.cameBackRemind || '9999';
      const rb = b.follow.cameBackRemind || '9999';
      return ra.localeCompare(rb) || displayName(a).localeCompare(displayName(b));
    });
    const due = list.filter((c) => remindState(c.follow, today)?.due);
    const fromExcel = week.live.filter((c) => c.status === 'back');
    return (
      <>
        <section className="kpi-grid">
          <div className="card kpi"><div className="label">Came back</div><div className="kpi-value">{list.length}</div><div className="muted small">Moved here from this week’s list</div></div>
          <div className="card kpi"><div className="label">Reminders due</div><div className="kpi-value">{due.length}</div><div className="muted small">Today or overdue</div></div>
          <div className="card kpi"><div className="label">Visited, not moved yet</div><div className="kpi-value">{fromExcel.length}</div><div className="muted small">Visited after Sunday {fmt(week.info.end, { noYear: true })}, per the Excel</div></div>
        </section>
        {fromExcel.length > 0 && canFollow && (
          <section className="card">
            <div className="card-head">
              <div><div className="label">Visited after Sunday</div><p className="muted small">The Excel shows these clients visited after the week ended. Move them here when you’re ready.</p></div>
              <button type="button" className="btn btn-small btn-good" onClick={() => markCameBack(fromExcel)}>✓ Move all {fromExcel.length}</button>
            </div>
            <ul className="rf-list">
              {fromExcel.map((c) => (
                <li key={c.key} onClick={() => setOpenKey(c.key)} onKeyDown={(e) => e.key === 'Enter' && setOpenKey(c.key)} tabIndex={0}>
                  <div className="grow"><div className="strong">{displayName(c)}</div><div className="muted small">{c.groups.join(', ') || '—'}</div></div>
                  <StatusPill c={c} />
                  <button type="button" className="btn btn-small btn-good" onClick={(e) => { e.stopPropagation(); markCameBack([c]); }}>✓ Came back</button>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="card flush">
          {list.length === 0 ? (
            <p className="muted center rf-pad">Nobody here yet. Press <b>✓ Came back</b> on a client to move them here.</p>
          ) : (
            <>
              {bulkBar(list, 'cameback')}
              <ul className="rf-cb-list">
                {list.map((c) => (
                  <li key={c.key} className={remindState(c.follow, today)?.due ? 'due' : ''}>
                    <div className="name-cell">
                      {tickFor(c)}
                      {binFor(c)}
                      {staffFor(c)}
                      <div className="grow">
                        <button type="button" className="link-btn strong" onClick={() => setOpenKey(c.key)}>{displayName(c)}</button>
                        <div className="muted small">{c.groups.join(', ') || '—'}{c.lastVisit ? ` · last visit in the Excel ${fmtNum(c.lastVisit)}` : ''}</div>
                      </div>
                      {canFollow && <button type="button" className="btn btn-small btn-outline" onClick={() => unCameBack([c])}>Move back to the list</button>}
                    </div>
                    <CameBackFields c={c} disabled={!canFollow} onSave={save} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </>
    );
  }

  function StaffView() {
    const list = [...week.staff].sort((a, b) => displayName(a).localeCompare(displayName(b)));
    return (
      <section className="card flush">
        <div className="rf-pad muted small">Staff stay off the red flag list, this week and every week after, until you move them back.</div>
        {list.length === 0 ? (
          <p className="muted center rf-pad">Nobody here. Use <b>Move to staff</b> on anyone on the list who works here.</p>
        ) : (
          <>
            {bulkBar(list, 'staff')}
            <ul className="rf-list">
              {list.map((c) => (
                <li key={c.key} onClick={() => setOpenKey(c.key)} onKeyDown={(e) => e.key === 'Enter' && setOpenKey(c.key)} tabIndex={0}>
                  {tickFor(c)}
                  <div className="grow"><div className="strong">{displayName(c)}</div><div className="muted small">{c.groups.join(', ') || '—'}{c.id ? ` · #${c.id}` : ''}</div></div>
                  {canEdit && <button type="button" className="btn btn-small btn-outline" onClick={(e) => { e.stopPropagation(); toStaff([c], false); }}>Not staff, move back</button>}
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    );
  }

  function HistoryView() {
    const rows = rf.weeks.map((w) => ({ w, ct: weekCounts(w, rf.follow, rf.weeks) }));
    const chart = rows.slice(0, 12).reverse();
    const max = Math.max(1, ...chart.map((r) => r.ct.total));
    return (
      <>
        {rows.length > 0 && (
          <section className="card">
            <div className="card-head"><div><div className="label">Zero-session members by week</div><p className="muted small">The newest {MAX_WEEKS} weeks are kept.</p></div></div>
            <div className="rf-spark">
              {chart.map(({ w, ct }) => (
                <div key={w.start} title={`${ct.total} on ${weekLabel(w)}${w.total ? `, ${pct(ct.total, w.total)}% of ${w.total} active` : ''}`}>
                  <b>{ct.total}</b>
                  <i style={{ height: `${(ct.total / max) * 110}px` }} />
                  <span>{fmt(w.start, { noYear: true })}</span>
                </div>
              ))}
            </div>
          </section>
        )}
        <section className="card flush">
          {rows.length === 0 ? <p className="muted center rf-pad">No weeks uploaded yet.</p> : (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Week</th><th>Zero sessions</th><th>Still no visit</th><th>Came back</th><th>None in 12m</th><th>Contacted</th><th /></tr></thead>
                <tbody>
                  {rows.map(({ w, ct }) => (
                    <tr key={w.start}>
                      <td>
                        <button type="button" className="link-btn strong" onClick={() => { rf.pickWeek(w.start); go('overview'); }}>{weekLabel(w)}</button>
                        <div className="muted small">{w.file}{w.importedBy ? ` · ${w.importedBy}` : ''}{w.importedAt ? ` · ${new Date(w.importedAt).toLocaleDateString('en-AU')}` : ''}</div>
                      </td>
                      <td><b>{ct.total}</b>{w.total ? <span className="muted small"> of {w.total}</span> : null}</td>
                      <td>{ct.away}</td><td>{ct.back}</td><td>{ct.none}</td><td>{ct.contacted}</td>
                      <td className="row-actions">{canEdit && <button className="btn btn-small btn-danger-ghost" onClick={() => setDeleting(w)}>Delete</button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        {isAdmin && <HubTransfer rf={rf} outcomes={outcomes} notify={notify} />}
      </>
    );
  }

  const remindersDue = week ? week.cameBack.filter((c) => remindState(c.follow)?.due).length : 0;

  return (
    <div className={`rf-page ${dragging ? 'dragging' : ''}`} {...dropProps}>
      {header}
      <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" hidden onChange={(e) => { pickFile(e.target.files?.[0]); e.target.value = ''; }} />
      <nav className="seg rf-tabs" aria-label="Red flag sections">
        {TABS.map((t) => (
          <a key={t.id} href={`#/redflags/${t.id}`} className={t.id === tab ? 'on' : ''} aria-current={t.id === tab ? 'page' : undefined}>
            {t.label}
            {t.id === 'cameback' && remindersDue > 0 && <span className="nav-badge" aria-label={`${remindersDue} reminders due`}>{remindersDue}</span>}
          </a>
        ))}
      </nav>
      {busy && <div className="card rf-busy"><div className="spinner small-spinner" /> {busy}</div>}
      {body}
      {dragging && <div className="rf-drop">Drop the red flag Excel to upload it</div>}

      {open && (
        <ClientDrawer
          c={open}
          rf={{ ...rf, info: week.info }}
          outcomes={outcomes}
          templates={templates}
          sender={sender}
          canFollow={canFollow}
          canEdit={canEdit}
          onToggle={toggle}
          onSave={save}
          onCopy={doCopy}
          canSend={canSend}
          sending={sending.has(open.key)}
          onSend={sendText}
          canEmail={canEmail}
          emailing={emailing.has(open.key)}
          onEmail={sendEmail}
          onCameBack={(c) => (c.follow.cameBack ? unCameBack([c]) : markCameBack([c]))}
          onStaff={(c) => toStaff([c], !c.staff)}
          onClose={() => setOpenKey(null)}
        />
      )}

      {upload && (
        <Modal
          title="Upload this report?"
          onClose={() => setUpload(null)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setUpload(null)}>Cancel</button>
              <button className="btn btn-coral" onClick={confirmUpload}>Upload</button>
            </>
          }
        >
          <p><b>{plural(upload.clients.length, 'client')}</b> from <b>{upload.file || 'the Excel file'}</b>{upload.total ? `, out of ${upload.total} active members` : ''}.</p>
          <div className="field">
            <label className="label" htmlFor="rf-start">Week starting (Monday)</label>
            <input id="rf-start" type="date" value={upload.start} onChange={(e) => setUpload({ ...upload, start: e.target.value })} />
            {isDay(upload.start) && <span className="muted small">{weekLabel({ start: upload.start, end: addDays(upload.start, 6) })}</span>}
          </div>
          {isDay(upload.start) && new Date(`${upload.start}T12:00:00`).getDay() !== 1 && <p className="rf-warn">That date isn’t a Monday. Red flag weeks normally run Monday to Sunday.</p>}
          {upload.guessed && <p className="rf-warn">The week wasn’t in the file, so it was guessed from the file’s date. Please check it.</p>}
          {rf.weeks.some((w) => w.start === upload.start) && <p className="rf-warn">That week is already loaded. Uploading replaces its client list. Follow-ups already recorded are kept.</p>}
        </Modal>
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete this week?"
          message={`The report for ${weekLabel(deleting)} and its follow-ups will be removed for everyone. This can't be undone.`}
          onConfirm={() => { rf.deleteWeek(deleting.start); setDeleting(null); notify('Week deleted.'); }}
          onCancel={() => setDeleting(null)}
        />
      )}

      {removing && (
        <ConfirmDialog
          title={Array.isArray(removing) ? `Remove ${plural(removing.length, 'client')}?` : `Remove ${displayName(removing)}?`}
          message={`They come off this week’s red flag list for everyone. You can put them back any time: in Clients, choose “Removed from list” in the follow-up filter.`}
          confirmLabel="Remove"
          onConfirm={() => {
            if (Array.isArray(removing)) {
              saveAll(removing, { removed: new Date().toISOString() });
              clearPicked();
              notify(`${plural(removing.length, 'client')} taken off this week’s list.`);
            } else save(removing, { removed: new Date().toISOString() }, true);
            setRemoving(null);
          }}
          onCancel={() => setRemoving(null)}
        />
      )}

      {smsBox && (
        <Modal
          title={`Text ${displayName(smsBox.client)}`}
          onClose={() => setSmsBox(null)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setSmsBox(null)}>Cancel</button>
              <button className="btn btn-navy" disabled={!smsBox.text.trim() || sending.has(smsBox.client.key)} onClick={() => { sendText(smsBox.client, smsBox.text); setSmsBox(null); }}>
                {smsBox.client.follow.sms ? 'Send again' : 'Send SMS'}
              </button>
            </>
          }
        >
          {smsBox.client.follow.sms && <p className="rf-warn">They were already sent an SMS this week.</p>}
          <textarea rows={7} value={smsBox.text} onChange={(e) => { const text = e.target.value; setSmsBox((b) => ({ ...b, text })); }} aria-label="Message" />
          <p className="muted small">Goes to {smsBox.client.phone} from Mindbody Messenger.</p>
        </Modal>
      )}

      {emailBox && (
        <Modal
          title={`Email ${displayName(emailBox.client)}`}
          onClose={() => setEmailBox(null)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setEmailBox(null)}>Cancel</button>
              <button className="btn btn-navy" disabled={!emailBox.subject.trim() || !emailBox.body.trim() || emailing.has(emailBox.client.key)} onClick={() => { sendEmail(emailBox.client, emailBox.subject, emailBox.body); setEmailBox(null); }}>
                {emailBox.client.follow.email ? 'Send again' : 'Send email'}
              </button>
            </>
          }
        >
          {emailBox.client.follow.email && <p className="rf-warn">They were already sent an email this week.</p>}
          <div className="field">
            <label className="label" htmlFor="rf-email-subject">Subject</label>
            <input id="rf-email-subject" value={emailBox.subject} onChange={(e) => { const subject = e.target.value; setEmailBox((b) => ({ ...b, subject })); }} />
          </div>
          <div className="field">
            <label className="label" htmlFor="rf-email-body">Message</label>
            <textarea id="rf-email-body" rows={12} value={emailBox.body} onChange={(e) => { const body = e.target.value; setEmailBox((b) => ({ ...b, body })); }} />
          </div>
          <p className="muted small">Goes to {emailBox.client.email}. Sent from {s.rfFrom}.</p>
        </Modal>
      )}

      {copyBox && (
        <Modal
          title="Copy this message"
          onClose={() => setCopyBox(null)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setCopyBox(null)}>Close</button>
              {copyBox.client && copyBox.channel && canFollow && (
                <button className="btn btn-navy" onClick={() => { markSent(copyBox.client, copyBox.channel); setCopyBox(null); }}>
                  Done, mark {CHANNELS[copyBox.channel].label.toLowerCase()}
                </button>
              )}
            </>
          }
        >
          <p className="muted small">Your browser blocked automatic copying. Select the text and press Ctrl+C (Cmd+C on a Mac), or long-press on a phone and choose Copy.</p>
          <textarea rows={7} readOnly value={copyBox.text} onFocus={(e) => e.target.select()} />
        </Modal>
      )}
    </div>
  );
}
