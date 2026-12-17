import { useState } from 'react';
import { useStore, nameOf } from '../store.jsx';
import PageHeader from '../components/PageHeader.jsx';
import RecordEditor from '../components/RecordEditor.jsx';
import { ConfirmDialog } from '../components/Modal.jsx';
import { blankLead, blankMember, formatDate, leadFields, memberFields } from '../fields.js';
import { formatMoney } from '../utils.js';

export default function Overview() {
  const { data, perms, saveRecord, deleteRecord } = useStore();
  const { settings: s, members, leads } = data;
  const [editing, setEditing] = useState(null); // { kind: 'lead'|'member', record }
  const [deleting, setDeleting] = useState(null);

  const seesMembers = perms.members !== 'none';
  const seesLeads = perms.pipeline !== 'none';
  const hideContacts = !perms.contactDetails;

  const activeStatusIds = new Set(s.memberStatuses.filter((x) => x.countsAsActive).map((x) => x.id));
  const active = members.filter((m) => activeStatusIds.has(m.statusId));
  const stageType = Object.fromEntries(s.stages.map((x) => [x.id, x.type]));
  const openLeads = leads.filter((l) => stageType[l.stageId] === 'open');
  const won = leads.filter((l) => stageType[l.stageId] === 'won').length;
  const lost = leads.filter((l) => stageType[l.stageId] === 'lost').length;
  const conversion = won + lost ? Math.round((won / (won + lost)) * 100) : null;
  const priceOf = Object.fromEntries(s.membershipTypes.map((x) => [x.id, Number(x.price) || 0]));
  const revenue = active.reduce((sum, m) => sum + (priceOf[m.membershipTypeId] || 0), 0);

  const kpis = [
    seesMembers && { label: 'Registered', value: members.length, note: 'members on file' },
    seesMembers && {
      label: 'Active members',
      value: active.length,
      note: members.length ? `${Math.round((active.length / members.length) * 100)}% of registered` : 'none yet',
      bar: members.length ? active.length / members.length : 0,
    },
    seesLeads && { label: 'Open leads', value: openLeads.length, note: `${leads.length} leads in total` },
    seesLeads && {
      label: 'Conversion',
      value: conversion == null ? '—' : `${conversion}%`,
      note: `${won} won · ${lost} lost`,
      bar: conversion == null ? 0 : conversion / 100,
    },
    seesMembers && { label: 'Membership value', value: formatMoney(revenue, s.currency), note: 'per month, active members × price' },
  ].filter(Boolean);

  const maxStage = Math.max(1, ...s.stages.map((st) => leads.filter((l) => l.stageId === st.id).length));
  const recent = [...leads].sort((a, b) => (b.createdDate || '').localeCompare(a.createdDate || '')).slice(0, 6);
  const mix = s.membershipTypes.map((t) => ({ ...t, count: active.filter((m) => m.membershipTypeId === t.id).length }));
  const maxMix = Math.max(1, ...mix.map((x) => x.count));
  const canEditKind = (kind) => (kind === 'lead' ? perms.pipeline : perms.members) === 'edit';

  return (
    <>
      <PageHeader
        eyebrow={s.studioName}
        title="Overview"
        subtitle={seesMembers && seesLeads ? 'Members and sales pipeline at a glance.' : 'Your numbers at a glance.'}
        actions={
          (perms.members === 'edit' || perms.pipeline === 'edit') && (
            <>
              {perms.members === 'edit' && (
                <button className="btn btn-light" onClick={() => setEditing({ kind: 'member', record: blankMember(s) })}>+ Member</button>
              )}
              {perms.pipeline === 'edit' && (
                <button className="btn btn-coral" onClick={() => setEditing({ kind: 'lead', record: blankLead(s) })}>+ New lead</button>
              )}
            </>
          )
        }
      />

      {kpis.length === 0 && (
        <div className="card"><p className="muted">There's nothing for you to see here yet. Ask your admin for access.</p></div>
      )}

      {kpis.length > 0 && (
        <section className="kpi-grid">
          {kpis.map((k) => (
            <div className="card kpi" key={k.label}>
              <div className="label">{k.label}</div>
              <div className="kpi-value">{k.value}</div>
              {k.bar !== undefined && (
                <div className="progress" role="progressbar" aria-valuenow={Math.round(k.bar * 100)} aria-valuemin={0} aria-valuemax={100}>
                  <span style={{ width: `${Math.round(k.bar * 100)}%` }} />
                </div>
              )}
              <div className="muted small">{k.note}</div>
            </div>
          ))}
        </section>
      )}

      {(seesLeads || seesMembers) && (
        <section className={seesLeads && seesMembers ? 'grid-2' : ''}>
          {seesLeads && (
            <div className="card">
              <div className="card-head">
                <div className="label">Pipeline by stage</div>
                <a className="link" href="#/pipeline">Open pipeline →</a>
              </div>
              {s.stages.length === 0 && <p className="muted">No stages yet.</p>}
              <div className="bars">
                {s.stages.map((st) => {
                  const n = leads.filter((l) => l.stageId === st.id).length;
                  return (
                    <div className="bar-row" key={st.id}>
                      <span className="bar-label" title={st.name}>{st.name}</span>
                      <span className="bar-track">
                        <span className={`bar-fill type-${st.type}`} style={{ width: `${(n / maxStage) * 100}%` }} />
                      </span>
                      <span className="bar-num">{n}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {seesMembers && (
            <div className="card">
              <div className="card-head">
                <div className="label">Active members by membership</div>
                <a className="link" href="#/members">All members →</a>
              </div>
              {mix.length === 0 && <p className="muted">No membership types yet.</p>}
              <div className="bars">
                {mix.map((t) => (
                  <div className="bar-row" key={t.id}>
                    <span className="bar-label" title={t.name}>{t.name}</span>
                    <span className="bar-track"><span className="bar-fill peach" style={{ width: `${(t.count / maxMix) * 100}%` }} /></span>
                    <span className="bar-num">{t.count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {seesLeads && (
        <section className="card">
          <div className="card-head">
            <div className="label">Newest leads</div>
          </div>
          {recent.length === 0 ? (
            <p className="muted">No leads yet.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Name</th><th>Stage</th><th>Source</th><th>Owner</th><th>Created</th></tr>
                </thead>
                <tbody>
                  {recent.map((l) => (
                    <tr
                      key={l.id}
                      className="clickable"
                      tabIndex={0}
                      onClick={() => setEditing({ kind: 'lead', record: l })}
                      onKeyDown={(e) => e.key === 'Enter' && setEditing({ kind: 'lead', record: l })}
                    >
                      <td className="strong">{l.name}</td>
                      <td><span className="pill-tag">{nameOf(s.stages, l.stageId, 'No stage')}</span></td>
                      <td>{nameOf(s.leadSources, l.sourceId)}</td>
                      <td>{nameOf(s.staff, l.ownerId)}</td>
                      <td>{formatDate(l.createdDate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {editing && (
        <RecordEditor
          title={
            editing.record.id
              ? canEditKind(editing.kind) ? `Edit ${editing.kind}` : editing.record.name || 'Details'
              : editing.kind === 'lead' ? 'New lead' : 'New member'
          }
          fields={editing.kind === 'lead' ? leadFields(s, { hideContacts }) : memberFields(s, { hideContacts })}
          initial={editing.record}
          readOnly={!canEditKind(editing.kind)}
          onSave={(r) => saveRecord(editing.kind === 'lead' ? 'leads' : 'members', r)}
          onClose={() => setEditing(null)}
          onDelete={editing.record.id ? () => { setDeleting(editing.record); setEditing(null); } : undefined}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete lead?"
          message={`${deleting.name} will be removed from the pipeline. This can't be undone.`}
          onConfirm={() => { deleteRecord('leads', deleting.id); setDeleting(null); }}
          onCancel={() => setDeleting(null)}
        />
      )}
    </>
  );
}
