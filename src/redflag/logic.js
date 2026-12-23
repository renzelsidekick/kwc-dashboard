// Red flag report: reading the Monday "KWC Zero Sessions Red Flag" Excel,
// and the rules for statuses, streaks and message templates.
// Used by the browser and (for cleaning data) by the Google Sheet script.

export const MAX_WEEKS = 26;

// ---------- Dates, all as 'YYYY-MM-DD' text ----------
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const p2 = (n) => String(n).padStart(2, '0');
export const ymd = (y, m, d) => `${y}-${p2(m)}-${p2(d)}`;
const utc = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};
const fromUtc = (t) => {
  const d = new Date(t);
  return ymd(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
};
export const isDay = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(utc(s));
export const addDays = (s, n) => fromUtc(utc(s) + n * 864e5);
export const diffDays = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
const dow = (s) => new Date(utc(s)).getUTCDay();
export const today = () => {
  const d = new Date();
  return ymd(d.getFullYear(), d.getMonth() + 1, d.getDate());
};
export function fmt(s, o = {}) {
  if (!isDay(s)) return '';
  const [y, m, d] = s.split('-').map(Number);
  return `${o.dow ? DOW[dow(s)] + ' ' : ''}${d} ${MON[m - 1]}${o.noYear ? '' : ' ' + y}`;
}
export const fmtNum = (s) => {
  if (!isDay(s)) return '';
  const [y, m, d] = s.split('-');
  return `${d}/${m}/${y}`;
};
export const weekLabel = (w) =>
  `${fmt(w.start, { dow: true, noYear: w.start.slice(0, 4) === w.end.slice(0, 4) })} – ${fmt(w.end, { dow: true })}`;
const monIdx = (t) => {
  const i = MON.findIndex((m) => String(t || '').toLowerCase().startsWith(m.toLowerCase()));
  return i < 0 ? 0 : i + 1;
};
export const shortDateTime = (iso) => {
  const d = new Date(iso);
  return isNaN(d) ? '' : `${d.getDate()} ${MON[d.getMonth()]}`;
};

// Excel serial number (days since 1899-12-30) to a date.
const fromSerial = (n) => fromUtc(Math.round((n - 25569) * 864e5));

export function cellDate(v) {
  if (v === '' || v == null) return '';
  if (typeof v === 'number') return v > 1000 && v < 2958466 ? fromSerial(Math.floor(v)) : '';
  if (v instanceof Date && !isNaN(v)) return ymd(v.getFullYear(), v.getMonth() + 1, v.getDate());
  const s = String(v).trim();
  let m;
  if ((m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/))) return ymd(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2], +m[1]);
  if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})/))) return ymd(+m[1], +m[2], +m[3]);
  if ((m = s.match(/^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})/)) && monIdx(m[2])) return ymd(+m[3], monIdx(m[2]), +m[1]);
  return '';
}

// The Monday to Sunday week before the week of `from`.
export function prevWeek(from) {
  const mon = addDays(from, -((dow(from) + 6) % 7));
  return { start: addDays(mon, -7), end: addDays(mon, -1) };
}

// The week a report covers, from text such as "8 Dec – 14 Dec 2026" or "08/12/2026 - 14/12/2026".
export function weekFromText(t) {
  t = String(t || '');
  const m = t.match(/(\d{1,2})\s*([A-Za-z]{3,9})?\.?\s*(\d{4})?\s*[-–—]\s*(\d{1,2})\s*([A-Za-z]{3,9})\.?\s*(\d{4})/);
  if (m && monIdx(m[5])) {
    const m2 = monIdx(m[5]);
    const y2 = +m[6];
    const m1 = m[2] && monIdx(m[2]) ? monIdx(m[2]) : m2;
    const y1 = m[3] ? +m[3] : m1 > m2 ? y2 - 1 : y2;
    const start = ymd(y1, m1, +m[1]);
    const end = ymd(y2, m2, +m[4]);
    if (isDay(start) && isDay(end) && diffDays(start, end) === 6) return { start, end };
  }
  const ds = [...t.matchAll(/(\d{1,2})\/(\d{1,2})\/(\d{4})/g)].map((x) => ymd(+x[3], +x[2], +x[1]));
  for (let i = 0; i < ds.length - 1; i++) if (diffDays(ds[i], ds[i + 1]) === 6 && dow(ds[i]) === 1) return { start: ds[i], end: ds[i + 1] };
  return null;
}

// ---------- Reading the Excel ----------
const COLS = [
  // order matters: specific names first
  ['id', /member id|client id|^id$/],
  ['name', /^name$|client name|^client$|full name/],
  ['groups', /membership group/],
  ['lastOpt', /last pricing option/],
  ['options', /pricing option|^membership/],
  ['from', /member from|start date/],
  ['to', /member to|end date/],
  ['auto', /auto/],
  ['days', /days since/],
  ['lastVisit', /last visit( date)?$/],
  ['visits', /visits/],
  ['cat', /service category|class type/],
  ['vtype', /visit type/],
  ['expiry', /expir/],
  ['phone', /phone|mobile/],
  ['email', /e-?mail/],
  ['status', /^status$/],
  ['notes', /note/],
];

function mapHeaders(row) {
  const map = {};
  row.forEach((h, i) => {
    const t = String(h || '').toLowerCase().replace(/\s+/g, ' ').trim();
    if (!t) return;
    const hit = COLS.find(([k, re]) => !(k in map) && re.test(t));
    if (hit) map[hit[0]] = i;
  });
  return map;
}

function findTable(rows) {
  for (let i = 0; i < Math.min(rows.length, 15); i++) {
    const m = mapHeaders(rows[i]);
    if ('name' in m && Object.keys(m).length >= 3) return { hi: i, map: m };
  }
  return null;
}

function readSummary(rows) {
  const out = { groups: {}, total: 0, week: null };
  out.week = weekFromText(rows.slice(0, 6).map((r) => r.join(' ')).join(' '));
  let hi = -1;
  let ai = -1;
  let gcol = -1;
  rows.forEach((r, i) => {
    if (hi >= 0) return;
    const gi = r.findIndex((c) => /membership group/i.test(String(c)));
    if (gi >= 0) {
      hi = i;
      gcol = gi;
      ai = r.findIndex((c) => /active/i.test(String(c)));
    }
  });
  if (hi < 0 || ai < 0) return out;
  for (let i = hi + 1; i < rows.length; i++) {
    const name = String(rows[i][gcol] || '').trim();
    if (!name) break;
    const n = Number(rows[i][ai]) || 0;
    if (/^total/i.test(name)) {
      out.total = n;
      break;
    }
    out.groups[name] = n;
  }
  return out;
}

const str = (v, max = 300) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const splitList = (v) => str(v, 2000).split(/\s*;\s*/).filter(Boolean);

// XLSX is the SheetJS library. Returns { week, guessed, file, clients, groups, total } or throws.
export function parseWorkbook(XLSX, buffer, fileName = '', lastModified = 0) {
  const wb = XLSX.read(buffer, { type: 'array', cellDates: false });
  let table = null;
  let rows = null;
  let sum = { groups: {}, total: 0, week: null };
  for (const n of wb.SheetNames) {
    const r = XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '' });
    if (/summary/i.test(n)) sum = readSummary(r);
    if (!table || /red ?flag/i.test(n)) {
      const t = findTable(r);
      if (t) {
        table = t;
        rows = r;
      }
    }
  }
  if (!table) throw new Error('Could not find the client list in that file. Is it the red flag Excel?');
  let week = weekFromText(fileName) || sum.week;
  let guessed = false;
  if (!week) {
    week = prevWeek(lastModified ? cellDate(new Date(lastModified)) : today());
    guessed = true;
  }
  const M = table.map;
  const g = (r, k) => (k in M ? r[M[k]] : '');
  const clients = [];
  rows.slice(table.hi + 1).forEach((r) => {
    const name = str(g(r, 'name'));
    if (!name || /^total/i.test(name)) return;
    const auto = g(r, 'auto');
    clients.push(
      cleanClient({
        id: str(g(r, 'id')).replace(/\.0$/, ''),
        name,
        groups: splitList(g(r, 'groups')),
        options: splitList(g(r, 'options')),
        from: cellDate(g(r, 'from')),
        to: cellDate(g(r, 'to')),
        auto: auto === true || /^(y|yes|true|1)$/i.test(str(auto)),
        lastVisit: cellDate(g(r, 'lastVisit')),
        visits: Number(g(r, 'visits')) || 0,
        cat: str(g(r, 'cat')),
        vtype: str(g(r, 'vtype')),
        lastOpt: str(g(r, 'lastOpt')),
        expiry: cellDate(g(r, 'expiry')),
        phone: str(g(r, 'phone')).replace(/\.0$/, ''),
        email: str(g(r, 'email')),
        notes: str(g(r, 'notes'), 2000),
      })
    );
  });
  if (!clients.length) throw new Error('That file has no client rows.');
  return { week, guessed, file: str(fileName, 200), clients: dedupe(clients), groups: sum.groups, total: sum.total };
}

// ---------- Clients ----------
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '');
export const clientKey = (c) => str(c.id, 100) || norm(c.name) || 'unknown';

const day = (v) => (isDay(v) ? v : '');
export function cleanClient(c) {
  const src = c && typeof c === 'object' ? c : {};
  const list = (v) => (Array.isArray(v) ? v.map((x) => str(x, 200)).filter(Boolean).slice(0, 20) : splitList(v));
  const out = {
    id: str(src.id, 100),
    name: str(src.name, 200),
    groups: list(src.groups),
    options: list(src.options),
    from: day(src.from),
    to: day(src.to),
    auto: src.auto === true || src.auto === 'Yes',
    lastVisit: day(src.lastVisit),
    visits: Math.max(0, Math.round(Number(src.visits) || 0)),
    cat: str(src.cat),
    vtype: str(src.vtype),
    lastOpt: str(src.lastOpt),
    expiry: day(src.expiry),
    phone: str(src.phone, 60),
    email: str(src.email, 200),
    notes: str(src.notes, 2000),
  };
  out.key = clientKey(out);
  return out;
}

// The same person twice in one file: keep the first row.
function dedupe(clients) {
  const seen = new Set();
  return clients.filter((c) => (seen.has(c.key) ? false : (seen.add(c.key), true)));
}
export const cleanClients = (list) => dedupe((Array.isArray(list) ? list : []).slice(0, 3000).map(cleanClient).filter((c) => c.name));

// Mindbody exports names as "Last, First": show them as "First Last".
export function displayName(c) {
  const n = String(c.name || '').trim();
  const m = n.match(/^([^,]+),\s*(.+)$/);
  return m ? `${m[2].trim()} ${m[1].trim()}` : n;
}
export const firstName = (c) => {
  const f = displayName(c).split(/\s+/)[0] || '';
  return f.charAt(0).toUpperCase() + f.slice(1).toLowerCase();
};

// status: 'none' = no visit in 12 months, 'back' = came in after the week, 'away' = still no visit.
export function statusOf(c, weekEnd) {
  if (!c.lastVisit) return 'none';
  return c.lastVisit > weekEnd ? 'back' : 'away';
}
export const STATUS = {
  away: { label: 'Still no visit', tone: 'warn' },
  back: { label: 'Came back', tone: 'good' },
  none: { label: 'No visit in 12 months', tone: 'bad' },
};

// ---------- Follow-ups ----------
export const CHANNELS = {
  sms: { label: 'SMS sent', verb: 'SMS' },
  email: { label: 'Email sent', verb: 'Email' },
  call: { label: 'Called', verb: 'Call' },
};
const iso = (v) => (v && !isNaN(new Date(v)) ? new Date(v).toISOString() : '');
export function cleanFollow(f) {
  const src = f && typeof f === 'object' ? f : {};
  return {
    sms: iso(src.sms),
    email: iso(src.email),
    call: iso(src.call),
    outcome: str(src.outcome, 100),
    outcomeName: str(src.outcomeName, 200),
    note: String(src.note ?? '').slice(0, 3000),
    removed: iso(src.removed),
    // "Came back": the day they returned, a reminder to check on them, and notes
    cameBack: isDay(src.cameBack) ? src.cameBack : '',
    cameBackRemind: isDay(src.cameBackRemind) ? src.cameBackRemind : '',
    cameBackNote: String(src.cameBackNote ?? '').slice(0, 3000),
    // "yes" = this person is staff, "no" = not staff after all; carries to later weeks
    staff: src.staff === 'yes' || src.staff === 'no' ? src.staff : '',
    at: iso(src.at),
    by: str(src.by, 100),
  };
}
export const contacted = (f) => !!(f && (f.sms || f.email || f.call));

// ---------- Message templates ----------
export const TEMPLATE_FOR = [
  { value: 'away', label: 'Still no visit' },
  { value: 'repeat', label: 'Flagged 2+ weeks in a row' },
  { value: 'none', label: 'No visit in 12 months' },
  { value: 'back', label: 'Came back' },
  { value: 'any', label: 'Anyone' },
];
export const situation = (c) => (c.status === 'back' ? 'back' : c.status === 'none' ? 'none' : c.streak > 1 ? 'repeat' : 'away');

// Best templates first for this client.
export function templatesFor(templates, c, channel) {
  const sit = situation(c);
  const rank = (t) =>
    t.for === sit ? 0 : (t.for === 'away' && sit === 'repeat') || (t.for === 'repeat' && sit === 'away') ? 1 : t.for === 'any' ? 2 : 3;
  return templates.filter((t) => t.channel === channel).sort((a, b) => rank(a) - rank(b));
}

// Is this template written for this client's situation?
export function templateFits(t, c) {
  const sit = situation(c);
  return t.for === 'any' || t.for === sit || (['away', 'repeat'].includes(t.for) && ['away', 'repeat'].includes(sit));
}

export function timeAway(c) {
  if (!c.lastVisit) return 'a while';
  const d = diffDays(c.lastVisit, today());
  return d < 14 ? 'over a week' : d < 28 ? 'a couple of weeks' : d < 45 ? 'about a month' : d < 75 ? 'over a month' : d < 120 ? 'a few months' : 'quite a while';
}

export const PLACEHOLDERS = [
  ['first', 'First name', (c) => firstName(c)],
  ['name', 'Full name', (c) => displayName(c)],
  ['membership', 'Membership group', (c) => c.groups[0] || 'membership'],
  ['pricing', 'Pricing option', (c) => c.options[0] || c.lastOpt || 'membership'],
  ['lastvisit', 'Last visit date', (c) => (c.lastVisit ? fmt(c.lastVisit, { noYear: c.lastVisit.slice(0, 4) === today().slice(0, 4) }) : 'a while')],
  ['timeaway', 'Time since last visit', (c) => timeAway(c)],
  ['class', 'Last class type', (c) => c.cat || ''],
  ['visits', 'Visits in 12 months', (c) => String(c.visits || 0)],
  ['expiry', 'Pricing option expiry', (c) => (c.expiry ? fmt(c.expiry) : '')],
  ['sender', 'Your name', (c, sender) => sender || 'the KWC team'],
];

export function fillTemplate(text, c, sender) {
  const v = Object.fromEntries(PLACEHOLDERS.map(([k, , f]) => [k, f(c, sender)]));
  return String(text || '')
    .replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m))
    .replace(/\s*\(\s*\)/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/ ([,.!?])/g, '$1');
}

export const DEFAULT_TEMPLATES = [
  {
    id: 'tpl-sms-away', channel: 'sms', for: 'away', name: 'Missed you', subject: '',
    body: "Hi {first}! It's {sender} from Kilmore Wellness Centre 😊 We noticed your last visit was {lastvisit} ({class}), so it's been {timeaway} since we've seen you. Your {pricing} is still active, so is everything okay? Would you like me to book your next class? Just reply here.",
  },
  {
    id: 'tpl-sms-repeat', channel: 'sms', for: 'repeat', name: 'Second check-in', subject: '',
    body: "Hi {first}, {sender} from Kilmore Wellness Centre again 👋 Your last visit was {lastvisit} ({class}), so it's been {timeaway}. Your {pricing} is still active. Is there anything that would make it easier to get to class, like a different time or class type? Reply here and I'll help you book in.",
  },
  {
    id: 'tpl-sms-none', channel: 'sms', for: 'none', name: "We'd love to see you back", subject: '',
    body: "Hi {first}, it's {sender} from Kilmore Wellness Centre. We haven't seen you in the studio in the last 12 months, but your {pricing} is still active and we'd love to have you back! Reply here and I'll help you find a class time that suits your week.",
  },
  {
    id: 'tpl-sms-back', channel: 'sms', for: 'back', name: 'Welcome back', subject: '',
    body: "Hi {first}, it was so lovely to see you back at KWC on {lastvisit}! 🙌 Let me know if you'd like a hand booking your next {class} class. {sender}",
  },
  {
    id: 'tpl-email-away', channel: 'email', for: 'away', name: 'Checking in', subject: "We've missed you at KWC, {first}",
    body: "Hi {first},\n\nI hope you're well! I noticed your last visit was {lastvisit} ({class}), so it's been {timeaway} since we've seen you in the studio.\n\nYour {pricing} is still active and we'd love to see you back. If your routine has changed, just reply and let me know what times suit you and I'll help you book in.\n\nIf anything is getting in the way, like an injury, a busy patch or a change in plans, let us know. We're always happy to help.\n\nSee you soon,\n{sender}\nKilmore Wellness Centre",
  },
  {
    id: 'tpl-email-none', channel: 'email', for: 'none', name: "We'd love to have you back", subject: '{first}, your KWC membership is waiting for you',
    body: "Hi {first},\n\nIt's {sender} from Kilmore Wellness Centre. We haven't seen you in the studio in the last 12 months, but your {pricing} is still active and we'd love to welcome you back.\n\nIf you're not sure where to start, reply to this email and I'll help you pick a class and time that fit your week.\n\nWarm regards,\n{sender}\nKilmore Wellness Centre",
  },
];

// good: counts as "Replied or booked" on the Follow-ups page.
export const DEFAULT_OUTCOMES = [
  { id: 'out-noreply', name: 'No reply yet', good: false },
  { id: 'out-replied', name: 'Replied', good: true },
  { id: 'out-booked', name: 'Booked back in', good: true },
  { id: 'out-hold', name: 'Away, injured or on hold', good: false },
  { id: 'out-cancel', name: 'Wants to cancel', good: false },
];
