import { useState } from 'react';
import { useStore } from '../store.jsx';
import RecordEditor from './RecordEditor.jsx';
import { ConfirmDialog } from './Modal.jsx';

// Editable list for one settings group (stages, membership types, ...).
// fields: form fields for an item; describe(item) returns the small text under its name.
export default function SettingsList({ listKey, title, help, itemLabel, fields, blank, describe, usedBy }) {
  const { data, saveSettingItem, deleteSettingItem, moveSettingItem, countUsage } = useStore();
  const items = data.settings[listKey];
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [replacement, setReplacement] = useState('');

  const startDelete = (item) => {
    setReplacement(items.find((x) => x.id !== item.id)?.id ?? '');
    setDeleting(item);
  };
  const usage = deleting ? countUsage(listKey, deleting.id) : 0;

  return (
    <section className="card settings-card">
      <div className="card-head">
        <div>
          <div className="label">{title}</div>
          {help && <p className="muted small">{help}</p>}
        </div>
        <button className="btn btn-small btn-coral" onClick={() => setEditing({ ...blank, id: '' })}>+ Add {itemLabel}</button>
      </div>
      {items.length === 0 && <p className="muted">Nothing here yet.</p>}
      <ul className="settings-list">
        {items.map((item, i) => (
          <li key={item.id}>
            <div className="order-btns">
              <button className="icon-btn" disabled={i === 0} onClick={() => moveSettingItem(listKey, item.id, -1)} aria-label="Move up">↑</button>
              <button className="icon-btn" disabled={i === items.length - 1} onClick={() => moveSettingItem(listKey, item.id, 1)} aria-label="Move down">↓</button>
            </div>
            <div className="grow">
              <div className="strong">{item.name}</div>
              {describe && <div className="muted small">{describe(item)}</div>}
            </div>
            <button className="btn btn-small btn-outline" onClick={() => setEditing(item)}>Edit</button>
            <button className="btn btn-small btn-danger-ghost" onClick={() => startDelete(item)}>Delete</button>
          </li>
        ))}
      </ul>

      {editing && (
        <RecordEditor
          title={editing.id ? `Edit ${itemLabel}` : `New ${itemLabel}`}
          fields={fields}
          initial={editing}
          onSave={(item) => saveSettingItem(listKey, item)}
          onClose={() => setEditing(null)}
          onDelete={editing.id ? () => { startDelete(editing); setEditing(null); } : undefined}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title={`Delete "${deleting.name}"?`}
          message={!usedBy ? `This ${itemLabel} will be removed. This can't be undone.` : usage ? `${usage} ${usedBy} currently use this ${itemLabel}. Choose what they should change to:` : `No ${usedBy} use this ${itemLabel}.`}
          onConfirm={() => { deleteSettingItem(listKey, deleting.id, replacement); setDeleting(null); }}
          onCancel={() => setDeleting(null)}
        >
          {usage > 0 && (
            <select value={replacement} onChange={(e) => setReplacement(e.target.value)} aria-label="Replacement">
              <option value="">Leave blank</option>
              {items.filter((x) => x.id !== deleting.id).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          )}
        </ConfirmDialog>
      )}
    </section>
  );
}
