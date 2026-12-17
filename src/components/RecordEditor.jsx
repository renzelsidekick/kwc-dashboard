import { useState } from 'react';
import Modal from './Modal.jsx';
import { FormFields, missingRequired } from './Form.jsx';

// Add / edit dialog for any record, driven by field definitions.
export default function RecordEditor({ title, fields, initial, onSave, onClose, onDelete }) {
  const [value, setValue] = useState(initial);
  const [error, setError] = useState('');

  const save = (e) => {
    e?.preventDefault();
    const missing = missingRequired(fields, value);
    if (missing.length) {
      setError(`Please fill in: ${missing.join(', ')}`);
      return;
    }
    onSave(value);
    onClose();
  };

  return (
    <Modal
      title={title}
      onClose={onClose}
      footer={
        <>
          {onDelete && (
            <button className="btn btn-danger-ghost push-left" type="button" onClick={onDelete}>Delete</button>
          )}
          <button className="btn btn-ghost" type="button" onClick={onClose}>Cancel</button>
          <button className="btn btn-coral" type="submit" form="record-form">Save</button>
        </>
      }
    >
      <form id="record-form" onSubmit={save}>
        <FormFields fields={fields} value={value} onChange={setValue} />
        {error && <p className="error">{error}</p>}
      </form>
    </Modal>
  );
}
