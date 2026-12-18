// Sample data used on first load and by Settings → "Reset to sample data".
// All of it can be edited or deleted inside the app.

import { localDate } from './utils.js';

const daysAgo = (n) => localDate(-n);

export const defaultSettings = {
  studioName: 'KWC Wallan',
  tagline: 'Kilmore Wellness Centre',
  currency: 'AUD',
  brand: {
    navy: '#355499',
    coral: '#FF7450',
    peach: '#FDB89A',
    charcoal: '#231F20',
  },
  // type: "open" = still in progress, "won" = became a member, "lost" = did not convert
  stages: [
    { id: 'stg-new', name: 'New Leads', type: 'open' },
    { id: 'stg-trial', name: 'Trial Started', type: 'open' },
    { id: 'stg-done', name: 'Trial Completed', type: 'open' },
    { id: 'stg-won', name: 'Won', type: 'won' },
    { id: 'stg-openweek', name: 'KWC Open Week', type: 'open' },
    { id: 'stg-lost', name: 'Abandoned', type: 'lost' },
  ],
  membershipTypes: [
    { id: 'mt-unl', name: 'Unlimited Reformer', price: 65 },
    { id: 'mt-8', name: '8 Classes / Month', price: 45 },
    { id: 'mt-4', name: '4 Classes / Month', price: 30 },
    { id: 'mt-kick', name: '28-Day Kickstarter', price: 99 },
  ],
  // countsAsActive: members in this status count towards "Active members"
  memberStatuses: [
    { id: 'ms-active', name: 'Active', countsAsActive: true },
    { id: 'ms-paused', name: 'Paused', countsAsActive: false },
    { id: 'ms-cancel', name: 'Cancelled', countsAsActive: false },
  ],
  leadSources: [
    { id: 'src-web', name: 'Website' },
    { id: 'src-fb', name: 'Facebook / Instagram' },
    { id: 'src-ref', name: 'Referral' },
    { id: 'src-walk', name: 'Walk-in' },
  ],
  staff: [
    { id: 'st-renzel', name: 'Renzel' },
    { id: 'st-front', name: 'Front desk' },
  ],
};

// Built when needed (not when the file loads), so dates are relative to today.
// On Cloudflare the clock isn't running yet while a file loads.
const sampleMembers = () => [
  { id: 'm1', firstName: 'Olivia', lastName: 'Bennett', email: 'olivia@example.com', phone: '0400 111 222', membershipTypeId: 'mt-unl', statusId: 'ms-active', joinDate: daysAgo(210), notes: 'Prefers morning classes.' },
  { id: 'm2', firstName: 'Liam', lastName: 'Nguyen', email: 'liam@example.com', phone: '0400 222 333', membershipTypeId: 'mt-8', statusId: 'ms-active', joinDate: daysAgo(150), notes: '' },
  { id: 'm3', firstName: 'Charlotte', lastName: 'Walker', email: 'charlotte@example.com', phone: '0400 333 444', membershipTypeId: 'mt-4', statusId: 'ms-paused', joinDate: daysAgo(320), notes: 'Paused while travelling.' },
  { id: 'm4', firstName: 'Noah', lastName: 'Patel', email: 'noah@example.com', phone: '0400 444 555', membershipTypeId: 'mt-unl', statusId: 'ms-active', joinDate: daysAgo(40), notes: '' },
  { id: 'm5', firstName: 'Amelia', lastName: "O'Brien", email: 'amelia@example.com', phone: '0400 555 666', membershipTypeId: 'mt-8', statusId: 'ms-cancel', joinDate: daysAgo(400), notes: 'Moved interstate.' },
  { id: 'm6', firstName: 'Jack', lastName: 'Thompson', email: 'jack@example.com', phone: '0400 666 777', membershipTypeId: 'mt-kick', statusId: 'ms-active', joinDate: daysAgo(12), notes: 'Converted from trial.' },
];

const sampleLeads = () => [
  { id: 'l1', name: 'Isla Martin', email: 'isla@example.com', phone: '0411 000 001', stageId: 'stg-new', sourceId: 'src-web', ownerId: 'st-renzel', createdDate: daysAgo(1), lastContact: '', notes: 'Asked about beginner reformer.' },
  { id: 'l2', name: 'Mia Kelly', email: 'mia@example.com', phone: '0411 000 002', stageId: 'stg-new', sourceId: 'src-fb', ownerId: 'st-renzel', createdDate: daysAgo(2), lastContact: daysAgo(1), notes: 'Missed call, SMS sent.' },
  { id: 'l3', name: 'Ethan Ross', email: 'ethan@example.com', phone: '0411 000 003', stageId: 'stg-trial', sourceId: 'src-ref', ownerId: 'st-renzel', createdDate: daysAgo(6), lastContact: daysAgo(2), notes: 'Referred by Olivia B.' },
  { id: 'l4', name: 'Grace Lee', email: 'grace@example.com', phone: '0411 000 004', stageId: 'stg-trial', sourceId: 'src-web', ownerId: 'st-front', createdDate: daysAgo(9), lastContact: daysAgo(3), notes: '' },
  { id: 'l5', name: 'Henry Clarke', email: 'henry@example.com', phone: '0411 000 005', stageId: 'stg-done', sourceId: 'src-walk', ownerId: 'st-renzel', createdDate: daysAgo(30), lastContact: daysAgo(2), notes: 'Loved the trial, thinking about 8-class pack.' },
  { id: 'l6', name: 'Jack Thompson', email: 'jack@example.com', phone: '0400 666 777', stageId: 'stg-won', sourceId: 'src-fb', ownerId: 'st-renzel', createdDate: daysAgo(40), lastContact: daysAgo(12), notes: 'Signed up to Kickstarter.' },
  { id: 'l7', name: 'Ruby Evans', email: 'ruby@example.com', phone: '0411 000 007', stageId: 'stg-lost', sourceId: 'src-web', ownerId: 'st-front', createdDate: daysAgo(70), lastContact: daysAgo(45), notes: 'Reason: schedule does not suit.' },
];

export const sampleData = () => ({
  settings: JSON.parse(JSON.stringify(defaultSettings)),
  members: sampleMembers(),
  leads: sampleLeads(),
});
