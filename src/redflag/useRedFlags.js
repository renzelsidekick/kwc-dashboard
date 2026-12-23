import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { call, useStore } from '../store.jsx';
import { addDays, contacted, diffDays, statusOf } from './logic.js';

const REFRESH_MS = 60000;

// Loads the red flag report from the Google Sheet and keeps it fresh.
export function useRedFlags() {
  const { handleError, notify } = useStore();
  const [state, setState] = useState({ status: 'loading', week: '', weeks: [], clients: [], follow: {} });
  const pending = useRef(0);
  const wantedWeek = useRef('');

  const load = useCallback(async (week = wantedWeek.current) => {
    wantedWeek.current = week;
    const d = await call('rfData', { week });
    // ignore an answer for a week that is no longer picked
    if (week !== wantedWeek.current) return;
    setState({ status: 'ready', week: d.week, weeks: d.weeks || [], clients: d.clients || [], follow: d.follow || {}, canEmail: !!d.canEmail });
  }, []);

  // An older Google script quietly drops fields it doesn't know (like "staff"),
  // so the change would vanish. Say so plainly instead.
  const checkSaved = (patch, saved) => {
    const lost = Object.keys(patch).filter((k) => !(k in (saved || {})));
    if (lost.length) {
      const err = new Error('That didn’t save: the dashboard’s Google script is an older version. Paste the newest Code.gs into “KWC Dashboard Data” and deploy a New version.');
      err.status = 409;
      throw err;
    }
  };

  const fail = useCallback(
    async (err) => {
      if (err.status === 401) return handleError(err);
      notify(err.message, 'error');
      try {
        await load();
      } catch {
        /* keep what we have */
      }
      return undefined;
    },
    [handleError, load, notify]
  );

  useEffect(() => {
    load('').catch((err) => {
      setState((s) => ({ ...s, status: 'error', error: err.message }));
      if (err.status === 401) handleError(err);
    });
  }, [load, handleError]);

  // see other people's changes
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== 'visible' || pending.current > 0) return;
      load().catch((err) => err.status === 401 && handleError(err));
    };
    const timer = setInterval(refresh, REFRESH_MS);
    window.addEventListener('focus', refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, [load, handleError]);

  const track = useCallback(
    async (fn) => {
      pending.current += 1;
      try {
        return await fn();
      } catch (err) {
        await fail(err);
        return undefined;
      } finally {
        pending.current -= 1;
      }
    },
    [fail]
  );

  const actions = useMemo(
    () => ({
      pickWeek(week) {
        setState((s) => ({ ...s, week, clients: [], status: 'switching' }));
        return load(week).catch(fail);
      },
      reload: () => track(() => load()),
      saveFollow(week, key, patch) {
        setState((s) => {
          const wk = s.follow[week] || {};
          return { ...s, follow: { ...s.follow, [week]: { ...wk, [key]: { ...wk[key], ...patch } } } };
        });
        return track(async () => {
          const r = await call('rfSaveFollow', { week, key, patch });
          checkSaved(patch, r.follow);
          setState((s) => (s.week === week ? { ...s, follow: { ...s.follow, [week]: { ...(s.follow[week] || {}), [key]: r.follow } } } : s));
          return r.follow;
        });
      },
      saveFollowMany(week, keys, patch) {
        setState((s) => {
          const wk = { ...(s.follow[week] || {}) };
          keys.forEach((key) => (wk[key] = { ...wk[key], ...patch }));
          return { ...s, follow: { ...s.follow, [week]: wk } };
        });
        return track(async () => {
          const r = await call('rfSaveFollowMany', { week, keys, patch }).catch((err) => {
            if (err.status === 404 && /unknown action/i.test(err.message)) checkSaved(patch, {});
            throw err;
          });
          checkSaved(patch, Object.values(r.follow || {})[0]);
          setState((s) => (s.week === week ? { ...s, follow: { ...s.follow, [week]: { ...(s.follow[week] || {}), ...r.follow } } } : s));
          return r.follow;
        });
      },
      // Sends one email through the Google script, which also marks it as sent.
      // Resolves to { ok, message }.
      async sendEmail(week, key, { subject, body, seen }) {
        pending.current += 1;
        try {
          const r = await call('rfSendEmail', { week, key, subject, body, seen });
          if (!r.follow) return { ok: false, message: 'The email was sent, but marking it didn’t save. Tick Email yourself, and don’t send it again.' };
          setState((s) => ({ ...s, follow: { ...s.follow, [week]: { ...(s.follow[week] || {}), [key]: r.follow } } }));
          return { ok: true };
        } catch (err) {
          if (err.status === 401) await handleError(err);
          else await load().catch(() => {});
          // no clear answer from Google: the email may or may not have gone
          const unsure = !err.status || err.status === 500;
          return { ok: false, message: unsure ? 'No clear answer from Google, so the email may have been sent. Check the Sent folder before trying again.' : err.message };
        } finally {
          pending.current -= 1;
        }
      },
      async importWeek(payload) {
        pending.current += 1;
        try {
          const r = await call('rfImportWeek', payload);
          await load(payload.week);
          return r;
        } finally {
          pending.current -= 1;
        }
      },
      deleteWeek(week) {
        return track(async () => {
          await call('rfDeleteWeek', { week });
          await load(wantedWeek.current === week ? '' : wantedWeek.current);
        });
      },
      // for the KWC Hub transfer: no reload between weeks
      importQuietly: (payload) => call('rfImportWeek', payload),
      loadWeek: (week) => load(week),
    }),
    [fail, handleError, load, track]
  );

  return { ...state, ...actions };
}

// Is this client marked as staff? The latest week up to this one that says so decides,
// so someone moved to staff stays off later weeks' lists too.
export function isStaff(weeks, follow, week, key) {
  for (const w of weeks) {
    if (w.start > week) continue;
    const v = (follow[w.start] || {})[key]?.staff;
    if (v === 'yes') return true;
    if (v === 'no') return false;
  }
  return false;
}

// Adds status, days away, streak and "new to the list" to each client of the chosen week.
export function enrichWeek({ week, weeks, clients, follow }) {
  const info = weeks.find((w) => w.start === week);
  if (!info) return null;
  const keysOf = new Map(weeks.map((w) => [w.start, new Set(w.index.map(([k]) => k))]));
  const fw = follow[week] || {};
  const all = clients.map((c) => {
    let streak = 1;
    for (let k = 1; k < 52; k++) {
      const prev = keysOf.get(addDays(week, -7 * k));
      if (!prev || !prev.has(c.key)) break;
      streak++;
    }
    // marked "came back" by staff counts as back, whatever the Excel says
    const status = fw[c.key]?.cameBack ? 'back' : statusOf(c, info.end);
    return {
      ...c,
      status,
      days: c.lastVisit ? diffDays(c.lastVisit, info.end) : null,
      streak,
      isNew: keysOf.has(addDays(week, -7)) && streak === 1,
      follow: fw[c.key] || {},
      staff: isStaff(weeks, follow, week, c.key),
    };
  });
  return {
    info,
    all,
    live: all.filter((c) => !c.follow.removed && !c.follow.cameBack && !c.staff),
    removed: all.filter((c) => c.follow.removed && !c.staff),
    cameBack: all.filter((c) => c.follow.cameBack && !c.follow.removed && !c.staff),
    staff: all.filter((c) => c.staff),
    prev: weeks.find((w) => w.start === addDays(week, -7)) || null,
  };
}

// Counts for one week from the short index (used by History).
export function weekCounts(w, follow, weeks = []) {
  const fw = follow[w.start] || {};
  const out = { total: 0, away: 0, back: 0, none: 0, contacted: 0 };
  w.index.forEach(([key, lastVisit]) => {
    const f = fw[key] || {};
    if (f.removed || isStaff(weeks, follow, w.start, key)) return;
    out.total++;
    out[f.cameBack ? 'back' : statusOf({ lastVisit }, w.end)]++;
    if (contacted(f)) out.contacted++;
  });
  return out;
}

// The most recent earlier week this client was contacted.
export function lastContact(weeks, follow, week, key) {
  for (const w of weeks) {
    if (w.start >= week) continue;
    const f = (follow[w.start] || {})[key];
    if (contacted(f)) return { week: w.start, follow: f };
  }
  return null;
}
