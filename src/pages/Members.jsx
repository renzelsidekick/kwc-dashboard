import { useState } from 'react';
import { useStore, nameOf } from '../store.jsx';
import PageHeader from '../components/PageHeader.jsx';
import RecordEditor from '../components/RecordEditor.jsx';
import { ConfirmDialog } from '../components/Modal.jsx';
import DeleteButton from '../components/DeleteButton.jsx';
import { blankMember, formatDate, fullName, memberFields } from '../fields.js';

const COLUMNS = [
  { key: 'name', label: 'Name', get: (m) => fullName(m) },
  { key: 'membership', label: 'Membership' },
  { key: 'status', label: 'Status' },
  { key: 'joinDate', label: 'Joined', get: (m) => m.joinDate || '' },
];

export default function Members() {
  const { data, perms, saveRecord, deleteRecord } = useStore();
  const { settings: s, members } = data;
  const canEdit = perms.members === 'edit';
  const hideContacts = !perms.contactDetails;
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState({ key: 'name', dir: 1 });

  const getters = {
    name: (m) => fullName(m).toLowerCase(),
    membership: (m) => nameOf(s.membershipTypes, m.membershipTypeId, '').toLowerCase(),
    status: (m) => nameOf(s.memberStatuses, m.statusId, '').toLowerCase(),
    joinDate: (m) => m.joinDate || '',
  };

  const q = query.trim().toLowerCase();
  const rows = members
    .filter((m) => !status || m.statusId === status)
    .filter((m) => !q || [fullName(m), m.email, m.phone, m.notes].some((v) => (v || '').toLowerCase().includes(q)))
    .sort((a, b) => getters[sort.key](a).localeCompare(getters[sort.key](b)) * sort.dir);

  const toggleSort = (key) => setSort((cur) => ({ key, dir: cur.key === key ? -cur.dir : 1 }));
  const statusIsActive = (id) => s.memberStatuses.find((x) => x.id === id)?.countsAsActive;

  return (
    <>
      <PageHeader
        eyebrow="People"
        title="Members"
        subtitle={`${members.length} registered`}
        actions={canEdit && <button className="btn btn-coral" onClick={() => setEditing(blankMember(s))}>+ Add member</button>}
      />

      <div className="toolbar card">
        <input className="search" type="search" aria-label="Search members" placeholder={hideContacts ? 'Search name or notes' : 'Search name, email, phone or notes'} value={query} onChange={(e) => setQuery(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {s.memberStatuses.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
      </div>

      <section className="card">
        {rows.length === 0 ? (
          <p className="muted">{members.length ? 'No members match your search.' : canEdit ? 'No members yet. Add your first one.' : 'No members yet.'}</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {COLUMNS.map((c) => (
                    <th key={c.key} className="sortable" onClick={() => toggleSort(c.key)}>
                      {c.label} {sort.key === c.key ? (sort.dir === 1 ? '▲' : '▼') : ''}
                    </th>
                  ))}
                  {!hideContacts && <th>Contact</th>}
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {rows.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <div className="name-cell">
                        {canEdit && <DeleteButton name={fullName(m)} onClick={() => setDeleting(m)} />}
                        <span className="strong grow">{fullName(m)}</span>
                      </div>
                    </td>
                    <td>{nameOf(s.membershipTypes, m.membershipTypeId)}</td>
                    <td>
                      <span className={`pill-tag ${statusIsActive(m.statusId) ? 'good' : ''}`}>{nameOf(s.memberStatuses, m.statusId)}</span>
                    </td>
                    <td>{formatDate(m.joinDate)}</td>
                    {!hideContacts && (
                      <td className="small">
                        {m.email && <div><a className="link" href={`mailto:${m.email}`}>{m.email}</a></div>}
                        {m.phone && <div><a className="link" href={`tel:${m.phone.replace(/\s/g, '')}`}>{m.phone}</a></div>}
                      </td>
                    )}
                    <td className="row-actions">
                      <button className="btn btn-small btn-outline" onClick={() => setEditing(m)}>{canEdit ? 'Edit' : 'View'}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {editing && (
        <RecordEditor
          title={editing.id ? (canEdit ? 'Edit member' : fullName(editing)) : 'New member'}
          fields={memberFields(s, { hideContacts })}
          initial={editing}
          readOnly={!canEdit}
          onSave={(r) => saveRecord('members', r)}
          onClose={() => setEditing(null)}
          onDelete={editing.id ? () => { setDeleting(editing); setEditing(null); } : undefined}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete member?"
          message={`${fullName(deleting)} will be removed. This can't be undone.`}
          onConfirm={() => { deleteRecord('members', deleting.id); setDeleting(null); }}
          onCancel={() => setDeleting(null)}
        />
      )}
    </>
  );
}
