// Pipeline reminders: when to follow a lead up again, and when to suggest moving it to a lost stage.
// Each stage can set "follow up every N days" (checkDays) and "suggest abandoning after N days with no reply" (abandonDays).
import { daysSince, formatDate, localDate } from './utils.js';

const addDays = (iso, n) => {
  const [y, m, d] = iso.split('-').map(Number);
  const t = new Date(y, m - 1, d + n);
  const pad = (x) => String(x).padStart(2, '0');
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
};
const isDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const latest = (...dates) => dates.filter(isDate).sort().pop() || '';
const days = (v) => (v === '' || v == null || isNaN(Number(v)) || Number(v) <= 0 ? 0 : Math.round(Number(v)));

export const FOLLOW_UP_METHODS = [
  { value: 'sms', label: 'SMS', verb: 'Send SMS' },
  { value: 'email', label: 'Email', verb: 'Send email' },
  { value: 'call', label: 'Call', verb: 'Call' },
];
// a scheduled follow-up is cleared once they've been contacted
export const CLEAR_FOLLOW_UP = { nextFollowUp: '', followUpMethod: '', followUpNote: '' };

// Returns { kind, due, text, tone } or null.
// kind: 'abandon' (no reply for too long), 'due' (follow up today or overdue), 'upcoming'.
export function leadReminder(lead, settings) {
  const r = rawReminder(lead, settings);
  // any update made from the follow-up options today takes the lead off today's list
  if (r && r.kind !== 'upcoming' && lead.reviewedOn === localDate()) {
    return { kind: 'upcoming', due: addDays(localDate(), 1), text: 'Updated today', tone: '' };
  }
  return r;
}

function rawReminder(lead, settings) {
  const stage = settings.stages.find((s) => s.id === lead.stageId);
  // won stages are the end of the line: no follow-ups or reminders
  if (!stage || stage.type === 'won') return null;
  const today = localDate();
  const lastTouch = latest(lead.lastContact, lead.createdDate);
  const abandonAfter = stage.type === 'open' ? days(stage.abandonDays) : 0;
  const hasLost = settings.stages.some((s) => s.type === 'lost');
  if (abandonAfter && hasLost) {
    // counted from when they entered the stage, or their last reply, whichever is later
    const from = latest(lead.stageSince, lead.lastReply) || lead.createdDate;
    if (isDate(from) && addDays(from, abandonAfter) <= today) {
      return { kind: 'abandon', due: addDays(from, abandonAfter), text: `No reply in ${daysSince(from)} day${daysSince(from) === 1 ? '' : 's'}. Move to ${settings.stages.find((s) => s.type === 'lost').name}?`, tone: 'bad' };
    }
  }
  const every = days(stage.checkDays);
  const planned = isDate(lead.nextFollowUp);
  const due = planned ? lead.nextFollowUp : every && isDate(lastTouch) ? addDays(lastTouch, every) : '';
  if (!due) return null;
  const late = daysSince(due);
  const method = planned ? FOLLOW_UP_METHODS.find((m) => m.value === lead.followUpMethod) : null;
  const what = method ? method.verb : 'Follow up';
  const note = planned && lead.followUpNote ? ` · ${lead.followUpNote}` : '';
  if (late > 0) return { kind: 'due', due, text: `${what} · ${late} day${late === 1 ? '' : 's'} overdue${note}`, tone: 'warn' };
  if (late === 0) return { kind: 'due', due, text: `${what} today${note}`, tone: 'warn' };
  return { kind: 'upcoming', due, text: `${what} ${late === -1 ? 'tomorrow' : formatDate(due)}${note}`, tone: '' };
}

export const dueReminders = (leads, settings) =>
  leads
    .map((lead) => ({ lead, r: leadReminder(lead, settings) }))
    .filter((x) => x.r && x.r.kind !== 'upcoming')
    .sort((a, b) => (a.r.kind === b.r.kind ? a.r.due.localeCompare(b.r.due) : a.r.kind === 'abandon' ? -1 : 1));

// ---------- Message templates for leads ----------
export const LEAD_PLACEHOLDERS = [
  ['first', 'First name'],
  ['name', 'Full name'],
  ['stage', 'Stage'],
  ['owner', 'Owner'],
  ['sender', 'Your name'],
  ['studio', 'Studio name'],
];

export function fillLeadTemplate(text, lead, settings, sender) {
  const first = (lead.name || '').trim().split(/\s+/)[0] || 'there';
  const v = {
    first: first.charAt(0).toUpperCase() + first.slice(1),
    name: (lead.name || '').trim(),
    stage: settings.stages.find((s) => s.id === lead.stageId)?.name || '',
    owner: settings.staff.find((s) => s.id === lead.ownerId)?.name || '',
    sender: sender || 'the KWC team',
    studio: settings.studioName || 'KWC',
  };
  return String(text || '').replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));
}

// Best templates first: the lead's own stage, then templates for any stage.
export const leadTemplatesFor = (templates, lead, channel) =>
  templates
    .filter((t) => t.channel === channel && (!t.stageId || t.stageId === lead.stageId))
    .sort((a, b) => (a.stageId ? 0 : 1) - (b.stageId ? 0 : 1));

export const OPEN_WEEK = { id: 'stg-openweek', name: 'KWC Open Week', type: 'open', checkDays: 3, abandonDays: '', quickMove: true };

export const DEFAULT_LEAD_TEMPLATES = [
  { id: 'lt-openweek-sms', stageId: 'stg-openweek', channel: 'sms', name: 'Open Week invite', subject: '',
    body: "Hi {first}! It's {sender} from Kilmore Wellness Centre 😊 It's KWC Open Week and we'd love you to come in and try a class with us. Would you like me to book you in? Just reply with a day and time that suits." },
  { id: 'lt-openweek-email', stageId: 'stg-openweek', channel: 'email', name: 'Open Week invite', subject: "You're invited to KWC Open Week, {first}",
    body: "Hi {first},\n\nIt's KWC Open Week at Kilmore Wellness Centre, and we'd love you to come in and try a class with us.\n\nJust reply with the days and times that suit you and I'll book you in.\n\nSee you soon,\n{sender}\nKilmore Wellness Centre" },
  { id: 'lt-new-sms', stageId: 'stg-new', channel: 'sms', name: 'Welcome', subject: '',
    body: "Hi {first}! It's {sender} from Kilmore Wellness Centre 😊 Thanks for your interest in Pilates with us. Would you like me to book your first class? Just reply here and I'll find a time that suits you." },
  { id: 'lt-new-email', stageId: 'stg-new', channel: 'email', name: 'Welcome', subject: 'Welcome to KWC, {first}',
    body: "Hi {first},\n\nThanks so much for your interest in Pilates at Kilmore Wellness Centre!\n\nI'd love to help you get started. Just reply with the days and times that suit you and I'll book your first class.\n\nSee you soon,\n{sender}\nKilmore Wellness Centre" },
  { id: 'lt-trial-sms', stageId: 'stg-trial', channel: 'sms', name: 'Trial check-in', subject: '',
    body: "Hi {first}, it's {sender} from KWC 👋 How are you finding your classes so far? Let me know if you'd like a hand booking your next one." },
  { id: 'lt-done-sms', stageId: 'stg-done', channel: 'sms', name: 'Keep going', subject: '',
    body: "Hi {first}, {sender} from KWC here. Congrats on finishing your trial! 🎉 Would you like to keep the momentum going? I can talk you through the membership options. Just reply here." },
  { id: 'lt-won-sms', stageId: 'stg-won', channel: 'sms', name: 'Member check-in', subject: '',
    body: "Hi {first}, it's {sender} from KWC. Just checking in to see how you're going with your classes 😊 Anything I can help with?" },
  { id: 'lt-lost-sms', stageId: 'stg-lost', channel: 'sms', name: 'Door is open', subject: '',
    body: "Hi {first}, it's {sender} from Kilmore Wellness Centre. Just checking in. If you'd still like to give Pilates a go, we'd love to see you. Reply any time and I'll help you book in." },
  { id: 'lt-any-sms', stageId: '', channel: 'sms', name: 'Quick follow-up', subject: '',
    body: "Hi {first}, it's {sender} from KWC. Just following up on my last message. Would you like me to book you in? 😊" },
];

// Follow-up timings for KWC's own stages, used where a stage has none saved yet.
export const DEFAULT_STAGE_TIMING = {
  'stg-new': { checkDays: 1, abandonDays: 14 },
  'stg-trial': { checkDays: 3, abandonDays: '' },
  'stg-done': { checkDays: 2, abandonDays: 14 },
  'stg-won': { checkDays: '', abandonDays: '' },
  'stg-lost': { checkDays: 30, abandonDays: '' },
  'stg-openweek': { checkDays: 3, abandonDays: '' },
};

// Email follow-ups for each of KWC's stages (added to saved settings once, see dataShape.js).
export const DEFAULT_LEAD_EMAILS = [
  { id: 'lt-trial-email', stageId: 'stg-trial', channel: 'email', name: 'Trial check-in', subject: 'How are your first classes going, {first}?',
    body: "Hi {first},\n\nI hope you're enjoying your first classes at Kilmore Wellness Centre!\n\nI just wanted to check in and see how you're finding them. If you have any questions, or you'd like a hand booking your next class, just reply to this email and I'll sort it out for you.\n\nSee you in the studio,\n{sender}\nKilmore Wellness Centre" },
  { id: 'lt-done-email', stageId: 'stg-done', channel: 'email', name: 'Keep going', subject: 'Congrats on finishing your trial, {first}!',
    body: "Hi {first},\n\nCongratulations on finishing your trial at Kilmore Wellness Centre! 🎉\n\nIt's been great having you in the studio. If you'd like to keep the momentum going, I'd love to talk you through the membership options and help you find the one that suits your week.\n\nJust reply to this email, or let me know a good time to call.\n\nWarm regards,\n{sender}\nKilmore Wellness Centre" },
  { id: 'lt-lost-email', stageId: 'stg-lost', channel: 'email', name: 'Door is open', subject: "We'd still love to see you, {first}",
    body: "Hi {first},\n\nI hope you're well! I just wanted to check in. If you'd still like to give Pilates a go, the door is always open at Kilmore Wellness Centre.\n\nReply any time and I'll help you find a class and time that suit you.\n\nWarm regards,\n{sender}\nKilmore Wellness Centre" },
  { id: 'lt-any-email', stageId: '', channel: 'email', name: 'Quick follow-up', subject: 'Following up, {first}',
    body: "Hi {first},\n\nI just wanted to follow up on my last message. Would you like me to book you in for a class? Just reply with the days and times that suit you.\n\nThanks,\n{sender}\nKilmore Wellness Centre" },
];

// ---------- Responding to a lead's reply ----------
// Each reply template lists words or phrases (comma separated). The template whose words appear
// most in the client's reply is suggested; the last one with no words is the general fallback.
export const DEFAULT_REPLY_TEMPLATES = [
  { id: 'rt-yes', name: 'Keen to book', keywords: 'yes, yep, keen, book, sounds good, interested, love to, sign me up, when can, let’s do, lets do, sure',
    body: "Amazing, {first}! 🙌 I'd love to get you booked in. Which days and times usually suit you best? I'll find a class that fits and send you the details." },
  { id: 'rt-price', name: 'Asking about price', keywords: 'price, cost, how much, expensive, afford, fee, $, pay, payment, cheap, deal, discount',
    body: "Thanks for getting back to me, {first}! Totally understand wanting to know the costs before you jump in. I'm happy to talk you through the options, including our 28-Day Kickstarter, so you can pick what suits you. Would a quick call today or tomorrow work, or would you prefer I text the details?" },
  { id: 'rt-time', name: 'Timing or schedule', keywords: 'time, times, schedule, timetable, work, shift, morning, evening, night, weekend, saturday, sunday, kids, school, days',
    body: "Thanks {first}, that makes total sense. We have classes early mornings, during the day and in the evenings, plus weekends, so there's usually something that fits around work and family. What days and times would suit you best? I'll find the right class for you." },
  { id: 'rt-health', name: 'Injury or health', keywords: 'injur, pain, sore, back, knee, hip, neck, shoulder, pregnan, physio, surgery, operation, condition, health, sick, unwell',
    body: "Thanks for letting me know, {first}, and I hope you're feeling okay. Our instructors are used to working with injuries and can adjust every exercise to suit you, and many people find Pilates really helps. Would you like to chat about it first so we can make sure you're looking after your body?" },
  { id: 'rt-later', name: 'Away or not right now', keywords: 'away, holiday, travel, trip, later, next month, next week, new year, after christmas, not now, not yet, busy, hectic, at the moment',
    body: "No worries at all, {first}, thanks for letting me know! I'll check back in with you a bit later. In the meantime, if anything changes or you'd like to book in sooner, just send me a message. Enjoy! 😊" },
  { id: 'rt-no', name: 'Not interested', keywords: 'not interested, no thanks, no thank you, cancel, stop, unsubscribe, not for me, changed my mind, found another, too far',
    body: "Thanks for letting me know, {first}, I really appreciate you getting back to me. If you ever change your mind, we'd love to see you at Kilmore Wellness Centre. All the best! 😊" },
  { id: 'rt-general', name: 'General reply', keywords: '',
    body: "Thanks so much for getting back to me, {first}! 😊 Is there anything I can help with, or would you like me to book you in for a class? Just let me know." },
];

const words = (t) => ` ${String(t || '').toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9$]+/g, ' ').trim()} `;

export function matchReplyTemplate(templates, reply) {
  const text = words(reply);
  let best = null;
  let bestScore = 0;
  templates.forEach((t) => {
    const keys = String(t.keywords || '').split(',').map((w) => words(w).trim()).filter(Boolean);
    // a key matches at the start of a word ("injur" finds "injury"); short keys must be whole words.
    // Longer phrases count for more, so "not interested" beats "interested".
    const score = keys.reduce((n, k) => (text.includes(k.length <= 3 ? ` ${k} ` : ` ${k}`) ? n + k.split(' ').length * 2 + k.length / 100 : n), 0);
    if (score > bestScore) {
      best = t;
      bestScore = score;
    }
  });
  return best || templates.find((t) => !String(t.keywords || '').trim()) || templates[0] || null;
}

// ---------- Scheduled calls ----------
// A lead can be given to a staff member (callBy) to phone on a date (callDate).
// callDone holds the date the call was made, for that scheduled date.
export function callState(lead) {
  if (!lead.callBy || !isDate(lead.callDate)) return null;
  if (isDate(lead.callDone)) return 'done';
  const late = daysSince(lead.callDate);
  return late > 0 ? 'overdue' : late === 0 ? 'today' : 'upcoming';
}
export const callsDue = (leads, staffId) =>
  leads.filter((l) => ['overdue', 'today'].includes(callState(l)) && (!staffId || l.callBy === staffId));
