// D1 database access. Tables are created automatically on first use.
import { sampleData } from '../../src/sampleData.js';

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL DEFAULT 'staff',
    permissions TEXT NOT NULL DEFAULT '{}',
    staff_id TEXT NOT NULL DEFAULT '',
    password_hash TEXT NOT NULL,
    salt TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    failed_logins INTEGER NOT NULL DEFAULT 0,
    locked_until INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    expires INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS records (
    kind TEXT NOT NULL,
    id TEXT NOT NULL,
    data TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (kind, id)
  )`,
  `CREATE TABLE IF NOT EXISTS meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )`,
];

let ready = false;
export async function ensureSchema(db) {
  if (ready) return;
  await db.batch(SCHEMA.map((sql) => db.prepare(sql)));
  ready = true;
}

// ---------- Users ----------
export const parseUser = (row) => row && { ...row, permissions: JSON.parse(row.permissions || '{}'), active: !!row.active };

export async function userCount(db) {
  return (await db.prepare('SELECT COUNT(*) AS n FROM users').first()).n;
}
export async function getUserById(db, id) {
  return parseUser(await db.prepare('SELECT * FROM users WHERE id = ?').bind(id).first());
}
export async function getUserByEmail(db, email) {
  return parseUser(await db.prepare('SELECT * FROM users WHERE email = ?').bind(email).first());
}
export async function listUsers(db) {
  const { results } = await db.prepare('SELECT * FROM users ORDER BY created_at').all();
  return results.map(parseUser);
}
export async function insertUser(db, u) {
  await db
    .prepare(
      `INSERT INTO users (id, email, name, role, permissions, staff_id, password_hash, salt, active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(u.id, u.email, u.name, u.role, JSON.stringify(u.permissions), u.staff_id || '', u.password_hash, u.salt, u.active ? 1 : 0, Date.now())
    .run();
}
export async function updateUser(db, id, fields) {
  const cols = Object.keys(fields);
  if (!cols.length) return;
  const values = cols.map((c) => (c === 'permissions' ? JSON.stringify(fields[c]) : c === 'active' ? (fields[c] ? 1 : 0) : fields[c]));
  await db
    .prepare(`UPDATE users SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`)
    .bind(...values, id)
    .run();
}

// ---------- Sessions ----------
export async function createSession(db, tokenHash, userId, expires) {
  await db.prepare('INSERT INTO sessions (token_hash, user_id, expires) VALUES (?, ?, ?)').bind(tokenHash, userId, expires).run();
  // tidy up expired sessions now and then
  if (Math.random() < 0.1) await db.prepare('DELETE FROM sessions WHERE expires < ?').bind(Date.now()).run();
}
export async function getSession(db, tokenHash) {
  return db.prepare('SELECT * FROM sessions WHERE token_hash = ? AND expires > ?').bind(tokenHash, Date.now()).first();
}
export async function deleteSession(db, tokenHash) {
  await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
}
export async function deleteUserSessions(db, userId, exceptHash = '') {
  await db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').bind(userId, exceptHash).run();
}

// ---------- Settings and records ----------
export async function getSettings(db) {
  const row = await db.prepare("SELECT value FROM meta WHERE key = 'settings'").first();
  return row ? JSON.parse(row.value) : null;
}
export function settingsStatement(db, settings) {
  return db
    .prepare("INSERT INTO meta (key, value) VALUES ('settings', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value")
    .bind(JSON.stringify(settings));
}

export async function listRecords(db, kind) {
  const { results } = await db.prepare('SELECT data FROM records WHERE kind = ? ORDER BY updated_at DESC').bind(kind).all();
  return results.map((r) => JSON.parse(r.data));
}
export async function getRecord(db, kind, id) {
  const row = await db.prepare('SELECT data FROM records WHERE kind = ? AND id = ?').bind(kind, id).first();
  return row ? JSON.parse(row.data) : null;
}
export function recordStatement(db, kind, record, ts = Date.now()) {
  return db
    .prepare(
      `INSERT INTO records (kind, id, data, updated_at) VALUES (?, ?, ?, ?)
       ON CONFLICT(kind, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`
    )
    .bind(kind, record.id, JSON.stringify(record), ts);
}
export async function deleteRecord(db, kind, id) {
  await db.prepare('DELETE FROM records WHERE kind = ? AND id = ?').bind(kind, id).run();
}

// Replace all settings, members and leads in one go.
export async function replaceAll(db, data) {
  const stmts = [db.prepare('DELETE FROM records'), settingsStatement(db, data.settings)];
  for (const kind of ['members', 'leads']) {
    // keep the original order: newest first in the list = latest updated_at
    const base = Date.now() - data[kind].length;
    [...data[kind]].reverse().forEach((r, i) => stmts.push(recordStatement(db, kind, r, base + i)));
  }
  await db.batch(stmts);
}

export async function seedIfEmpty(db) {
  if (!(await getSettings(db))) await replaceAll(db, sampleData());
}
