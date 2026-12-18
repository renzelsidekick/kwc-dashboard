import { useState } from 'react';
import Modal from './Modal.jsx';
import { useStore, nameOf } from '../store.jsx';
import { copyText } from '../redflag/copy.js';
import { CLEAR_FOLLOW_UP, FOLLOW_UP_METHODS, callState, fillLeadTemplate, leadReminder, leadTemplatesFor, matchReplyTemplate } from '../reminders.js';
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
  const [plan, setPlan] = useState({ nextFollowUp: lead.nextFollowUp || '', followUpMethod: lead.followUpMethod || 'sms', followUpNote: lead.followUpNote || '' });
  const [copyBox, setCopyBox] = useState('');
  const [call, setCall] = useState({ callBy: lead.callBy || '', callDate: lead.callDate || '', callNote: lead.callNote || '' });
  const cs = callState(lead);
  const list = leadTemplatesFor(templates, lead, channel);
  const t = list.find((x) => x.id === pick) || list[0];
  const body = edited.body ?? (t ? fillLeadTemplate(t.body, lead, s, sender) : '');
  const subject = edited.subject ?? (t ? fillLeadTemplate(t.subject, lead, s, sender) : '');
  const reset = () => setEdited({ body: null, subject: null });

  // responding to their latest reply
  const replyTemplates = s.replyTemplates || [];
  const [reply, setReply] = useState(lead.latestReply || '');
  const [replyPick, setReplyPick] = useState('');
  const [replyEdited, setReplyEdited] = useState(null);
  const matched = matchReplyTemplate(replyTemplates, reply);
  const rt = replyTemplates.find((x) => x.id === replyPick) || matched;
  const response = replyEdited ?? (rt ? fillLeadTemplate(rt.body, lead, s, sender) : '');
  const saveReply = () =>
    update({ latestReply: reply.trim(), lastReply: localDate() }, `Saved ${lead.name.split(/\s+/)[0]}’s reply.`, true);

  const update = (patch, message, stayOpen = false) => {
    saveRecord('leads', { ...lead, ...patch, reviewedOn: localDate() });
    notify(message);
    if (!stayOpen) onClose();
  };
  const contactedToday = (extra = {}) => update({ ...extra, lastContact: localDate(), ...CLEAR_FOLLOW_UP }, `Marked ${lead.name} as contacted today.`);
  const copy = (text, mark, extra) =>
    copyText(text).then(
      () => (mark && canEdit ? contactedToday(extra) : notify('Copied. Paste it into your message.')),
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
              <button type="button" className="btn btn-small btn-navy" onClick={() => contactedToday()}>Contacted today</button>
              <button type="button" className="btn btn-small btn-outline" onClick={() => update({ lastReply: localDate(), lastContact: localDate(), ...CLEAR_FOLLOW_UP }, `Marked ${lead.name} as replied today.`)}>
                They replied today
              </button>
              {s.stages
                .filter((st) => st.id !== lead.stageId && (st.quickMove || (r?.kind === 'abandon' && st.id === lost?.id)))
                .map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    className={`btn btn-small ${st.type === 'lost' ? 'btn-danger-ghost' : 'btn-outline'}`}
                    onClick={() => update({ stageId: st.id, ...CLEAR_FOLLOW_UP }, `${lead.name} moved to ${st.name}.`)}
                  >
                    Move to {st.name}
                  </button>
                ))}
            </div>
            <div className="schedule-box">
              <div className="label">Schedule follow-up</div>
              <div className="rf-row">
                <input id="lf-next" type="date" className="grow" aria-label="Follow-up date" value={plan.nextFollowUp} onChange={(e) => setPlan({ ...plan, nextFollowUp: e.target.value })} />
                <div className="seg" role="group" aria-label="How to follow up">
                  {FOLLOW_UP_METHODS.map((m) => (
                    <button key={m.value} type="button" className={plan.followUpMethod === m.value ? 'on' : ''} onClick={() => setPlan({ ...plan, followUpMethod: m.value })}>{m.label}</button>
                  ))}
                </div>
              </div>
              <input aria-label="Follow-up note" placeholder="Note for the follow-up (optional), e.g. ask about Saturday classes" value={plan.followUpNote} onChange={(e) => setPlan({ ...plan, followUpNote: e.target.value })} />
              <div className="rf-row">
                <button
                  type="button"
                  className="btn btn-small btn-coral"
                  disabled={!plan.nextFollowUp}
                  onClick={() => update(plan, `${FOLLOW_UP_METHODS.find((m) => m.value === plan.followUpMethod)?.label} follow-up for ${lead.name} saved for ${formatDate(plan.nextFollowUp)}.`)}
                >
                  Save follow-up
                </button>
                {lead.nextFollowUp && (
                  <button type="button" className="btn btn-small btn-ghost" onClick={() => update(CLEAR_FOLLOW_UP, 'Follow-up cleared. The stage timing from Settings applies again.')}>
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="rf-sec">
          <h4 className="label">Phone call</h4>
          {cs && (
            <p className={`reminder-box ${cs === 'overdue' ? 'bad' : cs === 'today' ? 'warn' : ''}`}>
              {nameOf(s.staff, lead.callBy, 'Someone')} {cs === 'done' ? `called on ${formatDate(lead.callDone)}` : `to call ${cs === 'today' ? 'today' : `on ${formatDate(lead.callDate)}`}${cs === 'overdue' ? ' (overdue)' : ''}`}
              {lead.callNote ? ` · ${lead.callNote}` : ''}
            </p>
          )}
          {canEdit && (
            <>
              <div className="rf-row">
                <select className="grow" aria-label="Who will call" value={call.callBy} onChange={(e) => setCall({ ...call, callBy: e.target.value })}>
                  <option value="">Who will call?</option>
                  {s.staff.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </select>
                <input className="grow" type="date" aria-label="Call on" value={call.callDate} onChange={(e) => setCall({ ...call, callDate: e.target.value })} />
              </div>
              <input aria-label="Call note" placeholder="What the call is about (optional)" value={call.callNote} onChange={(e) => setCall({ ...call, callNote: e.target.value })} />
              <div className="rf-row">
                <button
                  type="button"
                  className="btn btn-small btn-outline"
                  disabled={!call.callBy || !call.callDate}
                  onClick={() => update({ ...call, callDone: '' }, `${nameOf(s.staff, call.callBy)} will call ${lead.name} on ${formatDate(call.callDate)}.`)}
                >
                  Schedule call
                </button>
                {cs && cs !== 'done' && (
                  <button type="button" className="btn btn-small btn-navy" onClick={() => update({ callDone: localDate(), lastContact: localDate(), ...CLEAR_FOLLOW_UP }, `Marked the call to ${lead.name} as done.`)}>
                    Call done
                  </button>
                )}
                {cs && (
                  <button type="button" className="btn btn-small btn-danger-ghost" onClick={() => update({ callBy: '', callDate: '', callNote: '', callDone: '' }, 'Call removed.')}>
                    Remove call
                  </button>
                )}
              </div>
            </>
          )}
          {!canEdit && !cs && <p className="muted small">No call scheduled.</p>}
        </div>

        <div className="rf-sec">
          <h4 className="label">Their latest reply</h4>
          <textarea
            rows={3}
            aria-label="Their latest reply"
            placeholder="Paste or type what they said, e.g. “Sounds good, but I work shifts…”"
            value={reply}
            disabled={!canEdit}
            onChange={(e) => { setReply(e.target.value); setReplyPick(''); setReplyEdited(null); }}
          />
          {canEdit && reply.trim() !== (lead.latestReply || '') && (
            <div className="rf-row">
              <button type="button" className="btn btn-small btn-outline" onClick={saveReply} disabled={!reply.trim()}>Save reply (marks them as replied today)</button>
            </div>
          )}
          {reply.trim() && rt && (
            <>
              <div className="rf-row">
                <span className="muted small">Suggested response</span>
                <select className="grow" aria-label="Response type" value={rt.id} onChange={(e) => { setReplyPick(e.target.value); setReplyEdited(null); }}>
                  {replyTemplates.map((x) => <option key={x.id} value={x.id}>{x.name}{x.id === matched?.id ? ' (matches their reply)' : ''}</option>)}
                </select>
              </div>
              <textarea rows={5} aria-label="Response" value={response} onChange={(e) => setReplyEdited(e.target.value)} />
              <div className="rf-row spread">
                <span className="muted small">Picked from what they said. Edit it before copying if you like.</span>
                <span className="rf-row">
                  <button type="button" className="btn btn-small btn-outline" onClick={() => copy(response)}>Copy</button>
                  {canEdit && (
                    <button
                      type="button"
                      className="btn btn-small btn-navy"
                      onClick={() =>
                        copy(response, true, reply.trim() !== (lead.latestReply || '') ? { latestReply: reply.trim(), lastReply: localDate() } : {})
                      }
                    >
                      Copy &amp; mark contacted
                    </button>
                  )}
                </span>
              </div>
            </>
          )}
          {reply.trim() && !rt && <p className="muted small">No reply templates yet. An admin can add them in Settings.</p>}
        </div>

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
