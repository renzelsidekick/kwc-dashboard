import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { REFERENCES, emptyData, newId } from './dataShape.js';
import { localDate } from './utils.js';

export { newId };

// ---------- Talking to the Google Sheet (Apps Script web app) ----------
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const URL_KEY = 'kwc-dashboard-api-url';
const TOKEN_KEY = 'kwc-dashboard-session';

const storage = {
  get(key) {
    try {
      return localStorage.getItem(key) || '';
    } catch {
      return '';
    }
  },
  set(key, value) {
    try {
      if (value) localStorage.setItem(key, value);
      else localStorage.removeItem(key);
    } catch {
      /* private mode: keep going without saving */
    }
  },
};

// The Apps Script URL comes from config.js (set once for everyone),
// or from this browser if someone pasted it on the Connect screen.
export const getApiUrl = () => (window.KWC_CONFIG?.apiUrl || '').trim() || storage.get(URL_KEY);
export const setApiUrl = (url) => storage.set(URL_KEY, url.trim());
const getToken = () => storage.get(TOKEN_KEY);
const setToken = (t) => storage.set(TOKEN_KEY, t);

export async function call(action, payload = {}) {
  const url = getApiUrl();
  if (!url) throw new ApiError(0, 'The dashboard is not connected to its Google Sheet yet.');
  let res;
  try {
    // Sent as plain text so the browser doesn't need a pre-check that Apps Script can't answer.
    res = await fetch(url, { method: 'POST', body: JSON.stringify({ ...payload, action, token: getToken() }) });
  } catch {
    throw new ApiError(0, 'Could not reach the Google Sheet. Check your internet connection.');
  }
  let body;
  try {
    body = await res.json();
  } catch {
    throw new ApiError(res.status || 0, 'The Google Sheet sent back something unexpected. Check the Apps Script deployment.');
  }
  // KWC Hub's script answers "Wrong PIN." and never sends a status. If that
  // happens, the dashboard's link is running KWC Hub's code instead of its own.
  if (!body.ok && !body.status && body.error === 'Wrong PIN.')
    throw new ApiError(500, 'The dashboard’s Google script is running KWC Hub’s code. Paste the dashboard’s Code.gs into it and deploy a new version.');
  if (!body.ok) throw new ApiError(body.status || 500, body.error || 'Something went wrong.');
  return body.data;
}

const StoreContext = createContext(null);
const REFRESH_MS = 60000;

export function StoreProvider({ children }) {
  const [status, setStatus] = useState('loading'); // loading | connect | setup | login | ready | error
  const [user, setUser] = useState(null);
  const [data, setData] = useState(emptyData);
  const [adminSet, setAdminSet] = useState(true);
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
    const d = await call('data');
    setData({ settings: d.settings, members: d.members || [], leads: d.leads || [] });
  }, []);

  const handleError = useCallback(
    async (err) => {
      if (err.status === 401) {
        setToken('');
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
    if (!getApiUrl()) return setStatus('connect');
    setStatus('loading');
    try {
      const s = await call('session');
      setAdminSet(s.adminSet);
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

  // See other people's changes: refresh every minute and when the tab comes back.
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
          await call('saveSettings', { settings: latestSettings.current });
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
        const r = await call('setup', form);
        setToken(r.token);
        setUser(r.user);
        await loadData();
        setStatus('ready');
      },
      async login(form) {
        const r = await call('login', form);
        setToken(r.token);
        setUser(r.user);
        await loadData();
        setStatus('ready');
      },
      async logout() {
        try {
          await call('logout');
        } catch {
          /* signed out on this device either way */
        } finally {
          setToken('');
          setUser(null);
          setData(emptyData());
          setStatus('login');
        }
      },
      async changePassword(form) {
        await call('changePassword', form);
      },

      // ----- Members and leads -----
      saveRecord(collection, record) {
        const saved = { ...record, id: record.id || newId(collection) };
        if (collection === 'leads') {
          const before = dataRef.current.leads.find((r) => r.id === saved.id);
          if (!before || before.stageId !== saved.stageId) saved.stageSince = localDate();
        }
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
          const r = await call('saveRecord', { kind: collection, record: saved });
          setData((d) => ({ ...d, [collection]: d[collection].map((x) => (x.id === saved.id ? r.record : x)) }));
          return r.record;
        });
      },
      deleteRecord(collection, id) {
        setData((d) => ({ ...d, [collection]: d[collection].filter((r) => r.id !== id) }));
        return track(() => call('deleteRecord', { kind: collection, id }));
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
        setData((d) => {
          const next = { ...d, settings: { ...d.settings, [listKey]: d.settings[listKey].filter((x) => x.id !== id) } };
          if (ref) next[ref.collection] = d[ref.collection].map((r) => (r[ref.field] === id ? { ...r, [ref.field]: replacementId } : r));
          return next;
        });
        return track(async () => {
          // make sure any queued settings change is saved first
          if (settingsTimer.current) {
            clearTimeout(settingsTimer.current);
            settingsTimer.current = null;
            pending.current -= 1;
            await call('saveSettings', { settings: latestSettings.current });
          }
          await call('deleteSettingItem', { listKey, id, replacementId });
        });
      },
      countUsage(listKey, id) {
        const ref = REFERENCES[listKey];
        return ref ? data[ref.collection].filter((r) => r[ref.field] === id).length : 0;
      },

      // ----- Whole database (admin) -----
      exportData: () => call('export'),
      async importData(json) {
        await call('import', { data: json });
        await loadData();
      },
      async resetToSample() {
        await call('resetSample');
        await loadData();
      },
      async clearAll() {
        await call('clear');
        await loadData();
      },
      reload: () => track(loadData),
      retry: boot,
      connect(url) {
        setApiUrl(url);
        return boot();
      },
      setUser,
    }),
    [changeSettings, data, loadData, track, boot]
  );

  const perms = user?.permissions ?? {};
  const value = { status, user, data, perms, isAdmin: user?.role === 'admin', adminSet, toast, notify, handleError, ...actions };
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  return useContext(StoreContext);
}

// Small lookup helper: name of a settings item by id.
export function nameOf(list, id, fallback = '—') {
  return list.find((x) => x.id === id)?.name ?? fallback;
}
