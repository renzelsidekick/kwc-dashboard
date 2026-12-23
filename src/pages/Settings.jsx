import { useRef, useState } from 'react';
import { call, useStore } from '../store.jsx';
import { defaultSettings } from '../sampleData.js';
import PageHeader from '../components/PageHeader.jsx';
import SettingsList from '../components/SettingsList.jsx';
import { ConfirmDialog } from '../components/Modal.jsx';
import { localDate } from '../utils.js';
import { PLACEHOLDERS, TEMPLATE_FOR } from '../redflag/logic.js';
import { LEAD_PLACEHOLDERS } from '../reminders.js';

const CHANNEL_OPTIONS = [
  { value: 'sms', label: 'SMS' },
  { value: 'email', label: 'Email' },
];
const PLACEHOLDER_HELP = `Words in curly brackets are filled in for each client: ${PLACEHOLDERS.map(([k, label]) => `{${k}} ${label.toLowerCase()}`).join(', ')}.`;

const STAGE_TYPES = [
  { value: 'open', label: 'In progress' },
  { value: 'won', label: 'Won (became a member)' },
  { value: 'lost', label: 'Lost / abandoned' },
];

const COLOURS = [
  { key: 'navy', label: 'Primary (sidebar, buttons)' },
  { key: 'coral', label: 'Accent (call to action, highlights)' },
  { key: 'peach', label: 'Soft accent (tags, charts)' },
  { key: 'charcoal', label: 'Text' },
];

export default function Settings() {
  const { data, updateSettings, importData, resetToSample, clearAll, exportData, notify } = useStore();
  const s = data.settings;
  const fileRef = useRef(null);
  const [confirm, setConfirm] = useState(null); // 'sample' | 'clear' | { import: data }
  const [busy, setBusy] = useState(false);
  const flash = notify;
  const [testTo, setTestTo] = useState('');
  const [testing, setTesting] = useState(false);

  const sendTest = async () => {
    setTesting(true);
    try {
      const r = await call('testEmail', { to: testTo.trim(), from: s.rfFrom.trim() });
      flash(`Test email sent. ${r.left} left to send today.`);
    } catch (err) {
      const old = err.status === 404 && /unknown action/i.test(err.message);
      notify(old ? 'The dashboard’s Google script is an older version. Paste the newest Code.gs and deploy a New version first.' : err.message, 'error');
    } finally {
      setTesting(false);
    }
  };

  const download = async () => {
    setBusy(true);
    try {
      const all = await exportData();
      const blob = new Blob([JSON.stringify(all, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kwc-dashboard-backup-${localDate()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed || typeof parsed !== 'object' || !('settings' in parsed)) throw new Error('not a backup');
      setConfirm({ import: parsed });
    } catch {
      flash('That file is not a dashboard backup.');
    }
  };

  const runConfirm = async () => {
    const action = confirm;
    setConfirm(null);
    setBusy(true);
    try {
      if (action === 'sample') { await resetToSample(); flash('Sample data restored.'); }
      else if (action === 'clear') { await clearAll(); flash('All data deleted.'); }
      else if (action?.import) { await importData(action.import); flash('Backup restored.'); }
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader eyebrow="Admin" title="Settings" subtitle="Everything in the dashboard can be changed here. Changes save automatically." />


      <section className="grid-2">
        <div className="card settings-card">
          <div className="label">Studio</div>
          <div className="form-grid one">
            <div className="field">
              <label className="label" htmlFor="studioName">Name (shown in the sidebar)</label>
              <input id="studioName" value={s.studioName} onChange={(e) => updateSettings({ studioName: e.target.value })} />
            </div>
            <div className="field">
              <label className="label" htmlFor="tagline">Tagline</label>
              <input id="tagline" value={s.tagline} onChange={(e) => updateSettings({ tagline: e.target.value })} />
            </div>
            <div className="field">
              <label className="label" htmlFor="currency">Currency code</label>
              <input id="currency" maxLength={3} value={s.currency} onChange={(e) => updateSettings({ currency: e.target.value.toUpperCase() })} />
            </div>
            <div className="field">
              <label className="label" htmlFor="rfSender">Name used in red flag messages</label>
              <input id="rfSender" value={s.rfSender || ''} placeholder="Leave blank to use each person's own name" onChange={(e) => updateSettings({ rfSender: e.target.value })} />
            </div>
            <div className="field">
              <label className="label" htmlFor="rfFrom">Send red flag emails from</label>
              <input id="rfFrom" type="email" value={s.rfFrom || ''} placeholder="The studio's email address" onChange={(e) => updateSettings({ rfFrom: e.target.value })} />
              <span className="muted small">Must be the Google account that deployed the dashboard’s script. Leave blank to turn off sending emails.</span>
            </div>
            <div className="field">
              <label className="label" htmlFor="testTo">Send a test email to</label>
              <div className="rf-row">
                <input id="testTo" type="email" className="grow" value={testTo} placeholder="Your own email" onChange={(e) => setTestTo(e.target.value)} />
                <button type="button" className="btn btn-small btn-navy" disabled={testing || !testTo.trim() || !s.rfFrom} onClick={sendTest}>{testing ? 'Sending…' : 'Send test'}</button>
              </div>
            </div>
          </div>
        </div>

        <div className="card settings-card">
          <div className="card-head">
            <div className="label">Brand colours</div>
            <button className="btn btn-small btn-outline" onClick={() => updateSettings({ brand: { ...defaultSettings.brand } })}>Reset to KWC colours</button>
          </div>
          <div className="colour-list">
            {COLOURS.map((c) => (
              <label key={c.key} className="colour-row">
                <input type="color" value={s.brand[c.key]} onChange={(e) => updateSettings({ brand: { ...s.brand, [c.key]: e.target.value } })} />
                <span className="grow">{c.label}</span>
                <code>{s.brand[c.key].toUpperCase()}</code>
              </label>
            ))}
          </div>
        </div>
      </section>

      <section className="grid-2">
        <SettingsList
          listKey="stages"
          title="Pipeline stages"
          help="The columns on the Pipeline page, in order. Mark which stage means won and which means lost so conversion is counted correctly. Each stage can remind you when to follow up, and when to move a lead to the lost stage if they haven't replied."
          itemLabel="stage"
          usedBy="leads"
          blank={{ name: '', type: 'open', checkDays: '', abandonDays: '', quickMove: false }}
          fields={[
            { key: 'name', label: 'Name', required: true },
            { key: 'type', label: 'Type', type: 'select', options: STAGE_TYPES, required: true },
            { key: 'checkDays', label: 'Follow up every (days)', type: 'number', help: 'Counted from the last contact. Blank means no reminder. Won stages never get reminders.' },
            { key: 'abandonDays', label: 'Suggest abandoning after (days)', type: 'number', help: 'Days in this stage with no reply. Only for in-progress stages. Blank means never.' },
            { key: 'quickMove', label: 'Quick move button', type: 'checkbox', checkLabel: 'Show a “Move to …” button on every lead', full: true },
          ]}
          describe={(x) =>
            [
              STAGE_TYPES.find((t) => t.value === x.type)?.label,
              x.type === 'won' ? 'no reminders' : '',
              x.type !== 'won' && x.checkDays ? `follow up every ${x.checkDays} day${x.checkDays === 1 ? '' : 's'}` : '',
              x.abandonDays && x.type === 'open' ? `abandon after ${x.abandonDays} days with no reply` : '',
              x.quickMove ? 'quick move button' : '',
            ].filter(Boolean).join(' · ')
          }
        />
        <SettingsList
          listKey="membershipTypes"
          title="Membership types"
          help="Price is per month and is used for the membership value on the Overview."
          itemLabel="membership type"
          usedBy="members"
          blank={{ name: '', price: '' }}
          fields={[
            { key: 'name', label: 'Name', required: true },
            { key: 'price', label: 'Price per month', type: 'number' },
          ]}
          describe={(x) => (x.price !== '' && x.price != null ? `$${x.price} / month` : 'No price')}
        />
        <SettingsList
          listKey="memberStatuses"
          title="Member statuses"
          help="Statuses ticked as active count towards Active members."
          itemLabel="status"
          usedBy="members"
          blank={{ name: '', countsAsActive: false }}
          fields={[
            { key: 'name', label: 'Name', required: true },
            { key: 'countsAsActive', label: 'Counts as active', type: 'checkbox', checkLabel: 'Count as an active member' },
          ]}
          describe={(x) => (x.countsAsActive ? 'Counts as active' : 'Not active')}
        />
        <SettingsList
          listKey="leadSources"
          title="Lead sources"
          help="Where leads come from."
          itemLabel="source"
          usedBy="leads"
          blank={{ name: '' }}
          fields={[{ key: 'name', label: 'Name', required: true }]}
        />
        <SettingsList
          listKey="staff"
          title="Staff"
          help="People who can own a lead. In Team, link each login to one of these names."
          itemLabel="staff member"
          usedBy="leads"
          blank={{ name: '' }}
          fields={[{ key: 'name', label: 'Name', required: true }]}
        />

        <SettingsList
          listKey="leadTemplates"
          title="Pipeline message templates"
          help="Check-in and follow-up messages offered when you open a lead on the Pipeline page. Edit them before copying if you like."
          itemLabel="template"
          blank={{ name: '', stageId: '', channel: 'sms', subject: '', body: '' }}
          fields={[
            { key: 'name', label: 'Name', required: true },
            { key: 'stageId', label: 'Stage (blank = any stage)', type: 'select', options: s.stages.map((x) => ({ value: x.id, label: x.name })) },
            { key: 'channel', label: 'Sent by', type: 'select', options: CHANNEL_OPTIONS, required: true },
            { key: 'subject', label: 'Email subject (emails only)' },
            { key: 'body', label: 'Message', type: 'textarea', rows: 7, required: true, full: true, help: `Words in curly brackets are filled in for each lead: ${LEAD_PLACEHOLDERS.map(([k, l]) => `{${k}} ${l.toLowerCase()}`).join(', ')}.` },
          ]}
          describe={(x) => `${x.channel === 'email' ? 'Email' : 'SMS'} · ${x.stageId ? s.stages.find((st) => st.id === x.stageId)?.name || 'Stage deleted' : 'Any stage'}`}
        />
        <SettingsList
          listKey="replyTemplates"
          title="Responses to client replies"
          help="When you paste a lead's reply, the response whose words appear in it is suggested. The one with no words is used when nothing matches."
          itemLabel="response"
          blank={{ name: '', keywords: '', body: '' }}
          fields={[
            { key: 'name', label: 'Name', required: true },
            { key: 'keywords', label: 'Words in their reply', full: true, help: 'Separate with commas, e.g. price, cost, how much. The start of a word works too: injur finds injury and injured.' },
            { key: 'body', label: 'Response', type: 'textarea', rows: 6, required: true, full: true, help: `Words in curly brackets are filled in for each lead: ${LEAD_PLACEHOLDERS.map(([k, l]) => `{${k}} ${l.toLowerCase()}`).join(', ')}.` },
          ]}
          describe={(x) => (x.keywords ? `Matches: ${x.keywords.split(',').slice(0, 5).map((w) => w.trim()).join(', ')}${x.keywords.split(',').length > 5 ? '…' : ''}` : 'Used when nothing else matches')}
        />
        <SettingsList
          listKey="rfTemplates"
          title="Red flag message templates"
          help="The SMS and email messages offered for each client on the Red flags page. The best match for the client's situation is offered first."
          itemLabel="template"
          blank={{ name: '', channel: 'sms', for: 'away', subject: '', body: '' }}
          fields={[
            { key: 'name', label: 'Name', required: true },
            { key: 'channel', label: 'Sent by', type: 'select', options: CHANNEL_OPTIONS, required: true },
            { key: 'for', label: 'Best for', type: 'select', options: TEMPLATE_FOR, required: true },
            { key: 'subject', label: 'Email subject (emails only)' },
            { key: 'body', label: 'Message', type: 'textarea', rows: 8, required: true, full: true, help: PLACEHOLDER_HELP },
          ]}
          describe={(x) => `${x.channel === 'email' ? 'Email' : 'SMS'} · ${TEMPLATE_FOR.find((t) => t.value === x.for)?.label}`}
        />
        <SettingsList
          listKey="rfOutcomes"
          title="Red flag follow-up outcomes"
          help="What happened after you followed a client up. Outcomes marked as good count as Replied or booked."
          itemLabel="outcome"
          blank={{ name: '', good: false }}
          fields={[
            { key: 'name', label: 'Name', required: true },
            { key: 'good', label: 'Counts as good', type: 'checkbox', checkLabel: 'Counts as replied or booked' },
          ]}
          describe={(x) => (x.good ? 'Counts as replied or booked' : 'Still waiting')}
        />

        <div className="card settings-card">
          <div className="label">Data</div>
          <p className="muted small">
            Everyone shares the same data, saved in your Google Sheet. Download a backup now and then to keep a copy. Team logins and the red flag report aren't included in backups (the red flag report stays in its own tabs in the Google Sheet).
          </p>
          <div className="button-stack">
            <button className="btn btn-navy" disabled={busy} onClick={download}>Download backup</button>
            <button className="btn btn-outline" disabled={busy} onClick={() => fileRef.current?.click()}>Restore from backup</button>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onFile} />
            <button className="btn btn-outline" disabled={busy} onClick={() => setConfirm('sample')}>Reset to sample data</button>
            <button className="btn btn-danger" disabled={busy} onClick={() => setConfirm('clear')}>Delete all data</button>
          </div>
        </div>
      </section>

      {confirm && (
        <ConfirmDialog
          title={confirm === 'clear' ? 'Delete all data?' : confirm === 'sample' ? 'Reset to sample data?' : 'Restore this backup?'}
          message={
            confirm === 'clear'
              ? 'Every member, lead and setting list will be deleted for everyone. Team logins stay. Download a backup first if you might need it.'
              : 'This replaces all members, leads and settings for everyone. Team logins stay. Download a backup first if you might need it.'
          }
          confirmLabel={confirm === 'clear' ? 'Delete everything' : 'Replace'}
          onConfirm={runConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}
    </>
  );
}
