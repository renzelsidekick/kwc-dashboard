var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// .wrangler/tmp/pages-c12Gdt/functionsWorker-0.27676035268345767.mjs
var __defProp2 = Object.defineProperty;
var __name2 = /* @__PURE__ */ __name((target, value) => __defProp2(target, "name", { value, configurable: true }), "__name");
function localDate(offsetDays = 0) {
  const d = /* @__PURE__ */ new Date();
  d.setDate(d.getDate() + offsetDays);
  const pad = /* @__PURE__ */ __name2((n) => String(n).padStart(2, "0"), "pad");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
__name(localDate, "localDate");
__name2(localDate, "localDate");
var isHexColour = /* @__PURE__ */ __name2((v) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v), "isHexColour");
var daysAgo = /* @__PURE__ */ __name2((n) => localDate(-n), "daysAgo");
var defaultSettings = {
  studioName: "KWC Wallan",
  tagline: "Kilmore Wellness Centre",
  currency: "AUD",
  brand: {
    navy: "#355499",
    coral: "#FF7450",
    peach: "#FDB89A",
    charcoal: "#231F20"
  },
  // type: "open" = still in progress, "won" = became a member, "lost" = did not convert
  stages: [
    { id: "stg-new", name: "New Leads", type: "open" },
    { id: "stg-trial", name: "Trial Started", type: "open" },
    { id: "stg-done", name: "Trial Completed", type: "open" },
    { id: "stg-won", name: "Won", type: "won" },
    { id: "stg-lost", name: "Abandoned", type: "lost" }
  ],
  membershipTypes: [
    { id: "mt-unl", name: "Unlimited Reformer", price: 65 },
    { id: "mt-8", name: "8 Classes / Month", price: 45 },
    { id: "mt-4", name: "4 Classes / Month", price: 30 },
    { id: "mt-kick", name: "28-Day Kickstarter", price: 99 }
  ],
  // countsAsActive: members in this status count towards "Active members"
  memberStatuses: [
    { id: "ms-active", name: "Active", countsAsActive: true },
    { id: "ms-paused", name: "Paused", countsAsActive: false },
    { id: "ms-cancel", name: "Cancelled", countsAsActive: false }
  ],
  leadSources: [
    { id: "src-web", name: "Website" },
    { id: "src-fb", name: "Facebook / Instagram" },
    { id: "src-ref", name: "Referral" },
    { id: "src-walk", name: "Walk-in" }
  ],
  staff: [
    { id: "st-renzel", name: "Renzel" },
    { id: "st-front", name: "Front desk" }
  ]
};
var sampleMembers = /* @__PURE__ */ __name2(() => [
  { id: "m1", firstName: "Olivia", lastName: "Bennett", email: "olivia@example.com", phone: "0400 111 222", membershipTypeId: "mt-unl", statusId: "ms-active", joinDate: daysAgo(210), notes: "Prefers morning classes." },
  { id: "m2", firstName: "Liam", lastName: "Nguyen", email: "liam@example.com", phone: "0400 222 333", membershipTypeId: "mt-8", statusId: "ms-active", joinDate: daysAgo(150), notes: "" },
  { id: "m3", firstName: "Charlotte", lastName: "Walker", email: "charlotte@example.com", phone: "0400 333 444", membershipTypeId: "mt-4", statusId: "ms-paused", joinDate: daysAgo(320), notes: "Paused while travelling." },
  { id: "m4", firstName: "Noah", lastName: "Patel", email: "noah@example.com", phone: "0400 444 555", membershipTypeId: "mt-unl", statusId: "ms-active", joinDate: daysAgo(40), notes: "" },
  { id: "m5", firstName: "Amelia", lastName: "O'Brien", email: "amelia@example.com", phone: "0400 555 666", membershipTypeId: "mt-8", statusId: "ms-cancel", joinDate: daysAgo(400), notes: "Moved interstate." },
  { id: "m6", firstName: "Jack", lastName: "Thompson", email: "jack@example.com", phone: "0400 666 777", membershipTypeId: "mt-kick", statusId: "ms-active", joinDate: daysAgo(12), notes: "Converted from trial." }
], "sampleMembers");
var sampleLeads = /* @__PURE__ */ __name2(() => [
  { id: "l1", name: "Isla Martin", email: "isla@example.com", phone: "0411 000 001", stageId: "stg-new", sourceId: "src-web", ownerId: "st-renzel", createdDate: daysAgo(1), lastContact: "", notes: "Asked about beginner reformer." },
  { id: "l2", name: "Mia Kelly", email: "mia@example.com", phone: "0411 000 002", stageId: "stg-new", sourceId: "src-fb", ownerId: "st-renzel", createdDate: daysAgo(2), lastContact: daysAgo(1), notes: "Missed call, SMS sent." },
  { id: "l3", name: "Ethan Ross", email: "ethan@example.com", phone: "0411 000 003", stageId: "stg-trial", sourceId: "src-ref", ownerId: "st-renzel", createdDate: daysAgo(6), lastContact: daysAgo(2), notes: "Referred by Olivia B." },
  { id: "l4", name: "Grace Lee", email: "grace@example.com", phone: "0411 000 004", stageId: "stg-trial", sourceId: "src-web", ownerId: "st-front", createdDate: daysAgo(9), lastContact: daysAgo(3), notes: "" },
  { id: "l5", name: "Henry Clarke", email: "henry@example.com", phone: "0411 000 005", stageId: "stg-done", sourceId: "src-walk", ownerId: "st-renzel", createdDate: daysAgo(30), lastContact: daysAgo(2), notes: "Loved the trial, thinking about 8-class pack." },
  { id: "l6", name: "Jack Thompson", email: "jack@example.com", phone: "0400 666 777", stageId: "stg-won", sourceId: "src-fb", ownerId: "st-renzel", createdDate: daysAgo(40), lastContact: daysAgo(12), notes: "Signed up to Kickstarter." },
  { id: "l7", name: "Ruby Evans", email: "ruby@example.com", phone: "0411 000 007", stageId: "stg-lost", sourceId: "src-web", ownerId: "st-front", createdDate: daysAgo(70), lastContact: daysAgo(45), notes: "Reason: schedule does not suit." }
], "sampleLeads");
var sampleData = /* @__PURE__ */ __name2(() => ({
  settings: structuredClone(defaultSettings),
  members: sampleMembers(),
  leads: sampleLeads()
}), "sampleData");
var SCHEMA = [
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
  )`
];
var ready = false;
async function ensureSchema(db) {
  if (ready) return;
  await db.batch(SCHEMA.map((sql) => db.prepare(sql)));
  ready = true;
}
__name(ensureSchema, "ensureSchema");
__name2(ensureSchema, "ensureSchema");
var parseUser = /* @__PURE__ */ __name2((row) => row && { ...row, permissions: JSON.parse(row.permissions || "{}"), active: !!row.active }, "parseUser");
async function userCount(db) {
  return (await db.prepare("SELECT COUNT(*) AS n FROM users").first()).n;
}
__name(userCount, "userCount");
__name2(userCount, "userCount");
async function getUserById(db, id) {
  return parseUser(await db.prepare("SELECT * FROM users WHERE id = ?").bind(id).first());
}
__name(getUserById, "getUserById");
__name2(getUserById, "getUserById");
async function getUserByEmail(db, email) {
  return parseUser(await db.prepare("SELECT * FROM users WHERE email = ?").bind(email).first());
}
__name(getUserByEmail, "getUserByEmail");
__name2(getUserByEmail, "getUserByEmail");
async function listUsers(db) {
  const { results } = await db.prepare("SELECT * FROM users ORDER BY created_at").all();
  return results.map(parseUser);
}
__name(listUsers, "listUsers");
__name2(listUsers, "listUsers");
async function insertUser(db, u) {
  await db.prepare(
    `INSERT INTO users (id, email, name, role, permissions, staff_id, password_hash, salt, active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(u.id, u.email, u.name, u.role, JSON.stringify(u.permissions), u.staff_id || "", u.password_hash, u.salt, u.active ? 1 : 0, Date.now()).run();
}
__name(insertUser, "insertUser");
__name2(insertUser, "insertUser");
async function updateUser(db, id, fields) {
  const cols = Object.keys(fields);
  if (!cols.length) return;
  const values = cols.map((c) => c === "permissions" ? JSON.stringify(fields[c]) : c === "active" ? fields[c] ? 1 : 0 : fields[c]);
  await db.prepare(`UPDATE users SET ${cols.map((c) => `${c} = ?`).join(", ")} WHERE id = ?`).bind(...values, id).run();
}
__name(updateUser, "updateUser");
__name2(updateUser, "updateUser");
async function createSession(db, tokenHash, userId, expires) {
  await db.prepare("INSERT INTO sessions (token_hash, user_id, expires) VALUES (?, ?, ?)").bind(tokenHash, userId, expires).run();
  if (Math.random() < 0.1) await db.prepare("DELETE FROM sessions WHERE expires < ?").bind(Date.now()).run();
}
__name(createSession, "createSession");
__name2(createSession, "createSession");
async function getSession(db, tokenHash) {
  return db.prepare("SELECT * FROM sessions WHERE token_hash = ? AND expires > ?").bind(tokenHash, Date.now()).first();
}
__name(getSession, "getSession");
__name2(getSession, "getSession");
async function deleteSession(db, tokenHash) {
  await db.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(tokenHash).run();
}
__name(deleteSession, "deleteSession");
__name2(deleteSession, "deleteSession");
async function deleteUserSessions(db, userId, exceptHash = "") {
  await db.prepare("DELETE FROM sessions WHERE user_id = ? AND token_hash != ?").bind(userId, exceptHash).run();
}
__name(deleteUserSessions, "deleteUserSessions");
__name2(deleteUserSessions, "deleteUserSessions");
async function getSettings(db) {
  const row = await db.prepare("SELECT value FROM meta WHERE key = 'settings'").first();
  return row ? JSON.parse(row.value) : null;
}
__name(getSettings, "getSettings");
__name2(getSettings, "getSettings");
function settingsStatement(db, settings) {
  return db.prepare("INSERT INTO meta (key, value) VALUES ('settings', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").bind(JSON.stringify(settings));
}
__name(settingsStatement, "settingsStatement");
__name2(settingsStatement, "settingsStatement");
async function listRecords(db, kind) {
  const { results } = await db.prepare("SELECT data FROM records WHERE kind = ? ORDER BY updated_at DESC").bind(kind).all();
  return results.map((r) => JSON.parse(r.data));
}
__name(listRecords, "listRecords");
__name2(listRecords, "listRecords");
async function getRecord(db, kind, id) {
  const row = await db.prepare("SELECT data FROM records WHERE kind = ? AND id = ?").bind(kind, id).first();
  return row ? JSON.parse(row.data) : null;
}
__name(getRecord, "getRecord");
__name2(getRecord, "getRecord");
function recordStatement(db, kind, record, ts = Date.now()) {
  return db.prepare(
    `INSERT INTO records (kind, id, data, updated_at) VALUES (?, ?, ?, ?)
       ON CONFLICT(kind, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`
  ).bind(kind, record.id, JSON.stringify(record), ts);
}
__name(recordStatement, "recordStatement");
__name2(recordStatement, "recordStatement");
async function deleteRecord(db, kind, id) {
  await db.prepare("DELETE FROM records WHERE kind = ? AND id = ?").bind(kind, id).run();
}
__name(deleteRecord, "deleteRecord");
__name2(deleteRecord, "deleteRecord");
async function replaceAll(db, data) {
  const stmts = [db.prepare("DELETE FROM records"), settingsStatement(db, data.settings)];
  for (const kind of ["members", "leads"]) {
    const base = Date.now() - data[kind].length;
    [...data[kind]].reverse().forEach((r, i) => stmts.push(recordStatement(db, kind, r, base + i)));
  }
  await db.batch(stmts);
}
__name(replaceAll, "replaceAll");
__name2(replaceAll, "replaceAll");
async function seedIfEmpty(db) {
  if (!await getSettings(db)) await replaceAll(db, sampleData());
}
__name(seedIfEmpty, "seedIfEmpty");
__name2(seedIfEmpty, "seedIfEmpty");
var enc = new TextEncoder();
var PBKDF2_ITERATIONS = 1e5;
var SESSION_DAYS = 30;
var COOKIE = "kwc_session";
var toHex = /* @__PURE__ */ __name2((buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join(""), "toHex");
var randomHex = /* @__PURE__ */ __name2((bytes = 16) => toHex(crypto.getRandomValues(new Uint8Array(bytes))), "randomHex");
async function hashPassword(password, saltHex = randomHex(16)) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const salt = new Uint8Array(saltHex.match(/../g).map((h) => parseInt(h, 16)));
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: PBKDF2_ITERATIONS }, key, 256);
  return { hash: toHex(bits), salt: saltHex };
}
__name(hashPassword, "hashPassword");
__name2(hashPassword, "hashPassword");
async function verifyPassword(password, hash, salt) {
  const check = await hashPassword(password, salt);
  if (check.hash.length !== hash.length) return false;
  let diff = 0;
  for (let i = 0; i < hash.length; i++) diff |= check.hash.charCodeAt(i) ^ hash.charCodeAt(i);
  return diff === 0;
}
__name(verifyPassword, "verifyPassword");
__name2(verifyPassword, "verifyPassword");
var sha256 = /* @__PURE__ */ __name2(async (text) => toHex(await crypto.subtle.digest("SHA-256", enc.encode(text))), "sha256");
function validPassword(pw) {
  return typeof pw === "string" && pw.length >= 8 && pw.length <= 200;
}
__name(validPassword, "validPassword");
__name2(validPassword, "validPassword");
var normaliseEmail = /* @__PURE__ */ __name2((e) => String(e || "").trim().toLowerCase(), "normaliseEmail");
var validEmail = /* @__PURE__ */ __name2((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e), "validEmail");
var DEFAULT_PERMISSIONS = {
  overview: "view",
  pipeline: "edit",
  members: "view",
  leadScope: "all",
  contactDetails: true
};
var pick = /* @__PURE__ */ __name2((v, allowed, fallback) => allowed.includes(v) ? v : fallback, "pick");
function cleanPermissions(p = {}) {
  return {
    overview: pick(p.overview, ["view", "none"], DEFAULT_PERMISSIONS.overview),
    pipeline: pick(p.pipeline, ["edit", "view", "none"], DEFAULT_PERMISSIONS.pipeline),
    members: pick(p.members, ["edit", "view", "none"], DEFAULT_PERMISSIONS.members),
    leadScope: pick(p.leadScope, ["all", "own"], DEFAULT_PERMISSIONS.leadScope),
    contactDetails: p.contactDetails === void 0 ? DEFAULT_PERMISSIONS.contactDetails : !!p.contactDetails
  };
}
__name(cleanPermissions, "cleanPermissions");
__name2(cleanPermissions, "cleanPermissions");
var ALL = { overview: "view", pipeline: "edit", members: "edit", leadScope: "all", contactDetails: true };
function effectivePermissions(user) {
  return user.role === "admin" ? { ...ALL } : cleanPermissions(user.permissions);
}
__name(effectivePermissions, "effectivePermissions");
__name2(effectivePermissions, "effectivePermissions");
var COLLECTION_AREA = { leads: "pipeline", members: "members" };
var canRead = /* @__PURE__ */ __name2((perms, kind) => perms[COLLECTION_AREA[kind]] !== "none", "canRead");
var canEdit = /* @__PURE__ */ __name2((perms, kind) => perms[COLLECTION_AREA[kind]] === "edit", "canEdit");
function leadVisible(user, perms, lead) {
  if (perms.leadScope !== "own") return true;
  return !!user.staff_id && lead.ownerId === user.staff_id;
}
__name(leadVisible, "leadVisible");
__name2(leadVisible, "leadVisible");
var CONTACT_FIELDS = ["email", "phone"];
function stripContacts(record) {
  const copy = { ...record };
  for (const f of CONTACT_FIELDS) if (copy[f]) copy[f] = "";
  copy._contactsHidden = true;
  return copy;
}
__name(stripContacts, "stripContacts");
__name2(stripContacts, "stripContacts");
function keepContacts(incoming, existing) {
  const out = { ...incoming };
  for (const f of CONTACT_FIELDS) out[f] = existing?.[f] ?? "";
  return out;
}
__name(keepContacts, "keepContacts");
__name2(keepContacts, "keepContacts");
var SETTINGS_LISTS = ["stages", "membershipTypes", "memberStatuses", "leadSources", "staff"];
var REFERENCES = {
  stages: { collection: "leads", field: "stageId" },
  leadSources: { collection: "leads", field: "sourceId" },
  staff: { collection: "leads", field: "ownerId" },
  membershipTypes: { collection: "members", field: "membershipTypeId" },
  memberStatuses: { collection: "members", field: "statusId" }
};
var newId = /* @__PURE__ */ __name2((prefix = "id") => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`, "newId");
var list = /* @__PURE__ */ __name2((v) => Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : [], "list");
var str = /* @__PURE__ */ __name2((v, max = 2e3) => v == null ? "" : String(v).slice(0, max), "str");
var withIds = /* @__PURE__ */ __name2((items, prefix) => list(items).map((x) => ({ ...x, id: str(x.id, 100) || newId(prefix), name: str(x.name, 200) })), "withIds");
function cleanSettings(s) {
  const src = s && typeof s === "object" ? s : {};
  const brand = { ...defaultSettings.brand };
  for (const k of Object.keys(brand)) if (isHexColour(src.brand?.[k])) brand[k] = src.brand[k];
  const out = {
    studioName: str(src.studioName ?? defaultSettings.studioName, 100),
    tagline: str(src.tagline ?? defaultSettings.tagline, 200),
    currency: str(src.currency ?? "AUD", 3).toUpperCase(),
    brand
  };
  for (const key of SETTINGS_LISTS) out[key] = withIds(src[key], key);
  out.stages = out.stages.map((x) => ({ ...x, type: ["open", "won", "lost"].includes(x.type) ? x.type : "open" }));
  out.membershipTypes = out.membershipTypes.map((x) => ({ ...x, price: x.price === "" || x.price == null || isNaN(Number(x.price)) ? "" : Number(x.price) }));
  out.memberStatuses = out.memberStatuses.map((x) => ({ ...x, countsAsActive: !!x.countsAsActive }));
  return out;
}
__name(cleanSettings, "cleanSettings");
__name2(cleanSettings, "cleanSettings");
var MEMBER_FIELDS = ["firstName", "lastName", "email", "phone", "membershipTypeId", "statusId", "joinDate", "notes"];
var LEAD_FIELDS = ["name", "email", "phone", "stageId", "sourceId", "ownerId", "createdDate", "lastContact", "notes"];
var RECORD_FIELDS = { members: MEMBER_FIELDS, leads: LEAD_FIELDS };
function cleanRecord(kind, r) {
  const out = { id: str(r?.id, 100) || newId(kind) };
  for (const f of RECORD_FIELDS[kind]) out[f] = str(r?.[f], f === "notes" ? 5e3 : 300);
  return out;
}
__name(cleanRecord, "cleanRecord");
__name2(cleanRecord, "cleanRecord");
function emptyData() {
  const settings = cleanSettings({ ...defaultSettings });
  for (const key of SETTINGS_LISTS) settings[key] = [];
  return { settings, members: [], leads: [] };
}
__name(emptyData, "emptyData");
__name2(emptyData, "emptyData");
function normalise(data) {
  const d = data && typeof data === "object" ? data : {};
  return {
    settings: cleanSettings(d.settings),
    members: list(d.members).map((r) => cleanRecord("members", r)),
    leads: list(d.leads).map((r) => cleanRecord("leads", r))
  };
}
__name(normalise, "normalise");
__name2(normalise, "normalise");
var MAX_FAILED = 8;
var LOCK_MINUTES = 15;
var HttpError = class extends Error {
  static {
    __name(this, "HttpError");
  }
  static {
    __name2(this, "HttpError");
  }
  constructor(status, message) {
    super(message);
    this.status = status;
  }
};
var fail = /* @__PURE__ */ __name2((status, message) => {
  throw new HttpError(status, message);
}, "fail");
var json = /* @__PURE__ */ __name2((body2, status = 200, headers = {}) => new Response(JSON.stringify(body2), {
  status,
  headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers }
}), "json");
function sessionCookie(token, maxAge) {
  return `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}
__name(sessionCookie, "sessionCookie");
__name2(sessionCookie, "sessionCookie");
function readCookie(request) {
  const header = request.headers.get("Cookie") || "";
  const match2 = header.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`));
  return match2 ? match2.slice(COOKIE.length + 1) : "";
}
__name(readCookie, "readCookie");
__name2(readCookie, "readCookie");
async function body(request) {
  try {
    return await request.json();
  } catch {
    fail(400, "The request was not valid.");
  }
}
__name(body, "body");
__name2(body, "body");
var publicUser = /* @__PURE__ */ __name2((u) => ({
  id: u.id,
  email: u.email,
  name: u.name,
  role: u.role,
  staffId: u.staff_id,
  active: u.active,
  permissions: effectivePermissions(u)
}), "publicUser");
async function currentUser(env, request) {
  const token = readCookie(request);
  if (!token) return null;
  const tokenHash = await sha256(token);
  const session = await getSession(env.DB, tokenHash);
  if (!session) return null;
  const user = await getUserById(env.DB, session.user_id);
  if (!user || !user.active) return null;
  return { user, tokenHash };
}
__name(currentUser, "currentUser");
__name2(currentUser, "currentUser");
async function startSession(env, user) {
  const token = randomHex(32);
  const expires = Date.now() + SESSION_DAYS * 864e5;
  await createSession(env.DB, await sha256(token), user.id, expires);
  return sessionCookie(token, SESSION_DAYS * 86400);
}
__name(startSession, "startSession");
__name2(startSession, "startSession");
async function visibleData(env, user) {
  const perms = effectivePermissions(user);
  const settings = await getSettings(env.DB) || emptyData().settings;
  const out = { settings, members: [], leads: [] };
  for (const kind of ["members", "leads"]) {
    if (!canRead(perms, kind)) continue;
    let rows = await listRecords(env.DB, kind);
    if (kind === "leads") rows = rows.filter((l) => leadVisible(user, perms, l));
    if (!perms.contactDetails) rows = rows.map(stripContacts);
    out[kind] = rows;
  }
  return out;
}
__name(visibleData, "visibleData");
__name2(visibleData, "visibleData");
var requireAdmin = /* @__PURE__ */ __name2((user) => user.role !== "admin" && fail(403, "Only an admin can do that."), "requireAdmin");
async function route(env, request, path) {
  const method = request.method;
  const D = env.DB;
  if (!D) fail(500, "The database is not connected. In Cloudflare, add a D1 binding named DB to this Pages project.");
  await ensureSchema(D);
  if (method !== "GET" && !(request.headers.get("Content-Type") || "").includes("application/json")) {
    fail(415, "Requests must be JSON.");
  }
  if (path === "session" && method === "GET") {
    const needsSetup = await userCount(D) === 0;
    const auth2 = needsSetup ? null : await currentUser(env, request);
    return json({ needsSetup, adminEmailSet: !!env.ADMIN_EMAIL, user: auth2 ? publicUser(auth2.user) : null });
  }
  if (path === "setup" && method === "POST") {
    if (await userCount(D) > 0) fail(409, "The admin account already exists. Please sign in.");
    const adminEmail = normaliseEmail(env.ADMIN_EMAIL);
    if (!adminEmail) fail(400, "Set the ADMIN_EMAIL variable in Cloudflare first, then try again.");
    const b = await body(request);
    const email = normaliseEmail(b.email);
    if (email !== adminEmail) fail(403, "That email is not the admin email set up in Cloudflare.");
    if (!validPassword(b.password)) fail(400, "Use a password of at least 8 characters.");
    const { hash, salt } = await hashPassword(b.password);
    const user2 = {
      id: newId("user"),
      email,
      name: String(b.name || "").trim().slice(0, 100) || "Admin",
      role: "admin",
      permissions: {},
      staff_id: "",
      password_hash: hash,
      salt,
      active: true
    };
    await insertUser(D, user2);
    await seedIfEmpty(D);
    const cookie = await startSession(env, user2);
    return json({ user: publicUser({ ...user2, active: true }) }, 200, { "Set-Cookie": cookie });
  }
  if (path === "login" && method === "POST") {
    const b = await body(request);
    const email = normaliseEmail(b.email);
    const user2 = await getUserByEmail(D, email);
    const generic = "That email and password do not match.";
    if (!user2) {
      await hashPassword(String(b.password || ""), "00".repeat(16));
      fail(401, generic);
    }
    if (user2.locked_until > Date.now()) fail(429, `Too many attempts. Try again in ${LOCK_MINUTES} minutes.`);
    const ok = await verifyPassword(String(b.password || ""), user2.password_hash, user2.salt);
    if (!ok) {
      const failed = user2.failed_logins + 1;
      await updateUser(D, user2.id, failed >= MAX_FAILED ? { failed_logins: 0, locked_until: Date.now() + LOCK_MINUTES * 6e4 } : { failed_logins: failed });
      fail(401, generic);
    }
    if (!user2.active) fail(403, "This account has been turned off. Ask your admin.");
    await updateUser(D, user2.id, { failed_logins: 0, locked_until: 0 });
    const cookie = await startSession(env, user2);
    return json({ user: publicUser(user2) }, 200, { "Set-Cookie": cookie });
  }
  if (path === "logout" && method === "POST") {
    const token = readCookie(request);
    if (token) await deleteSession(D, await sha256(token));
    return json({ ok: true }, 200, { "Set-Cookie": sessionCookie("", 0) });
  }
  const auth = await currentUser(env, request);
  if (!auth) fail(401, "Please sign in.");
  const { user, tokenHash } = auth;
  const perms = effectivePermissions(user);
  if (path === "data" && method === "GET") {
    return json(await visibleData(env, user));
  }
  if (path === "me/password" && method === "POST") {
    const b = await body(request);
    if (!await verifyPassword(String(b.currentPassword || ""), user.password_hash, user.salt)) fail(400, "Your current password is not right.");
    if (!validPassword(b.newPassword)) fail(400, "Use a new password of at least 8 characters.");
    const { hash, salt } = await hashPassword(b.newPassword);
    await updateUser(D, user.id, { password_hash: hash, salt });
    await deleteUserSessions(D, user.id, tokenHash);
    return json({ ok: true });
  }
  const rec = path.match(/^records\/(members|leads)(?:\/([^/]+))?$/);
  if (rec) {
    const kind = rec[1];
    const id = rec[2] ? decodeURIComponent(rec[2]) : "";
    if (!canEdit(perms, kind)) fail(403, "You can view this, but not change it.");
    if (method === "PUT" || method === "POST") {
      let record = cleanRecord(kind, { ...await body(request), id: id || void 0 });
      const existing = await getRecord(D, kind, record.id);
      if (kind === "leads" && perms.leadScope === "own") {
        if (existing && !leadVisible(user, perms, existing)) fail(403, "This lead belongs to someone else.");
        record.ownerId = user.staff_id;
      }
      if (!perms.contactDetails) record = keepContacts(record, existing);
      await recordStatement(D, kind, record).run();
      return json({ record: perms.contactDetails ? record : stripContacts(record) });
    }
    if (method === "DELETE" && id) {
      const existing = await getRecord(D, kind, id);
      if (kind === "leads" && existing && !leadVisible(user, perms, existing)) fail(403, "This lead belongs to someone else.");
      await deleteRecord(D, kind, id);
      return json({ ok: true });
    }
  }
  if (path === "settings" && method === "PUT") {
    requireAdmin(user);
    const settings = cleanSettings(await body(request));
    await settingsStatement(D, settings).run();
    return json({ settings });
  }
  if (path === "settings/delete-item" && method === "POST") {
    requireAdmin(user);
    const b = await body(request);
    if (!SETTINGS_LISTS.includes(b.listKey)) fail(400, "Unknown list.");
    const settings = await getSettings(D) || emptyData().settings;
    settings[b.listKey] = settings[b.listKey].filter((x) => x.id !== b.id);
    const replacement = settings[b.listKey].some((x) => x.id === b.replacementId) ? b.replacementId : "";
    const ref = REFERENCES[b.listKey];
    const stmts = [settingsStatement(D, settings)];
    for (const r of await listRecords(D, ref.collection)) {
      if (r[ref.field] === b.id) stmts.push(recordStatement(D, ref.collection, { ...r, [ref.field]: replacement }));
    }
    await D.batch(stmts);
    return json({ ok: true });
  }
  if (path === "export" && method === "GET") {
    requireAdmin(user);
    return json({
      settings: await getSettings(D),
      members: await listRecords(D, "members"),
      leads: await listRecords(D, "leads")
    });
  }
  if (path === "import" && method === "POST") {
    requireAdmin(user);
    await replaceAll(D, normalise(await body(request)));
    return json({ ok: true });
  }
  if (path === "reset-sample" && method === "POST") {
    requireAdmin(user);
    await replaceAll(D, sampleData());
    return json({ ok: true });
  }
  if (path === "clear" && method === "POST") {
    requireAdmin(user);
    await replaceAll(D, emptyData());
    return json({ ok: true });
  }
  if (path === "users" && method === "GET") {
    requireAdmin(user);
    return json({ users: (await listUsers(D)).map(publicUser) });
  }
  if (path === "users" && method === "POST") {
    requireAdmin(user);
    const b = await body(request);
    const email = normaliseEmail(b.email);
    if (!validEmail(email)) fail(400, "Enter a valid email address.");
    if (await getUserByEmail(D, email)) fail(409, "Someone with that email already has an account.");
    if (!validPassword(b.password)) fail(400, "Use a password of at least 8 characters.");
    const { hash, salt } = await hashPassword(b.password);
    const created = {
      id: newId("user"),
      email,
      name: String(b.name || "").trim().slice(0, 100),
      role: b.role === "admin" ? "admin" : "staff",
      permissions: cleanPermissions(b.permissions),
      staff_id: String(b.staffId || "").slice(0, 100),
      password_hash: hash,
      salt,
      active: b.active !== false
    };
    await insertUser(D, created);
    return json({ user: publicUser(created) });
  }
  const userMatch = path.match(/^users\/([^/]+)$/);
  if (userMatch) {
    requireAdmin(user);
    const target = await getUserById(D, decodeURIComponent(userMatch[1]));
    if (!target) fail(404, "That person was not found.");
    const admins = (await listUsers(D)).filter((u) => u.role === "admin" && u.active);
    const isLastAdmin = target.role === "admin" && target.active && admins.length <= 1;
    if (method === "PUT") {
      const b = await body(request);
      const fields = {};
      if (b.name !== void 0) fields.name = String(b.name).trim().slice(0, 100);
      if (b.email !== void 0) {
        const email = normaliseEmail(b.email);
        if (!validEmail(email)) fail(400, "Enter a valid email address.");
        const other = await getUserByEmail(D, email);
        if (other && other.id !== target.id) fail(409, "Someone else already uses that email.");
        fields.email = email;
      }
      if (b.role !== void 0) {
        const role = b.role === "admin" ? "admin" : "staff";
        if (role !== "admin" && isLastAdmin) fail(400, "You need at least one admin.");
        fields.role = role;
      }
      if (b.active !== void 0) {
        if (!b.active && isLastAdmin) fail(400, "You cannot turn off the only admin.");
        fields.active = !!b.active;
      }
      if (b.permissions !== void 0) fields.permissions = cleanPermissions(b.permissions);
      if (b.staffId !== void 0) fields.staff_id = String(b.staffId).slice(0, 100);
      if (b.password) {
        if (!validPassword(b.password)) fail(400, "Use a password of at least 8 characters.");
        Object.assign(fields, await hashPassword(b.password).then(({ hash, salt }) => ({ password_hash: hash, salt })));
        fields.failed_logins = 0;
        fields.locked_until = 0;
      }
      await updateUser(D, target.id, fields);
      if (fields.password_hash || fields.active === false) await deleteUserSessions(D, target.id, target.id === user.id ? tokenHash : "");
      return json({ user: publicUser(await getUserById(D, target.id)) });
    }
    if (method === "DELETE") {
      if (target.id === user.id) fail(400, "You cannot delete your own account.");
      if (isLastAdmin) fail(400, "You need at least one admin.");
      await deleteUserSessions(D, target.id);
      await D.prepare("DELETE FROM users WHERE id = ?").bind(target.id).run();
      return json({ ok: true });
    }
  }
  fail(404, "Not found.");
}
__name(route, "route");
__name2(route, "route");
async function onRequest({ request, env, params }) {
  const path = (params.path || []).join("/");
  try {
    return await route(env, request, path);
  } catch (err) {
    if (err instanceof HttpError) return json({ error: err.message }, err.status);
    console.error(err);
    return json({ error: "Something went wrong on the server. Please try again." }, 500);
  }
}
__name(onRequest, "onRequest");
__name2(onRequest, "onRequest");
var routes = [
  {
    routePath: "/api/:path*",
    mountPath: "/api",
    method: "",
    middlewares: [],
    modules: [onRequest]
  }
];
function lexer(str2) {
  var tokens = [];
  var i = 0;
  while (i < str2.length) {
    var char = str2[i];
    if (char === "*" || char === "+" || char === "?") {
      tokens.push({ type: "MODIFIER", index: i, value: str2[i++] });
      continue;
    }
    if (char === "\\") {
      tokens.push({ type: "ESCAPED_CHAR", index: i++, value: str2[i++] });
      continue;
    }
    if (char === "{") {
      tokens.push({ type: "OPEN", index: i, value: str2[i++] });
      continue;
    }
    if (char === "}") {
      tokens.push({ type: "CLOSE", index: i, value: str2[i++] });
      continue;
    }
    if (char === ":") {
      var name = "";
      var j = i + 1;
      while (j < str2.length) {
        var code = str2.charCodeAt(j);
        if (
          // `0-9`
          code >= 48 && code <= 57 || // `A-Z`
          code >= 65 && code <= 90 || // `a-z`
          code >= 97 && code <= 122 || // `_`
          code === 95
        ) {
          name += str2[j++];
          continue;
        }
        break;
      }
      if (!name)
        throw new TypeError("Missing parameter name at ".concat(i));
      tokens.push({ type: "NAME", index: i, value: name });
      i = j;
      continue;
    }
    if (char === "(") {
      var count = 1;
      var pattern = "";
      var j = i + 1;
      if (str2[j] === "?") {
        throw new TypeError('Pattern cannot start with "?" at '.concat(j));
      }
      while (j < str2.length) {
        if (str2[j] === "\\") {
          pattern += str2[j++] + str2[j++];
          continue;
        }
        if (str2[j] === ")") {
          count--;
          if (count === 0) {
            j++;
            break;
          }
        } else if (str2[j] === "(") {
          count++;
          if (str2[j + 1] !== "?") {
            throw new TypeError("Capturing groups are not allowed at ".concat(j));
          }
        }
        pattern += str2[j++];
      }
      if (count)
        throw new TypeError("Unbalanced pattern at ".concat(i));
      if (!pattern)
        throw new TypeError("Missing pattern at ".concat(i));
      tokens.push({ type: "PATTERN", index: i, value: pattern });
      i = j;
      continue;
    }
    tokens.push({ type: "CHAR", index: i, value: str2[i++] });
  }
  tokens.push({ type: "END", index: i, value: "" });
  return tokens;
}
__name(lexer, "lexer");
__name2(lexer, "lexer");
function parse(str2, options) {
  if (options === void 0) {
    options = {};
  }
  var tokens = lexer(str2);
  var _a = options.prefixes, prefixes = _a === void 0 ? "./" : _a, _b = options.delimiter, delimiter = _b === void 0 ? "/#?" : _b;
  var result = [];
  var key = 0;
  var i = 0;
  var path = "";
  var tryConsume = /* @__PURE__ */ __name2(function(type) {
    if (i < tokens.length && tokens[i].type === type)
      return tokens[i++].value;
  }, "tryConsume");
  var mustConsume = /* @__PURE__ */ __name2(function(type) {
    var value2 = tryConsume(type);
    if (value2 !== void 0)
      return value2;
    var _a2 = tokens[i], nextType = _a2.type, index = _a2.index;
    throw new TypeError("Unexpected ".concat(nextType, " at ").concat(index, ", expected ").concat(type));
  }, "mustConsume");
  var consumeText = /* @__PURE__ */ __name2(function() {
    var result2 = "";
    var value2;
    while (value2 = tryConsume("CHAR") || tryConsume("ESCAPED_CHAR")) {
      result2 += value2;
    }
    return result2;
  }, "consumeText");
  var isSafe = /* @__PURE__ */ __name2(function(value2) {
    for (var _i = 0, delimiter_1 = delimiter; _i < delimiter_1.length; _i++) {
      var char2 = delimiter_1[_i];
      if (value2.indexOf(char2) > -1)
        return true;
    }
    return false;
  }, "isSafe");
  var safePattern = /* @__PURE__ */ __name2(function(prefix2) {
    var prev = result[result.length - 1];
    var prevText = prefix2 || (prev && typeof prev === "string" ? prev : "");
    if (prev && !prevText) {
      throw new TypeError('Must have text between two parameters, missing text after "'.concat(prev.name, '"'));
    }
    if (!prevText || isSafe(prevText))
      return "[^".concat(escapeString(delimiter), "]+?");
    return "(?:(?!".concat(escapeString(prevText), ")[^").concat(escapeString(delimiter), "])+?");
  }, "safePattern");
  while (i < tokens.length) {
    var char = tryConsume("CHAR");
    var name = tryConsume("NAME");
    var pattern = tryConsume("PATTERN");
    if (name || pattern) {
      var prefix = char || "";
      if (prefixes.indexOf(prefix) === -1) {
        path += prefix;
        prefix = "";
      }
      if (path) {
        result.push(path);
        path = "";
      }
      result.push({
        name: name || key++,
        prefix,
        suffix: "",
        pattern: pattern || safePattern(prefix),
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    var value = char || tryConsume("ESCAPED_CHAR");
    if (value) {
      path += value;
      continue;
    }
    if (path) {
      result.push(path);
      path = "";
    }
    var open = tryConsume("OPEN");
    if (open) {
      var prefix = consumeText();
      var name_1 = tryConsume("NAME") || "";
      var pattern_1 = tryConsume("PATTERN") || "";
      var suffix = consumeText();
      mustConsume("CLOSE");
      result.push({
        name: name_1 || (pattern_1 ? key++ : ""),
        pattern: name_1 && !pattern_1 ? safePattern(prefix) : pattern_1,
        prefix,
        suffix,
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    mustConsume("END");
  }
  return result;
}
__name(parse, "parse");
__name2(parse, "parse");
function match(str2, options) {
  var keys = [];
  var re = pathToRegexp(str2, keys, options);
  return regexpToFunction(re, keys, options);
}
__name(match, "match");
__name2(match, "match");
function regexpToFunction(re, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.decode, decode = _a === void 0 ? function(x) {
    return x;
  } : _a;
  return function(pathname) {
    var m = re.exec(pathname);
    if (!m)
      return false;
    var path = m[0], index = m.index;
    var params = /* @__PURE__ */ Object.create(null);
    var _loop_1 = /* @__PURE__ */ __name2(function(i2) {
      if (m[i2] === void 0)
        return "continue";
      var key = keys[i2 - 1];
      if (key.modifier === "*" || key.modifier === "+") {
        params[key.name] = m[i2].split(key.prefix + key.suffix).map(function(value) {
          return decode(value, key);
        });
      } else {
        params[key.name] = decode(m[i2], key);
      }
    }, "_loop_1");
    for (var i = 1; i < m.length; i++) {
      _loop_1(i);
    }
    return { path, index, params };
  };
}
__name(regexpToFunction, "regexpToFunction");
__name2(regexpToFunction, "regexpToFunction");
function escapeString(str2) {
  return str2.replace(/([.+*?=^!:${}()[\]|/\\])/g, "\\$1");
}
__name(escapeString, "escapeString");
__name2(escapeString, "escapeString");
function flags(options) {
  return options && options.sensitive ? "" : "i";
}
__name(flags, "flags");
__name2(flags, "flags");
function regexpToRegexp(path, keys) {
  if (!keys)
    return path;
  var groupsRegex = /\((?:\?<(.*?)>)?(?!\?)/g;
  var index = 0;
  var execResult = groupsRegex.exec(path.source);
  while (execResult) {
    keys.push({
      // Use parenthesized substring match if available, index otherwise
      name: execResult[1] || index++,
      prefix: "",
      suffix: "",
      modifier: "",
      pattern: ""
    });
    execResult = groupsRegex.exec(path.source);
  }
  return path;
}
__name(regexpToRegexp, "regexpToRegexp");
__name2(regexpToRegexp, "regexpToRegexp");
function arrayToRegexp(paths, keys, options) {
  var parts = paths.map(function(path) {
    return pathToRegexp(path, keys, options).source;
  });
  return new RegExp("(?:".concat(parts.join("|"), ")"), flags(options));
}
__name(arrayToRegexp, "arrayToRegexp");
__name2(arrayToRegexp, "arrayToRegexp");
function stringToRegexp(path, keys, options) {
  return tokensToRegexp(parse(path, options), keys, options);
}
__name(stringToRegexp, "stringToRegexp");
__name2(stringToRegexp, "stringToRegexp");
function tokensToRegexp(tokens, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.strict, strict = _a === void 0 ? false : _a, _b = options.start, start = _b === void 0 ? true : _b, _c = options.end, end = _c === void 0 ? true : _c, _d = options.encode, encode = _d === void 0 ? function(x) {
    return x;
  } : _d, _e = options.delimiter, delimiter = _e === void 0 ? "/#?" : _e, _f = options.endsWith, endsWith = _f === void 0 ? "" : _f;
  var endsWithRe = "[".concat(escapeString(endsWith), "]|$");
  var delimiterRe = "[".concat(escapeString(delimiter), "]");
  var route2 = start ? "^" : "";
  for (var _i = 0, tokens_1 = tokens; _i < tokens_1.length; _i++) {
    var token = tokens_1[_i];
    if (typeof token === "string") {
      route2 += escapeString(encode(token));
    } else {
      var prefix = escapeString(encode(token.prefix));
      var suffix = escapeString(encode(token.suffix));
      if (token.pattern) {
        if (keys)
          keys.push(token);
        if (prefix || suffix) {
          if (token.modifier === "+" || token.modifier === "*") {
            var mod = token.modifier === "*" ? "?" : "";
            route2 += "(?:".concat(prefix, "((?:").concat(token.pattern, ")(?:").concat(suffix).concat(prefix, "(?:").concat(token.pattern, "))*)").concat(suffix, ")").concat(mod);
          } else {
            route2 += "(?:".concat(prefix, "(").concat(token.pattern, ")").concat(suffix, ")").concat(token.modifier);
          }
        } else {
          if (token.modifier === "+" || token.modifier === "*") {
            throw new TypeError('Can not repeat "'.concat(token.name, '" without a prefix and suffix'));
          }
          route2 += "(".concat(token.pattern, ")").concat(token.modifier);
        }
      } else {
        route2 += "(?:".concat(prefix).concat(suffix, ")").concat(token.modifier);
      }
    }
  }
  if (end) {
    if (!strict)
      route2 += "".concat(delimiterRe, "?");
    route2 += !options.endsWith ? "$" : "(?=".concat(endsWithRe, ")");
  } else {
    var endToken = tokens[tokens.length - 1];
    var isEndDelimited = typeof endToken === "string" ? delimiterRe.indexOf(endToken[endToken.length - 1]) > -1 : endToken === void 0;
    if (!strict) {
      route2 += "(?:".concat(delimiterRe, "(?=").concat(endsWithRe, "))?");
    }
    if (!isEndDelimited) {
      route2 += "(?=".concat(delimiterRe, "|").concat(endsWithRe, ")");
    }
  }
  return new RegExp(route2, flags(options));
}
__name(tokensToRegexp, "tokensToRegexp");
__name2(tokensToRegexp, "tokensToRegexp");
function pathToRegexp(path, keys, options) {
  if (path instanceof RegExp)
    return regexpToRegexp(path, keys);
  if (Array.isArray(path))
    return arrayToRegexp(path, keys, options);
  return stringToRegexp(path, keys, options);
}
__name(pathToRegexp, "pathToRegexp");
__name2(pathToRegexp, "pathToRegexp");
var escapeRegex = /[.+?^${}()|[\]\\]/g;
function getOriginalPathPrefix(requestPath, normalizedPrefix) {
  let end = 0;
  for (let index = 0; index < normalizedPrefix.length; index++) {
    end++;
    if (normalizedPrefix[index] === "/") {
      while (requestPath[end] === "/") {
        end++;
      }
    }
  }
  return requestPath.slice(0, end);
}
__name(getOriginalPathPrefix, "getOriginalPathPrefix");
__name2(getOriginalPathPrefix, "getOriginalPathPrefix");
function* executeRequest(request) {
  const requestPath = new URL(request.url).pathname;
  const normalizedRequestPath = requestPath.replace(/\/+/g, "/");
  for (const route2 of [...routes].reverse()) {
    if (route2.method && route2.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route2.routePath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const mountMatcher = match(route2.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath) || routeMatcher(normalizedRequestPath);
    const originalMountMatch = mountMatcher(requestPath);
    const mountMatchResult = originalMountMatch || mountMatcher(normalizedRequestPath);
    if (matchResult && mountMatchResult) {
      const path = originalMountMatch ? originalMountMatch.path : getOriginalPathPrefix(requestPath, mountMatchResult.path);
      for (const handler of route2.middlewares.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path
        };
      }
    }
  }
  for (const route2 of routes) {
    if (route2.method && route2.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route2.routePath.replace(escapeRegex, "\\$&"), {
      end: true
    });
    const mountMatcher = match(route2.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath);
    const mountMatchResult = mountMatcher(requestPath);
    if (matchResult && mountMatchResult && route2.modules.length) {
      for (const handler of route2.modules.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path: matchResult.path
        };
      }
      break;
    }
  }
}
__name(executeRequest, "executeRequest");
__name2(executeRequest, "executeRequest");
var pages_template_worker_default = {
  async fetch(originalRequest, env, workerContext) {
    let request = originalRequest;
    const handlerIterator = executeRequest(request);
    let data = {};
    let isFailOpen = false;
    const next = /* @__PURE__ */ __name2(async (input, init) => {
      if (input !== void 0) {
        let url = input;
        if (typeof input === "string") {
          url = new URL(input, request.url).toString();
        }
        request = new Request(url, init);
      }
      const result = handlerIterator.next();
      if (result.done === false) {
        const { handler, params, path } = result.value;
        const context = {
          request: new Request(request.clone()),
          functionPath: path,
          next,
          params,
          get data() {
            return data;
          },
          set data(value) {
            if (typeof value !== "object" || value === null) {
              throw new Error("context.data must be an object");
            }
            data = value;
          },
          env,
          waitUntil: workerContext.waitUntil.bind(workerContext),
          passThroughOnException: /* @__PURE__ */ __name2(() => {
            isFailOpen = true;
          }, "passThroughOnException")
        };
        const response = await handler(context);
        if (!(response instanceof Response)) {
          throw new Error("Your Pages function should return a Response");
        }
        return cloneResponse(response);
      } else if ("ASSETS") {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      } else {
        const response = await fetch(request);
        return cloneResponse(response);
      }
    }, "next");
    try {
      return await next();
    } catch (error) {
      if (isFailOpen) {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      }
      throw error;
    }
  }
};
var cloneResponse = /* @__PURE__ */ __name2((response) => (
  // https://fetch.spec.whatwg.org/#null-body-status
  new Response(
    [101, 204, 205, 304].includes(response.status) ? null : response.body,
    response
  )
), "cloneResponse");
var drainBody = /* @__PURE__ */ __name2(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
__name2(reduceError, "reduceError");
var jsonError = /* @__PURE__ */ __name2(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body2 = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body2);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body2, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError;
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = pages_template_worker_default;
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
__name2(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
__name2(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");
__name2(__facade_invoke__, "__facade_invoke__");
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  static {
    __name(this, "___Facade_ScheduledController__");
  }
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name2(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name2(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name2(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
__name2(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name2((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name2((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
__name2(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;

// node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody2 = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default2 = drainBody2;

// node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError2(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError2(e.cause)
  };
}
__name(reduceError2, "reduceError");
var jsonError2 = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError2(e);
    const body2 = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body2);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body2, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default2 = jsonError2;

// .wrangler/tmp/bundle-hfkaUI/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__2 = [
  middleware_ensure_req_body_drained_default2,
  middleware_miniflare3_json_error_default2
];
var middleware_insertion_facade_default2 = middleware_loader_entry_default;

// node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__2 = [];
function __facade_register__2(...args) {
  __facade_middleware__2.push(...args.flat());
}
__name(__facade_register__2, "__facade_register__");
function __facade_invokeChain__2(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__2(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__2, "__facade_invokeChain__");
function __facade_invoke__2(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__2(request, env, ctx, dispatch, [
    ...__facade_middleware__2,
    finalMiddleware
  ]);
}
__name(__facade_invoke__2, "__facade_invoke__");

// .wrangler/tmp/bundle-hfkaUI/middleware-loader.entry.ts
var __Facade_ScheduledController__2 = class ___Facade_ScheduledController__2 {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__2)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler2(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__2 === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__2.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__2) {
    __facade_register__2(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__2(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__2(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler2, "wrapExportedHandler");
function wrapWorkerEntrypoint2(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__2 === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__2.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__2) {
    __facade_register__2(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__2(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__2(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint2, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY2;
if (typeof middleware_insertion_facade_default2 === "object") {
  WRAPPED_ENTRY2 = wrapExportedHandler2(middleware_insertion_facade_default2);
} else if (typeof middleware_insertion_facade_default2 === "function") {
  WRAPPED_ENTRY2 = wrapWorkerEntrypoint2(middleware_insertion_facade_default2);
}
var middleware_loader_entry_default2 = WRAPPED_ENTRY2;
export {
  __INTERNAL_WRANGLER_MIDDLEWARE__2 as __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default2 as default
};
//# sourceMappingURL=functionsWorker-0.27676035268345767.js.map
