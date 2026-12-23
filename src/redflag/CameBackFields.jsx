import { NoteBox } from './ClientDrawer.jsx';
import { isDay } from './logic.js';
import { localDate } from '../utils.js';

// When a reminder for someone who came back is due.
export function remindState(f, today = localDate()) {
  if (!f?.cameBack || !f.cameBackRemind) return null;
  const days = Math.round((new Date(`${f.cameBackRemind}T12:00:00`) - new Date(`${today}T12:00:00`)) / 86400000);
  if (days < 0) return { tone: 'bad', due: true, text: `Check in · ${-days} ${days === -1 ? 'day' : 'days'} overdue` };
  if (days === 0) return { tone: 'warn', due: true, text: 'Check in today' };
  return { tone: '', due: false, text: `Check in ${days === 1 ? 'tomorrow' : `in ${days} days`}` };
}

export const RemindTag = ({ f }) => {
  const r = remindState(f);
  return r ? <span className={`reminder-tag ${r.tone}`}>⏰ {r.text}</span> : null;
};

// Date they came back, a reminder date and notes. Every change saves straight away.
export default function CameBackFields({ c, disabled, onSave }) {
  const f = c.follow;
  const setDate = (field) => (e) => {
    const v = e.target.value;
    if (v === '' ? field === 'cameBackRemind' : isDay(v)) onSave(c, { [field]: v });
  };
  return (
    <div className="rf-cb-fields">
      <div className="rf-cb-dates">
        <label className="field">
          <span className="label">Came back on</span>
          <input type="date" value={f.cameBack || ''} disabled={disabled} onChange={setDate('cameBack')} aria-label={`Came back on, ${c.name || ''}`} />
        </label>
        <label className="field">
          <span className="label">Reminder</span>
          <input type="date" value={f.cameBackRemind || ''} disabled={disabled} onChange={setDate('cameBackRemind')} aria-label="Reminder date" />
        </label>
        <div className="rf-cb-remind">
          <RemindTag f={f} />
          {!disabled && f.cameBackRemind && (
            <button type="button" className="link-btn small" onClick={() => onSave(c, { cameBackRemind: '' })}>Clear reminder</button>
          )}
        </div>
      </div>
      <NoteBox
        key={`cb|${c.key}`}
        value={f.cameBackNote}
        disabled={disabled}
        label="Came back notes"
        placeholder="Notes, e.g. booked 3 classes, back after injury, check how they’re going…"
        onSave={(cameBackNote) => onSave(c, { cameBackNote })}
      />
    </div>
  );
}
