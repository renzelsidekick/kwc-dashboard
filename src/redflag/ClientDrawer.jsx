import CameBackFields from './CameBackFields.jsx';
import { useEffect, useRef, useState } from 'react';
import Modal from '../components/Modal.jsx';
import { CHANNELS, STATUS, displayName, fillTemplate, firstName, fmt, shortDateTime, templatesFor, weekLabel } from './logic.js';
import { SETUP_URL } from './messenger.js';
import { lastContact } from './useRedFlags.js';

export function StatusPill({ c }) {
  const s = STATUS[c.status];
  const text = c.status === 'away' ? `No visit since ${fmt(c.lastVisit, { noYear: true })}` : c.status === 'back' ? `Came back ${fmt(c.follow?.cameBack || c.lastVisit, { noYear: true })}` : s.label;
  return <span className={`rf-status ${s.tone}`}>{text}</span>;
}

export const RepeatTag = ({ c }) =>
  c.streak > 1 ? <span className="rf-repeat" title={`On the red flag list ${c.streak} weeks in a row`}>↻ {c.streak} wks</span> : null;

// SMS / Email / Called buttons. Each one records the date it was ticked.
export function ChannelChips({ c, canFollow, onToggle, small = false }) {
  return (
    <div className="rf-chips">
      {Object.entries(CHANNELS).map(([ch, d]) => {
        const when = c.follow[ch];
        return (
          <button
            key={ch}
            type="button"
            className={`rf-chip ${when ? 'on' : ''}`}
            disabled={!canFollow}
            onClick={(e) => {
              e.stopPropagation();
              onToggle(c, ch);
            }}
            title={when ? `${d.label} ${shortDateTime(when)}${canFollow ? '. Click to clear.' : ''}` : canFollow ? `Mark ${d.label.toLowerCase()}` : 'Not yet'}
            aria-pressed={!!when}
          >
            {small ? d.verb : when ? `${d.label} · ${shortDateTime(when)}` : d.verb}
          </button>
        );
      })}
    </div>
  );
}

export function NoteBox({ value, disabled, onSave, placeholder, label = 'Follow-up notes' }) {
  const [text, setText] = useState(value || '');
  const timer = useRef(null);
  const saved = useRef(value || '');
  const latest = useRef({ text: value || '', onSave });
  latest.current = { text, onSave };
  const save = (t) => {
    clearTimeout(timer.current);
    if (t === saved.current) return;
    saved.current = t;
    latest.current.onSave(t);
  };
  // closing the client straight after typing still saves the note
  useEffect(
    () => () => {
      clearTimeout(timer.current);
      if (latest.current.text !== saved.current) latest.current.onSave(latest.current.text);
    },
    []
  );
  return (
    <textarea
      rows={3}
      placeholder={placeholder || 'Notes, e.g. left a voicemail, injured, on holiday until…'}
      aria-label={label}
      value={text}
      disabled={disabled}
      onChange={(e) => {
        const t = e.target.value;
        setText(t);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => save(t), 900);
      }}
      onBlur={() => save(text)}
    />
  );
}

function MessagePanel({ c, templates, sender, onCopy, canFollow, canSend, sending, onSend, canEmail, emailing, onEmail }) {
  const [channel, setChannel] = useState(c.phone || c._contactsHidden || !c.email ? 'sms' : 'email');
  const list = templatesFor(templates, c, channel);
  const [pick, setPick] = useState('');
  const t = list.find((x) => x.id === pick) || list[0];
  // the filled-in text, unless the person has edited it (reset when they pick another template)
  const [edited, setEdited] = useState({ body: null, subject: null });
  const body = edited.body ?? (t ? fillTemplate(t.body, c, sender) : '');
  const subject = edited.subject ?? (t ? fillTemplate(t.subject, c, sender) : '');
  const setBody = (v) => setEdited((e) => ({ ...e, body: v }));
  const setSubject = (v) => setEdited((e) => ({ ...e, subject: v }));
  const reset = () => setEdited({ body: null, subject: null });

  const missing = !c._contactsHidden && (channel === 'sms' ? !c.phone : !c.email);
  const chars = [...body].length;
  const isSms = channel === 'sms';
  const sendable = canFollow && (isSms ? canSend && !!c.phone : canEmail && !!c.email);
  const busy = isSms ? sending : emailing;
  const verb = isSms ? 'Send SMS' : 'Send email';
  return (
    <div className="rf-sec">
      <h4 className="label">Message for {firstName(c)}</h4>
      <div className="rf-row">
        <div className="seg">
          {['sms', 'email'].map((x) => (
            <button key={x} type="button" className={x === channel ? 'on' : ''} onClick={() => { setChannel(x); setPick(''); reset(); }}>
              {x === 'sms' ? 'SMS' : 'Email'}
            </button>
          ))}
        </div>
        {list.length > 0 && (
          <select className="grow" value={t?.id || ''} onChange={(e) => { setPick(e.target.value); reset(); }} aria-label="Template">
            {list.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        )}
      </div>
      {!t ? (
        <p className="muted small">No {channel === 'sms' ? 'SMS' : 'email'} templates yet. An admin can add them in Settings.</p>
      ) : (
        <>
          {missing && <p className="rf-warn">No {channel === 'sms' ? 'phone number' : 'email'} for {displayName(c)} in the report.</p>}
          {channel === 'email' && (
            <div className="rf-row">
              <input className="grow" value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="Subject" />
              <button type="button" className="btn btn-small btn-outline" onClick={() => onCopy(subject)}>Copy subject</button>
            </div>
          )}
          <textarea rows={channel === 'email' ? 10 : 5} value={body} onChange={(e) => setBody(e.target.value)} aria-label="Message" />
          <div className="rf-row spread">
            <span className="muted small">
              {channel === 'sms' ? `${chars} characters · ${Math.max(1, Math.ceil(chars / 160))} SMS` : sendable ? `Goes to ${c.email}. Edit it first if you like.` : 'Filled in from their details. Edit before copying if you like.'}
            </span>
            <span className="rf-row">
              <button type="button" className="btn btn-small btn-outline" onClick={() => onCopy(body)}>Copy</button>
              {canFollow && (
                <button type="button" className={`btn btn-small ${sendable ? 'btn-outline' : 'btn-navy'}`} onClick={() => onCopy(body, channel)}>
                  Copy &amp; mark {channel === 'sms' ? 'SMS' : 'email'} sent
                </button>
              )}
              {sendable && (
                <button type="button" className="btn btn-small btn-navy" disabled={busy || !body.trim() || (!isSms && !subject.trim())} onClick={() => (isSms ? onSend(c, body) : onEmail(c, subject, body))}>
                  {busy ? 'Sending…' : c.follow[channel] ? `${verb} again` : verb}
                </button>
              )}
            </span>
          </div>
          {channel === 'sms' && canFollow && !canSend && (
            <p className="muted small">
              Want to send from here? <a className="link" href={SETUP_URL} target="_blank" rel="noreferrer">Add the Messenger extension to Chrome</a>, then refresh.
            </p>
          )}
        </>
      )}
    </div>
  );
}

export default function ClientDrawer({ c, rf, outcomes, templates, sender, canFollow, canEdit, canSend, sending, onToggle, onSave, onCopy, onSend, canEmail, emailing, onEmail, onCameBack, onStaff, onClose }) {
  const tel = (c.phone || '').replace(/[^\d+]/g, '');
  const prev = lastContact(rf.weeks, rf.follow, rf.week, c.key);
  const recent = rf.weeks.slice(0, 8).reverse();
  const outcomeKnown = !c.follow.outcome || outcomes.some((o) => o.id === c.follow.outcome);
  const dd = (label, v) => (
    <>
      <dt>{label}</dt>
      <dd>{v || <span className="muted">—</span>}</dd>
    </>
  );
  return (
    <Modal title={displayName(c)} onClose={onClose} wide>
      <div className="rf-drawer">
        <div className="rf-row">
          <StatusPill c={c} /> <RepeatTag c={c} />
          {c.id && <span className="muted small">Member #{c.id}</span>}
          {c.follow.removed && <span className="pill-tag warn">Removed from this week’s list</span>}
          {c.follow.cameBack && !c.staff && <span className="pill-tag good">In Came back</span>}
          {c.staff && <span className="pill-tag">Staff</span>}
        </div>
        <div className="rf-row">
          {tel && <a className="btn btn-small btn-outline" href={`tel:${tel}`}>Call</a>}
          {tel && <a className="btn btn-small btn-outline" href={`sms:${tel}`}>Text</a>}
          {c.email && <a className="btn btn-small btn-outline" href={`mailto:${c.email}`}>Email</a>}
          {tel && <button type="button" className="btn btn-small btn-outline" onClick={() => onCopy(c.phone)}>Copy phone</button>}
          {canFollow && !c.follow.removed && !c.staff && (
            <button type="button" className={`btn btn-small ${c.follow.cameBack ? 'btn-outline' : 'btn-good'} push-right`} onClick={() => onCameBack(c)}>
              {c.follow.cameBack ? 'Not came back' : '✓ Came back'}
            </button>
          )}
          {canEdit && (
            <button type="button" className={`btn btn-small ${c.staff ? 'btn-outline push-right' : 'btn-staff'}`} onClick={() => onStaff(c)}>
              {c.staff ? 'Not staff, move back' : 'Move to staff'}
            </button>
          )}
          {canEdit && !c.staff && (
            <button type="button" className={`btn btn-small btn-danger-ghost ${canFollow && !c.follow.removed ? '' : 'push-right'}`} onClick={() => onSave(c, { removed: c.follow.removed ? '' : new Date().toISOString() }, true)}>
              {c.follow.removed ? 'Put back on the list' : 'Remove from list'}
            </button>
          )}
        </div>

        {c.follow.cameBack && (
          <div className="rf-sec">
            <h4 className="label">Came back</h4>
            <CameBackFields c={c} disabled={!canFollow} onSave={onSave} />
          </div>
        )}

        <div className="rf-sec">
          <h4 className="label">Follow-up · {weekLabel(rf.info)}</h4>
          <ChannelChips c={c} canFollow={canFollow} onToggle={onToggle} />
          <div className="rf-row">
            <label className="muted small" htmlFor="rf-outcome">Outcome</label>
            <select
              id="rf-outcome"
              className="grow"
              disabled={!canFollow}
              value={c.follow.outcome || ''}
              onChange={(e) => {
                const o = outcomes.find((x) => x.id === e.target.value);
                onSave(c, { outcome: e.target.value, outcomeName: o?.name || '' });
              }}
            >
              <option value="">Not recorded</option>
              {!outcomeKnown && <option value={c.follow.outcome}>{c.follow.outcomeName || c.follow.outcome}</option>}
              {outcomes.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </div>
          <NoteBox key={`${rf.week}|${c.key}`} value={c.follow.note} disabled={!canFollow} onSave={(note) => onSave(c, { note })} />
          <p className="muted small">
            {prev &&
              `Last contacted the week of ${fmt(prev.week, { noYear: true })}: ${Object.keys(CHANNELS)
                .filter((ch) => prev.follow[ch])
                .map((ch) => CHANNELS[ch].label.toLowerCase())
                .join(', ')}${prev.follow.outcomeName ? ` · ${prev.follow.outcomeName}` : ''}. `}
            {c.follow.at && `Last change ${new Date(c.follow.at).toLocaleString('en-AU', { dateStyle: 'medium', timeStyle: 'short' })}${c.follow.by ? ` by ${c.follow.by}` : ''}.`}
          </p>
        </div>

        <MessagePanel c={c} templates={templates} sender={sender} onCopy={(text, ch) => onCopy(text, ch && c, ch)} canFollow={canFollow} canSend={canSend} sending={sending} onSend={onSend} canEmail={canEmail} emailing={emailing} onEmail={onEmail} />

        <div className="rf-sec">
          <h4 className="label">Membership</h4>
          <dl className="rf-dl">
            {dd('Membership group', c.groups.join(', '))}
            {dd('Pricing option', c.options.join(', '))}
            {dd('Member from', fmt(c.from))}
            {dd('Member to', fmt(c.to))}
            {dd('Auto-renewing', c.auto ? 'Yes' : 'No')}
          </dl>
        </div>
        <div className="rf-sec">
          <h4 className="label">Activity</h4>
          <dl className="rf-dl">
            {dd('Last visit', c.lastVisit ? fmt(c.lastVisit, { dow: true }) : '')}
            {dd('Days since (to Sunday)', c.days != null ? (c.days < 0 ? 'Came back after the week' : String(c.days)) : '')}
            {dd('Visits, last 12 months', String(c.visits))}
            {dd('Last class type', c.cat)}
            {dd('Last visit type', c.vtype)}
            {dd('Last pricing option used', c.lastOpt)}
            {dd('Pricing option expiry', fmt(c.expiry))}
          </dl>
        </div>
        <div className="rf-sec">
          <h4 className="label">Contact</h4>
          {c._contactsHidden ? (
            <p className="muted small">Hidden. Ask your admin if you need contact details.</p>
          ) : (
            <dl className="rf-dl">
              {dd('Phone', tel && <a className="link" href={`tel:${tel}`}>{c.phone}</a>)}
              {dd('Email', c.email && <a className="link" href={`mailto:${c.email}`}>{c.email}</a>)}
            </dl>
          )}
        </div>
        {c.notes && (
          <div className="rf-sec">
            <h4 className="label">Notes from the Excel</h4>
            <p>{c.notes}</p>
          </div>
        )}
        <div className="rf-sec">
          <h4 className="label">On the red flag list</h4>
          <div className="rf-timeline">
            {recent.map((w) => {
              const on = w.index.some(([k]) => k === c.key);
              return <span key={w.start} className={on ? 'on' : ''} title={`${weekLabel(w)}: ${on ? 'flagged' : 'not flagged'}`} />;
            })}
          </div>
          <p className="muted small">
            {c.streak > 1 ? `Flagged ${c.streak} weeks in a row.` : c.isNew ? 'New to the list this week.' : 'Upload each Monday to build up the history.'}
          </p>
        </div>
      </div>
    </Modal>
  );
}
