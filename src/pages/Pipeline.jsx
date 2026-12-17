import { useState } from 'react';
import { useStore, nameOf } from '../store.jsx';
import PageHeader from '../components/PageHeader.jsx';
import RecordEditor from '../components/RecordEditor.jsx';
import { ConfirmDialog } from '../components/Modal.jsx';
import { blankLead, blankMember, daysSince, leadFields } from '../fields.js';

export default function Pipeline() {
  const { data, saveRecord, deleteRecord } = useStore();
  const { settings: s, leads, members } = data;
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [query, setQuery] = useState('');
  const [owner, setOwner] = useState('');
  const [dragOver, setDragOver] = useState(null);
  const [toast, setToast] = useState('');

  const q = query.trim().toLowerCase();
  const visible = leads.filter(
    (l) =>
      (!owner || l.ownerId === owner) &&
      (!q || [l.name, l.email, l.phone, l.notes].some((v) => (v || '').toLowerCase().includes(q)))
  );
  const unassigned = visible.filter((l) => !s.stages.some((st) => st.id === l.stageId));

  const moveTo = (lead, stageId) => {
    if (lead.stageId !== stageId) saveRecord('leads', { ...lead, stageId });
  };

  const makeMember = (lead) => {
    const [firstName, ...rest] = lead.name.trim().split(/\s+/);
    const already = members.some((m) => m.email && lead.email && m.email.toLowerCase() === lead.email.toLowerCase());
    if (already) {
      setToast(`${lead.name} is already a member.`);
    } else {
      saveRecord('members', { ...blankMember(s), firstName, lastName: rest.join(' '), email: lead.email, phone: lead.phone, notes: lead.notes });
      setToast(`${lead.name} was added to Members.`);
    }
    setTimeout(() => setToast(''), 3000);
  };

  const card = (l) => {
    const since = daysSince(l.lastContact);
    const isWon = s.stages.find((st) => st.id === l.stageId)?.type === 'won';
    return (
      <div
        key={l.id}
        className="lead-card"
        draggable
        onDragStart={(e) => e.dataTransfer.setData('text/plain', l.id)}
        onClick={() => setEditing(l)}
      >
        <div className="lead-name">{l.name}</div>
        <div className="muted small">{nameOf(s.leadSources, l.sourceId, 'No source')} · {nameOf(s.staff, l.ownerId, 'Unassigned')}</div>
        <div className="lead-foot">
          <span className={`pill-tag ${since != null && since > 7 ? 'warn' : ''}`}>
            {since == null ? 'Not contacted' : since === 0 ? 'Contacted today' : `Contacted ${since}d ago`}
          </span>
          <select
            className="mini-select"
            value={l.stageId}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => moveTo(l, e.target.value)}
            aria-label="Move to stage"
          >
            {!s.stages.some((st) => st.id === l.stageId) && <option value={l.stageId}>No stage</option>}
            {s.stages.map((st) => <option key={st.id} value={st.id}>{st.name}</option>)}
          </select>
        </div>
        {isWon && (
          <button className="btn btn-small btn-outline" onClick={(e) => { e.stopPropagation(); makeMember(l); }}>
            Add to members
          </button>
        )}
      </div>
    );
  };

  const column = (id, title, items, type) => (
    <div
      key={id}
      className={`column ${dragOver === id ? 'drag-over' : ''}`}
      onDragOver={(e) => { if (id) { e.preventDefault(); setDragOver(id); } }}
      onDragLeave={() => setDragOver(null)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(null);
        const lead = leads.find((l) => l.id === e.dataTransfer.getData('text/plain'));
        if (lead && id) moveTo(lead, id);
      }}
    >
      <div className={`column-head type-${type}`}>
        <span className="label">{title}</span>
        <span className="count">{items.length}</span>
      </div>
      <div className="column-body">
        {items.map(card)}
        {id && (
          <button className="add-in-column" onClick={() => setEditing(blankLead(s, id))}>+ Add lead</button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <PageHeader
        eyebrow="Sales"
        title="Pipeline"
        subtitle="Drag cards between stages, or use the dropdown on each card. Click a card to edit it."
        actions={<button className="btn btn-coral" onClick={() => setEditing(blankLead(s))}>+ New lead</button>}
      />

      <div className="toolbar card">
        <input className="search" placeholder="Search name, email, phone or notes" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select value={owner} onChange={(e) => setOwner(e.target.value)} aria-label="Filter by owner">
          <option value="">All owners</option>
          {s.staff.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
      </div>

      {s.stages.length === 0 && (
        <div className="card"><p className="muted">There are no pipeline stages. Add them in <a className="link" href="#/settings">Settings</a>.</p></div>
      )}

      <div className="board">
        {s.stages.map((st) => column(st.id, st.name, visible.filter((l) => l.stageId === st.id), st.type))}
        {unassigned.length > 0 && column(null, 'No stage', unassigned, 'lost')}
      </div>

      {toast && <div className="toast">{toast}</div>}

      {editing && (
        <RecordEditor
          title={editing.id ? 'Edit lead' : 'New lead'}
          fields={leadFields(s)}
          initial={editing}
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
