// Today's date as YYYY-MM-DD in the user's own time zone
// (toISOString would give the UTC date, which is yesterday in Australia before 11am).
export function localDate(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function parseDate(iso) {
  if (typeof iso !== 'string') return null;
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d);
}

// Whole days between a YYYY-MM-DD date and today (negative = in the future).
export function daysSince(iso) {
  const then = parseDate(iso);
  if (!then) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((today - then) / 86400000);
}

export function formatDate(iso) {
  const d = parseDate(iso);
  return d ? d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
}

// Money that never crashes on a half-typed or unknown currency code.
export function formatMoney(amount, currency) {
  try {
    return new Intl.NumberFormat('en-AU', { style: 'currency', currency: currency || 'AUD', maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `$${Math.round(amount).toLocaleString('en-AU')}`;
  }
}

export const isHexColour = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
