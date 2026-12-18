import { useState } from 'react';
import Modal from './Modal.jsx';
import { useStore, nameOf } from '../store.jsx';
import { copyText } from '../redflag/copy.js';
import { fillLeadTemplate, leadReminder, leadTemplatesFor } from '../reminders.js';
import { daysSince, formatDate, localDate } from '../utils.js';

// Follow-up for one lead: reminder, quick actions and a copy-ready message.
export default function LeadFollowUp({ lead, onClose, onEdit }) {
  const { data, user, perms, saveRecord, notify } = useStore();
  const s = data.settings;
  const canEdit = perms.pipeline === 'edit';
  const hideContacts = !perms.contactDetails;
  const sender = s.rfSender || user.name || user.username;
  const r = leadReminder(lead, s);
  const lost = s.stages.find((x) => x.type === 'lost');
  const templates = s.leadTemplates || [];

  const [channel, setChannel] = useState('sms');
  const [pick, setPick] = useState('');
  const [edited, setEdited] = useState({ body: null, subject: null });
  const [snooze, setSnooze] = useState(lead.nextFollowUp || '');
  const [copyBox, setCopyBox] = useState('');
  const list = leadTemplatesFor(templates, lead, channel);
  const t = list.find((x) => x.id === pick) || list[0];
  const body = edited.body ?? (t ? fillLeadTemplate(t.body, lead, s, sender) : '');
  const subject = edited.subject ?? (t ? fillLeadTemplate(t.subject, lead, s, sender) : '');
  const reset = () => setEdited({ body: null, subject: null });

  const update = (patch, message) => {
    saveRecord('leads', { ...lead, ...patch });
    notify(message);
    onClose();
  };
  const contactedToday = () => update({ lastContact: localDate(), nextFollowUp: '' }, `Marked ${lead.name} as contacted today.`);
  const copy = (text, mark) =>
    copyText(text).then(
      () => (mark && canEdit ? contactedToday() : notify('Copied. Paste it into your message.')),
      () => setCopyBox(text)
    );

  const tel = (lead.phone || '').replace(/[^\d+]/g, '');
  const contacted = daysSince(lead.lastContact);
  return (
    <Modal title={lead.name} onClose={onClose} wide>
      <div className="rf-drawer">
        <div className="rf-row">
          <span className="pill-tag">{nameOf(s.stages, lead.stageId, 'No stage')}</span>
          <span className="muted small">
            {contacted == null ? 'Not contacted yet' : contacted === 0 ? 'Contacted today' : `Last contacted ${contacted} day${contacted === 1 ? '' : 's'} ago`}
            {lead.lastReply ? ` · last reply ${formatDate(lead.lastReply)}` : ''}
          </span>
        </div>
        {r && <p className={`reminder-box ${r.tone}`}>{r.text}</p>}
        {!hideContacts && (tel || lead.email) && (
          <div className="rf-row">
            {tel && <a className="btn btn-small btn-outline" href={`tel:${tel}`}>Call</a>}
            {tel && <a className="btn btn-small btn-outline" href={`sms:${tel}`}>Text</a>}
            {lead.email && <a className="btn btn-small btn-outline" href={`mailto:${lead.email}`}>Email</a>}
          </div>
        )}

        {canEdit && (
          <div className="rf-sec">
            <h4 className="label">Update</h4>
            <div className="rf-row">
              <button type="button" className="btn btn-small btn-navy" onClick={contactedToday}>Contacted today</button>
              <button type="button" className="btn btn-small btn-outline" onClick={() => update({ lastReply: localDate(), lastContact: localDate(), nextFollowUp: '' }, `Marked ${lead.name} as replied today.`)}>
                They replied today
              </button>
              {r?.kind === 'abandon' && lost && (
                <button type="button" className="btn btn-small btn-danger-ghost" onClick={() => update({ stageId: lost.id, nextFollowUp: '' }, `${lead.name} moved to ${lost.name}.`)}>
                  Move to {lost.name}
                </button>
              )}
            </div>
            <div className="rf-row">
              <label className="muted small" htmlFor="lf-next">Next follow-up</label>
              <input id="lf-next" type="date" className="grow" value={snooze} onChange={(e) => setSnooze(e.target.value)} />
              <button type="button" className="btn btn-small btn-outline" onClick={() => update({ nextFollowUp: snooze }, snooze ? `Follow-up for ${lead.name} set to ${formatDate(snooze)}.` : 'Follow-up date cleared.')}>
                Save date
              </button>
            </div>
          </div>
        )}

        <div className="rf-sec">
          <h4 className="label">Message for {lead.name.split(/\s+/)[0]}</h4>
          <div className="rf-row">
            <div className="seg">
              {['sms', 'email'].map((x) => (
                <button key={x} type="button" className={x === channel ? 'on' : ''} onClick={() => { setChannel(x); setPick(''); reset(); }}>
                  {x === 'sms' ? 'SMS' : 'Email'}
                </button>
              ))}
            </div>
            {list.length > 0 && (
              <select className="grow" aria-label="Template" value={t?.id || ''} onChange={(e) => { setPick(e.target.value); reset(); }}>
                {list.map((x) => <option key={x.id} value={x.id}>{x.name}{x.stageId ? '' : ' (any stage)'}</option>)}
              </select>
            )}
          </div>
          {!t ? (
            <p className="muted small">No {channel === 'sms' ? 'SMS' : 'email'} templates for this stage yet. An admin can add them in Settings.</p>
          ) : (
            <>
              {channel === 'email' && (
                <div className="rf-row">
                  <input className="grow" aria-label="Subject" value={subject} onChange={(e) => setEdited((x) => ({ ...x, subject: e.target.value }))} />
                  <button type="button" className="btn btn-small btn-outline" onClick={() => copy(subject)}>Copy subject</button>
                </div>
              )}
              <textarea rows={channel === 'email' ? 9 : 5} aria-label="Message" value={body} onChange={(e) => setEdited((x) => ({ ...x, body: e.target.value }))} />
              <div className="rf-row spread">
                <span className="muted small">Edit it here before copying if you like.</span>
                <span className="rf-row">
                  <button type="button" className="btn btn-small btn-outline" onClick={() => copy(body)}>Copy</button>
                  {canEdit && <button type="button" className="btn btn-small btn-navy" onClick={() => copy(body, true)}>Copy &amp; mark contacted</button>}
                </span>
              </div>
            </>
          )}
        </div>
        <div className="rf-row">
          <button type="button" className="link-btn small" onClick={onEdit}>{canEdit ? 'Edit all details' : 'See all details'} →</button>
        </div>
        {copyBox && (
          <div className="rf-sec">
            <p className="muted small">Your browser blocked automatic copying. Select the text below and press Ctrl+C (Cmd+C on a Mac).</p>
            <textarea rows={5} readOnly value={copyBox} onFocus={(e) => e.target.select()} autoFocus />
          </div>
        )}
      </div>
    </Modal>
  );
}
