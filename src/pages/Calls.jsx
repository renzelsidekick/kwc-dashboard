import { useState } from 'react';
import { useStore, nameOf } from '../store.jsx';
import PageHeader from '../components/PageHeader.jsx';
import LeadFollowUp from '../components/LeadFollowUp.jsx';
import RecordEditor from '../components/RecordEditor.jsx';
import { CLEAR_FOLLOW_UP, callState } from '../reminders.js';
import { leadFields } from '../fields.js';
import { formatDate, localDate } from '../utils.js';

const GROUPS = [
  { id: 'overdue', label: 'Overdue', tone: 'bad' },
  { id: 'today', label: 'Today', tone: 'warn' },
  { id: 'upcoming', label: 'Coming up', tone: '' },
  { id: 'done', label: 'Done', tone: 'good' },
];

// Every client someone has been asked to phone, by date and caller.
export default function Calls() {
  const { data, user, perms, saveRecord, notify } = useStore();
  const s = data.settings;
  const canEdit = perms.pipeline === 'edit';
  const hideContacts = !perms.contactDetails;
  const [caller, setCaller] = useState(() => (user.staffId && s.staff.some((x) => x.id === user.staffId) ? user.staffId : ''));
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [showDone, setShowDone] = useState(false);
  const [open, setOpen] = useState(null);
  const [editing, setEditing] = useState(null);

  const calls = data.leads
    .map((lead) => ({ lead, state: callState(lead) }))
    .filter(({ lead, state }) => state && (!caller || lead.callBy === caller) && (!from || lead.callDate >= from) && (!to || lead.callDate <= to))
    .sort((a, b) => a.lead.callDate.localeCompare(b.lead.callDate) || a.lead.name.localeCompare(b.lead.name));
  const count = (id) => calls.filter((c) => c.state === id).length;
  const done = (lead) => {
    saveRecord('leads', { ...lead, callDone: localDate(), lastContact: localDate(), reviewedOn: localDate(), ...CLEAR_FOLLOW_UP });
    notify(`Marked the call to ${lead.name} as done.`);
  };

  return (
    <>
      <PageHeader
        eyebrow="Sales"
        title="Calls"
        subtitle="Clients to phone, who is calling them and when. Schedule a call from any lead on the Pipeline."
      />

      <section className="kpi-grid">
        {GROUPS.map((g) => (
          <div className="card kpi" key={g.id}>
            <div className="label">{g.label}</div>
            <div className="kpi-value">{count(g.id)}</div>
            <div className="muted small">{caller ? `for ${nameOf(s.staff, caller)}` : 'everyone'}</div>
          </div>
        ))}
      </section>

      <div className="toolbar card">
        <select value={caller} onChange={(e) => setCaller(e.target.value)} aria-label="Caller">
          <option value="">Everyone</option>
          {s.staff.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
        <label className="rf-row small muted">From <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" style={{ width: 'auto' }} /></label>
        <label className="rf-row small muted">To <input type="date" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" style={{ width: 'auto' }} /></label>
        <label className="check small"><input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} /> Show done calls</label>
      </div>

      {GROUPS.filter((g) => g.id !== 'done' || showDone).map((g) => {
        const list = calls.filter((c) => c.state === g.id);
        if (!list.length) return null;
        return (
          <section className="card flush" key={g.id}>
            <div className="toolbar"><span className={`reminder-tag ${g.tone}`}>{g.label} · {list.length}</span></div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Date</th><th>Client</th>{!hideContacts && <th>Phone</th>}<th>Caller</th><th>Stage</th><th>Note</th><th />
                  </tr>
                </thead>
                <tbody>
                  {list.map(({ lead }) => (
                    <tr key={lead.id} className="clickable" tabIndex={0} onClick={() => setOpen(lead)} onKeyDown={(e) => e.key === 'Enter' && setOpen(lead)}>
                      <td className="nowrap">{formatDate(lead.callDate)}{g.id === 'done' ? <div className="muted small">called {formatDate(lead.callDone)}</div> : null}</td>
                      <td className="strong">{lead.name}</td>
                      {!hideContacts && (
                        <td className="nowrap">{lead.phone ? <a className="link" href={`tel:${lead.phone.replace(/[^\d+]/g, '')}`} onClick={(e) => e.stopPropagation()}>{lead.phone}</a> : <span className="muted">—</span>}</td>
                      )}
                      <td>{nameOf(s.staff, lead.callBy)}</td>
                      <td><span className="pill-tag">{nameOf(s.stages, lead.stageId, 'No stage')}</span></td>
                      <td className="small">{lead.callNote || <span className="muted">—</span>}</td>
                      <td className="row-actions">
                        {canEdit && g.id !== 'done' && (
                          <button className="btn btn-small btn-navy" onClick={(e) => { e.stopPropagation(); done(lead); }}>Call done</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}

      {calls.filter((c) => c.state !== 'done' || showDone).length === 0 && (
        <div className="card">
          <p className="muted">
            No calls {caller ? `for ${nameOf(s.staff, caller)} ` : ''}to show. To schedule one, open a lead on the <a className="link" href="#/pipeline">Pipeline</a> and use <b>Phone call</b>.
          </p>
        </div>
      )}

      {open && (
        <LeadFollowUp
          lead={data.leads.find((l) => l.id === open.id) || open}
          onClose={() => setOpen(null)}
          onEdit={() => { setEditing(data.leads.find((l) => l.id === open.id) || open); setOpen(null); }}
        />
      )}
      {editing && (
        <RecordEditor
          title={canEdit ? 'Edit lead' : editing.name}
          fields={leadFields(s, { hideContacts }).filter((f) => !(perms.leadScope === 'own' && f.key === 'ownerId'))}
          initial={editing}
          readOnly={!canEdit}
          onSave={(r) => saveRecord('leads', r)}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
