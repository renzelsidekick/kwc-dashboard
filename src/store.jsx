import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { REFERENCES, emptyData, newId } from './dataShape.js';

export { newId };

// ---------- Talking to the server ----------
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(`/api/${path}`, {
      method,
      credentials: 'same-origin',
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Could not reach the server. Check your internet connection.');
  }
  let payload = {};
  try {
    payload = await res.json();
  } catch {
    /* empty or non-JSON reply */
  }
  if (!res.ok) throw new ApiError(res.status, payload.error || `Something went wrong (${res.status}).`);
  return payload;
}

const StoreContext = createContext(null);
const REFRESH_MS = 30000;

export function StoreProvider({ children }) {
  const [status, setStatus] = useState('loading'); // loading | setup | login | ready | error
  const [user, setUser] = useState(null);
  const [data, setData] = useState(emptyData);
  const [adminEmailSet, setAdminEmailSet] = useState(true);
  const [toast, setToast] = useState(null); // { text, kind }
  const pending = useRef(0);
  const settingsTimer = useRef(null);
  const latestSettings = useRef(null);
  const toastTimer = useRef(null);

  const notify = useCallback((text, kind = 'info') => {
    clearTimeout(toastTimer.current);
    setToast({ text, kind });
    toastTimer.current = setTimeout(() => setToast(null), kind === 'error' ? 6000 : 3000);
  }, []);

  const loadData = useCallback(async () => {
    const d = await api('data');
    setData({ settings: d.settings, members: d.members || [], leads: d.leads || [] });
  }, []);

  const handleError = useCallback(
    async (err) => {
      if (err.status === 401) {
        setUser(null);
        setStatus('login');
        notify('Your sign-in has expired. Please sign in again.', 'error');
        return;
      }
      notify(err.message, 'error');
      // put the screen back in step with the server
      try {
        await loadData();
      } catch {
        /* keep what we have */
      }
    },
    [loadData, notify]
  );

  const boot = useCallback(async () => {
    try {
      const s = await api('session');
      setAdminEmailSet(s.adminEmailSet);
      if (s.needsSetup) return setStatus('setup');
      if (!s.user) return setStatus('login');
      setUser(s.user);
      await loadData();
      setStatus('ready');
    } catch (err) {
      setStatus('error');
      notify(err.message, 'error');
    }
  }, [loadData, notify]);

  useEffect(() => {
    boot();
  }, [boot]);

  // See other people's changes: refresh every 30 seconds and when the tab comes back.
  useEffect(() => {
    if (status !== 'ready') return undefined;
    const refresh = () => {
      if (document.visibilityState !== 'visible' || pending.current > 0) return;
      loadData().catch((err) => err.status === 401 && handleError(err));
    };
    const timer = setInterval(refresh, REFRESH_MS);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [status, loadData, handleError]);

  // Run a server call while blocking background refreshes.
  const track = useCallback(
    async (fn) => {
      pending.current += 1;
      try {
        return await fn();
      } catch (err) {
        await handleError(err);
        return undefined;
      } finally {
        pending.current -= 1;
      }
    },
    [handleError]
  );

  // Settings save shortly after the last change, so typing doesn't send a request per key.
  const queueSettingsSave = useCallback(
    (settings) => {
      latestSettings.current = settings;
      clearTimeout(settingsTimer.current);
      if (!settingsTimer.current) pending.current += 1;
      settingsTimer.current = setTimeout(async () => {
        settingsTimer.current = null;
        try {
          await api('settings', { method: 'PUT', body: latestSettings.current });
        } catch (err) {
          await handleError(err);
        } finally {
          pending.current -= 1;
        }
      }, 600);
    },
    [handleError]
  );

  // Latest data, for changes made several times before React re-renders.
  const dataRef = useRef(data);
  dataRef.current = data;

  const changeSettings = useCallback(
    (fn) => {
      const settings = fn(dataRef.current.settings);
      if (settings === dataRef.current.settings) return;
      dataRef.current = { ...dataRef.current, settings };
      setData((d) => ({ ...d, settings }));
      queueSettingsSave(settings);
    },
    [queueSettingsSave]
  );

  const actions = useMemo(
    () => ({
      // ----- Sign in / out -----
      async setup(form) {
        const r = await api('setup', { method: 'POST', body: form });
        setUser(r.user);
        await loadData();
        setStatus('ready');
      },
      async login(form) {
        const r = await api('login', { method: 'POST', body: form });
        setUser(r.user);
        await loadData();
        setStatus('ready');
      },
      async logout() {
        try {
          await api('logout', { method: 'POST', body: {} });
        } finally {
          setUser(null);
          setData(emptyData());
          setStatus('login');
        }
      },
      async changePassword(form) {
        await api('me/password', { method: 'POST', body: form });
      },

      // ----- Members and leads -----
      saveRecord(collection, record) {
        const saved = { ...record, id: record.id || newId(collection) };
        delete saved._contactsHidden;
        setData((d) => {
          const exists = d[collection].some((r) => r.id === saved.id);
          return {
            ...d,
            [collection]: exists
              ? d[collection].map((r) => (r.id === saved.id ? { ...saved, _contactsHidden: r._contactsHidden } : r))
              : [saved, ...d[collection]],
          };
        });
        return track(async () => {
          const r = await api(`records/${collection}/${encodeURIComponent(saved.id)}`, { method: 'PUT', body: saved });
          setData((d) => ({ ...d, [collection]: d[collection].map((x) => (x.id === saved.id ? r.record : x)) }));
          return r.record;
        });
      },
      deleteRecord(collection, id) {
        setData((d) => ({ ...d, [collection]: d[collection].filter((r) => r.id !== id) }));
        return track(() => api(`records/${collection}/${encodeURIComponent(id)}`, { method: 'DELETE', body: {} }));
      },

      // ----- Settings (admin) -----
      updateSettings(patch) {
        changeSettings((s) => ({ ...s, ...patch }));
      },
      saveSettingItem(listKey, item) {
        changeSettings((s) => {
          const list = s[listKey];
          const exists = item.id && list.some((x) => x.id === item.id);
          const next = exists ? list.map((x) => (x.id === item.id ? item : x)) : [...list, { ...item, id: item.id || newId(listKey) }];
          return { ...s, [listKey]: next };
        });
      },
      moveSettingItem(listKey, id, direction) {
        changeSettings((s) => {
          const list = [...s[listKey]];
          const i = list.findIndex((x) => x.id === id);
          const j = i + direction;
          if (i < 0 || j < 0 || j >= list.length) return s;
          [list[i], list[j]] = [list[j], list[i]];
          return { ...s, [listKey]: list };
        });
      },
      deleteSettingItem(listKey, id, replacementId = '') {
        const ref = REFERENCES[listKey];
        setData((d) => ({
          ...d,
          settings: { ...d.settings, [listKey]: d.settings[listKey].filter((x) => x.id !== id) },
          [ref.collection]: d[ref.collection].map((r) => (r[ref.field] === id ? { ...r, [ref.field]: replacementId } : r)),
        }));
        return track(async () => {
          // make sure any queued settings change is saved first
          if (settingsTimer.current) {
            clearTimeout(settingsTimer.current);
            settingsTimer.current = null;
            pending.current -= 1;
            await api('settings', { method: 'PUT', body: latestSettings.current });
          }
          await api('settings/delete-item', { method: 'POST', body: { listKey, id, replacementId } });
        });
      },
      countUsage(listKey, id) {
        const ref = REFERENCES[listKey];
        return ref ? data[ref.collection].filter((r) => r[ref.field] === id).length : 0;
      },

      // ----- Whole database (admin) -----
      exportData: () => api('export'),
      async importData(json) {
        await api('import', { method: 'POST', body: json });
        await loadData();
      },
      async resetToSample() {
        await api('reset-sample', { method: 'POST', body: {} });
        await loadData();
      },
      async clearAll() {
        await api('clear', { method: 'POST', body: {} });
        await loadData();
      },
      reload: () => track(loadData),
      retry: boot,
      setUser,
    }),
    [changeSettings, data, loadData, track, boot]
  );

  const perms = user?.permissions ?? {};
  const value = { status, user, data, perms, isAdmin: user?.role === 'admin', adminEmailSet, toast, notify, ...actions };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  return useContext(StoreContext);
}

// Small lookup helper: name of a settings item by id.
export function nameOf(list, id, fallback = '—') {
  return list.find((x) => x.id === id)?.name ?? fallback;
}
