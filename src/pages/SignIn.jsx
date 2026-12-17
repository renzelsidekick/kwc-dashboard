import { useState } from 'react';
import { useStore } from '../store.jsx';

// Sign-in screen, or the one-time "create the admin account" screen.
export default function SignIn({ mode }) {
  const { login, setup, adminSet } = useStore();
  const isSetup = mode === 'setup';
  const [form, setForm] = useState({ name: '', username: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (isSetup && form.password !== form.confirm) return setError('The two passwords do not match.');
    setBusy(true);
    try {
      if (isSetup) await setup({ name: form.name, username: form.username, password: form.password });
      else await login({ username: form.username, password: form.password });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="center-screen auth-bg">
      <form className="card auth-card" onSubmit={submit}>
        <div className="auth-logo">KWC</div>
        <h1 className="title-italic">{isSetup ? 'Create the admin account' : 'Sign in'}</h1>
        <p className="muted">
          {isSetup
            ? 'This runs once. Use the admin username you set in Apps Script. You can add your team after this.'
            : 'Use the username and password your admin gave you.'}
        </p>
        {isSetup && !adminSet && (
          <p className="error">The ADMIN_USERNAME script property isn't set in Apps Script yet. Add it, then reload this page.</p>
        )}
        {isSetup && (
          <div className="field">
            <label className="label" htmlFor="auth-name">Your name</label>
            <input id="auth-name" autoComplete="name" value={form.name} onChange={set('name')} />
          </div>
        )}
        <div className="field">
          <label className="label" htmlFor="auth-username">Username</label>
          <input
            id="auth-username"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            value={form.username}
            onChange={set('username')}
          />
        </div>
        <div className="field">
          <label className="label" htmlFor="auth-password">Password</label>
          <input
            id="auth-password"
            type="password"
            autoComplete={isSetup ? 'new-password' : 'current-password'}
            required
            minLength={isSetup ? 8 : undefined}
            value={form.password}
            onChange={set('password')}
          />
        </div>
        {isSetup && (
          <div className="field">
            <label className="label" htmlFor="auth-confirm">Type the password again</label>
            <input id="auth-confirm" type="password" autoComplete="new-password" required minLength={8} value={form.confirm} onChange={set('confirm')} />
          </div>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn-coral btn-block" type="submit" disabled={busy}>
          {busy ? 'Please wait…' : isSetup ? 'Create admin account' : 'Sign in'}
        </button>
        {!isSetup && <p className="muted small center">Forgot your password? Ask your admin to set a new one.</p>}
      </form>
    </div>
  );
}
