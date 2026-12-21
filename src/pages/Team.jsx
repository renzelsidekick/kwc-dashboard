import { useCallback, useEffect, useState } from 'react';
import { call, nameOf, useStore } from '../store.jsx';
import PageHeader from '../components/PageHeader.jsx';
import Modal, { ConfirmDialog } from '../components/Modal.jsx';
import { copyText } from '../redflag/copy.js';

const AREA_LEVELS = [
  { value: 'edit', label: 'View and edit' },
  { value: 'view', label: 'View only' },
  { value: 'none', label: 'Hidden' },
];

const DEFAULT_PERMS = { overview: 'view', pipeline: 'edit', members: 'view', redflags: 'none', leadScope: 'all', contactDetails: true };

const RF_LEVELS = [
  { value: 'edit', label: 'Upload reports and follow up' },
  { value: 'followup', label: 'Follow up only' },
  { value: 'view', label: 'View only' },
  { value: 'none', label: 'Hidden' },
];

// Plain-English summary of what someone can see.
export function describeAccess(u, staff = []) {
  if (u.role === 'admin') return ['Everything, including Team and Settings'];
  const p = u.permissions;
  const level = (v) => AREA_LEVELS.find((x) => x.value === v)?.label ?? v;
  const lines = [
    `Overview: ${p.overview === 'view' ? 'Visible' : 'Hidden'}`,
    `Pipeline: ${level(p.pipeline)}`,
    `Members: ${level(p.members)}`,
    `Red flags: ${RF_LEVELS.find((x) => x.value === (p.redflags || 'none'))?.label}`,
  ];
  if (p.pipeline !== 'none') {
    lines.push(
      p.leadScope === 'own'
        ? `Leads: only their own (${nameOf(staff, u.staffId, 'no staff name linked, so none')})`
        : 'Leads: all leads'
    );
  }
  lines.push(`Emails and phone numbers: ${p.contactDetails ? 'Visible' : 'Hidden'}`);
  return lines;
}

const randomPassword = () => {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return [...bytes].map((b) => chars[b % chars.length]).join('');
};

function PersonEditor({ person, staff, onClose, onSaved, onDelete, isSelf }) {
  const isNew = !person.id;
  const [form, setForm] = useState({
    name: person.name || '',
    username: person.username || '',
    role: person.role || 'staff',
    staffId: person.staffId || '',
    active: person.active !== false,
    permissions: { ...DEFAULT_PERMS, ...(person.role === 'admin' ? {} : person.permissions) },
    approving: !!person.approving,
    password: isNew ? randomPassword() : '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setPerm = (k, v) => setForm((f) => ({ ...f, permissions: { ...f.permissions, [k]: v } }));
  const p = form.permissions;

  const save = async (e) => {
    e.preventDefault();
    setError('');
    if (form.role === 'staff' && p.leadScope === 'own' && !form.staffId) {
      return setError('To limit someone to their own leads, link them to a staff name.');
    }
    setBusy(true);
    try {
      const body = { ...form };
      delete body.approving;
      if (!body.password) delete body.password;
      const r = isNew ? await call('createUser', body) : await call('updateUser', { ...body, id: person.id });
      onSaved(r.user, form.password);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Modal
      title={isNew ? 'Add a person' : form.approving ? `Approve ${person.name || person.username}` : `Edit ${person.name || person.username}`}
      onClose={onClose}
      footer={
        <>
          {!isNew && !isSelf && (
            <button className="btn btn-danger-ghost push-left" type="button" onClick={onDelete}>Delete</button>
          )}
          <button className="btn btn-ghost" type="button" onClick={onClose}>Cancel</button>
          <button className="btn btn-coral" type="submit" form="person-form" disabled={busy}>{busy ? 'Saving…' : form.approving ? 'Approve' : 'Save'}</button>
        </>
      }
    >
      <form id="person-form" onSubmit={save}>
        <div className="form-grid">
          <div className="field">
            <label className="label" htmlFor="p-name">Name</label>
            <input id="p-name" value={form.name} onChange={(e) => set('name', e.target.value)} />
          </div>
          <div className="field">
            <label className="label" htmlFor="p-username">Username *</label>
            <input
              id="p-username"
              required
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              pattern="[A-Za-z0-9._@+\-]{3,60}"
              title="3 to 60 letters or numbers. Dots, dashes and underscores are fine. No spaces."
              value={form.username}
              onChange={(e) => set('username', e.target.value.replace(/\s/g, ''))}
            />
          </div>
          <div className="field full">
            <label className="label" htmlFor="p-password">{isNew ? 'Temporary password *' : 'Set a new password (leave blank to keep theirs)'}</label>
            <div className="input-row">
              <input
                id="p-password"
                type="text"
                autoComplete="new-password"
                required={isNew}
                minLength={8}
                value={form.password}
                onChange={(e) => set('password', e.target.value)}
              />
              <button className="btn btn-small btn-outline" type="button" onClick={() => set('password', randomPassword())}>New</button>
            </div>
            <span className="muted small">Give this to them yourself. They can change it under My account.</span>
          </div>
          <div className="field">
            <label className="label" htmlFor="p-role">Role</label>
            <select id="p-role" value={form.role} disabled={isSelf} onChange={(e) => set('role', e.target.value)}>
              <option value="staff">Staff (limited)</option>
              <option value="admin">Admin (sees and edits everything)</option>
            </select>
          </div>
          <div className="field">
            <label className="label" htmlFor="p-staff">Staff name on leads</label>
            <select id="p-staff" value={form.staffId} onChange={(e) => set('staffId', e.target.value)}>
              <option value="">Not linked</option>
              {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        </div>

        {form.role === 'staff' && (
          <fieldset className="perm-box">
            <legend className="label">What they can see</legend>
            <div className="form-grid">
              <div className="field">
                <label className="label" htmlFor="p-overview">Overview</label>
                <select id="p-overview" value={p.overview} onChange={(e) => setPerm('overview', e.target.value)}>
                  <option value="view">Visible</option>
                  <option value="none">Hidden</option>
                </select>
              </div>
              <div className="field">
                <label className="label" htmlFor="p-pipeline">Pipeline</label>
                <select id="p-pipeline" value={p.pipeline} onChange={(e) => setPerm('pipeline', e.target.value)}>
                  {AREA_LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="label" htmlFor="p-members">Members</label>
                <select id="p-members" value={p.members} onChange={(e) => setPerm('members', e.target.value)}>
                  {AREA_LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="label" htmlFor="p-redflags">Red flag report</label>
                <select id="p-redflags" value={p.redflags || 'none'} onChange={(e) => setPerm('redflags', e.target.value)}>
                  {RF_LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="label" htmlFor="p-scope">Which leads</label>
                <select id="p-scope" value={p.leadScope} disabled={p.pipeline === 'none'} onChange={(e) => setPerm('leadScope', e.target.value)}>
                  <option value="all">All leads</option>
                  <option value="own">Only leads they own</option>
                </select>
              </div>
              <div className="field full">
                <label className="check">
                  <input type="checkbox" checked={p.contactDetails} onChange={(e) => setPerm('contactDetails', e.target.checked)} />
                  <span>Can see email addresses and phone numbers</span>
                </label>
              </div>
            </div>
            <p className="muted small">The Overview only counts what they're allowed to see. Team and Settings are for admins only.</p>
          </fieldset>
        )}

        {!isSelf && (
          <label className="check">
            <input type="checkbox" checked={form.active} onChange={(e) => set('active', e.target.checked)} />
            <span>Account is on (untick to stop them signing in without deleting them)</span>
          </label>
        )}
        {error && <p className="error" role="alert">{error}</p>}
      </form>
    </Modal>
  );
}

export default function Team() {
  const { user: me, data, notify } = useStore();
  const [users, setUsers] = useState(null);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [shared, setShared] = useState(null); // { username, password } to pass on
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async () => {
    try {
      setUsers((await call('listUsers')).users);
      setLoadError('');
    } catch (err) {
      setLoadError(err.message);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async () => {
    try {
      await call('deleteUser', { id: deleting.id });
      notify(`${deleting.name || deleting.username} was removed.`);
    } catch (err) {
      notify(err.message, 'error');
    }
    setDeleting(null);
    load();
  };

  const siteUrl = window.location.origin + window.location.pathname;

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="Team"
        subtitle="Who can sign in, and what each person can see."
        actions={
          <>
            <button
              className="btn btn-light"
              onClick={() =>
                copyText(`${siteUrl}#/register`).then(
                  () => notify('Sign-up link copied. Send it to them, then approve their request here.'),
                  () => notify(`Sign-up link: ${siteUrl}#/register`)
                )
              }
            >
              Copy sign-up link
            </button>
            <button className="btn btn-coral" onClick={() => setEditing({})}>+ Add person</button>
          </>
        }
      />

      {users && users.some((u) => u.pending) && (
        <section className="card due-card">
          <div className="card-head">
            <div>
              <div className="label">Waiting for approval</div>
              <p className="muted small">These people asked for an account. Approve to choose what they can see, or decline to remove the request.</p>
            </div>
          </div>
          <ul className="rf-list">
            {users.filter((u) => u.pending).map((u) => (
              <li key={u.id}>
                <div className="grow">
                  <div className="strong">{u.name || u.username}</div>
                  <div className="muted small">{u.username}{u.createdAt ? ` · asked ${new Date(u.createdAt).toLocaleDateString('en-AU')}` : ''}</div>
                </div>
                <button className="btn btn-small btn-coral" onClick={() => setEditing({ ...u, active: true, permissions: { ...DEFAULT_PERMS, redflags: 'none' }, approving: true })}>Approve</button>
                <button className="btn btn-small btn-danger-ghost" onClick={() => setDeleting(u)}>Decline</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card">
        {loadError && <p className="error">{loadError}</p>}
        {!users && !loadError && <p className="muted">Loading…</p>}
        {users && (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Person</th><th>Role</th><th>Access</th><th>Status</th><th aria-label="Actions" /></tr>
              </thead>
              <tbody>
                {users.filter((u) => !u.pending).map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div className="strong">{u.name || '—'}{u.id === me.id && <span className="muted small"> (you)</span>}</div>
                      <div className="muted small">{u.username}</div>
                    </td>
                    <td><span className={`pill-tag ${u.role === 'admin' ? 'good' : ''}`}>{u.role === 'admin' ? 'Admin' : 'Staff'}</span></td>
                    <td className="small">{describeAccess(u, data.settings.staff).map((l) => <div key={l}>{l}</div>)}</td>
                    <td>{u.active ? 'On' : <span className="pill-tag warn">Off</span>}</td>
                    <td className="row-actions">
                      <button className="btn btn-small btn-outline" onClick={() => setEditing(u)}>Edit</button>
                      {u.id !== me.id && (
                        <button className="btn btn-small btn-danger-ghost" onClick={() => setDeleting(u)}>Delete</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {editing && (
        <PersonEditor
          person={editing}
          staff={data.settings.staff}
          isSelf={editing.id === me.id}
          onClose={() => setEditing(null)}
          onDelete={() => { setDeleting(editing); setEditing(null); }}
          onSaved={(u, password) => {
            setEditing(null);
            load();
            if (password) setShared({ username: u.username, password });
            else notify('Saved.');
          }}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Remove this person?"
          message={`${deleting.name || deleting.username} won't be able to sign in any more. Their leads and members stay.`}
          confirmLabel="Remove"
          onConfirm={remove}
          onCancel={() => setDeleting(null)}
        />
      )}
      {shared && (
        <Modal
          title="Send them these details"
          onClose={() => setShared(null)}
          footer={<button className="btn btn-coral" onClick={() => setShared(null)}>Done</button>}
        >
          <p>Pass these on yourself, for example by text. The password isn't shown again.</p>
          <div className="share-box">
            <div><span className="label">Website</span><div>{siteUrl}</div></div>
            <div><span className="label">Username</span><div>{shared.username}</div></div>
            <div><span className="label">Password</span><div><code>{shared.password}</code></div></div>
          </div>
          <button
            className="btn btn-small btn-outline"
            onClick={() =>
              navigator.clipboard
                ?.writeText(`${siteUrl}\nUsername: ${shared.username}\nPassword: ${shared.password}`)
                .then(() => notify('Copied.'), () => notify('Could not copy. Select the text instead.', 'error'))
            }
          >
            Copy
          </button>
        </Modal>
      )}
    </>
  );
}
