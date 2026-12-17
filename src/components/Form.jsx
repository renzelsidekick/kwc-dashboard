// Generic form built from a list of field definitions.
// field: { key, label, type: 'text'|'email'|'tel'|'date'|'number'|'textarea'|'select'|'checkbox'|'color', options?, required?, full? }
export function FormFields({ fields, value, onChange }) {
  const set = (key, v) => onChange({ ...value, [key]: v });
  return (
    <div className="form-grid">
      {fields.map((f) => {
        const id = `f-${f.key}`;
        const v = value[f.key] ?? '';
        let input;
        if (f.type === 'textarea') {
          input = <textarea id={id} rows={f.rows || 3} value={v} onChange={(e) => set(f.key, e.target.value)} />;
        } else if (f.type === 'select') {
          input = (
            <select id={id} value={v} required={f.required} onChange={(e) => set(f.key, e.target.value)}>
              <option value="">— Select —</option>
              {f.options.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          );
        } else if (f.type === 'checkbox') {
          input = (
            <label className="check">
              <input id={id} type="checkbox" checked={!!value[f.key]} onChange={(e) => set(f.key, e.target.checked)} />
              <span>{f.checkLabel || 'Yes'}</span>
            </label>
          );
        } else {
          input = (
            <input
              id={id}
              type={f.type || 'text'}
              value={v}
              required={f.required}
              step={f.type === 'number' ? 'any' : undefined}
              onChange={(e) => set(f.key, f.type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value)}
            />
          );
        }
        return (
          <div className={`field ${f.full ? 'full' : ''}`} key={f.key}>
            <label className="label" htmlFor={id}>{f.label}{f.required && ' *'}</label>
            {input}
            {f.help && <span className="muted small">{f.help}</span>}
          </div>
        );
      })}
    </div>
  );
}

export const missingRequired = (fields, value) =>
  fields.filter((f) => f.required && (value[f.key] === '' || value[f.key] == null)).map((f) => f.label);
