import { useState } from 'react';
import { useStore, nameOf } from '../store.jsx';
import PageHeader from '../components/PageHeader.jsx';
import RecordEditor from '../components/RecordEditor.jsx';
import { ConfirmDialog } from '../components/Modal.jsx';
import { blankLead, blankMember, daysSince, formatDate, leadFields } from '../fields.js';
import LeadFollowUp from '../components/LeadFollowUp.jsx';
import { localDate } from '../utils.js';
import { dueReminders, leadReminder } from '../reminders.js';

function contactLabel(iso) {
  const since = daysSince(iso);
  if (since == null) return { text: 'Not contacted', warn: false };
  if (since < 0) return { text: `Contact on ${formatDate(iso)}`, warn: false };
  if (since === 0) return { text: 'Contacted today', warn: false };
  return { text: `Contacted ${since}d ago`, warn: since > 7 };
}

export default function Pipeline() {
  const { data, user, perms, saveRecord, deleteRecord, notify } = useStore();
  const { settings: s, leads, members } = data;
  const canEdit = perms.pipeline === 'edit';
  const canAddMembers = perms.members === 'edit';
  const ownOnly = perms.leadScope === 'own';
  const hideContacts = !perms.contactDetails;
  const [editing, setEditing] = useState(null);
  const [following, setFollowing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [query, setQuery] = useState('');
  const [owner, setOwner] = useState('');
  const [dragOver, setDragOver] = useState(null);

  const [showAllDue, setShowAllDue] = useState(false);
  const [notifyState, setNotifyState] = useState(() => (typeof Notification === 'undefined' ? 'unsupported' : Notification.permission));
  const askNotify = async () => {
    try {
      const result = await Notification.requestPermission();
      setNotifyState(result);
      notify(result === 'granted' ? 'Reminder notifications are on for this device while the dashboard is open.' : 'Notifications were not allowed. You can change this in your browser settings.');
    } catch {
      notify('This browser can’t show notifications.');
    }
  };
  const due = dueReminders(leads, s);
  const q = query.trim().toLowerCase();
  const visible = leads.filter(
    (l) =>
      (!owner || l.ownerId === owner) &&
      (!q || [l.name, l.email, l.phone, l.notes].some((v) => (v || '').toLowerCase().includes(q)))
  );
  const stageIds = new Set(s.stages.map((st) => st.id));
  const unassigned = visible.filter((l) => !stageIds.has(l.stageId));

  const newLead = (stageId) => ({ ...blankLead(s, stageId), ownerId: ownOnly ? user.staffId : blankLead(s).ownerId });

  const moveTo = (lead, stageId) => {
    if (canEdit && stageId && lead.stageId !== stageId) saveRecord('leads', { ...lead, stageId, reviewedOn: localDate() });
  };

  const makeMember = async (lead) => {
    const name = lead.name.trim();
    const [firstName, ...rest] = name.split(/\s+/);
    const lastName = rest.join(' ');
    const sameEmail = (m) => m.email && lead.email && m.email.toLowerCase() === lead.email.toLowerCase();
    const sameName = (m) => `${m.firstName} ${m.lastName}`.trim().toLowerCase() === name.toLowerCase();
    if (members.some((m) => sameEmail(m) || sameName(m))) {
      notify(`${name} is already in Members.`);
      return;
    }
    const saved = await saveRecord('members', { ...blankMember(s), firstName, lastName, email: lead.email, phone: lead.phone, notes: lead.notes });
    if (saved) notify(`${name} was added to Members.`);
  };

  const card = (l) => {
    const contact = contactLabel(l.lastContact);
    const reminder = leadReminder(l, s);
    const isWon = s.stages.find((st) => st.id === l.stageId)?.type === 'won';
    return (
      <div
        key={l.id}
        className={`lead-card ${canEdit ? '' : 'readonly'}`}
        draggable={canEdit}
        tabIndex={0}
        role="button"
        aria-label={`${l.name}, open details`}
        onDragStart={(e) => {
          e.dataTransfer.setData('text/plain', l.id);
          e.dataTransfer.effectAllowed = 'move';
        }}
        onClick={() => setFollowing(l)}
        onKeyDown={(e) => e.target === e.currentTarget && e.key === 'Enter' && setFollowing(l)}
      >
        <div className="lead-name">{l.name}</div>
        <div className="muted small">{nameOf(s.leadSources, l.sourceId, 'No source')} · {nameOf(s.staff, l.ownerId, 'Unassigned')}</div>
        {reminder && <span className={`reminder-tag ${reminder.tone}`}>⏰ {reminder.text}</span>}
        <div className="lead-foot">
          <span className={`pill-tag ${contact.warn ? 'warn' : ''}`}>{contact.text}</span>
          {canEdit && (
            <select
              className="mini-select"
              value={l.stageId}
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => e.stopPropagation()}
              onChange={(e) => moveTo(l, e.target.value)}
              aria-label={`Move ${l.name} to stage`}
            >
              {!stageIds.has(l.stageId) && <option value={l.stageId}>No stage</option>}
              {s.stages.map((st) => <option key={st.id} value={st.id}>{st.name}</option>)}
            </select>
          )}
        </div>
        {isWon && canAddMembers && (
          <button
            className="btn btn-small btn-outline"
            onClick={(e) => { e.stopPropagation(); makeMember(l); }}
            onKeyDown={(e) => e.stopPropagation()}
          >
            Add to members
          </button>
        )}
      </div>
    );
  };

  const column = (id, title, items, type) => (
    <div
      key={id ?? 'none'}
      className={`column ${dragOver === id ? 'drag-over' : ''}`}
      onDragOver={(e) => {
        if (!canEdit || !id) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (dragOver !== id) setDragOver(id);
      }}
      onDragLeave={(e) => {
        // only clear when the pointer really leaves the column, not when it moves over a card
        if (!e.currentTarget.contains(e.relatedTarget)) setDragOver(null);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(null);
        const lead = leads.find((l) => l.id === e.dataTransfer.getData('text/plain'));
        if (lead) moveTo(lead, id);
      }}
    >
      <div className={`column-head type-${type}`}>
        <span className="label">{title}</span>
        <span className="count">{items.length}</span>
      </div>
      <div className="column-body">
        {items.map(card)}
        {items.length === 0 && !canEdit && <p className="muted small center">No leads</p>}
        {id && canEdit && (
          <button className="add-in-column" onClick={() => setEditing(newLead(id))}>+ Add lead</button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <PageHeader
        eyebrow="Sales"
        title="Pipeline"
        subtitle={
          canEdit
            ? 'Drag cards between stages, or use the dropdown on each card. Click a card to follow it up or edit it.'
            : 'You can view the pipeline. Click a card to see its follow-up and details.'
        }
        actions={
          <>
            {notifyState === 'default' && (
              <button className="btn btn-light" onClick={askNotify}>🔔 Turn on reminder notifications</button>
            )}
            {canEdit && <button className="btn btn-coral" onClick={() => setEditing(newLead())}>+ New lead</button>}
          </>
        }
      />

      <div className="toolbar card">
        <input
          className="search"
          type="search"
          placeholder={hideContacts ? 'Search name or notes' : 'Search name, email, phone or notes'}
          aria-label="Search leads"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {!ownOnly && (
          <select value={owner} onChange={(e) => setOwner(e.target.value)} aria-label="Filter by owner">
            <option value="">All owners</option>
            {s.staff.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        )}
      </div>

      {due.length > 0 && (
        <section className="card due-card">
          <div className="card-head">
            <div>
              <div className="label">Follow-ups due</div>
              <p className="muted small">{due.length} lead{due.length === 1 ? '' : 's'} to follow up or review today. Click one to see a ready-to-copy message.</p>
            </div>
          </div>
          <ul className="rf-list">
            {due.slice(0, showAllDue ? due.length : 6).map(({ lead, r }) => (
              <li key={lead.id} tabIndex={0} onClick={() => setFollowing(lead)} onKeyDown={(e) => e.key === 'Enter' && setFollowing(lead)}>
                <div className="grow">
                  <div className="strong">{lead.name}</div>
                  <div className="muted small">{nameOf(s.stages, lead.stageId, 'No stage')} · {nameOf(s.staff, lead.ownerId, 'Unassigned')}</div>
                </div>
                <span className={`reminder-tag ${r.tone}`}>⏰ {r.text}</span>
              </li>
            ))}
          </ul>
          {due.length > 6 && (
            <button type="button" className="link-btn small" onClick={() => setShowAllDue((v) => !v)}>{showAllDue ? 'Show fewer' : `Show all ${due.length}`}</button>
          )}
        </section>
      )}

      {s.stages.length === 0 && (
        <div className="card"><p className="muted">There are no pipeline stages yet. An admin can add them in Settings.</p></div>
      )}
      {ownOnly && !user.staffId && (
        <div className="card"><p className="muted">You can only see your own leads, but your account isn't linked to a staff name yet. Ask your admin.</p></div>
      )}

      {s.stages.length > 0 && (
        <div className="board">
          {s.stages.map((st) => column(st.id, st.name, visible.filter((l) => l.stageId === st.id), st.type))}
          {unassigned.length > 0 && column(null, 'No stage', unassigned, 'lost')}
        </div>
      )}
      {q && visible.length === 0 && <p className="muted center">No leads match “{query}”.</p>}

      {following && (
        <LeadFollowUp
          lead={leads.find((l) => l.id === following.id) || following}
          onClose={() => setFollowing(null)}
          onEdit={() => { setEditing(leads.find((l) => l.id === following.id) || following); setFollowing(null); }}
        />
      )}
      {editing && (
        <RecordEditor
          title={editing.id ? (canEdit ? 'Edit lead' : editing.name) : 'New lead'}
          fields={leadFields(s, { hideContacts }).filter((f) => !(ownOnly && f.key === 'ownerId'))}
          initial={editing}
          readOnly={!canEdit}
          onSave={(r) => saveRecord('leads', r)}
          onClose={() => setEditing(null)}
          onDelete={editing.id ? () => { setDeleting(editing); setEditing(null); } : undefined}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete lead?"
          message={`${deleting.name} will be removed from the pipeline. This can't be undone.`}
          onConfirm={() => { deleteRecord('leads', deleting.id); setDeleting(null); }}
          onCancel={() => setDeleting(null)}
        />
      )}
    </>
  );
}
