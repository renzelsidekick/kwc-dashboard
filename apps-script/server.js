// KWC Dashboard · Google Sheet backend (Apps Script).
// This file is bundled into apps-script/Code.gs by `npm run build:script`.
// Edit this file, not Code.gs.
//
// Data lives in the Google Sheet this script is attached to:
//   Users     people who can sign in (passwords are hashed, never stored as typed)
//   Sessions  who is signed in
//   Records   members and leads (one row each)
//   Meta      settings
//   Log       activity log
//   RF Weeks, RF Clients, RF Follow-ups   the red flag report
// Tabs are created automatically the first time they're needed.

import { REFERENCES, SETTINGS_LISTS, cleanRecord, cleanSettings, emptyData, newId, normalise } from '../src/dataShape.js';
import { sampleData } from '../src/sampleData.js';
import { MAX_WEEKS, addDays, cleanClients, cleanFollow, displayName, isDay, weekLabel } from '../src/redflag/logic.js';

/* global SpreadsheetApp, UrlFetchApp, PropertiesService, LockService, Utilities, ContentService */

// ---------- Settings ----------
const HASH_ROUNDS = 1000;
const SESSION_DAYS = 30;
const MAX_FAILED = 8;
const LOCK_MINUTES = 15;

const TABS = {
  Users: ['id', 'username', 'name', 'role', 'permissions', 'staff_id', 'password_hash', 'salt', 'active', 'failed_logins', 'locked_until', 'created_at', 'pending'],
  Sessions: ['token_hash', 'user_id', 'expires'],
  Records: ['kind', 'id', 'data', 'updated_at'],
  Meta: ['key', 'value'],
  Log: ['time', 'username', 'action', 'details'],
  // Weeks are stored as "w2026-12-08" so Google Sheets doesn't turn them into dates.
  'RF Weeks': ['week', 'data', 'updated_at'],
  'RF Clients': ['id', 'week', 'data'],
  'RF Follow-ups': ['id', 'week', 'data', 'updated_at'],
};

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const fail = (status, message) => {
  throw new HttpError(status, message);
};

// ---------- Sheet helpers ----------
let book;
const ss = () => (book = book || SpreadsheetApp.getActiveSpreadsheet());

const checkedHeaders = {};
function tab(name) {
  let sh = ss().getSheetByName(name);
  if (!sh) {
    sh = ss().insertSheet(name);
    sh.getRange(1, 1, 1, TABS[name].length).setValues([TABS[name]]);
    sh.setFrozenRows(1);
    if (name === 'Users' || name === 'Sessions') sh.hideSheet();
  } else if (!checkedHeaders[name]) {
    // tabs made by an older version get any new column headings
    const have = sh.getRange(1, 1, 1, TABS[name].length).getValues()[0];
    if (have.some((h, i) => h !== TABS[name][i])) sh.getRange(1, 1, 1, TABS[name].length).setValues([TABS[name]]);
  }
  checkedHeaders[name] = true;
  return sh;
}

// All rows of a tab as objects, each remembering its sheet row number.
function readAll(name) {
  const sh = tab(name);
  const last = sh.getLastRow();
  if (last < 2) return [];
  const cols = TABS[name];
  const values = sh.getRange(2, 1, last - 1, cols.length).getValues();
  return values.map((row, i) => {
    const o = { _row: i + 2 };
    cols.forEach((c, j) => (o[c] = row[j]));
    return o;
  });
}

const toRow = (name, o) => TABS[name].map((c) => (o[c] === undefined || o[c] === null ? '' : o[c]));

function writeRow(name, o) {
  const sh = tab(name);
  if (o._row) sh.getRange(o._row, 1, 1, TABS[name].length).setValues([toRow(name, o)]);
  else sh.appendRow(toRow(name, o));
}

// Delete rows (bottom first, so row numbers stay right).
function deleteRows(name, rows) {
  const sh = tab(name);
  rows.map((r) => r._row).sort((a, b) => b - a).forEach((n) => sh.deleteRow(n));
}

function replaceAllRows(name, objects) {
  const sh = tab(name);
  const last = sh.getLastRow();
  if (last > 1) sh.getRange(2, 1, last - 1, TABS[name].length).clearContent();
  if (last > 2) sh.deleteRows(3, last - 2); // keep one empty row so the tab stays tidy
  if (objects.length) sh.getRange(2, 1, objects.length, TABS[name].length).setValues(objects.map((o) => toRow(name, o)));
}

function withLock(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

// ---------- Crypto ----------
const hex = (bytes) => bytes.map((b) => ((b < 0 ? b + 256 : b).toString(16)).padStart(2, '0')).join('');
const randomHex = () => (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
// Hashes start with a letter so Google Sheets never mistakes them for numbers.
const sha256 = (text) => 't' + hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8));

function hashPassword(password, salt = 's' + randomHex()) {
  let h = salt + ':' + password;
  for (let i = 0; i < HASH_ROUNDS; i++) h = hex(Utilities.computeHmacSha256Signature(h, salt, Utilities.Charset.UTF_8));
  return { hash: 'h' + h, salt };
}
function verifyPassword(password, hash, salt) {
  const check = hashPassword(password, salt).hash;
  let diff = check.length ^ hash.length;
  for (let i = 0; i < Math.min(check.length, hash.length); i++) diff |= check.charCodeAt(i) ^ hash.charCodeAt(i);
  return diff === 0;
}

const validPassword = (pw) => typeof pw === 'string' && pw.length >= 8 && pw.length <= 200;
// Usernames: 3 to 60 letters, numbers, dots, dashes, underscores or @ (an email works too).
const normaliseUsername = (u) => String(u || '').trim().toLowerCase();
const validUsername = (u) => /^[a-z0-9._@+-]{3,60}$/.test(u);

// ---------- Permissions ----------
const DEFAULT_PERMISSIONS = { overview: 'view', pipeline: 'edit', members: 'view', redflags: 'none', leadScope: 'all', contactDetails: true };
const pick = (v, allowed, fallback) => (allowed.includes(v) ? v : fallback);
function cleanPermissions(p = {}) {
  return {
    overview: pick(p.overview, ['view', 'none'], DEFAULT_PERMISSIONS.overview),
    pipeline: pick(p.pipeline, ['edit', 'view', 'none'], DEFAULT_PERMISSIONS.pipeline),
    members: pick(p.members, ['edit', 'view', 'none'], DEFAULT_PERMISSIONS.members),
    // edit: upload reports, remove clients, delete weeks and record follow-ups
    // followup: record follow-ups only
    redflags: pick(p.redflags, ['edit', 'followup', 'view', 'none'], DEFAULT_PERMISSIONS.redflags),
    leadScope: pick(p.leadScope, ['all', 'own'], DEFAULT_PERMISSIONS.leadScope),
    contactDetails: p.contactDetails === undefined ? true : !!p.contactDetails,
  };
}
const ALL = { overview: 'view', pipeline: 'edit', members: 'edit', redflags: 'edit', leadScope: 'all', contactDetails: true };
const permsOf = (u) => (u.role === 'admin' ? { ...ALL } : cleanPermissions(u.permissions));
const AREA = { leads: 'pipeline', members: 'members' };
const canRead = (p, kind) => p[AREA[kind]] !== 'none';
const canEdit = (p, kind) => p[AREA[kind]] === 'edit';
const ownsLead = (u, p, lead) => p.leadScope !== 'own' || (!!u.staff_id && lead.ownerId === u.staff_id);
// people who only see their own leads also see leads they've been asked to call
const leadVisible = (u, p, lead) => ownsLead(u, p, lead) || (!!u.staff_id && lead.callBy === u.staff_id);
function stripContacts(r) {
  return { ...r, email: '', phone: '', _contactsHidden: true };
}
const keepContacts = (incoming, existing) => ({ ...incoming, email: existing?.email ?? '', phone: existing?.phone ?? '' });

// ---------- Users and sessions ----------
function parseUser(row) {
  if (!row) return null;
  let permissions = {};
  try {
    permissions = JSON.parse(row.permissions || '{}');
  } catch {
    /* keep defaults */
  }
  return {
    ...row,
    username: String(row.username),
    staff_id: String(row.staff_id || ''),
    permissions,
    active: row.active === true || row.active === 'TRUE' || row.active === 1 || row.active === '1',
    pending: row.pending === true || row.pending === 'TRUE',
    failed_logins: Number(row.failed_logins) || 0,
    locked_until: Number(row.locked_until) || 0,
  };
}
const users = () => readAll('Users').map(parseUser);
function saveUser(u) {
  writeRow('Users', { ...u, permissions: JSON.stringify(u.permissions || {}), active: u.active ? 'TRUE' : 'FALSE', pending: u.pending ? 'TRUE' : 'FALSE' });
}

const publicUser = (u) => ({ id: u.id, username: u.username, name: String(u.name ?? ''), role: u.role, staffId: u.staff_id, active: u.active, pending: !!u.pending, permissions: permsOf(u), createdAt: Number(u.created_at) || 0 });

function startSession(user) {
  const token = randomHex();
  const now = Date.now();
  const sessions = readAll('Sessions');
  // tidy up expired sessions
  const expired = sessions.filter((s) => Number(s.expires) < now);
  if (expired.length) deleteRows('Sessions', expired);
  writeRow('Sessions', { token_hash: sha256(token), user_id: user.id, expires: now + SESSION_DAYS * 86400000 });
  return token;
}

function currentUser(token) {
  if (!token) return null;
  const tokenHash = sha256(String(token));
  const session = readAll('Sessions').find((s) => s.token_hash === tokenHash && Number(s.expires) > Date.now());
  if (!session) return null;
  const user = users().find((u) => u.id === session.user_id);
  if (!user || !user.active) return null;
  return { user, tokenHash };
}

function endSessions(userId, exceptHash = '') {
  deleteRows('Sessions', readAll('Sessions').filter((s) => s.user_id === userId && s.token_hash !== exceptHash));
}

// ---------- Settings and records ----------
function getSettings() {
  const row = readAll('Meta').find((r) => r.key === 'settings');
  return row ? cleanSettings(JSON.parse(row.value)) : null;
}
function saveSettings(settings) {
  const row = readAll('Meta').find((r) => r.key === 'settings');
  writeRow('Meta', { _row: row?._row, key: 'settings', value: JSON.stringify(settings) });
}

function listRecords(kind) {
  return readAll('Records')
    .filter((r) => r.kind === kind)
    .sort((a, b) => Number(b.updated_at) - Number(a.updated_at))
    .map((r) => JSON.parse(r.data));
}
function findRecordRow(kind, id) {
  return readAll('Records').find((r) => r.kind === kind && String(r.id) === String(id));
}
function saveRecord(kind, record, existingRow) {
  writeRow('Records', { _row: existingRow?._row, kind, id: record.id, data: JSON.stringify(record), updated_at: Date.now() });
}

function replaceAll(data) {
  const rows = [];
  const base = Date.now();
  for (const kind of ['members', 'leads']) {
    data[kind].forEach((r, i) => rows.push({ kind, id: r.id, data: JSON.stringify(r), updated_at: base - i }));
  }
  replaceAllRows('Records', rows);
  saveSettings(data.settings);
}

function visibleData(user) {
  const p = permsOf(user);
  const out = { settings: getSettings() || emptyData().settings, members: [], leads: [] };
  for (const kind of ['members', 'leads']) {
    if (!canRead(p, kind)) continue;
    let rows = listRecords(kind);
    if (kind === 'leads') rows = rows.filter((l) => leadVisible(user, p, l));
    if (!p.contactDetails) rows = rows.map(stripContacts);
    out[kind] = rows;
  }
  return out;
}

const recordName = (kind, r) => (kind === 'leads' ? r.name : [r.firstName, r.lastName].filter(Boolean).join(' '));
const requireAdmin = (u) => u.role !== 'admin' && fail(403, 'Only an admin can do that.');
const adminUsername = () => normaliseUsername(PropertiesService.getScriptProperties().getProperty('ADMIN_USERNAME'));

// ---------- Activity log ----------
const LOG_KEEP = 2000;
function log(username, action, details = '') {
  try {
    tab('Log').appendRow([new Date(), username || '', action, String(details).slice(0, 500)]);
    const sh = tab('Log');
    const extra = sh.getLastRow() - 1 - LOG_KEEP;
    if (extra > 50) sh.deleteRows(2, extra);
  } catch (err) {
    console.error(err);
  }
}
function readLog(limit = 300) {
  const sh = tab('Log');
  const last = sh.getLastRow();
  if (last < 2) return [];
  const n = Math.min(limit, last - 1);
  return sh
    .getRange(last - n + 1, 1, n, 4)
    .getValues()
    .reverse()
    .map(([time, username, action, details]) => ({ time: time instanceof Date ? time.getTime() : Number(new Date(time)), username: String(username), action: String(action), details: String(details) }));
}

// ---------- Red flag report ----------
const RF_WEEKS = 'RF Weeks';
const RF_CLIENTS = 'RF Clients';
const RF_FOLLOW = 'RF Follow-ups';
const wk = (start) => 'w' + start;
const unwk = (w) => String(w).replace(/^w/, '');
const parseJson = (text, fallback) => {
  try {
    return JSON.parse(text);
  } catch {
    return fallback;
  }
};
const RF_LEVEL = { none: 0, view: 1, followup: 2, edit: 3 };
const rfCan = (p, level) => RF_LEVEL[p.redflags] >= RF_LEVEL[level];
const requireRf = (p, level, message) => !rfCan(p, level) && fail(403, message);

function rfWeekRows() {
  return readAll(RF_WEEKS)
    .map((r) => ({ ...parseJson(r.data, {}), _row: r._row, start: unwk(r.week) }))
    .filter((w) => isDay(w.start))
    .sort((a, b) => b.start.localeCompare(a.start));
}
const rfClientRows = () => readAll(RF_CLIENTS).map((r) => ({ ...r, w: unwk(r.week) }));
const rfFollowRows = () => readAll(RF_FOLLOW).map((r) => ({ ...r, w: unwk(r.week) }));

function rfData(p, wanted) {
  const weeks = rfWeekRows();
  const clientsByWeek = {};
  rfClientRows().forEach((r) => {
    const c = parseJson(r.data, null);
    if (c) (clientsByWeek[r.w] = clientsByWeek[r.w] || []).push(c);
  });
  const follow = {};
  rfFollowRows().forEach((r) => {
    const key = String(r.id).slice(String(r.week).length + 1);
    (follow[r.w] = follow[r.w] || {})[key] = parseJson(r.data, {});
  });
  const week = weeks.some((w) => w.start === wanted) ? wanted : weeks[0]?.start || '';
  let clients = clientsByWeek[week] || [];
  if (!p.contactDetails) clients = clients.map((c) => ({ ...c, phone: '', email: '', _contactsHidden: true }));
  return {
    week,
    weeks: weeks.map((w) => ({
      start: w.start,
      end: addDays(w.start, 6),
      file: String(w.file || ''),
      importedAt: Number(w.importedAt) || 0,
      importedBy: String(w.importedBy || ''),
      total: Number(w.total) || 0,
      groups: w.groups && typeof w.groups === 'object' ? w.groups : {},
      // every client of every week, briefly, for streaks and history
      index: (clientsByWeek[w.start] || []).map((c) => [c.key, c.lastVisit || '']),
    })),
    clients,
    follow,
    canEmail: true, // tells the website this script can send emails
  };
}

function cleanGroups(g) {
  const out = {};
  if (g && typeof g === 'object') {
    Object.keys(g)
      .slice(0, 200)
      .forEach((k) => (out[String(k).slice(0, 200)] = Math.max(0, Number(g[k]) || 0)));
  }
  return out;
}

// Save one week's list, replacing that week if it was loaded before.
// follow (optional, from the KWC Hub transfer) is { clientKey: follow-up }.
function rfImportWeek(user, req) {
  const start = String(req.week || '');
  if (!isDay(start)) fail(400, 'That report has no valid week.');
  const clients = cleanClients(req.clients);
  if (!clients.length) fail(400, 'That report has no clients in it.');
  const now = Date.now();
  return withLock(() => {
    const weeks = rfWeekRows();
    const existing = weeks.find((w) => w.start === start);
    if (!existing && weeks.length >= MAX_WEEKS && start < weeks[MAX_WEEKS - 1].start) {
      fail(400, `The dashboard keeps the newest ${MAX_WEEKS} weeks, and that week is older than all of them.`);
    }
    const info = {
      file: String(req.file || '').slice(0, 200),
      importedAt: now,
      importedBy: user.username,
      total: Math.max(0, Number(req.total) || 0),
      groups: cleanGroups(req.groups),
    };
    writeRow(RF_WEEKS, { _row: existing?._row, week: wk(start), data: JSON.stringify(info), updated_at: now });

    // keep the newest weeks only
    const keepWeeks = new Set([start, ...weeks.map((w) => w.start)].sort().reverse().slice(0, MAX_WEEKS));
    const dropped = weeks.filter((w) => !keepWeeks.has(w.start));
    if (dropped.length) deleteRows(RF_WEEKS, dropped);

    const otherClients = rfClientRows().filter((r) => r.w !== start && keepWeeks.has(r.w));
    const newRows = clients.map((c) => ({ id: `${wk(start)}|${c.key}`, week: wk(start), data: JSON.stringify(c) }));
    replaceAllRows(RF_CLIENTS, [...otherClients, ...newRows]);

    const incoming = req.follow && typeof req.follow === 'object' ? req.follow : null;
    const follows = rfFollowRows();
    if (incoming || follows.some((r) => !keepWeeks.has(r.w))) {
      const keys = new Set(clients.map((c) => c.key));
      const kept = follows.filter((r) => keepWeeks.has(r.w) && !(incoming && r.w === start && incoming[String(r.id).slice(wk(start).length + 1)]));
      const added = incoming
        ? Object.keys(incoming)
            .filter((k) => keys.has(k))
            .map((k) => ({ id: `${wk(start)}|${k}`, week: wk(start), data: JSON.stringify(cleanFollow(incoming[k])), updated_at: now }))
        : [];
      replaceAllRows(RF_FOLLOW, [...kept, ...added]);
    }
    const label = weekLabel({ start, end: addDays(start, 6) });
    log(user.username, `${existing ? 'Replaced' : 'Uploaded'} red flag report`, `${label}: ${clients.length} clients${incoming ? ' (from KWC Hub)' : ''}`);
    return { week: start, replaced: !!existing, count: clients.length, dropped: dropped.map((w) => w.start) };
  });
}

function rfDeleteWeek(user, req) {
  const start = String(req.week || '');
  return withLock(() => {
    const row = rfWeekRows().find((w) => w.start === start);
    if (!row) return { ok: true };
    deleteRows(RF_WEEKS, [row]);
    replaceAllRows(RF_CLIENTS, rfClientRows().filter((r) => r.w !== start));
    replaceAllRows(RF_FOLLOW, rfFollowRows().filter((r) => r.w !== start));
    log(user.username, 'Deleted red flag week', weekLabel({ start, end: addDays(start, 6) }));
    return { ok: true };
  });
}

const FOLLOW_FIELDS = ['sms', 'email', 'call', 'outcome', 'outcomeName', 'note', 'cameBack', 'cameBackRemind', 'cameBackNote'];
// Applies one change to one client's follow-up. Call inside withLock.
function saveOneFollow(user, start, key, patch, clientRows, followRows) {
  const clientRow = clientRows.find((r) => r.id === `${wk(start)}|${key}`);
  if (!clientRow) fail(404, 'That client is no longer on this week’s list. Refresh the page.');
  const client = parseJson(clientRow.data, {});
  const row = followRows.find((r) => r.id === `${wk(start)}|${key}`);
  const before = cleanFollow(row ? parseJson(row.data, {}) : {});
  const next = { ...before };
  [...FOLLOW_FIELDS, 'removed', 'staff'].forEach((f) => f in patch && (next[f] = patch[f]));
  const follow = cleanFollow({ ...next, at: new Date().toISOString(), by: user.username });
  writeRow(RF_FOLLOW, { _row: row?._row, id: `${wk(start)}|${key}`, week: wk(start), data: JSON.stringify(follow), updated_at: Date.now() });
  const changes = [];
  ['sms', 'email', 'call'].forEach((ch) => {
    if (follow[ch] && !before[ch]) changes.push({ sms: 'SMS sent', email: 'Email sent', call: 'Called' }[ch]);
    if (!follow[ch] && before[ch]) changes.push({ sms: 'SMS sent', email: 'Email sent', call: 'Called' }[ch] + ' cleared');
  });
  if (follow.outcome !== before.outcome) changes.push(`Outcome: ${follow.outcomeName || 'not recorded'}`);
  if (follow.note !== before.note) changes.push('Note');
  if (follow.removed && !before.removed) changes.push('Removed from the list');
  if (!follow.removed && before.removed) changes.push('Put back on the list');
  if (follow.cameBack && !before.cameBack) changes.push(`Came back ${follow.cameBack}`);
  else if (follow.cameBack !== before.cameBack) changes.push(follow.cameBack ? `Came back date ${follow.cameBack}` : 'No longer marked came back');
  if (follow.cameBackRemind !== before.cameBackRemind && follow.cameBack) changes.push(follow.cameBackRemind ? `Reminder ${follow.cameBackRemind}` : 'Reminder cleared');
  if (follow.cameBackNote !== before.cameBackNote) changes.push('Came back note');
  if (follow.staff !== before.staff && follow.staff) changes.push(follow.staff === 'yes' ? 'Moved to staff' : 'Not staff, back on the list');
  return { follow, name: displayName(client), changes };
}

// ---------- Red flag emails ----------
// Google always sends as the account that owns a script, so a small separate script (Mailer.gs)
// in the sending account does it. It refuses unless it runs as the address chosen in Settings.
const EMAIL_RE = /^[^\s@,;:<>()"]+@[^\s@,;:<>()"]+\.[^\s@,;:<>()"]+$/;
const oneLine = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const escapeHtml = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const UNSURE = 'No clear answer from the mail script, so the email may have been sent. Check the Sent folder before trying again.';
function sendMail(to, subject, body, chosenFrom) {
  const settings = getSettings() || emptyData().settings;
  const from = String(chosenFrom ?? settings.rfFrom).trim().toLowerCase();
  if (!from) fail(400, 'Nothing was sent: an admin needs to fill in “Send red flag emails from” in Settings first.');
  const message = {
    to,
    subject,
    body,
    htmlBody: `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5">${escapeHtml(body).replace(/\r?\n/g, '<br>')}</div>`,
    name: oneLine(settings.studioName, 100) || 'KWC',
  };
  const props = PropertiesService.getScriptProperties();
  const url = String(props.getProperty('MAILER_URL') || '').trim();
  const key = String(props.getProperty('MAIL_KEY') || '').trim();
  if (!url || !key) fail(503, 'Nothing was sent: the mail script isn’t connected yet. Add MAILER_URL and MAIL_KEY to the dashboard’s script properties.');
  let answer;
  try {
    const res = UrlFetchApp.fetch(url, { method: 'post', contentType: 'application/json', payload: JSON.stringify({ ...message, from, key }), muteHttpExceptions: true });
    answer = JSON.parse(res.getContentText());
  } catch (err) {
    console.error(err);
    if (/permission|authoriz/i.test(String(err))) fail(503, 'Nothing was sent: the dashboard’s script isn’t allowed to reach the mail script yet. In Apps Script, choose “authoriseEmail”, click Run and allow it.');
    fail(500, UNSURE);
  }
  if (!answer.ok) fail(answer.status || 500, answer.error || UNSURE);
  return answer.left;
}

function rfSendEmail(user, p, req) {
  if (!p.contactDetails) fail(403, 'You need access to contact details to email clients.');
  const start = String(req.week || '');
  const key = String(req.key || '');
  const subject = oneLine(req.subject, 250);
  const body = String(req.body || '').trim();
  if (!subject) fail(400, 'Add a subject first.');
  if (!body) fail(400, 'Write a message first.');
  if (body.length > 20000) fail(400, 'That message is too long to email.');
  return withLock(() => {
    const clientRows = rfClientRows();
    const followRows = rfFollowRows();
    const id = `${wk(start)}|${key}`;
    const clientRow = clientRows.find((r) => r.id === id);
    if (!clientRow) fail(404, 'That client is no longer on this week’s list. Refresh the page.');
    // the address comes from the report, never from the request
    const to = String(parseJson(clientRow.data, {}).email || '').trim();
    if (!EMAIL_RE.test(to)) fail(400, 'Nothing was sent: this client has no valid email address in the report.');
    // stops a second email when someone else just sent one, or an earlier answer got lost
    const followRow = followRows.find((r) => r.id === id);
    const last = cleanFollow(followRow ? parseJson(followRow.data, {}) : {}).email;
    if (last && last !== String(req.seen || '')) fail(409, 'Nothing was sent: this client has already been marked as emailed. Check before sending another.');
    sendMail(to, subject, body);
    // From here on the email has gone, so a problem saving must not look like a failed send.
    try {
      const r = saveOneFollow(user, start, key, { email: new Date().toISOString() }, clientRows, followRows);
      log(user.username, 'Red flag email', `${r.name} (week of ${start}): ${subject}`);
      SpreadsheetApp.flush(); // saved before the lock is let go
      return { follow: r.follow };
    } catch (err) {
      console.error(err);
      return { follow: null };
    }
  });
}

function sendTestEmail(user, req) {
  const to = String(req.to || '').trim();
  if (!EMAIL_RE.test(to)) fail(400, 'Enter one email address for the test.');
  const left = sendMail(to, 'Test email from the KWC dashboard', 'Hi,\n\nThis is a test from the KWC dashboard. Red flag emails will come from this same address.\n\nNo client was emailed.', req.from);
  log(user.username, 'Sent a test email', to);
  return { left };
}

function checkFollowPatch(p, req) {
  const patch = req.patch && typeof req.patch === 'object' ? req.patch : {};
  if ('removed' in patch || 'staff' in patch) requireRf(p, 'edit', 'You can record follow-ups, but not take clients off the list.');
  return patch;
}

function rfSaveFollow(user, p, req) {
  const start = String(req.week || '');
  const key = String(req.key || '');
  const patch = checkFollowPatch(p, req);
  return withLock(() => {
    const r = saveOneFollow(user, start, key, patch, rfClientRows(), rfFollowRows());
    if (r.changes.length) log(user.username, 'Red flag follow-up', `${r.name} (week of ${start}): ${r.changes.join(', ')}`);
    return { follow: r.follow };
  });
}

// The same change for several ticked clients at once.
function rfSaveFollowMany(user, p, req) {
  const start = String(req.week || '');
  const keys = Array.isArray(req.keys) ? [...new Set(req.keys.map(String))].slice(0, 1000) : [];
  if (!keys.length) fail(400, 'Tick at least one client first.');
  const patch = checkFollowPatch(p, req);
  return withLock(() => {
    const clientRows = rfClientRows();
    const followRows = rfFollowRows();
    const follow = {};
    const names = [];
    let changes = [];
    keys.forEach((key) => {
      if (!clientRows.some((r) => r.id === `${wk(start)}|${key}`)) return;
      const r = saveOneFollow(user, start, key, patch, clientRows, followRows);
      follow[key] = r.follow;
      if (r.changes.length) { names.push(r.name); changes = r.changes; }
    });
    if (names.length) log(user.username, 'Red flag follow-up', `${names.length} clients (week of ${start}): ${changes.join(', ')}. ${names.slice(0, 20).join(', ')}${names.length > 20 ? '…' : ''}`);
    return { follow };
  });
}

// ---------- Actions ----------
// Each request is { action, token, ...fields }.
function handle(req) {
  const action = String(req.action || '');

  // --- Public ---
  if (action === 'session') {
    const needsSetup = users().length === 0;
    const auth = needsSetup ? null : currentUser(req.token);
    return { needsSetup, adminSet: !!adminUsername(), user: auth ? publicUser(auth.user) : null };
  }

  if (action === 'setup') {
    return withLock(() => {
      if (users().length > 0) fail(409, 'The admin account already exists. Please sign in.');
      const admin = adminUsername();
      if (!admin) fail(400, 'Add the ADMIN_USERNAME script property in Apps Script first, then try again.');
      const username = normaliseUsername(req.username);
      if (username !== admin) fail(403, 'That username is not the admin username set up in Apps Script.');
      if (!validPassword(req.password)) fail(400, 'Use a password of at least 8 characters.');
      const { hash, salt } = hashPassword(req.password);
      const user = {
        id: newId('user'),
        username,
        name: String(req.name || '').trim().slice(0, 100) || 'Admin',
        role: 'admin',
        permissions: {},
        staff_id: '',
        password_hash: hash,
        salt,
        active: true,
        failed_logins: 0,
        locked_until: 0,
        created_at: Date.now(),
      };
      saveUser(user);
      if (!getSettings()) replaceAll(sampleData());
      log(username, 'Created the admin account');
      return { user: publicUser(user), token: startSession(user) };
    });
  }

  if (action === 'login') {
    const username = normaliseUsername(req.username);
    const user = users().find((u) => u.username === username);
    const generic = 'That username and password do not match.';
    if (!user) {
      hashPassword(String(req.password || ''), '0'.repeat(64)); // same timing as a real check
      log(username, 'Failed sign-in', 'Unknown username');
      fail(401, generic);
    }
    if (user.locked_until > Date.now()) fail(429, `Too many attempts. Try again in ${LOCK_MINUTES} minutes.`);
    if (!verifyPassword(String(req.password || ''), String(user.password_hash), String(user.salt))) {
      withLock(() => {
        const failed = user.failed_logins + 1;
        saveUser(failed >= MAX_FAILED ? { ...user, failed_logins: 0, locked_until: Date.now() + LOCK_MINUTES * 60000 } : { ...user, failed_logins: failed });
        log(user.username, 'Failed sign-in', failed >= MAX_FAILED ? `Wrong password. Locked for ${LOCK_MINUTES} minutes` : 'Wrong password');
      });
      fail(401, generic);
    }
    if (!user.active) fail(403, user.pending ? 'Your account is waiting for your admin to approve it.' : 'This account has been turned off. Ask your admin.');
    return withLock(() => {
      if (user.failed_logins || user.locked_until) saveUser({ ...user, failed_logins: 0, locked_until: 0 });
      log(user.username, 'Signed in');
      return { user: publicUser(user), token: startSession(user) };
    });
  }

  // Anyone can ask for an account. It can't sign in until an admin approves it in Team.
  if (action === 'register') {
    return withLock(() => {
      const all = users();
      if (!all.length) fail(409, 'The admin account needs to be set up first.');
      if (all.filter((u) => u.pending).length >= 20) fail(429, 'There are already lots of requests waiting. Ask your admin to approve or decline them first.');
      const username = normaliseUsername(req.username);
      if (!validUsername(username)) fail(400, 'Usernames need 3 to 60 letters or numbers (dots, dashes and underscores are fine, no spaces).');
      if (all.some((u) => u.username === username)) fail(409, 'That username is already taken. Try another one.');
      const name = String(req.name || '').trim().slice(0, 100);
      if (!name) fail(400, 'Please enter your name.');
      if (!validPassword(req.password)) fail(400, 'Use a password of at least 8 characters.');
      const { hash, salt } = hashPassword(req.password);
      saveUser({
        id: newId('user'),
        username,
        name,
        role: 'staff',
        // nothing is visible until the admin chooses
        permissions: { overview: 'none', pipeline: 'none', members: 'none', redflags: 'none', leadScope: 'own', contactDetails: false },
        staff_id: '',
        password_hash: hash,
        salt,
        active: false,
        pending: true,
        failed_logins: 0,
        locked_until: 0,
        created_at: Date.now(),
      });
      log(username, 'Asked for an account', name);
      return { ok: true };
    });
  }

  if (action === 'logout') {
    if (req.token) {
      const tokenHash = sha256(String(req.token));
      const auth = currentUser(req.token);
      withLock(() => deleteRows('Sessions', readAll('Sessions').filter((s) => s.token_hash === tokenHash)));
      if (auth) log(auth.user.username, 'Signed out');
    }
    return { ok: true };
  }

  // --- Signed in ---
  const auth = currentUser(req.token);
  if (!auth) fail(401, 'Please sign in.');
  const { user, tokenHash } = auth;
  const p = permsOf(user);

  switch (action) {
    case 'data':
      return visibleData(user);

    case 'changePassword': {
      if (!verifyPassword(String(req.currentPassword || ''), String(user.password_hash), String(user.salt))) fail(400, 'Your current password is not right.');
      if (!validPassword(req.newPassword)) fail(400, 'Use a new password of at least 8 characters.');
      return withLock(() => {
        const { hash, salt } = hashPassword(req.newPassword);
        saveUser({ ...user, password_hash: hash, salt });
        endSessions(user.id, tokenHash); // sign out other devices
        log(user.username, 'Changed their password');
        return { ok: true };
      });
    }

    case 'saveRecord': {
      const kind = req.kind;
      if (!AREA[kind]) fail(400, 'Unknown record type.');
      if (!canEdit(p, kind)) fail(403, 'You can view this, but not change it.');
      return withLock(() => {
        let record = cleanRecord(kind, req.record);
        const row = findRecordRow(kind, record.id);
        const existing = row ? JSON.parse(row.data) : null;
        if (kind === 'leads' && p.leadScope === 'own') {
          if (existing && !leadVisible(user, p, existing)) fail(403, 'This lead belongs to someone else.');
          // a caller who isn't the owner can update the lead, but not take it over
          record.ownerId = existing && !ownsLead(user, p, existing) ? existing.ownerId : user.staff_id;
        }
        if (!p.contactDetails) record = keepContacts(record, existing);
        saveRecord(kind, record, row);
        log(user.username, `${row ? 'Edited' : 'Added'} ${kind === 'leads' ? 'lead' : 'member'}`, recordName(kind, record));
        return { record: p.contactDetails ? record : stripContacts(record) };
      });
    }

    case 'deleteRecord': {
      const kind = req.kind;
      if (!AREA[kind]) fail(400, 'Unknown record type.');
      if (!canEdit(p, kind)) fail(403, 'You can view this, but not change it.');
      return withLock(() => {
        const row = findRecordRow(kind, req.id);
        if (row) {
          if (kind === 'leads' && !ownsLead(user, p, JSON.parse(row.data))) fail(403, 'This lead belongs to someone else.');
          deleteRows('Records', [row]);
          log(user.username, `Deleted ${kind === 'leads' ? 'lead' : 'member'}`, recordName(kind, JSON.parse(row.data)));
        }
        return { ok: true };
      });
    }

    case 'rfData':
      requireRf(p, 'view', 'You do not have access to the red flag report.');
      return rfData(p, String(req.week || ''));

    case 'rfImportWeek':
      requireRf(p, 'edit', 'You can view the red flag report, but not upload to it.');
      if (req.follow && user.role !== 'admin') fail(403, 'Only an admin can transfer follow-ups.');
      return rfImportWeek(user, req);

    case 'rfDeleteWeek':
      requireRf(p, 'edit', 'You can view the red flag report, but not delete weeks.');
      return rfDeleteWeek(user, req);

    case 'rfSaveFollow':
      requireRf(p, 'followup', 'You can view the red flag report, but not record follow-ups.');
      return rfSaveFollow(user, p, req);
    case 'rfSaveFollowMany':
      requireRf(p, 'followup', 'You can view the red flag report, but not record follow-ups.');
      return rfSaveFollowMany(user, p, req);
    case 'rfSendEmail':
      requireRf(p, 'followup', 'You can view the red flag report, but not email clients.');
      return rfSendEmail(user, p, req);
  }

  // --- Admin only ---
  requireAdmin(user);
  switch (action) {
    case 'saveSettings':
      return withLock(() => {
        const settings = cleanSettings(req.settings);
        saveSettings(settings);
        log(user.username, 'Changed settings');
        return { settings };
      });

    case 'deleteSettingItem':
      return withLock(() => {
        if (!SETTINGS_LISTS.includes(req.listKey)) fail(400, 'Unknown list.');
        const settings = getSettings() || emptyData().settings;
        settings[req.listKey] = settings[req.listKey].filter((x) => x.id !== req.id);
        const replacement = settings[req.listKey].some((x) => x.id === req.replacementId) ? req.replacementId : '';
        saveSettings(settings);
        const ref = REFERENCES[req.listKey];
        if (ref) readAll('Records')
          .filter((r) => r.kind === ref.collection)
          .forEach((r) => {
            const rec = JSON.parse(r.data);
            if (rec[ref.field] === req.id) writeRow('Records', { ...r, data: JSON.stringify({ ...rec, [ref.field]: replacement }) });
          });
        log(user.username, 'Deleted a settings item', req.listKey);
        return { ok: true };
      });

    case 'testEmail':
      return sendTestEmail(user, req);

    case 'export':
      return { settings: getSettings(), members: listRecords('members'), leads: listRecords('leads') };

    case 'import':
      return withLock(() => (replaceAll(normalise(req.data)), log(user.username, 'Restored a backup'), { ok: true }));

    case 'resetSample':
      return withLock(() => (replaceAll(sampleData()), log(user.username, 'Reset to sample data'), { ok: true }));

    case 'clear':
      return withLock(() => (replaceAll(emptyData()), log(user.username, 'Deleted all data'), { ok: true }));

    case 'activity':
      return { entries: readLog(Math.min(Number(req.limit) || 300, 1000)) };

    case 'listUsers':
      return { users: users().map(publicUser) };

    case 'createUser':
      return withLock(() => {
        const username = normaliseUsername(req.username);
        if (!validUsername(username)) fail(400, 'Usernames need 3 to 60 letters or numbers (dots, dashes and underscores are fine, no spaces).');
        if (users().some((u) => u.username === username)) fail(409, 'That username is already taken.');
        if (!validPassword(req.password)) fail(400, 'Use a password of at least 8 characters.');
        const { hash, salt } = hashPassword(req.password);
        const created = {
          id: newId('user'),
          username,
          name: String(req.name || '').trim().slice(0, 100),
          role: req.role === 'admin' ? 'admin' : 'staff',
          permissions: cleanPermissions(req.permissions),
          staff_id: String(req.staffId || '').slice(0, 100),
          password_hash: hash,
          salt,
          active: req.active !== false,
          failed_logins: 0,
          locked_until: 0,
          created_at: Date.now(),
        };
        saveUser(created);
        log(user.username, 'Added a person', `${username} (${created.role})`);
        return { user: publicUser(created) };
      });

    case 'updateUser':
      return withLock(() => {
        const all = users();
        const target = all.find((u) => u.id === req.id);
        if (!target) fail(404, 'That person was not found.');
        const admins = all.filter((u) => u.role === 'admin' && u.active);
        const isLastAdmin = target.role === 'admin' && target.active && admins.length <= 1;
        const next = { ...target };
        if (req.name !== undefined) next.name = String(req.name).trim().slice(0, 100);
        if (req.username !== undefined) {
          const username = normaliseUsername(req.username);
          if (!validUsername(username)) fail(400, 'Usernames need 3 to 60 letters or numbers (dots, dashes and underscores are fine, no spaces).');
          if (all.some((u) => u.username === username && u.id !== target.id)) fail(409, 'That username is already taken.');
          next.username = username;
        }
        if (req.role !== undefined) {
          next.role = req.role === 'admin' ? 'admin' : 'staff';
          if (next.role !== 'admin' && isLastAdmin) fail(400, 'You need at least one admin.');
        }
        if (req.active !== undefined) {
          if (!req.active && isLastAdmin) fail(400, 'You cannot turn off the only admin.');
          next.active = !!req.active;
          if (next.active) next.pending = false; // approved
        }
        if (req.permissions !== undefined) next.permissions = cleanPermissions(req.permissions);
        if (req.staffId !== undefined) next.staff_id = String(req.staffId).slice(0, 100);
        let newPassword = false;
        if (req.password) {
          if (!validPassword(req.password)) fail(400, 'Use a password of at least 8 characters.');
          Object.assign(next, hashPassword(req.password));
          next.password_hash = next.hash;
          delete next.hash;
          next.failed_logins = 0;
          next.locked_until = 0;
          newPassword = true;
        }
        saveUser(next);
        log(user.username, target.pending && !next.pending ? 'Approved an account' : 'Changed a person', `${next.username}${newPassword ? ' (new password)' : ''}${next.active ? '' : ' (turned off)'}`);
        if (newPassword || next.active === false) endSessions(target.id, target.id === user.id ? tokenHash : '');
        return { user: publicUser(next) };
      });

    case 'deleteUser':
      return withLock(() => {
        const all = users();
        const target = all.find((u) => u.id === req.id);
        if (!target) fail(404, 'That person was not found.');
        if (target.id === user.id) fail(400, 'You cannot delete your own account.');
        const admins = all.filter((u) => u.role === 'admin' && u.active);
        if (target.role === 'admin' && target.active && admins.length <= 1) fail(400, 'You need at least one admin.');
        endSessions(target.id);
        deleteRows('Users', [target]);
        log(user.username, 'Removed a person', target.username);
        return { ok: true };
      });
  }

  fail(404, 'Unknown action.');
}

// ---------- Entry points (called by Apps Script) ----------
const output = (body) => ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);

export function doGet() {
  return output({ ok: true, app: 'KWC Dashboard API', message: 'This is the KWC Dashboard data service. Open the dashboard on GitHub Pages.' });
}

// Run once from the Apps Script editor so Google asks for permission to reach the mail script. Sends nothing.
export function authoriseEmail() {
  UrlFetchApp.getRequest('https://script.google.com/');
  const props = PropertiesService.getScriptProperties();
  const missing = ['MAILER_URL', 'MAIL_KEY'].filter((k) => !props.getProperty(k));
  console.log(missing.length ? `Allowed. Still missing from Script properties: ${missing.join(', ')}` : 'Allowed, and the mail script is connected.');
}

export function doPost(e) {
  let req;
  try {
    req = JSON.parse(e.postData.contents);
  } catch {
    return output({ ok: false, status: 400, error: 'The request was not valid.' });
  }
  try {
    return output({ ok: true, data: handle(req) });
  } catch (err) {
    if (err instanceof HttpError) return output({ ok: false, status: err.status, error: err.message });
    console.error(err);
    return output({ ok: false, status: 500, error: 'Something went wrong in the Google Sheet. Please try again.' });
  }
}
