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
    authoriseEmail: () => authoriseEmail,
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
      { id: "stg-openweek", name: "KWC Open Week", type: "open" },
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

  // src/redflag/logic.js
  var MAX_WEEKS = 26;
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var p2 = (n) => String(n).padStart(2, "0");
  var ymd = (y, m, d) => `${y}-${p2(m)}-${p2(d)}`;
  var utc = (s) => {
    const [y, m, d] = s.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  };
  var fromUtc = (t) => {
    const d = new Date(t);
    return ymd(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
  };
  var isDay = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(utc(s));
  var addDays = (s, n) => fromUtc(utc(s) + n * 864e5);
  var dow = (s) => new Date(utc(s)).getUTCDay();
  function fmt(s, o = {}) {
    if (!isDay(s)) return "";
    const [y, m, d] = s.split("-").map(Number);
    return `${o.dow ? DOW[dow(s)] + " " : ""}${d} ${MON[m - 1]}${o.noYear ? "" : " " + y}`;
  }
  var weekLabel = (w) => `${fmt(w.start, { dow: true, noYear: w.start.slice(0, 4) === w.end.slice(0, 4) })} \u2013 ${fmt(w.end, { dow: true })}`;
  var str = (v, max = 300) => String(v != null ? v : "").replace(/\s+/g, " ").trim().slice(0, max);
  var splitList = (v) => str(v, 2e3).split(/\s*;\s*/).filter(Boolean);
  var norm = (s) => String(s || "").toLowerCase().replace(/[^a-z]/g, "");
  var clientKey = (c) => str(c.id, 100) || norm(c.name) || "unknown";
  var day = (v) => isDay(v) ? v : "";
  function cleanClient(c) {
    const src = c && typeof c === "object" ? c : {};
    const list2 = (v) => Array.isArray(v) ? v.map((x) => str(x, 200)).filter(Boolean).slice(0, 20) : splitList(v);
    const out = {
      id: str(src.id, 100),
      name: str(src.name, 200),
      groups: list2(src.groups),
      options: list2(src.options),
      from: day(src.from),
      to: day(src.to),
      auto: src.auto === true || src.auto === "Yes",
      lastVisit: day(src.lastVisit),
      visits: Math.max(0, Math.round(Number(src.visits) || 0)),
      cat: str(src.cat),
      vtype: str(src.vtype),
      lastOpt: str(src.lastOpt),
      expiry: day(src.expiry),
      phone: str(src.phone, 60),
      email: str(src.email, 200),
      notes: str(src.notes, 2e3)
    };
    out.key = clientKey(out);
    return out;
  }
  function dedupe(clients) {
    const seen = /* @__PURE__ */ new Set();
    return clients.filter((c) => seen.has(c.key) ? false : (seen.add(c.key), true));
  }
  var cleanClients = (list2) => dedupe((Array.isArray(list2) ? list2 : []).slice(0, 3e3).map(cleanClient).filter((c) => c.name));
  function displayName(c) {
    const n = String(c.name || "").trim();
    const m = n.match(/^([^,]+),\s*(.+)$/);
    return m ? `${m[2].trim()} ${m[1].trim()}` : n;
  }
  var iso = (v) => v && !isNaN(new Date(v)) ? new Date(v).toISOString() : "";
  function cleanFollow(f) {
    var _a, _b;
    const src = f && typeof f === "object" ? f : {};
    return {
      sms: iso(src.sms),
      email: iso(src.email),
      call: iso(src.call),
      outcome: str(src.outcome, 100),
      outcomeName: str(src.outcomeName, 200),
      note: String((_a = src.note) != null ? _a : "").slice(0, 3e3),
      removed: iso(src.removed),
      // "Came back": the day they returned, a reminder to check on them, and notes
      cameBack: isDay(src.cameBack) ? src.cameBack : "",
      cameBackRemind: isDay(src.cameBackRemind) ? src.cameBackRemind : "",
      cameBackNote: String((_b = src.cameBackNote) != null ? _b : "").slice(0, 3e3),
      // "yes" = this person is staff, "no" = not staff after all; carries to later weeks
      staff: src.staff === "yes" || src.staff === "no" ? src.staff : "",
      at: iso(src.at),
      by: str(src.by, 100)
    };
  }
  var TEMPLATE_FOR = [
    { value: "away", label: "Still no visit" },
    { value: "repeat", label: "Flagged 2+ weeks in a row" },
    { value: "none", label: "No visit in 12 months" },
    { value: "back", label: "Came back" },
    { value: "any", label: "Anyone" }
  ];
  var DEFAULT_TEMPLATES = [
    {
      id: "tpl-sms-away",
      channel: "sms",
      for: "away",
      name: "Missed you",
      subject: "",
      body: "Hi {first}! It's {sender} from Kilmore Wellness Centre \u{1F60A} We noticed your last visit was {lastvisit} ({class}), so it's been {timeaway} since we've seen you. Your {pricing} is still active, so is everything okay? Would you like me to book your next class? Just reply here."
    },
    {
      id: "tpl-sms-repeat",
      channel: "sms",
      for: "repeat",
      name: "Second check-in",
      subject: "",
      body: "Hi {first}, {sender} from Kilmore Wellness Centre again \u{1F44B} Your last visit was {lastvisit} ({class}), so it's been {timeaway}. Your {pricing} is still active. Is there anything that would make it easier to get to class, like a different time or class type? Reply here and I'll help you book in."
    },
    {
      id: "tpl-sms-none",
      channel: "sms",
      for: "none",
      name: "We'd love to see you back",
      subject: "",
      body: "Hi {first}, it's {sender} from Kilmore Wellness Centre. We haven't seen you in the studio in the last 12 months, but your {pricing} is still active and we'd love to have you back! Reply here and I'll help you find a class time that suits your week."
    },
    {
      id: "tpl-sms-back",
      channel: "sms",
      for: "back",
      name: "Welcome back",
      subject: "",
      body: "Hi {first}, it was so lovely to see you back at KWC on {lastvisit}! \u{1F64C} Let me know if you'd like a hand booking your next {class} class. {sender}"
    },
    {
      id: "tpl-email-away",
      channel: "email",
      for: "away",
      name: "Checking in",
      subject: "We've missed you at KWC, {first}",
      body: "Hi {first},\n\nI hope you're well! I noticed your last visit was {lastvisit} ({class}), so it's been {timeaway} since we've seen you in the studio.\n\nYour {pricing} is still active and we'd love to see you back. If your routine has changed, just reply and let me know what times suit you and I'll help you book in.\n\nIf anything is getting in the way, like an injury, a busy patch or a change in plans, let us know. We're always happy to help.\n\nSee you soon,\n{sender}\nKilmore Wellness Centre"
    },
    {
      id: "tpl-email-none",
      channel: "email",
      for: "none",
      name: "We'd love to have you back",
      subject: "{first}, your KWC membership is waiting for you",
      body: "Hi {first},\n\nIt's {sender} from Kilmore Wellness Centre. We haven't seen you in the studio in the last 12 months, but your {pricing} is still active and we'd love to welcome you back.\n\nIf you're not sure where to start, reply to this email and I'll help you pick a class and time that fit your week.\n\nWarm regards,\n{sender}\nKilmore Wellness Centre"
    }
  ];
  var DEFAULT_OUTCOMES = [
    { id: "out-noreply", name: "No reply yet", good: false },
    { id: "out-replied", name: "Replied", good: true },
    { id: "out-booked", name: "Booked back in", good: true },
    { id: "out-hold", name: "Away, injured or on hold", good: false },
    { id: "out-cancel", name: "Wants to cancel", good: false }
  ];

  // src/reminders.js
  var OPEN_WEEK = { id: "stg-openweek", name: "KWC Open Week", type: "open", checkDays: 3, abandonDays: "", quickMove: true };
  var DEFAULT_LEAD_TEMPLATES = [
    {
      id: "lt-openweek-sms",
      stageId: "stg-openweek",
      channel: "sms",
      name: "Open Week invite",
      subject: "",
      body: "Hi {first}! It's {sender} from Kilmore Wellness Centre \u{1F60A} It's KWC Open Week and we'd love you to come in and try a class with us. Would you like me to book you in? Just reply with a day and time that suits."
    },
    {
      id: "lt-openweek-email",
      stageId: "stg-openweek",
      channel: "email",
      name: "Open Week invite",
      subject: "You're invited to KWC Open Week, {first}",
      body: "Hi {first},\n\nIt's KWC Open Week at Kilmore Wellness Centre, and we'd love you to come in and try a class with us.\n\nJust reply with the days and times that suit you and I'll book you in.\n\nSee you soon,\n{sender}\nKilmore Wellness Centre"
    },
    {
      id: "lt-new-sms",
      stageId: "stg-new",
      channel: "sms",
      name: "Welcome",
      subject: "",
      body: "Hi {first}! It's {sender} from Kilmore Wellness Centre \u{1F60A} Thanks for your interest in Pilates with us. Would you like me to book your first class? Just reply here and I'll find a time that suits you."
    },
    {
      id: "lt-new-email",
      stageId: "stg-new",
      channel: "email",
      name: "Welcome",
      subject: "Welcome to KWC, {first}",
      body: "Hi {first},\n\nThanks so much for your interest in Pilates at Kilmore Wellness Centre!\n\nI'd love to help you get started. Just reply with the days and times that suit you and I'll book your first class.\n\nSee you soon,\n{sender}\nKilmore Wellness Centre"
    },
    {
      id: "lt-trial-sms",
      stageId: "stg-trial",
      channel: "sms",
      name: "Trial check-in",
      subject: "",
      body: "Hi {first}, it's {sender} from KWC \u{1F44B} How are you finding your classes so far? Let me know if you'd like a hand booking your next one."
    },
    {
      id: "lt-done-sms",
      stageId: "stg-done",
      channel: "sms",
      name: "Keep going",
      subject: "",
      body: "Hi {first}, {sender} from KWC here. Congrats on finishing your trial! \u{1F389} Would you like to keep the momentum going? I can talk you through the membership options. Just reply here."
    },
    {
      id: "lt-won-sms",
      stageId: "stg-won",
      channel: "sms",
      name: "Member check-in",
      subject: "",
      body: "Hi {first}, it's {sender} from KWC. Just checking in to see how you're going with your classes \u{1F60A} Anything I can help with?"
    },
    {
      id: "lt-lost-sms",
      stageId: "stg-lost",
      channel: "sms",
      name: "Door is open",
      subject: "",
      body: "Hi {first}, it's {sender} from Kilmore Wellness Centre. Just checking in. If you'd still like to give Pilates a go, we'd love to see you. Reply any time and I'll help you book in."
    },
    {
      id: "lt-any-sms",
      stageId: "",
      channel: "sms",
      name: "Quick follow-up",
      subject: "",
      body: "Hi {first}, it's {sender} from KWC. Just following up on my last message. Would you like me to book you in? \u{1F60A}"
    }
  ];
  var DEFAULT_STAGE_TIMING = {
    "stg-new": { checkDays: 1, abandonDays: 14 },
    "stg-trial": { checkDays: 3, abandonDays: "" },
    "stg-done": { checkDays: 2, abandonDays: 14 },
    "stg-won": { checkDays: "", abandonDays: "" },
    "stg-lost": { checkDays: 30, abandonDays: "" },
    "stg-openweek": { checkDays: 3, abandonDays: "" }
  };
  var DEFAULT_LEAD_EMAILS = [
    {
      id: "lt-trial-email",
      stageId: "stg-trial",
      channel: "email",
      name: "Trial check-in",
      subject: "How are your first classes going, {first}?",
      body: "Hi {first},\n\nI hope you're enjoying your first classes at Kilmore Wellness Centre!\n\nI just wanted to check in and see how you're finding them. If you have any questions, or you'd like a hand booking your next class, just reply to this email and I'll sort it out for you.\n\nSee you in the studio,\n{sender}\nKilmore Wellness Centre"
    },
    {
      id: "lt-done-email",
      stageId: "stg-done",
      channel: "email",
      name: "Keep going",
      subject: "Congrats on finishing your trial, {first}!",
      body: "Hi {first},\n\nCongratulations on finishing your trial at Kilmore Wellness Centre! \u{1F389}\n\nIt's been great having you in the studio. If you'd like to keep the momentum going, I'd love to talk you through the membership options and help you find the one that suits your week.\n\nJust reply to this email, or let me know a good time to call.\n\nWarm regards,\n{sender}\nKilmore Wellness Centre"
    },
    {
      id: "lt-lost-email",
      stageId: "stg-lost",
      channel: "email",
      name: "Door is open",
      subject: "We'd still love to see you, {first}",
      body: "Hi {first},\n\nI hope you're well! I just wanted to check in. If you'd still like to give Pilates a go, the door is always open at Kilmore Wellness Centre.\n\nReply any time and I'll help you find a class and time that suit you.\n\nWarm regards,\n{sender}\nKilmore Wellness Centre"
    },
    {
      id: "lt-any-email",
      stageId: "",
      channel: "email",
      name: "Quick follow-up",
      subject: "Following up, {first}",
      body: "Hi {first},\n\nI just wanted to follow up on my last message. Would you like me to book you in for a class? Just reply with the days and times that suit you.\n\nThanks,\n{sender}\nKilmore Wellness Centre"
    }
  ];
  var DEFAULT_REPLY_TEMPLATES = [
    {
      id: "rt-yes",
      name: "Keen to book",
      keywords: "yes, yep, keen, book, sounds good, interested, love to, sign me up, when can, let\u2019s do, lets do, sure",
      body: "Amazing, {first}! \u{1F64C} I'd love to get you booked in. Which days and times usually suit you best? I'll find a class that fits and send you the details."
    },
    {
      id: "rt-price",
      name: "Asking about price",
      keywords: "price, cost, how much, expensive, afford, fee, $, pay, payment, cheap, deal, discount",
      body: "Thanks for getting back to me, {first}! Totally understand wanting to know the costs before you jump in. I'm happy to talk you through the options, including our 28-Day Kickstarter, so you can pick what suits you. Would a quick call today or tomorrow work, or would you prefer I text the details?"
    },
    {
      id: "rt-time",
      name: "Timing or schedule",
      keywords: "time, times, schedule, timetable, work, shift, morning, evening, night, weekend, saturday, sunday, kids, school, days",
      body: "Thanks {first}, that makes total sense. We have classes early mornings, during the day and in the evenings, plus weekends, so there's usually something that fits around work and family. What days and times would suit you best? I'll find the right class for you."
    },
    {
      id: "rt-health",
      name: "Injury or health",
      keywords: "injur, pain, sore, back, knee, hip, neck, shoulder, pregnan, physio, surgery, operation, condition, health, sick, unwell",
      body: "Thanks for letting me know, {first}, and I hope you're feeling okay. Our instructors are used to working with injuries and can adjust every exercise to suit you, and many people find Pilates really helps. Would you like to chat about it first so we can make sure you're looking after your body?"
    },
    {
      id: "rt-later",
      name: "Away or not right now",
      keywords: "away, holiday, travel, trip, later, next month, next week, new year, after christmas, not now, not yet, busy, hectic, at the moment",
      body: "No worries at all, {first}, thanks for letting me know! I'll check back in with you a bit later. In the meantime, if anything changes or you'd like to book in sooner, just send me a message. Enjoy! \u{1F60A}"
    },
    {
      id: "rt-no",
      name: "Not interested",
      keywords: "not interested, no thanks, no thank you, cancel, stop, unsubscribe, not for me, changed my mind, found another, too far",
      body: "Thanks for letting me know, {first}, I really appreciate you getting back to me. If you ever change your mind, we'd love to see you at Kilmore Wellness Centre. All the best! \u{1F60A}"
    },
    {
      id: "rt-general",
      name: "General reply",
      keywords: "",
      body: "Thanks so much for getting back to me, {first}! \u{1F60A} Is there anything I can help with, or would you like me to book you in for a class? Just let me know."
    }
  ];

  // src/dataShape.js
  var RF_LISTS = { rfTemplates: DEFAULT_TEMPLATES, rfOutcomes: DEFAULT_OUTCOMES, leadTemplates: [...DEFAULT_LEAD_TEMPLATES, ...DEFAULT_LEAD_EMAILS], replyTemplates: DEFAULT_REPLY_TEMPLATES };
  var SETTINGS_LISTS = ["stages", "membershipTypes", "memberStatuses", "leadSources", "staff", "rfTemplates", "rfOutcomes", "leadTemplates", "replyTemplates"];
  var REFERENCES = {
    stages: { collection: "leads", field: "stageId" },
    leadSources: { collection: "leads", field: "sourceId" },
    staff: { collection: "leads", field: "ownerId" },
    membershipTypes: { collection: "members", field: "membershipTypeId" },
    memberStatuses: { collection: "members", field: "statusId" }
  };
  var newId = (prefix = "id") => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  var list = (v) => Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : [];
  var str2 = (v, max = 2e3) => v == null ? "" : String(v).slice(0, max);
  var withIds = (items, prefix) => list(items).map((x) => ({ ...x, id: str2(x.id, 100) || newId(prefix), name: str2(x.name, 200) }));
  function cleanSettings(s) {
    var _a, _b, _c, _d;
    const src = s && typeof s === "object" ? s : {};
    const brand = { ...defaultSettings.brand };
    for (const k of Object.keys(brand)) if (isHexColour((_a = src.brand) == null ? void 0 : _a[k])) brand[k] = src.brand[k];
    const out = {
      studioName: str2((_b = src.studioName) != null ? _b : defaultSettings.studioName, 100),
      tagline: str2((_c = src.tagline) != null ? _c : defaultSettings.tagline, 200),
      currency: str2((_d = src.currency) != null ? _d : "AUD", 3).toUpperCase(),
      brand,
      rfSender: str2(src.rfSender, 100),
      rfFrom: str2(src.rfFrom, 200).trim()
    };
    for (const key of SETTINGS_LISTS) {
      const items = RF_LISTS[key] && !Array.isArray(src[key]) ? RF_LISTS[key] : src[key];
      out[key] = withIds(items, key);
    }
    const dayCount = (v) => v === "" || v == null || isNaN(Number(v)) || Number(v) <= 0 ? "" : Math.min(365, Math.round(Number(v)));
    out.stages = out.stages.map((x) => {
      const timing = x.checkDays === void 0 && x.abandonDays === void 0 ? DEFAULT_STAGE_TIMING[x.id] || {} : x;
      return {
        ...x,
        type: ["open", "won", "lost"].includes(x.type) ? x.type : "open",
        checkDays: dayCount(timing.checkDays),
        abandonDays: dayCount(timing.abandonDays),
        // shows a "Move to …" button in every lead's update options
        quickMove: x.quickMove === void 0 ? x.type === "lost" || x.id === OPEN_WEEK.id : !!x.quickMove
      };
    });
    out.stagesVersion = 2;
    if ((Number(src.stagesVersion) || 1) < 2 && out.stages.length && !out.stages.some((x) => x.id === OPEN_WEEK.id || /open week/i.test(x.name))) {
      const at = out.stages.findIndex((x) => x.type === "lost");
      out.stages.splice(at < 0 ? out.stages.length : at, 0, { ...OPEN_WEEK });
    }
    out.membershipTypes = out.membershipTypes.map((x) => ({ ...x, price: x.price === "" || x.price == null || isNaN(Number(x.price)) ? "" : Number(x.price) }));
    out.memberStatuses = out.memberStatuses.map((x) => ({ ...x, countsAsActive: !!x.countsAsActive }));
    const forValues = TEMPLATE_FOR.map((x) => x.value);
    out.rfTemplates = out.rfTemplates.map((x) => ({
      id: x.id,
      name: x.name,
      channel: x.channel === "email" ? "email" : "sms",
      for: forValues.includes(x.for) ? x.for : "any",
      subject: str2(x.subject, 300),
      body: str2(x.body, 5e3)
    }));
    out.templatesVersion = 3;
    const version = Number(src.templatesVersion) || 1;
    if (version < 3 && Array.isArray(src.leadTemplates)) {
      const have = new Set(out.leadTemplates.map((x) => x.id));
      const added = [...version < 2 ? DEFAULT_LEAD_EMAILS : [], ...DEFAULT_LEAD_TEMPLATES.filter((x) => x.stageId === OPEN_WEEK.id)];
      out.leadTemplates = [...out.leadTemplates, ...added.filter((x) => !have.has(x.id))];
    }
    out.replyTemplates = out.replyTemplates.map((x) => ({ id: x.id, name: x.name, keywords: str2(x.keywords, 1e3), body: str2(x.body, 5e3) }));
    out.leadTemplates = out.leadTemplates.map((x) => ({
      id: x.id,
      name: x.name,
      stageId: str2(x.stageId, 100),
      channel: x.channel === "email" ? "email" : "sms",
      subject: str2(x.subject, 300),
      body: str2(x.body, 5e3)
    }));
    out.rfOutcomes = out.rfOutcomes.map((x) => ({ id: x.id, name: x.name, good: !!x.good }));
    return out;
  }
  var MEMBER_FIELDS = ["firstName", "lastName", "email", "phone", "membershipTypeId", "statusId", "joinDate", "notes"];
  var LEAD_FIELDS = ["name", "email", "phone", "stageId", "sourceId", "ownerId", "createdDate", "lastContact", "lastReply", "latestReply", "nextFollowUp", "followUpMethod", "followUpNote", "stageSince", "callBy", "callDate", "callNote", "callDone", "reviewedOn", "notes"];
  var RECORD_FIELDS = { members: MEMBER_FIELDS, leads: LEAD_FIELDS };
  function cleanRecord(kind, r) {
    const out = { id: str2(r == null ? void 0 : r.id, 100) || newId(kind) };
    for (const f of RECORD_FIELDS[kind]) out[f] = str2(r == null ? void 0 : r[f], f === "notes" || f === "latestReply" ? 5e3 : 300);
    return out;
  }
  function emptyData() {
    const settings = cleanSettings({ ...defaultSettings });
    for (const key of SETTINGS_LISTS) if (!RF_LISTS[key]) settings[key] = [];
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
    Users: ["id", "username", "name", "role", "permissions", "staff_id", "password_hash", "salt", "active", "failed_logins", "locked_until", "created_at", "pending"],
    Sessions: ["token_hash", "user_id", "expires"],
    Records: ["kind", "id", "data", "updated_at"],
    Meta: ["key", "value"],
    Log: ["time", "username", "action", "details"],
    // Weeks are stored as "w2026-12-08" so Google Sheets doesn't turn them into dates.
    "RF Weeks": ["week", "data", "updated_at"],
    "RF Clients": ["id", "week", "data"],
    "RF Follow-ups": ["id", "week", "data", "updated_at"]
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
  var checkedHeaders = {};
  function tab(name) {
    let sh = ss().getSheetByName(name);
    if (!sh) {
      sh = ss().insertSheet(name);
      sh.getRange(1, 1, 1, TABS[name].length).setValues([TABS[name]]);
      sh.setFrozenRows(1);
      if (name === "Users" || name === "Sessions") sh.hideSheet();
    } else if (!checkedHeaders[name]) {
      const have = sh.getRange(1, 1, 1, TABS[name].length).getValues()[0];
      if (have.some((h, i) => h !== TABS[name][i])) sh.getRange(1, 1, 1, TABS[name].length).setValues([TABS[name]]);
    }
    checkedHeaders[name] = true;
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
  var DEFAULT_PERMISSIONS = { overview: "view", pipeline: "edit", members: "view", redflags: "none", leadScope: "all", contactDetails: true };
  var pick = (v, allowed, fallback) => allowed.includes(v) ? v : fallback;
  function cleanPermissions(p = {}) {
    return {
      overview: pick(p.overview, ["view", "none"], DEFAULT_PERMISSIONS.overview),
      pipeline: pick(p.pipeline, ["edit", "view", "none"], DEFAULT_PERMISSIONS.pipeline),
      members: pick(p.members, ["edit", "view", "none"], DEFAULT_PERMISSIONS.members),
      // edit: upload reports, remove clients, delete weeks and record follow-ups
      // followup: record follow-ups only
      redflags: pick(p.redflags, ["edit", "followup", "view", "none"], DEFAULT_PERMISSIONS.redflags),
      leadScope: pick(p.leadScope, ["all", "own"], DEFAULT_PERMISSIONS.leadScope),
      contactDetails: p.contactDetails === void 0 ? true : !!p.contactDetails
    };
  }
  var ALL = { overview: "view", pipeline: "edit", members: "edit", redflags: "edit", leadScope: "all", contactDetails: true };
  var permsOf = (u) => u.role === "admin" ? { ...ALL } : cleanPermissions(u.permissions);
  var AREA = { leads: "pipeline", members: "members" };
  var canRead = (p, kind) => p[AREA[kind]] !== "none";
  var canEdit = (p, kind) => p[AREA[kind]] === "edit";
  var ownsLead = (u, p, lead) => p.leadScope !== "own" || !!u.staff_id && lead.ownerId === u.staff_id;
  var leadVisible = (u, p, lead) => ownsLead(u, p, lead) || !!u.staff_id && lead.callBy === u.staff_id;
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
      pending: row.pending === true || row.pending === "TRUE",
      failed_logins: Number(row.failed_logins) || 0,
      locked_until: Number(row.locked_until) || 0
    };
  }
  var users = () => readAll("Users").map(parseUser);
  function saveUser(u) {
    writeRow("Users", { ...u, permissions: JSON.stringify(u.permissions || {}), active: u.active ? "TRUE" : "FALSE", pending: u.pending ? "TRUE" : "FALSE" });
  }
  var publicUser = (u) => {
    var _a;
    return { id: u.id, username: u.username, name: String((_a = u.name) != null ? _a : ""), role: u.role, staffId: u.staff_id, active: u.active, pending: !!u.pending, permissions: permsOf(u), createdAt: Number(u.created_at) || 0 };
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
    return row ? cleanSettings(JSON.parse(row.value)) : null;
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
  var RF_WEEKS = "RF Weeks";
  var RF_CLIENTS = "RF Clients";
  var RF_FOLLOW = "RF Follow-ups";
  var wk = (start) => "w" + start;
  var unwk = (w) => String(w).replace(/^w/, "");
  var parseJson = (text, fallback) => {
    try {
      return JSON.parse(text);
    } catch {
      return fallback;
    }
  };
  var RF_LEVEL = { none: 0, view: 1, followup: 2, edit: 3 };
  var rfCan = (p, level) => RF_LEVEL[p.redflags] >= RF_LEVEL[level];
  var requireRf = (p, level, message) => !rfCan(p, level) && fail(403, message);
  function rfWeekRows() {
    return readAll(RF_WEEKS).map((r) => ({ ...parseJson(r.data, {}), _row: r._row, start: unwk(r.week) })).filter((w) => isDay(w.start)).sort((a, b) => b.start.localeCompare(a.start));
  }
  var rfClientRows = () => readAll(RF_CLIENTS).map((r) => ({ ...r, w: unwk(r.week) }));
  var rfFollowRows = () => readAll(RF_FOLLOW).map((r) => ({ ...r, w: unwk(r.week) }));
  function rfData(p, wanted) {
    var _a;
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
    const week = weeks.some((w) => w.start === wanted) ? wanted : ((_a = weeks[0]) == null ? void 0 : _a.start) || "";
    let clients = clientsByWeek[week] || [];
    if (!p.contactDetails) clients = clients.map((c) => ({ ...c, phone: "", email: "", _contactsHidden: true }));
    return {
      week,
      weeks: weeks.map((w) => ({
        start: w.start,
        end: addDays(w.start, 6),
        file: String(w.file || ""),
        importedAt: Number(w.importedAt) || 0,
        importedBy: String(w.importedBy || ""),
        total: Number(w.total) || 0,
        groups: w.groups && typeof w.groups === "object" ? w.groups : {},
        // every client of every week, briefly, for streaks and history
        index: (clientsByWeek[w.start] || []).map((c) => [c.key, c.lastVisit || ""])
      })),
      clients,
      follow,
      canEmail: true
      // tells the website this script can send emails
    };
  }
  function cleanGroups(g) {
    const out = {};
    if (g && typeof g === "object") {
      Object.keys(g).slice(0, 200).forEach((k) => out[String(k).slice(0, 200)] = Math.max(0, Number(g[k]) || 0));
    }
    return out;
  }
  function rfImportWeek(user, req) {
    const start = String(req.week || "");
    if (!isDay(start)) fail(400, "That report has no valid week.");
    const clients = cleanClients(req.clients);
    if (!clients.length) fail(400, "That report has no clients in it.");
    const now = Date.now();
    return withLock(() => {
      const weeks = rfWeekRows();
      const existing = weeks.find((w) => w.start === start);
      if (!existing && weeks.length >= MAX_WEEKS && start < weeks[MAX_WEEKS - 1].start) {
        fail(400, `The dashboard keeps the newest ${MAX_WEEKS} weeks, and that week is older than all of them.`);
      }
      const info = {
        file: String(req.file || "").slice(0, 200),
        importedAt: now,
        importedBy: user.username,
        total: Math.max(0, Number(req.total) || 0),
        groups: cleanGroups(req.groups)
      };
      writeRow(RF_WEEKS, { _row: existing == null ? void 0 : existing._row, week: wk(start), data: JSON.stringify(info), updated_at: now });
      const keepWeeks = new Set([start, ...weeks.map((w) => w.start)].sort().reverse().slice(0, MAX_WEEKS));
      const dropped = weeks.filter((w) => !keepWeeks.has(w.start));
      if (dropped.length) deleteRows(RF_WEEKS, dropped);
      const otherClients = rfClientRows().filter((r) => r.w !== start && keepWeeks.has(r.w));
      const newRows = clients.map((c) => ({ id: `${wk(start)}|${c.key}`, week: wk(start), data: JSON.stringify(c) }));
      replaceAllRows(RF_CLIENTS, [...otherClients, ...newRows]);
      const incoming = req.follow && typeof req.follow === "object" ? req.follow : null;
      const follows = rfFollowRows();
      if (incoming || follows.some((r) => !keepWeeks.has(r.w))) {
        const keys = new Set(clients.map((c) => c.key));
        const kept = follows.filter((r) => keepWeeks.has(r.w) && !(incoming && r.w === start && incoming[String(r.id).slice(wk(start).length + 1)]));
        const added = incoming ? Object.keys(incoming).filter((k) => keys.has(k)).map((k) => ({ id: `${wk(start)}|${k}`, week: wk(start), data: JSON.stringify(cleanFollow(incoming[k])), updated_at: now })) : [];
        replaceAllRows(RF_FOLLOW, [...kept, ...added]);
      }
      const label = weekLabel({ start, end: addDays(start, 6) });
      log(user.username, `${existing ? "Replaced" : "Uploaded"} red flag report`, `${label}: ${clients.length} clients${incoming ? " (from KWC Hub)" : ""}`);
      return { week: start, replaced: !!existing, count: clients.length, dropped: dropped.map((w) => w.start) };
    });
  }
  function rfDeleteWeek(user, req) {
    const start = String(req.week || "");
    return withLock(() => {
      const row = rfWeekRows().find((w) => w.start === start);
      if (!row) return { ok: true };
      deleteRows(RF_WEEKS, [row]);
      replaceAllRows(RF_CLIENTS, rfClientRows().filter((r) => r.w !== start));
      replaceAllRows(RF_FOLLOW, rfFollowRows().filter((r) => r.w !== start));
      log(user.username, "Deleted red flag week", weekLabel({ start, end: addDays(start, 6) }));
      return { ok: true };
    });
  }
  var FOLLOW_FIELDS = ["sms", "email", "call", "outcome", "outcomeName", "note", "cameBack", "cameBackRemind", "cameBackNote"];
  function saveOneFollow(user, start, key, patch, clientRows, followRows) {
    const clientRow = clientRows.find((r) => r.id === `${wk(start)}|${key}`);
    if (!clientRow) fail(404, "That client is no longer on this week\u2019s list. Refresh the page.");
    const client = parseJson(clientRow.data, {});
    const row = followRows.find((r) => r.id === `${wk(start)}|${key}`);
    const before = cleanFollow(row ? parseJson(row.data, {}) : {});
    const next = { ...before };
    [...FOLLOW_FIELDS, "removed", "staff"].forEach((f) => f in patch && (next[f] = patch[f]));
    const follow = cleanFollow({ ...next, at: (/* @__PURE__ */ new Date()).toISOString(), by: user.username });
    writeRow(RF_FOLLOW, { _row: row == null ? void 0 : row._row, id: `${wk(start)}|${key}`, week: wk(start), data: JSON.stringify(follow), updated_at: Date.now() });
    const changes = [];
    ["sms", "email", "call"].forEach((ch) => {
      if (follow[ch] && !before[ch]) changes.push({ sms: "SMS sent", email: "Email sent", call: "Called" }[ch]);
      if (!follow[ch] && before[ch]) changes.push({ sms: "SMS sent", email: "Email sent", call: "Called" }[ch] + " cleared");
    });
    if (follow.outcome !== before.outcome) changes.push(`Outcome: ${follow.outcomeName || "not recorded"}`);
    if (follow.note !== before.note) changes.push("Note");
    if (follow.removed && !before.removed) changes.push("Removed from the list");
    if (!follow.removed && before.removed) changes.push("Put back on the list");
    if (follow.cameBack && !before.cameBack) changes.push(`Came back ${follow.cameBack}`);
    else if (follow.cameBack !== before.cameBack) changes.push(follow.cameBack ? `Came back date ${follow.cameBack}` : "No longer marked came back");
    if (follow.cameBackRemind !== before.cameBackRemind && follow.cameBack) changes.push(follow.cameBackRemind ? `Reminder ${follow.cameBackRemind}` : "Reminder cleared");
    if (follow.cameBackNote !== before.cameBackNote) changes.push("Came back note");
    if (follow.staff !== before.staff && follow.staff) changes.push(follow.staff === "yes" ? "Moved to staff" : "Not staff, back on the list");
    return { follow, name: displayName(client), changes };
  }
  var EMAIL_RE = /^[^\s@,;:<>()"]+@[^\s@,;:<>()"]+\.[^\s@,;:<>()"]+$/;
  var oneLine = (v, max) => String(v != null ? v : "").replace(/\s+/g, " ").trim().slice(0, max);
  var escapeHtml = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  var UNSURE = "No clear answer from the mail script, so the email may have been sent. Check the Sent folder before trying again.";
  function sendMail(to, subject, body, chosenFrom) {
    const settings = getSettings() || emptyData().settings;
    const from = String(chosenFrom != null ? chosenFrom : settings.rfFrom).trim().toLowerCase();
    if (!from) fail(400, "Nothing was sent: an admin needs to fill in \u201CSend red flag emails from\u201D in Settings first.");
    const message = {
      to,
      subject,
      body,
      htmlBody: `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5">${escapeHtml(body).replace(/\r?\n/g, "<br>")}</div>`,
      name: oneLine(settings.studioName, 100) || "KWC"
    };
    const props = PropertiesService.getScriptProperties();
    const url = String(props.getProperty("MAILER_URL") || "").trim();
    const key = String(props.getProperty("MAIL_KEY") || "").trim();
    if (!url || !key) fail(503, "Nothing was sent: the mail script isn\u2019t connected yet. Add MAILER_URL and MAIL_KEY to the dashboard\u2019s script properties.");
    let answer;
    try {
      const res = UrlFetchApp.fetch(url, { method: "post", contentType: "application/json", payload: JSON.stringify({ ...message, from, key }), muteHttpExceptions: true });
      answer = JSON.parse(res.getContentText());
    } catch (err) {
      console.error(err);
      if (/permission|authoriz/i.test(String(err))) fail(503, "Nothing was sent: the dashboard\u2019s script isn\u2019t allowed to reach the mail script yet. In Apps Script, choose \u201CauthoriseEmail\u201D, click Run and allow it.");
      fail(500, UNSURE);
    }
    if (!answer.ok) fail(answer.status || 500, answer.error || UNSURE);
    return answer.left;
  }
  function rfSendEmail(user, p, req) {
    if (!p.contactDetails) fail(403, "You need access to contact details to email clients.");
    const start = String(req.week || "");
    const key = String(req.key || "");
    const subject = oneLine(req.subject, 250);
    const body = String(req.body || "").trim();
    if (!subject) fail(400, "Add a subject first.");
    if (!body) fail(400, "Write a message first.");
    if (body.length > 2e4) fail(400, "That message is too long to email.");
    return withLock(() => {
      const clientRows = rfClientRows();
      const followRows = rfFollowRows();
      const id = `${wk(start)}|${key}`;
      const clientRow = clientRows.find((r) => r.id === id);
      if (!clientRow) fail(404, "That client is no longer on this week\u2019s list. Refresh the page.");
      const to = String(parseJson(clientRow.data, {}).email || "").trim();
      if (!EMAIL_RE.test(to)) fail(400, "Nothing was sent: this client has no valid email address in the report.");
      const followRow = followRows.find((r) => r.id === id);
      const last = cleanFollow(followRow ? parseJson(followRow.data, {}) : {}).email;
      if (last && last !== String(req.seen || "")) fail(409, "Nothing was sent: this client has already been marked as emailed. Check before sending another.");
      sendMail(to, subject, body);
      try {
        const r = saveOneFollow(user, start, key, { email: (/* @__PURE__ */ new Date()).toISOString() }, clientRows, followRows);
        log(user.username, "Red flag email", `${r.name} (week of ${start}): ${subject}`);
        SpreadsheetApp.flush();
        return { follow: r.follow };
      } catch (err) {
        console.error(err);
        return { follow: null };
      }
    });
  }
  function sendTestEmail(user, req) {
    const to = String(req.to || "").trim();
    if (!EMAIL_RE.test(to)) fail(400, "Enter one email address for the test.");
    const left = sendMail(to, "Test email from the KWC dashboard", "Hi,\n\nThis is a test from the KWC dashboard. Red flag emails will come from this same address.\n\nNo client was emailed.", req.from);
    log(user.username, "Sent a test email", to);
    return { left };
  }
  function checkFollowPatch(p, req) {
    const patch = req.patch && typeof req.patch === "object" ? req.patch : {};
    if ("removed" in patch || "staff" in patch) requireRf(p, "edit", "You can record follow-ups, but not take clients off the list.");
    return patch;
  }
  function rfSaveFollow(user, p, req) {
    const start = String(req.week || "");
    const key = String(req.key || "");
    const patch = checkFollowPatch(p, req);
    return withLock(() => {
      const r = saveOneFollow(user, start, key, patch, rfClientRows(), rfFollowRows());
      if (r.changes.length) log(user.username, "Red flag follow-up", `${r.name} (week of ${start}): ${r.changes.join(", ")}`);
      return { follow: r.follow };
    });
  }
  function rfSaveFollowMany(user, p, req) {
    const start = String(req.week || "");
    const keys = Array.isArray(req.keys) ? [...new Set(req.keys.map(String))].slice(0, 1e3) : [];
    if (!keys.length) fail(400, "Tick at least one client first.");
    const patch = checkFollowPatch(p, req);
    return withLock(() => {
      const clientRows = rfClientRows();
      const followRows = rfFollowRows();
      const follow = {};
      const names = [];
      let changes = [];
      keys.forEach((key) => {
        if (!clientRows.some((r2) => r2.id === `${wk(start)}|${key}`)) return;
        const r = saveOneFollow(user, start, key, patch, clientRows, followRows);
        follow[key] = r.follow;
        if (r.changes.length) {
          names.push(r.name);
          changes = r.changes;
        }
      });
      if (names.length) log(user.username, "Red flag follow-up", `${names.length} clients (week of ${start}): ${changes.join(", ")}. ${names.slice(0, 20).join(", ")}${names.length > 20 ? "\u2026" : ""}`);
      return { follow };
    });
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
      if (!user2.active) fail(403, user2.pending ? "Your account is waiting for your admin to approve it." : "This account has been turned off. Ask your admin.");
      return withLock(() => {
        if (user2.failed_logins || user2.locked_until) saveUser({ ...user2, failed_logins: 0, locked_until: 0 });
        log(user2.username, "Signed in");
        return { user: publicUser(user2), token: startSession(user2) };
      });
    }
    if (action === "register") {
      return withLock(() => {
        const all = users();
        if (!all.length) fail(409, "The admin account needs to be set up first.");
        if (all.filter((u) => u.pending).length >= 20) fail(429, "There are already lots of requests waiting. Ask your admin to approve or decline them first.");
        const username = normaliseUsername(req.username);
        if (!validUsername(username)) fail(400, "Usernames need 3 to 60 letters or numbers (dots, dashes and underscores are fine, no spaces).");
        if (all.some((u) => u.username === username)) fail(409, "That username is already taken. Try another one.");
        const name = String(req.name || "").trim().slice(0, 100);
        if (!name) fail(400, "Please enter your name.");
        if (!validPassword(req.password)) fail(400, "Use a password of at least 8 characters.");
        const { hash, salt } = hashPassword(req.password);
        saveUser({
          id: newId("user"),
          username,
          name,
          role: "staff",
          // nothing is visible until the admin chooses
          permissions: { overview: "none", pipeline: "none", members: "none", redflags: "none", leadScope: "own", contactDetails: false },
          staff_id: "",
          password_hash: hash,
          salt,
          active: false,
          pending: true,
          failed_logins: 0,
          locked_until: 0,
          created_at: Date.now()
        });
        log(username, "Asked for an account", name);
        return { ok: true };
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
            record.ownerId = existing && !ownsLead(user, p, existing) ? existing.ownerId : user.staff_id;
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
            if (kind === "leads" && !ownsLead(user, p, JSON.parse(row.data))) fail(403, "This lead belongs to someone else.");
            deleteRows("Records", [row]);
            log(user.username, `Deleted ${kind === "leads" ? "lead" : "member"}`, recordName(kind, JSON.parse(row.data)));
          }
          return { ok: true };
        });
      }
      case "rfData":
        requireRf(p, "view", "You do not have access to the red flag report.");
        return rfData(p, String(req.week || ""));
      case "rfImportWeek":
        requireRf(p, "edit", "You can view the red flag report, but not upload to it.");
        if (req.follow && user.role !== "admin") fail(403, "Only an admin can transfer follow-ups.");
        return rfImportWeek(user, req);
      case "rfDeleteWeek":
        requireRf(p, "edit", "You can view the red flag report, but not delete weeks.");
        return rfDeleteWeek(user, req);
      case "rfSaveFollow":
        requireRf(p, "followup", "You can view the red flag report, but not record follow-ups.");
        return rfSaveFollow(user, p, req);
      case "rfSaveFollowMany":
        requireRf(p, "followup", "You can view the red flag report, but not record follow-ups.");
        return rfSaveFollowMany(user, p, req);
      case "rfSendEmail":
        requireRf(p, "followup", "You can view the red flag report, but not email clients.");
        return rfSendEmail(user, p, req);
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
          if (ref) readAll("Records").filter((r) => r.kind === ref.collection).forEach((r) => {
            const rec = JSON.parse(r.data);
            if (rec[ref.field] === req.id) writeRow("Records", { ...r, data: JSON.stringify({ ...rec, [ref.field]: replacement }) });
          });
          log(user.username, "Deleted a settings item", req.listKey);
          return { ok: true };
        });
      case "testEmail":
        return sendTestEmail(user, req);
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
            if (next.active) next.pending = false;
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
          log(user.username, target.pending && !next.pending ? "Approved an account" : "Changed a person", `${next.username}${newPassword ? " (new password)" : ""}${next.active ? "" : " (turned off)"}`);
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
  function authoriseEmail() {
    UrlFetchApp.getRequest("https://script.google.com/");
    const props = PropertiesService.getScriptProperties();
    const missing = ["MAILER_URL", "MAIL_KEY"].filter((k) => !props.getProperty(k));
    console.log(missing.length ? `Allowed. Still missing from Script properties: ${missing.join(", ")}` : "Allowed, and the mail script is connected.");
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
// Run this once so Google asks for permission to reach the mail script (Mailer.gs). It sends nothing.
function authoriseEmail() { return KWC.authoriseEmail(); }
