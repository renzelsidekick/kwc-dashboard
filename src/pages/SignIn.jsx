import { useState } from 'react';
import { call, useStore } from '../store.jsx';

const wantsRegister = () => /^#\/?register/.test(window.location.hash);

// Sign-in screen, the "ask for an account" screen, or the one-time "create the admin account" screen.
export default function SignIn({ mode }) {
  const { login, setup, adminSet } = useStore();
  const [register, setRegister] = useState(() => mode !== 'setup' && wantsRegister());
  const [sent, setSent] = useState(false);
  const isSetup = mode === 'setup';
  const isNew = isSetup || register;
  const switchTo = (reg) => {
    setRegister(reg);
    setError('');
    setSent(false);
    window.history.replaceState(null, '', reg ? '#/register' : '#/');
  };
  const [form, setForm] = useState({ name: '', username: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (isNew && form.password !== form.confirm) return setError('The two passwords do not match.');
    setBusy(true);
    try {
      if (register) {
        await call('register', { name: form.name, username: form.username, password: form.password });
        setSent(true);
        setBusy(false);
        setForm({ name: '', username: '', password: '', confirm: '' });
        return;
      }
      if (isSetup) await setup({ name: form.name, username: form.username, password: form.password });
      else await login({ username: form.username, password: form.password });
    } catch (err) {
      // An older Google script doesn't know about sign-up requests yet.
      setError(register && /unknown action/i.test(err.message)
        ? 'Sign-up isn’t switched on yet. Ask your admin to update the dashboard’s Google script, then try again.'
        : err.message);
      setBusy(false);
    }
  };

  return (
    <div className="center-screen auth-bg">
      <form className="card auth-card" onSubmit={submit}>
        <div className="auth-logo">KWC</div>
        <h1 className="title-italic">{isSetup ? 'Create the admin account' : register ? 'Ask for an account' : 'Sign in'}</h1>
        <p className="muted">
          {isSetup
            ? 'This runs once. Use the admin username you set in Apps Script. You can add your team after this.'
            : register
              ? 'Choose your own username and password. Your admin approves your account and chooses what you can see.'
              : 'Use your username and password.'}
        </p>
        {sent && (
          <p className="notice" role="status">
            Thanks! Your request has been sent. You can sign in once your admin approves it.
          </p>
        )}
        {isSetup && !adminSet && (
          <p className="error">The ADMIN_USERNAME script property isn't set in Apps Script yet. Add it, then reload this page.</p>
        )}
        {isNew && (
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
            autoComplete={isNew ? 'new-password' : 'current-password'}
            required
            minLength={isNew ? 8 : undefined}
            value={form.password}
            onChange={set('password')}
          />
        </div>
        {isNew && (
          <div className="field">
            <label className="label" htmlFor="auth-confirm">Type the password again</label>
            <input id="auth-confirm" type="password" autoComplete="new-password" required minLength={8} value={form.confirm} onChange={set('confirm')} />
          </div>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn-coral btn-block" type="submit" disabled={busy}>
          {busy ? 'Please wait…' : isSetup ? 'Create admin account' : register ? 'Send request' : 'Sign in'}
        </button>
        {!isSetup && !register && (
          <>
            <p className="muted small center">Forgot your password? Ask your admin to set a new one.</p>
            <p className="small center">New here? <button type="button" className="link-btn strong" onClick={() => switchTo(true)}>Ask for an account</button></p>
          </>
        )}
        {register && (
          <p className="small center">Already have an account? <button type="button" className="link-btn strong" onClick={() => switchTo(false)}>Sign in</button></p>
        )}
      </form>
    </div>
  );
}
