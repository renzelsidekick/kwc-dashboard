// All /api/* requests for the dashboard. Runs as a Cloudflare Pages Function.
// Needs a D1 database bound as DB, and the ADMIN_EMAIL variable (the first admin's email).
import * as db from '../_lib/db.js';
import {
  COOKIE,
  SESSION_DAYS,
  canEdit,
  canRead,
  cleanPermissions,
  effectivePermissions,
  hashPassword,
  keepContacts,
  leadVisible,
  normaliseEmail,
  randomHex,
  sha256,
  stripContacts,
  validEmail,
  validPassword,
  verifyPassword,
} from '../_lib/auth.js';
import { REFERENCES, SETTINGS_LISTS, cleanRecord, cleanSettings, emptyData, newId, normalise } from '../../src/dataShape.js';
import { sampleData } from '../../src/sampleData.js';

const MAX_FAILED = 8;
const LOCK_MINUTES = 15;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
const fail = (status, message) => {
  throw new HttpError(status, message);
};

const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers },
  });

function sessionCookie(token, maxAge) {
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

function readCookie(request) {
  const header = request.headers.get('Cookie') || '';
  const match = header.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`));
  return match ? match.slice(COOKIE.length + 1) : '';
}

async function body(request) {
  try {
    return await request.json();
  } catch {
    fail(400, 'The request was not valid.');
  }
}

const publicUser = (u) => ({
  id: u.id,
  email: u.email,
  name: u.name,
  role: u.role,
  staffId: u.staff_id,
  active: u.active,
  permissions: effectivePermissions(u),
});

async function currentUser(env, request) {
  const token = readCookie(request);
  if (!token) return null;
  const tokenHash = await sha256(token);
  const session = await db.getSession(env.DB, tokenHash);
  if (!session) return null;
  const user = await db.getUserById(env.DB, session.user_id);
  if (!user || !user.active) return null;
  return { user, tokenHash };
}

async function startSession(env, user) {
  const token = randomHex(32);
  const expires = Date.now() + SESSION_DAYS * 86400000;
  await db.createSession(env.DB, await sha256(token), user.id, expires);
  return sessionCookie(token, SESSION_DAYS * 86400);
}

// ---------- What each person is allowed to see ----------
async function visibleData(env, user) {
  const perms = effectivePermissions(user);
  const settings = (await db.getSettings(env.DB)) || emptyData().settings;
  const out = { settings, members: [], leads: [] };
  for (const kind of ['members', 'leads']) {
    if (!canRead(perms, kind)) continue;
    let rows = await db.listRecords(env.DB, kind);
    if (kind === 'leads') rows = rows.filter((l) => leadVisible(user, perms, l));
    if (!perms.contactDetails) rows = rows.map(stripContacts);
    out[kind] = rows;
  }
  return out;
}

const requireAdmin = (user) => user.role !== 'admin' && fail(403, 'Only an admin can do that.');

// ---------- Routes ----------
async function route(env, request, path) {
  const method = request.method;
  const D = env.DB;

  if (!D) fail(500, 'The database is not connected. In Cloudflare, add a D1 binding named DB to this Pages project.');
  await db.ensureSchema(D);

  // Stop other websites from sending requests on a signed-in person's behalf.
  if (method !== 'GET' && !(request.headers.get('Content-Type') || '').includes('application/json')) {
    fail(415, 'Requests must be JSON.');
  }

  // --- Public routes ---
  if (path === 'session' && method === 'GET') {
    const needsSetup = (await db.userCount(D)) === 0;
    const auth = needsSetup ? null : await currentUser(env, request);
    return json({ needsSetup, adminEmailSet: !!env.ADMIN_EMAIL, user: auth ? publicUser(auth.user) : null });
  }

  if (path === 'setup' && method === 'POST') {
    if ((await db.userCount(D)) > 0) fail(409, 'The admin account already exists. Please sign in.');
    const adminEmail = normaliseEmail(env.ADMIN_EMAIL);
    if (!adminEmail) fail(400, 'Set the ADMIN_EMAIL variable in Cloudflare first, then try again.');
    const b = await body(request);
    const email = normaliseEmail(b.email);
    if (email !== adminEmail) fail(403, 'That email is not the admin email set up in Cloudflare.');
    if (!validPassword(b.password)) fail(400, 'Use a password of at least 8 characters.');
    const { hash, salt } = await hashPassword(b.password);
    const user = {
      id: newId('user'),
      email,
      name: String(b.name || '').trim().slice(0, 100) || 'Admin',
      role: 'admin',
      permissions: {},
      staff_id: '',
      password_hash: hash,
      salt,
      active: true,
    };
    await db.insertUser(D, user);
    await db.seedIfEmpty(D);
    const cookie = await startSession(env, user);
    return json({ user: publicUser({ ...user, active: true }) }, 200, { 'Set-Cookie': cookie });
  }

  if (path === 'login' && method === 'POST') {
    const b = await body(request);
    const email = normaliseEmail(b.email);
    const user = await db.getUserByEmail(D, email);
    const generic = 'That email and password do not match.';
    if (!user) {
      await hashPassword(String(b.password || ''), '00'.repeat(16)); // same timing as a real check
      fail(401, generic);
    }
    if (user.locked_until > Date.now()) fail(429, `Too many attempts. Try again in ${LOCK_MINUTES} minutes.`);
    const ok = await verifyPassword(String(b.password || ''), user.password_hash, user.salt);
    if (!ok) {
      const failed = user.failed_logins + 1;
      await db.updateUser(D, user.id, failed >= MAX_FAILED ? { failed_logins: 0, locked_until: Date.now() + LOCK_MINUTES * 60000 } : { failed_logins: failed });
      fail(401, generic);
    }
    if (!user.active) fail(403, 'This account has been turned off. Ask your admin.');
    await db.updateUser(D, user.id, { failed_logins: 0, locked_until: 0 });
    const cookie = await startSession(env, user);
    return json({ user: publicUser(user) }, 200, { 'Set-Cookie': cookie });
  }

  if (path === 'logout' && method === 'POST') {
    const token = readCookie(request);
    if (token) await db.deleteSession(D, await sha256(token));
    return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie('', 0) });
  }

  // --- Everything below needs a signed-in person ---
  const auth = await currentUser(env, request);
  if (!auth) fail(401, 'Please sign in.');
  const { user, tokenHash } = auth;
  const perms = effectivePermissions(user);

  if (path === 'data' && method === 'GET') {
    return json(await visibleData(env, user));
  }

  if (path === 'me/password' && method === 'POST') {
    const b = await body(request);
    if (!(await verifyPassword(String(b.currentPassword || ''), user.password_hash, user.salt))) fail(400, 'Your current password is not right.');
    if (!validPassword(b.newPassword)) fail(400, 'Use a new password of at least 8 characters.');
    const { hash, salt } = await hashPassword(b.newPassword);
    await db.updateUser(D, user.id, { password_hash: hash, salt });
    await db.deleteUserSessions(D, user.id, tokenHash); // sign out other devices
    return json({ ok: true });
  }

  // Members and leads: /records/:kind/:id
  const rec = path.match(/^records\/(members|leads)(?:\/([^/]+))?$/);
  if (rec) {
    const kind = rec[1];
    const id = rec[2] ? decodeURIComponent(rec[2]) : '';
    if (!canEdit(perms, kind)) fail(403, 'You can view this, but not change it.');

    if (method === 'PUT' || method === 'POST') {
      let record = cleanRecord(kind, { ...(await body(request)), id: id || undefined });
      const existing = await db.getRecord(D, kind, record.id);
      if (kind === 'leads' && perms.leadScope === 'own') {
        if (existing && !leadVisible(user, perms, existing)) fail(403, 'This lead belongs to someone else.');
        record.ownerId = user.staff_id;
      }
      if (!perms.contactDetails) record = keepContacts(record, existing);
      await db.recordStatement(D, kind, record).run();
      return json({ record: perms.contactDetails ? record : stripContacts(record) });
    }

    if (method === 'DELETE' && id) {
      const existing = await db.getRecord(D, kind, id);
      if (kind === 'leads' && existing && !leadVisible(user, perms, existing)) fail(403, 'This lead belongs to someone else.');
      await db.deleteRecord(D, kind, id);
      return json({ ok: true });
    }
  }

  // --- Admin only ---
  if (path === 'settings' && method === 'PUT') {
    requireAdmin(user);
    const settings = cleanSettings(await body(request));
    await db.settingsStatement(D, settings).run();
    return json({ settings });
  }

  // Delete a settings item and move the records that used it.
  if (path === 'settings/delete-item' && method === 'POST') {
    requireAdmin(user);
    const b = await body(request);
    if (!SETTINGS_LISTS.includes(b.listKey)) fail(400, 'Unknown list.');
    const settings = (await db.getSettings(D)) || emptyData().settings;
    settings[b.listKey] = settings[b.listKey].filter((x) => x.id !== b.id);
    const replacement = settings[b.listKey].some((x) => x.id === b.replacementId) ? b.replacementId : '';
    const ref = REFERENCES[b.listKey];
    const stmts = [db.settingsStatement(D, settings)];
    for (const r of await db.listRecords(D, ref.collection)) {
      if (r[ref.field] === b.id) stmts.push(db.recordStatement(D, ref.collection, { ...r, [ref.field]: replacement }));
    }
    await D.batch(stmts);
    return json({ ok: true });
  }

  if (path === 'export' && method === 'GET') {
    requireAdmin(user);
    return json({
      settings: await db.getSettings(D),
      members: await db.listRecords(D, 'members'),
      leads: await db.listRecords(D, 'leads'),
    });
  }

  if (path === 'import' && method === 'POST') {
    requireAdmin(user);
    await db.replaceAll(D, normalise(await body(request)));
    return json({ ok: true });
  }

  if (path === 'reset-sample' && method === 'POST') {
    requireAdmin(user);
    await db.replaceAll(D, sampleData());
    return json({ ok: true });
  }

  if (path === 'clear' && method === 'POST') {
    requireAdmin(user);
    await db.replaceAll(D, emptyData());
    return json({ ok: true });
  }

  // --- Team (people who can sign in) ---
  if (path === 'users' && method === 'GET') {
    requireAdmin(user);
    return json({ users: (await db.listUsers(D)).map(publicUser) });
  }

  if (path === 'users' && method === 'POST') {
    requireAdmin(user);
    const b = await body(request);
    const email = normaliseEmail(b.email);
    if (!validEmail(email)) fail(400, 'Enter a valid email address.');
    if (await db.getUserByEmail(D, email)) fail(409, 'Someone with that email already has an account.');
    if (!validPassword(b.password)) fail(400, 'Use a password of at least 8 characters.');
    const { hash, salt } = await hashPassword(b.password);
    const created = {
      id: newId('user'),
      email,
      name: String(b.name || '').trim().slice(0, 100),
      role: b.role === 'admin' ? 'admin' : 'staff',
      permissions: cleanPermissions(b.permissions),
      staff_id: String(b.staffId || '').slice(0, 100),
      password_hash: hash,
      salt,
      active: b.active !== false,
    };
    await db.insertUser(D, created);
    return json({ user: publicUser(created) });
  }

  const userMatch = path.match(/^users\/([^/]+)$/);
  if (userMatch) {
    requireAdmin(user);
    const target = await db.getUserById(D, decodeURIComponent(userMatch[1]));
    if (!target) fail(404, 'That person was not found.');
    const admins = (await db.listUsers(D)).filter((u) => u.role === 'admin' && u.active);
    const isLastAdmin = target.role === 'admin' && target.active && admins.length <= 1;

    if (method === 'PUT') {
      const b = await body(request);
      const fields = {};
      if (b.name !== undefined) fields.name = String(b.name).trim().slice(0, 100);
      if (b.email !== undefined) {
        const email = normaliseEmail(b.email);
        if (!validEmail(email)) fail(400, 'Enter a valid email address.');
        const other = await db.getUserByEmail(D, email);
        if (other && other.id !== target.id) fail(409, 'Someone else already uses that email.');
        fields.email = email;
      }
      if (b.role !== undefined) {
        const role = b.role === 'admin' ? 'admin' : 'staff';
        if (role !== 'admin' && isLastAdmin) fail(400, 'You need at least one admin.');
        fields.role = role;
      }
      if (b.active !== undefined) {
        if (!b.active && isLastAdmin) fail(400, 'You cannot turn off the only admin.');
        fields.active = !!b.active;
      }
      if (b.permissions !== undefined) fields.permissions = cleanPermissions(b.permissions);
      if (b.staffId !== undefined) fields.staff_id = String(b.staffId).slice(0, 100);
      if (b.password) {
        if (!validPassword(b.password)) fail(400, 'Use a password of at least 8 characters.');
        Object.assign(fields, await hashPassword(b.password).then(({ hash, salt }) => ({ password_hash: hash, salt })));
        fields.failed_logins = 0;
        fields.locked_until = 0;
      }
      await db.updateUser(D, target.id, fields);
      // Changing access, a password or turning someone off signs them out everywhere else.
      if (fields.password_hash || fields.active === false) await db.deleteUserSessions(D, target.id, target.id === user.id ? tokenHash : '');
      return json({ user: publicUser(await db.getUserById(D, target.id)) });
    }

    if (method === 'DELETE') {
      if (target.id === user.id) fail(400, 'You cannot delete your own account.');
      if (isLastAdmin) fail(400, 'You need at least one admin.');
      await db.deleteUserSessions(D, target.id);
      await D.prepare('DELETE FROM users WHERE id = ?').bind(target.id).run();
      return json({ ok: true });
    }
  }

  fail(404, 'Not found.');
}

export async function onRequest({ request, env, params }) {
  const path = (params.path || []).join('/');
  try {
    return await route(env, request, path);
  } catch (err) {
    if (err instanceof HttpError) return json({ error: err.message }, err.status);
    console.error(err);
    return json({ error: 'Something went wrong on the server. Please try again.' }, 500);
  }
}
