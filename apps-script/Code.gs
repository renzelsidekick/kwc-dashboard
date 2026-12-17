/**
 * KWC Dashboard · Google Sheet backend
 * ------------------------------------------------------------
 * Paste this whole file into Apps Script (Extensions → Apps Script)
 * of the Google Sheet that will hold the dashboard's data.
 * Full steps: README.md → "Set up the Google Sheet".
 *
 * Script property needed: ADMIN_USERNAME = the username the admin will sign in with.
 *
 * Generated from apps-script/server.js by `npm run build:script`.
 * Don't edit this file by hand.
 */
var KWC = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // apps-script/server.js
  var server_exports = {};
  __export(server_exports, {
    doGet: () => doGet,
    doPost: () => doPost
  });

  // src/utils.js
  function localDate(offsetDays = 0) {
    const d = /* @__PURE__ */ new Date();
    d.setDate(d.getDate() + offsetDays);
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }
  var isHexColour = (v) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);

  // src/sampleData.js
  var daysAgo = (n) => localDate(-n);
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
  var sampleMembers = () => [
    { id: "m1", firstName: "Olivia", lastName: "Bennett", email: "olivia@example.com", phone: "0400 111 222", membershipTypeId: "mt-unl", statusId: "ms-active", joinDate: daysAgo(210), notes: "Prefers morning classes." },
    { id: "m2", firstName: "Liam", lastName: "Nguyen", email: "liam@example.com", phone: "0400 222 333", membershipTypeId: "mt-8", statusId: "ms-active", joinDate: daysAgo(150), notes: "" },
    { id: "m3", firstName: "Charlotte", lastName: "Walker", email: "charlotte@example.com", phone: "0400 333 444", membershipTypeId: "mt-4", statusId: "ms-paused", joinDate: daysAgo(320), notes: "Paused while travelling." },
    { id: "m4", firstName: "Noah", lastName: "Patel", email: "noah@example.com", phone: "0400 444 555", membershipTypeId: "mt-unl", statusId: "ms-active", joinDate: daysAgo(40), notes: "" },
    { id: "m5", firstName: "Amelia", lastName: "O'Brien", email: "amelia@example.com", phone: "0400 555 666", membershipTypeId: "mt-8", statusId: "ms-cancel", joinDate: daysAgo(400), notes: "Moved interstate." },
    { id: "m6", firstName: "Jack", lastName: "Thompson", email: "jack@example.com", phone: "0400 666 777", membershipTypeId: "mt-kick", statusId: "ms-active", joinDate: daysAgo(12), notes: "Converted from trial." }
  ];
  var sampleLeads = () => [
    { id: "l1", name: "Isla Martin", email: "isla@example.com", phone: "0411 000 001", stageId: "stg-new", sourceId: "src-web", ownerId: "st-renzel", createdDate: daysAgo(1), lastContact: "", notes: "Asked about beginner reformer." },
    { id: "l2", name: "Mia Kelly", email: "mia@example.com", phone: "0411 000 002", stageId: "stg-new", sourceId: "src-fb", ownerId: "st-renzel", createdDate: daysAgo(2), lastContact: daysAgo(1), notes: "Missed call, SMS sent." },
    { id: "l3", name: "Ethan Ross", email: "ethan@example.com", phone: "0411 000 003", stageId: "stg-trial", sourceId: "src-ref", ownerId: "st-renzel", createdDate: daysAgo(6), lastContact: daysAgo(2), notes: "Referred by Olivia B." },
    { id: "l4", name: "Grace Lee", email: "grace@example.com", phone: "0411 000 004", stageId: "stg-trial", sourceId: "src-web", ownerId: "st-front", createdDate: daysAgo(9), lastContact: daysAgo(3), notes: "" },
    { id: "l5", name: "Henry Clarke", email: "henry@example.com", phone: "0411 000 005", stageId: "stg-done", sourceId: "src-walk", ownerId: "st-renzel", createdDate: daysAgo(30), lastContact: daysAgo(2), notes: "Loved the trial, thinking about 8-class pack." },
    { id: "l6", name: "Jack Thompson", email: "jack@example.com", phone: "0400 666 777", stageId: "stg-won", sourceId: "src-fb", ownerId: "st-renzel", createdDate: daysAgo(40), lastContact: daysAgo(12), notes: "Signed up to Kickstarter." },
    { id: "l7", name: "Ruby Evans", email: "ruby@example.com", phone: "0411 000 007", stageId: "stg-lost", sourceId: "src-web", ownerId: "st-front", createdDate: daysAgo(70), lastContact: daysAgo(45), notes: "Reason: schedule does not suit." }
  ];
  var sampleData = () => ({
    settings: JSON.parse(JSON.stringify(defaultSettings)),
    members: sampleMembers(),
    leads: sampleLeads()
  });

  // src/dataShape.js
  var SETTINGS_LISTS = ["stages", "membershipTypes", "memberStatuses", "leadSources", "staff"];
  var REFERENCES = {
    stages: { collection: "leads", field: "stageId" },
    leadSources: { collection: "leads", field: "sourceId" },
    staff: { collection: "leads", field: "ownerId" },
    membershipTypes: { collection: "members", field: "membershipTypeId" },
    memberStatuses: { collection: "members", field: "statusId" }
  };
  var newId = (prefix = "id") => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  var list = (v) => Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : [];
  var str = (v, max = 2e3) => v == null ? "" : String(v).slice(0, max);
  var withIds = (items, prefix) => list(items).map((x) => ({ ...x, id: str(x.id, 100) || newId(prefix), name: str(x.name, 200) }));
  function cleanSettings(s) {
    var _a, _b, _c, _d;
    const src = s && typeof s === "object" ? s : {};
    const brand = { ...defaultSettings.brand };
    for (const k of Object.keys(brand)) if (isHexColour((_a = src.brand) == null ? void 0 : _a[k])) brand[k] = src.brand[k];
    const out = {
      studioName: str((_b = src.studioName) != null ? _b : defaultSettings.studioName, 100),
      tagline: str((_c = src.tagline) != null ? _c : defaultSettings.tagline, 200),
      currency: str((_d = src.currency) != null ? _d : "AUD", 3).toUpperCase(),
      brand
    };
    for (const key of SETTINGS_LISTS) out[key] = withIds(src[key], key);
    out.stages = out.stages.map((x) => ({ ...x, type: ["open", "won", "lost"].includes(x.type) ? x.type : "open" }));
    out.membershipTypes = out.membershipTypes.map((x) => ({ ...x, price: x.price === "" || x.price == null || isNaN(Number(x.price)) ? "" : Number(x.price) }));
    out.memberStatuses = out.memberStatuses.map((x) => ({ ...x, countsAsActive: !!x.countsAsActive }));
    return out;
  }
  var MEMBER_FIELDS = ["firstName", "lastName", "email", "phone", "membershipTypeId", "statusId", "joinDate", "notes"];
  var LEAD_FIELDS = ["name", "email", "phone", "stageId", "sourceId", "ownerId", "createdDate", "lastContact", "notes"];
  var RECORD_FIELDS = { members: MEMBER_FIELDS, leads: LEAD_FIELDS };
  function cleanRecord(kind, r) {
    const out = { id: str(r == null ? void 0 : r.id, 100) || newId(kind) };
    for (const f of RECORD_FIELDS[kind]) out[f] = str(r == null ? void 0 : r[f], f === "notes" ? 5e3 : 300);
    return out;
  }
  function emptyData() {
    const settings = cleanSettings({ ...defaultSettings });
    for (const key of SETTINGS_LISTS) settings[key] = [];
    return { settings, members: [], leads: [] };
  }
  function normalise(data) {
    const d = data && typeof data === "object" ? data : {};
    return {
      settings: cleanSettings(d.settings),
      members: list(d.members).map((r) => cleanRecord("members", r)),
      leads: list(d.leads).map((r) => cleanRecord("leads", r))
    };
  }

  // apps-script/server.js
  var HASH_ROUNDS = 1e3;
  var SESSION_DAYS = 30;
  var MAX_FAILED = 8;
  var LOCK_MINUTES = 15;
  var TABS = {
    Users: ["id", "username", "name", "role", "permissions", "staff_id", "password_hash", "salt", "active", "failed_logins", "locked_until", "created_at"],
    Sessions: ["token_hash", "user_id", "expires"],
    Records: ["kind", "id", "data", "updated_at"],
    Meta: ["key", "value"],
    Log: ["time", "username", "action", "details"]
  };
  var HttpError = class extends Error {
    constructor(status, message) {
      super(message);
      this.status = status;
    }
  };
  var fail = (status, message) => {
    throw new HttpError(status, message);
  };
  var book;
  var ss = () => book = book || SpreadsheetApp.getActiveSpreadsheet();
  function tab(name) {
    let sh = ss().getSheetByName(name);
    if (!sh) {
      sh = ss().insertSheet(name);
      sh.getRange(1, 1, 1, TABS[name].length).setValues([TABS[name]]);
      sh.setFrozenRows(1);
      if (name === "Users" || name === "Sessions") sh.hideSheet();
    }
    return sh;
  }
  function readAll(name) {
    const sh = tab(name);
    const last = sh.getLastRow();
    if (last < 2) return [];
    const cols = TABS[name];
    const values = sh.getRange(2, 1, last - 1, cols.length).getValues();
    return values.map((row, i) => {
      const o = { _row: i + 2 };
      cols.forEach((c, j) => o[c] = row[j]);
      return o;
    });
  }
  var toRow = (name, o) => TABS[name].map((c) => o[c] === void 0 || o[c] === null ? "" : o[c]);
  function writeRow(name, o) {
    const sh = tab(name);
    if (o._row) sh.getRange(o._row, 1, 1, TABS[name].length).setValues([toRow(name, o)]);
    else sh.appendRow(toRow(name, o));
  }
  function deleteRows(name, rows) {
    const sh = tab(name);
    rows.map((r) => r._row).sort((a, b) => b - a).forEach((n) => sh.deleteRow(n));
  }
  function replaceAllRows(name, objects) {
    const sh = tab(name);
    const last = sh.getLastRow();
    if (last > 1) sh.getRange(2, 1, last - 1, TABS[name].length).clearContent();
    if (last > 2) sh.deleteRows(3, last - 2);
    if (objects.length) sh.getRange(2, 1, objects.length, TABS[name].length).setValues(objects.map((o) => toRow(name, o)));
  }
  function withLock(fn) {
    const lock = LockService.getScriptLock();
    lock.waitLock(2e4);
    try {
      return fn();
    } finally {
      lock.releaseLock();
    }
  }
  var hex = (bytes) => bytes.map((b) => (b < 0 ? b + 256 : b).toString(16).padStart(2, "0")).join("");
  var randomHex = () => (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, "");
  var sha256 = (text) => "t" + hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8));
  function hashPassword(password, salt = "s" + randomHex()) {
    let h = salt + ":" + password;
    for (let i = 0; i < HASH_ROUNDS; i++) h = hex(Utilities.computeHmacSha256Signature(h, salt, Utilities.Charset.UTF_8));
    return { hash: "h" + h, salt };
  }
  function verifyPassword(password, hash, salt) {
    const check = hashPassword(password, salt).hash;
    let diff = check.length ^ hash.length;
    for (let i = 0; i < Math.min(check.length, hash.length); i++) diff |= check.charCodeAt(i) ^ hash.charCodeAt(i);
    return diff === 0;
  }
  var validPassword = (pw) => typeof pw === "string" && pw.length >= 8 && pw.length <= 200;
  var normaliseUsername = (u) => String(u || "").trim().toLowerCase();
  var validUsername = (u) => /^[a-z0-9._@+-]{3,60}$/.test(u);
  var DEFAULT_PERMISSIONS = { overview: "view", pipeline: "edit", members: "view", leadScope: "all", contactDetails: true };
  var pick = (v, allowed, fallback) => allowed.includes(v) ? v : fallback;
  function cleanPermissions(p = {}) {
    return {
      overview: pick(p.overview, ["view", "none"], DEFAULT_PERMISSIONS.overview),
      pipeline: pick(p.pipeline, ["edit", "view", "none"], DEFAULT_PERMISSIONS.pipeline),
      members: pick(p.members, ["edit", "view", "none"], DEFAULT_PERMISSIONS.members),
      leadScope: pick(p.leadScope, ["all", "own"], DEFAULT_PERMISSIONS.leadScope),
      contactDetails: p.contactDetails === void 0 ? true : !!p.contactDetails
    };
  }
  var ALL = { overview: "view", pipeline: "edit", members: "edit", leadScope: "all", contactDetails: true };
  var permsOf = (u) => u.role === "admin" ? { ...ALL } : cleanPermissions(u.permissions);
  var AREA = { leads: "pipeline", members: "members" };
  var canRead = (p, kind) => p[AREA[kind]] !== "none";
  var canEdit = (p, kind) => p[AREA[kind]] === "edit";
  var leadVisible = (u, p, lead) => p.leadScope !== "own" || !!u.staff_id && lead.ownerId === u.staff_id;
  function stripContacts(r) {
    return { ...r, email: "", phone: "", _contactsHidden: true };
  }
  var keepContacts = (incoming, existing) => {
    var _a, _b;
    return { ...incoming, email: (_a = existing == null ? void 0 : existing.email) != null ? _a : "", phone: (_b = existing == null ? void 0 : existing.phone) != null ? _b : "" };
  };
  function parseUser(row) {
    if (!row) return null;
    let permissions = {};
    try {
      permissions = JSON.parse(row.permissions || "{}");
    } catch {
    }
    return {
      ...row,
      username: String(row.username),
      staff_id: String(row.staff_id || ""),
      permissions,
      active: row.active === true || row.active === "TRUE" || row.active === 1 || row.active === "1",
      failed_logins: Number(row.failed_logins) || 0,
      locked_until: Number(row.locked_until) || 0
    };
  }
  var users = () => readAll("Users").map(parseUser);
  function saveUser(u) {
    writeRow("Users", { ...u, permissions: JSON.stringify(u.permissions || {}), active: u.active ? "TRUE" : "FALSE" });
  }
  var publicUser = (u) => {
    var _a;
    return { id: u.id, username: u.username, name: String((_a = u.name) != null ? _a : ""), role: u.role, staffId: u.staff_id, active: u.active, permissions: permsOf(u) };
  };
  function startSession(user) {
    const token = randomHex();
    const now = Date.now();
    const sessions = readAll("Sessions");
    const expired = sessions.filter((s) => Number(s.expires) < now);
    if (expired.length) deleteRows("Sessions", expired);
    writeRow("Sessions", { token_hash: sha256(token), user_id: user.id, expires: now + SESSION_DAYS * 864e5 });
    return token;
  }
  function currentUser(token) {
    if (!token) return null;
    const tokenHash = sha256(String(token));
    const session = readAll("Sessions").find((s) => s.token_hash === tokenHash && Number(s.expires) > Date.now());
    if (!session) return null;
    const user = users().find((u) => u.id === session.user_id);
    if (!user || !user.active) return null;
    return { user, tokenHash };
  }
  function endSessions(userId, exceptHash = "") {
    deleteRows("Sessions", readAll("Sessions").filter((s) => s.user_id === userId && s.token_hash !== exceptHash));
  }
  function getSettings() {
    const row = readAll("Meta").find((r) => r.key === "settings");
    return row ? JSON.parse(row.value) : null;
  }
  function saveSettings(settings) {
    const row = readAll("Meta").find((r) => r.key === "settings");
    writeRow("Meta", { _row: row == null ? void 0 : row._row, key: "settings", value: JSON.stringify(settings) });
  }
  function listRecords(kind) {
    return readAll("Records").filter((r) => r.kind === kind).sort((a, b) => Number(b.updated_at) - Number(a.updated_at)).map((r) => JSON.parse(r.data));
  }
  function findRecordRow(kind, id) {
    return readAll("Records").find((r) => r.kind === kind && String(r.id) === String(id));
  }
  function saveRecord(kind, record, existingRow) {
    writeRow("Records", { _row: existingRow == null ? void 0 : existingRow._row, kind, id: record.id, data: JSON.stringify(record), updated_at: Date.now() });
  }
  function replaceAll(data) {
    const rows = [];
    const base = Date.now();
    for (const kind of ["members", "leads"]) {
      data[kind].forEach((r, i) => rows.push({ kind, id: r.id, data: JSON.stringify(r), updated_at: base - i }));
    }
    replaceAllRows("Records", rows);
    saveSettings(data.settings);
  }
  function visibleData(user) {
    const p = permsOf(user);
    const out = { settings: getSettings() || emptyData().settings, members: [], leads: [] };
    for (const kind of ["members", "leads"]) {
      if (!canRead(p, kind)) continue;
      let rows = listRecords(kind);
      if (kind === "leads") rows = rows.filter((l) => leadVisible(user, p, l));
      if (!p.contactDetails) rows = rows.map(stripContacts);
      out[kind] = rows;
    }
    return out;
  }
  var recordName = (kind, r) => kind === "leads" ? r.name : [r.firstName, r.lastName].filter(Boolean).join(" ");
  var requireAdmin = (u) => u.role !== "admin" && fail(403, "Only an admin can do that.");
  var adminUsername = () => normaliseUsername(PropertiesService.getScriptProperties().getProperty("ADMIN_USERNAME"));
  var LOG_KEEP = 2e3;
  function log(username, action, details = "") {
    try {
      tab("Log").appendRow([/* @__PURE__ */ new Date(), username || "", action, String(details).slice(0, 500)]);
      const sh = tab("Log");
      const extra = sh.getLastRow() - 1 - LOG_KEEP;
      if (extra > 50) sh.deleteRows(2, extra);
    } catch (err) {
      console.error(err);
    }
  }
  function readLog(limit = 300) {
    const sh = tab("Log");
    const last = sh.getLastRow();
    if (last < 2) return [];
    const n = Math.min(limit, last - 1);
    return sh.getRange(last - n + 1, 1, n, 4).getValues().reverse().map(([time, username, action, details]) => ({ time: time instanceof Date ? time.getTime() : Number(new Date(time)), username: String(username), action: String(action), details: String(details) }));
  }
  function handle(req) {
    const action = String(req.action || "");
    if (action === "session") {
      const needsSetup = users().length === 0;
      const auth2 = needsSetup ? null : currentUser(req.token);
      return { needsSetup, adminSet: !!adminUsername(), user: auth2 ? publicUser(auth2.user) : null };
    }
    if (action === "setup") {
      return withLock(() => {
        if (users().length > 0) fail(409, "The admin account already exists. Please sign in.");
        const admin = adminUsername();
        if (!admin) fail(400, "Add the ADMIN_USERNAME script property in Apps Script first, then try again.");
        const username = normaliseUsername(req.username);
        if (username !== admin) fail(403, "That username is not the admin username set up in Apps Script.");
        if (!validPassword(req.password)) fail(400, "Use a password of at least 8 characters.");
        const { hash, salt } = hashPassword(req.password);
        const user2 = {
          id: newId("user"),
          username,
          name: String(req.name || "").trim().slice(0, 100) || "Admin",
          role: "admin",
          permissions: {},
          staff_id: "",
          password_hash: hash,
          salt,
          active: true,
          failed_logins: 0,
          locked_until: 0,
          created_at: Date.now()
        };
        saveUser(user2);
        if (!getSettings()) replaceAll(sampleData());
        log(username, "Created the admin account");
        return { user: publicUser(user2), token: startSession(user2) };
      });
    }
    if (action === "login") {
      const username = normaliseUsername(req.username);
      const user2 = users().find((u) => u.username === username);
      const generic = "That username and password do not match.";
      if (!user2) {
        hashPassword(String(req.password || ""), "0".repeat(64));
        log(username, "Failed sign-in", "Unknown username");
        fail(401, generic);
      }
      if (user2.locked_until > Date.now()) fail(429, `Too many attempts. Try again in ${LOCK_MINUTES} minutes.`);
      if (!verifyPassword(String(req.password || ""), String(user2.password_hash), String(user2.salt))) {
        withLock(() => {
          const failed = user2.failed_logins + 1;
          saveUser(failed >= MAX_FAILED ? { ...user2, failed_logins: 0, locked_until: Date.now() + LOCK_MINUTES * 6e4 } : { ...user2, failed_logins: failed });
          log(user2.username, "Failed sign-in", failed >= MAX_FAILED ? `Wrong password. Locked for ${LOCK_MINUTES} minutes` : "Wrong password");
        });
        fail(401, generic);
      }
      if (!user2.active) fail(403, "This account has been turned off. Ask your admin.");
      return withLock(() => {
        if (user2.failed_logins || user2.locked_until) saveUser({ ...user2, failed_logins: 0, locked_until: 0 });
        log(user2.username, "Signed in");
        return { user: publicUser(user2), token: startSession(user2) };
      });
    }
    if (action === "logout") {
      if (req.token) {
        const tokenHash2 = sha256(String(req.token));
        const auth2 = currentUser(req.token);
        withLock(() => deleteRows("Sessions", readAll("Sessions").filter((s) => s.token_hash === tokenHash2)));
        if (auth2) log(auth2.user.username, "Signed out");
      }
      return { ok: true };
    }
    const auth = currentUser(req.token);
    if (!auth) fail(401, "Please sign in.");
    const { user, tokenHash } = auth;
    const p = permsOf(user);
    switch (action) {
      case "data":
        return visibleData(user);
      case "changePassword": {
        if (!verifyPassword(String(req.currentPassword || ""), String(user.password_hash), String(user.salt))) fail(400, "Your current password is not right.");
        if (!validPassword(req.newPassword)) fail(400, "Use a new password of at least 8 characters.");
        return withLock(() => {
          const { hash, salt } = hashPassword(req.newPassword);
          saveUser({ ...user, password_hash: hash, salt });
          endSessions(user.id, tokenHash);
          log(user.username, "Changed their password");
          return { ok: true };
        });
      }
      case "saveRecord": {
        const kind = req.kind;
        if (!AREA[kind]) fail(400, "Unknown record type.");
        if (!canEdit(p, kind)) fail(403, "You can view this, but not change it.");
        return withLock(() => {
          let record = cleanRecord(kind, req.record);
          const row = findRecordRow(kind, record.id);
          const existing = row ? JSON.parse(row.data) : null;
          if (kind === "leads" && p.leadScope === "own") {
            if (existing && !leadVisible(user, p, existing)) fail(403, "This lead belongs to someone else.");
            record.ownerId = user.staff_id;
          }
          if (!p.contactDetails) record = keepContacts(record, existing);
          saveRecord(kind, record, row);
          log(user.username, `${row ? "Edited" : "Added"} ${kind === "leads" ? "lead" : "member"}`, recordName(kind, record));
          return { record: p.contactDetails ? record : stripContacts(record) };
        });
      }
      case "deleteRecord": {
        const kind = req.kind;
        if (!AREA[kind]) fail(400, "Unknown record type.");
        if (!canEdit(p, kind)) fail(403, "You can view this, but not change it.");
        return withLock(() => {
          const row = findRecordRow(kind, req.id);
          if (row) {
            if (kind === "leads" && !leadVisible(user, p, JSON.parse(row.data))) fail(403, "This lead belongs to someone else.");
            deleteRows("Records", [row]);
            log(user.username, `Deleted ${kind === "leads" ? "lead" : "member"}`, recordName(kind, JSON.parse(row.data)));
          }
          return { ok: true };
        });
      }
    }
    requireAdmin(user);
    switch (action) {
      case "saveSettings":
        return withLock(() => {
          const settings = cleanSettings(req.settings);
          saveSettings(settings);
          log(user.username, "Changed settings");
          return { settings };
        });
      case "deleteSettingItem":
        return withLock(() => {
          if (!SETTINGS_LISTS.includes(req.listKey)) fail(400, "Unknown list.");
          const settings = getSettings() || emptyData().settings;
          settings[req.listKey] = settings[req.listKey].filter((x) => x.id !== req.id);
          const replacement = settings[req.listKey].some((x) => x.id === req.replacementId) ? req.replacementId : "";
          saveSettings(settings);
          const ref = REFERENCES[req.listKey];
          readAll("Records").filter((r) => r.kind === ref.collection).forEach((r) => {
            const rec = JSON.parse(r.data);
            if (rec[ref.field] === req.id) writeRow("Records", { ...r, data: JSON.stringify({ ...rec, [ref.field]: replacement }) });
          });
          log(user.username, "Deleted a settings item", req.listKey);
          return { ok: true };
        });
      case "export":
        return { settings: getSettings(), members: listRecords("members"), leads: listRecords("leads") };
      case "import":
        return withLock(() => (replaceAll(normalise(req.data)), log(user.username, "Restored a backup"), { ok: true }));
      case "resetSample":
        return withLock(() => (replaceAll(sampleData()), log(user.username, "Reset to sample data"), { ok: true }));
      case "clear":
        return withLock(() => (replaceAll(emptyData()), log(user.username, "Deleted all data"), { ok: true }));
      case "activity":
        return { entries: readLog(Math.min(Number(req.limit) || 300, 1e3)) };
      case "listUsers":
        return { users: users().map(publicUser) };
      case "createUser":
        return withLock(() => {
          const username = normaliseUsername(req.username);
          if (!validUsername(username)) fail(400, "Usernames need 3 to 60 letters or numbers (dots, dashes and underscores are fine, no spaces).");
          if (users().some((u) => u.username === username)) fail(409, "That username is already taken.");
          if (!validPassword(req.password)) fail(400, "Use a password of at least 8 characters.");
          const { hash, salt } = hashPassword(req.password);
          const created = {
            id: newId("user"),
            username,
            name: String(req.name || "").trim().slice(0, 100),
            role: req.role === "admin" ? "admin" : "staff",
            permissions: cleanPermissions(req.permissions),
            staff_id: String(req.staffId || "").slice(0, 100),
            password_hash: hash,
            salt,
            active: req.active !== false,
            failed_logins: 0,
            locked_until: 0,
            created_at: Date.now()
          };
          saveUser(created);
          log(user.username, "Added a person", `${username} (${created.role})`);
          return { user: publicUser(created) };
        });
      case "updateUser":
        return withLock(() => {
          const all = users();
          const target = all.find((u) => u.id === req.id);
          if (!target) fail(404, "That person was not found.");
          const admins = all.filter((u) => u.role === "admin" && u.active);
          const isLastAdmin = target.role === "admin" && target.active && admins.length <= 1;
          const next = { ...target };
          if (req.name !== void 0) next.name = String(req.name).trim().slice(0, 100);
          if (req.username !== void 0) {
            const username = normaliseUsername(req.username);
            if (!validUsername(username)) fail(400, "Usernames need 3 to 60 letters or numbers (dots, dashes and underscores are fine, no spaces).");
            if (all.some((u) => u.username === username && u.id !== target.id)) fail(409, "That username is already taken.");
            next.username = username;
          }
          if (req.role !== void 0) {
            next.role = req.role === "admin" ? "admin" : "staff";
            if (next.role !== "admin" && isLastAdmin) fail(400, "You need at least one admin.");
          }
          if (req.active !== void 0) {
            if (!req.active && isLastAdmin) fail(400, "You cannot turn off the only admin.");
            next.active = !!req.active;
          }
          if (req.permissions !== void 0) next.permissions = cleanPermissions(req.permissions);
          if (req.staffId !== void 0) next.staff_id = String(req.staffId).slice(0, 100);
          let newPassword = false;
          if (req.password) {
            if (!validPassword(req.password)) fail(400, "Use a password of at least 8 characters.");
            Object.assign(next, hashPassword(req.password));
            next.password_hash = next.hash;
            delete next.hash;
            next.failed_logins = 0;
            next.locked_until = 0;
            newPassword = true;
          }
          saveUser(next);
          log(user.username, "Changed a person", `${next.username}${newPassword ? " (new password)" : ""}${next.active ? "" : " (turned off)"}`);
          if (newPassword || next.active === false) endSessions(target.id, target.id === user.id ? tokenHash : "");
          return { user: publicUser(next) };
        });
      case "deleteUser":
        return withLock(() => {
          const all = users();
          const target = all.find((u) => u.id === req.id);
          if (!target) fail(404, "That person was not found.");
          if (target.id === user.id) fail(400, "You cannot delete your own account.");
          const admins = all.filter((u) => u.role === "admin" && u.active);
          if (target.role === "admin" && target.active && admins.length <= 1) fail(400, "You need at least one admin.");
          endSessions(target.id);
          deleteRows("Users", [target]);
          log(user.username, "Removed a person", target.username);
          return { ok: true };
        });
    }
    fail(404, "Unknown action.");
  }
  var output = (body) => ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
  function doGet() {
    return output({ ok: true, app: "KWC Dashboard API", message: "This is the KWC Dashboard data service. Open the dashboard on GitHub Pages." });
  }
  function doPost(e) {
    let req;
    try {
      req = JSON.parse(e.postData.contents);
    } catch {
      return output({ ok: false, status: 400, error: "The request was not valid." });
    }
    try {
      return output({ ok: true, data: handle(req) });
    } catch (err) {
      if (err instanceof HttpError) return output({ ok: false, status: err.status, error: err.message });
      console.error(err);
      return output({ ok: false, status: 500, error: "Something went wrong in the Google Sheet. Please try again." });
    }
  }
  return __toCommonJS(server_exports);
})();

function doGet(e) { return KWC.doGet(e); }
function doPost(e) { return KWC.doPost(e); }
