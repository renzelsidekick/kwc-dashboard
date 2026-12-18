// Form fields for members and leads. Dropdown options come from Settings.
const opts = (list) => list.map((x) => ({ value: x.id, label: x.name }));
import { localDate } from './utils.js';
export { daysSince, formatDate } from './utils.js';

const today = () => localDate();

const withoutContacts = (fields, hide) => (hide ? fields.filter((f) => f.key !== 'email' && f.key !== 'phone') : fields);

// hideContacts: leave out email and phone for people who may not see them
export const memberFields = (s, { hideContacts = false } = {}) => withoutContacts([
  { key: 'firstName', label: 'First name', required: true },
  { key: 'lastName', label: 'Last name' },
  { key: 'email', label: 'Email', type: 'email' },
  { key: 'phone', label: 'Phone', type: 'tel' },
  { key: 'membershipTypeId', label: 'Membership', type: 'select', options: opts(s.membershipTypes) },
  { key: 'statusId', label: 'Status', type: 'select', options: opts(s.memberStatuses) },
  { key: 'joinDate', label: 'Join date', type: 'date' },
  { key: 'notes', label: 'Notes', type: 'textarea', full: true },
], hideContacts);

export const blankMember = (s) => ({
  id: '',
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  membershipTypeId: s.membershipTypes[0]?.id ?? '',
  statusId: s.memberStatuses[0]?.id ?? '',
  joinDate: today(),
  notes: '',
});

export const leadFields = (s, { hideContacts = false } = {}) => withoutContacts([
  { key: 'name', label: 'Name', required: true },
  { key: 'email', label: 'Email', type: 'email' },
  { key: 'phone', label: 'Phone', type: 'tel' },
  { key: 'stageId', label: 'Stage', type: 'select', options: opts(s.stages), required: true },
  { key: 'sourceId', label: 'Source', type: 'select', options: opts(s.leadSources) },
  { key: 'ownerId', label: 'Owner', type: 'select', options: opts(s.staff) },
  { key: 'createdDate', label: 'Created', type: 'date' },
  { key: 'lastContact', label: 'Last contact', type: 'date' },
  { key: 'lastReply', label: 'Last reply from them', type: 'date' },
  { key: 'latestReply', label: 'Their latest reply', type: 'textarea', full: true },
  { key: 'followUpMethod', label: 'Follow up by', type: 'select', options: [{ value: 'sms', label: 'SMS' }, { value: 'email', label: 'Email' }, { value: 'call', label: 'Call' }] },
  { key: 'followUpNote', label: 'Follow-up note', full: true },
  { key: 'callBy', label: 'Call by', type: 'select', options: opts(s.staff) },
  { key: 'callDate', label: 'Call on', type: 'date' },
  { key: 'callNote', label: 'Call note', full: true },
  { key: 'nextFollowUp', label: 'Next follow-up', type: 'date', help: 'Leave blank to use the stage’s timing from Settings.' },
  { key: 'notes', label: 'Notes', type: 'textarea', full: true },
], hideContacts);

export const blankLead = (s, stageId) => ({
  id: '',
  name: '',
  email: '',
  phone: '',
  stageId: stageId ?? s.stages[0]?.id ?? '',
  sourceId: s.leadSources[0]?.id ?? '',
  ownerId: s.staff[0]?.id ?? '',
  createdDate: today(),
  lastContact: '',
  lastReply: '',
  latestReply: '',
  followUpMethod: '',
  followUpNote: '',
  callBy: '',
  callDate: '',
  callNote: '',
  callDone: '',
  nextFollowUp: '',
  stageSince: today(),
  notes: '',
});

export const fullName = (m) => [m.firstName, m.lastName].filter(Boolean).join(' ');
