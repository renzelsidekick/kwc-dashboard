// The shape of the dashboard's data, shared by the browser and the server.
import { defaultSettings } from './sampleData.js';
import { isHexColour } from './utils.js';
import { DEFAULT_OUTCOMES, DEFAULT_TEMPLATES, TEMPLATE_FOR } from './redflag/logic.js';
import { DEFAULT_LEAD_EMAILS, DEFAULT_LEAD_TEMPLATES, DEFAULT_REPLY_TEMPLATES, DEFAULT_STAGE_TIMING, OPEN_WEEK } from './reminders.js';

// Red flag lists start with KWC's templates and outcomes; everything else can start empty.
const RF_LISTS = { rfTemplates: DEFAULT_TEMPLATES, rfOutcomes: DEFAULT_OUTCOMES, leadTemplates: [...DEFAULT_LEAD_TEMPLATES, ...DEFAULT_LEAD_EMAILS], replyTemplates: DEFAULT_REPLY_TEMPLATES };
export const SETTINGS_LISTS = ['stages', 'membershipTypes', 'memberStatuses', 'leadSources', 'staff', 'rfTemplates', 'rfOutcomes', 'leadTemplates', 'replyTemplates'];

// Which records point at each settings list, so deleting a setting can tidy them up.
export const REFERENCES = {
  stages: { collection: 'leads', field: 'stageId' },
  leadSources: { collection: 'leads', field: 'sourceId' },
  staff: { collection: 'leads', field: 'ownerId' },
  membershipTypes: { collection: 'members', field: 'membershipTypeId' },
  memberStatuses: { collection: 'members', field: 'statusId' },
};

export const newId = (prefix = 'id') =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const list = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
const str = (v, max = 2000) => (v == null ? '' : String(v).slice(0, max));

// Make sure every item has an id and a name.
const withIds = (items, prefix) =>
  list(items).map((x) => ({ ...x, id: str(x.id, 100) || newId(prefix), name: str(x.name, 200) }));

export function cleanSettings(s) {
  const src = s && typeof s === 'object' ? s : {};
  const brand = { ...defaultSettings.brand };
  for (const k of Object.keys(brand)) if (isHexColour(src.brand?.[k])) brand[k] = src.brand[k];
  const out = {
    studioName: str(src.studioName ?? defaultSettings.studioName, 100),
    tagline: str(src.tagline ?? defaultSettings.tagline, 200),
    currency: str(src.currency ?? 'AUD', 3).toUpperCase(),
    brand,
    rfSender: str(src.rfSender, 100),
    rfFrom: str(src.rfFrom, 200).trim(),
  };
  for (const key of SETTINGS_LISTS) {
    // older saved settings have no red flag lists yet: give them the defaults
    const items = RF_LISTS[key] && !Array.isArray(src[key]) ? RF_LISTS[key] : src[key];
    out[key] = withIds(items, key);
  }
  const dayCount = (v) => (v === '' || v == null || isNaN(Number(v)) || Number(v) <= 0 ? '' : Math.min(365, Math.round(Number(v))));
  out.stages = out.stages.map((x) => {
    // stages saved before reminders existed get KWC's default timings
    const timing = x.checkDays === undefined && x.abandonDays === undefined ? DEFAULT_STAGE_TIMING[x.id] || {} : x;
    return {
      ...x,
      type: ['open', 'won', 'lost'].includes(x.type) ? x.type : 'open',
      checkDays: dayCount(timing.checkDays),
      abandonDays: dayCount(timing.abandonDays),
      // shows a "Move to …" button in every lead's update options
      quickMove: x.quickMove === undefined ? x.type === 'lost' || x.id === OPEN_WEEK.id : !!x.quickMove,
    };
  });
  // KWC Open Week stage, added once to pipelines saved before it existed (before the first lost stage)
  out.stagesVersion = 2;
  if ((Number(src.stagesVersion) || 1) < 2 && out.stages.length && !out.stages.some((x) => x.id === OPEN_WEEK.id || /open week/i.test(x.name))) {
    const at = out.stages.findIndex((x) => x.type === 'lost');
    out.stages.splice(at < 0 ? out.stages.length : at, 0, { ...OPEN_WEEK });
  }
  out.membershipTypes = out.membershipTypes.map((x) => ({ ...x, price: x.price === '' || x.price == null || isNaN(Number(x.price)) ? '' : Number(x.price) }));
  out.memberStatuses = out.memberStatuses.map((x) => ({ ...x, countsAsActive: !!x.countsAsActive }));
  const forValues = TEMPLATE_FOR.map((x) => x.value);
  out.rfTemplates = out.rfTemplates.map((x) => ({
    id: x.id,
    name: x.name,
    channel: x.channel === 'email' ? 'email' : 'sms',
    for: forValues.includes(x.for) ? x.for : 'any',
    subject: str(x.subject, 300),
    body: str(x.body, 5000),
  }));
  // templates added in later versions are added once to settings saved before them
  out.templatesVersion = 3;
  const version = Number(src.templatesVersion) || 1;
  if (version < 3 && Array.isArray(src.leadTemplates)) {
    const have = new Set(out.leadTemplates.map((x) => x.id));
    const added = [...(version < 2 ? DEFAULT_LEAD_EMAILS : []), ...DEFAULT_LEAD_TEMPLATES.filter((x) => x.stageId === OPEN_WEEK.id)];
    out.leadTemplates = [...out.leadTemplates, ...added.filter((x) => !have.has(x.id))];
  }
  out.replyTemplates = out.replyTemplates.map((x) => ({ id: x.id, name: x.name, keywords: str(x.keywords, 1000), body: str(x.body, 5000) }));
  out.leadTemplates = out.leadTemplates.map((x) => ({
    id: x.id,
    name: x.name,
    stageId: str(x.stageId, 100),
    channel: x.channel === 'email' ? 'email' : 'sms',
    subject: str(x.subject, 300),
    body: str(x.body, 5000),
  }));
  out.rfOutcomes = out.rfOutcomes.map((x) => ({ id: x.id, name: x.name, good: !!x.good }));
  return out;
}

const MEMBER_FIELDS = ['firstName', 'lastName', 'email', 'phone', 'membershipTypeId', 'statusId', 'joinDate', 'notes'];
const LEAD_FIELDS = ['name', 'email', 'phone', 'stageId', 'sourceId', 'ownerId', 'createdDate', 'lastContact', 'lastReply', 'latestReply', 'nextFollowUp', 'followUpMethod', 'followUpNote', 'stageSince', 'callBy', 'callDate', 'callNote', 'callDone', 'reviewedOn', 'notes'];
export const RECORD_FIELDS = { members: MEMBER_FIELDS, leads: LEAD_FIELDS };

// Keep only known fields, as text.
export function cleanRecord(kind, r) {
  const out = { id: str(r?.id, 100) || newId(kind) };
  for (const f of RECORD_FIELDS[kind]) out[f] = str(r?.[f], f === 'notes' || f === 'latestReply' ? 5000 : 300);
  return out;
}

export function emptyData() {
  const settings = cleanSettings({ ...defaultSettings });
  for (const key of SETTINGS_LISTS) if (!RF_LISTS[key]) settings[key] = [];
  return { settings, members: [], leads: [] };
}

export function normalise(data) {
  const d = data && typeof data === 'object' ? data : {};
  return {
    settings: cleanSettings(d.settings),
    members: list(d.members).map((r) => cleanRecord('members', r)),
    leads: list(d.leads).map((r) => cleanRecord('leads', r)),
  };
}
