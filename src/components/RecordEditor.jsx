import { useState } from 'react';
import Modal from './Modal.jsx';
import { FormFields, missingRequired } from './Form.jsx';

// Add / edit dialog for any record, driven by field definitions.
// readOnly shows the same details without Save or Delete.
export default function RecordEditor({ title, fields, initial, onSave, onClose, onDelete, readOnly = false }) {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState('');

  const save = (e) => {
    e?.preventDefault();
    if (readOnly) return;
    const missing = missingRequired(fields, value);
    if (missing.length) {
      setError(`Please fill in: ${missing.join(', ')}`);
      return;
    }
    // trim text so "  Jane " and "Jane" are the same
    const cleaned = Object.fromEntries(Object.entries(value).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]));
    onSave(cleaned);
    onClose();
  };

  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        readOnly ? (
          <button className="btn btn-coral" type="button" onClick={onClose}>Close</button>
        ) : (
          <>
            {onDelete && (
              <button className="btn btn-danger-ghost push-left" type="button" onClick={onDelete}>Delete</button>
            )}
            <button className="btn btn-ghost" type="button" onClick={onClose}>Cancel</button>
            <button className="btn btn-coral" type="submit" form="record-form">Save</button>
          </>
        )
      }
    >
      <form id="record-form" onSubmit={save} noValidate={false}>
        <fieldset className="bare" disabled={readOnly}>
          <FormFields fields={fields} value={value} onChange={setValue} />
        </fieldset>
        {readOnly && <p className="muted small">You can view this but not change it.</p>}
        {error && <p className="error" role="alert">{error}</p>}
      </form>
    </Modal>
  );
}
