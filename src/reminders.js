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

// Returns { kind, due, text, tone } or null.
// kind: 'abandon' (no reply for too long), 'due' (follow up today or overdue), 'upcoming'.
export function leadReminder(lead, settings) {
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
      return { kind: 'abandon', due: addDays(from, abandonAfter), text: `No reply in ${daysSince(from)} days. Move to ${settings.stages.find((s) => s.type === 'lost').name}?`, tone: 'bad' };
    }
  }
  const every = days(stage.checkDays);
  const due = isDate(lead.nextFollowUp) ? lead.nextFollowUp : every && isDate(lastTouch) ? addDays(lastTouch, every) : '';
  if (!due) return null;
  const late = daysSince(due);
  if (late > 0) return { kind: 'due', due, text: `Follow up · ${late} day${late === 1 ? '' : 's'} overdue`, tone: 'warn' };
  if (late === 0) return { kind: 'due', due, text: 'Follow up today', tone: 'warn' };
  return { kind: 'upcoming', due, text: late === -1 ? 'Follow up tomorrow' : `Follow up ${formatDate(due)}`, tone: '' };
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

export const DEFAULT_LEAD_TEMPLATES = [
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
};
