import { useState } from 'react';
import { useStore } from '../store.jsx';

// Shown only when config.js has no Apps Script URL and this browser hasn't been given one.
export default function Connect() {
  const { connect } = useStore();
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    const value = url.trim();
    if (!/^https:\/\/script\.google\.com\/.+\/exec$/.test(value)) {
      setError('Paste the Apps Script web app URL. It starts with https://script.google.com/ and ends with /exec.');
      return;
    }
    setError('');
    connect(value);
  };

  return (
    <div className="center-screen auth-bg">
      <form className="card auth-card" onSubmit={submit}>
        <div className="auth-logo">KWC</div>
        <h1 className="title-italic">Connect the dashboard</h1>
        <p className="muted">
          Paste the web app URL from Apps Script (Deploy → Manage deployments). To skip this step for everyone, put the URL in
          <code> config.js</code> on GitHub.
        </p>
        <div className="field">
          <label className="label" htmlFor="api-url">Apps Script web app URL</label>
          <input id="api-url" type="url" required placeholder="https://script.google.com/macros/s/…/exec" value={url} onChange={(e) => setUrl(e.target.value)} />
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn-coral btn-block" type="submit">Connect</button>
      </form>
    </div>
  );
}
