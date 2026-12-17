import { useState } from 'react';
import { useStore } from '../store.jsx';
import PageHeader from '../components/PageHeader.jsx';
import { describeAccess } from './Team.jsx';

export default function Account() {
  const { user, isAdmin, changePassword, notify, logout, data } = useStore();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.newPassword !== form.confirm) return setError('The two new passwords do not match.');
    setBusy(true);
    try {
      await changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword });
      setForm({ currentPassword: '', newPassword: '', confirm: '' });
      notify('Password changed. Other devices have been signed out.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader eyebrow={isAdmin ? 'Admin' : 'Staff'} title="My account" subtitle={`Signed in as ${user.username}`} />
      <section className="grid-2">
        <div className="card">
          <div className="label">What you can see</div>
          <ul className="plain-list">
            {describeAccess(user, data.settings.staff).map((line) => <li key={line}>{line}</li>)}
          </ul>
          <button className="btn btn-outline" onClick={logout}>Sign out</button>
        </div>
        <form className="card" onSubmit={submit}>
          <div className="label">Change password</div>
          <div className="form-grid one">
            <div className="field">
              <label className="label" htmlFor="pw-current">Current password</label>
              <input id="pw-current" type="password" autoComplete="current-password" required value={form.currentPassword} onChange={set('currentPassword')} />
            </div>
            <div className="field">
              <label className="label" htmlFor="pw-new">New password (8+ characters)</label>
              <input id="pw-new" type="password" autoComplete="new-password" required minLength={8} value={form.newPassword} onChange={set('newPassword')} />
            </div>
            <div className="field">
              <label className="label" htmlFor="pw-confirm">New password again</label>
              <input id="pw-confirm" type="password" autoComplete="new-password" required minLength={8} value={form.confirm} onChange={set('confirm')} />
            </div>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn btn-coral" type="submit" disabled={busy} style={{ marginTop: 16 }}>
            {busy ? 'Saving…' : 'Change password'}
          </button>
        </form>
      </section>
    </>
  );
}
