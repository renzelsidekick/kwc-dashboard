// Passwords, sessions and permissions for the dashboard API.

const enc = new TextEncoder();
const PBKDF2_ITERATIONS = 100000; // the most Cloudflare Workers allows
export const SESSION_DAYS = 30;
export const COOKIE = 'kwc_session';

const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
export const randomHex = (bytes = 16) => toHex(crypto.getRandomValues(new Uint8Array(bytes)));

export async function hashPassword(password, saltHex = randomHex(16)) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const salt = new Uint8Array(saltHex.match(/../g).map((h) => parseInt(h, 16)));
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PBKDF2_ITERATIONS }, key, 256);
  return { hash: toHex(bits), salt: saltHex };
}

export async function verifyPassword(password, hash, salt) {
  const check = await hashPassword(password, salt);
  // constant-time compare
  if (check.hash.length !== hash.length) return false;
  let diff = 0;
  for (let i = 0; i < hash.length; i++) diff |= check.hash.charCodeAt(i) ^ hash.charCodeAt(i);
  return diff === 0;
}

export const sha256 = async (text) => toHex(await crypto.subtle.digest('SHA-256', enc.encode(text)));

export function validPassword(pw) {
  return typeof pw === 'string' && pw.length >= 8 && pw.length <= 200;
}

export const normaliseEmail = (e) => String(e || '').trim().toLowerCase();
export const validEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

// ---------- Permissions ----------
// role 'admin' can do everything. Staff permissions:
//   overview: 'view' | 'none'
//   pipeline: 'edit' | 'view' | 'none'
//   members:  'edit' | 'view' | 'none'
//   leadScope: 'all' | 'own'   (own = only leads whose owner is the person's staff name)
//   contactDetails: true | false  (see email and phone numbers)
export const DEFAULT_PERMISSIONS = {
  overview: 'view',
  pipeline: 'edit',
  members: 'view',
  leadScope: 'all',
  contactDetails: true,
};

const pick = (v, allowed, fallback) => (allowed.includes(v) ? v : fallback);

export function cleanPermissions(p = {}) {
  return {
    overview: pick(p.overview, ['view', 'none'], DEFAULT_PERMISSIONS.overview),
    pipeline: pick(p.pipeline, ['edit', 'view', 'none'], DEFAULT_PERMISSIONS.pipeline),
    members: pick(p.members, ['edit', 'view', 'none'], DEFAULT_PERMISSIONS.members),
    leadScope: pick(p.leadScope, ['all', 'own'], DEFAULT_PERMISSIONS.leadScope),
    contactDetails: p.contactDetails === undefined ? DEFAULT_PERMISSIONS.contactDetails : !!p.contactDetails,
  };
}

const ALL = { overview: 'view', pipeline: 'edit', members: 'edit', leadScope: 'all', contactDetails: true };

export function effectivePermissions(user) {
  return user.role === 'admin' ? { ...ALL } : cleanPermissions(user.permissions);
}

export const COLLECTION_AREA = { leads: 'pipeline', members: 'members' };

// People only receive the records for areas they can open. The overview shows
// numbers from those same records, so it never reveals anything extra.
export const canRead = (perms, kind) => perms[COLLECTION_AREA[kind]] !== 'none';

export const canEdit = (perms, kind) => perms[COLLECTION_AREA[kind]] === 'edit';

export function leadVisible(user, perms, lead) {
  if (perms.leadScope !== 'own') return true;
  return !!user.staff_id && lead.ownerId === user.staff_id;
}

const CONTACT_FIELDS = ['email', 'phone'];

export function stripContacts(record) {
  const copy = { ...record };
  for (const f of CONTACT_FIELDS) if (copy[f]) copy[f] = '';
  copy._contactsHidden = true;
  return copy;
}

// When someone can't see contact details, keep the stored values on save.
export function keepContacts(incoming, existing) {
  const out = { ...incoming };
  for (const f of CONTACT_FIELDS) out[f] = existing?.[f] ?? '';
  return out;
}
