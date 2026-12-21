// A small round bin button that sits before a person's name in a list.
// It never opens the row it sits in.
export default function DeleteButton({ name, onClick, label = 'Delete', restore = false }) {
  return (
    <button
      type="button"
      className={`del-btn ${restore ? 'restore' : ''}`}
      title={restore ? 'Put back on the list' : label}
      aria-label={`${restore ? 'Put back' : label} ${name}`}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      onKeyDown={(e) => e.stopPropagation()}
    >
      {restore ? (
        <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" d="M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4" /></svg>
      ) : (
        <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" /></svg>
      )}
    </button>
  );
}
