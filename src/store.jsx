import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { defaultSettings, sampleData } from './sampleData.js';

// All app data lives in this browser's local storage under this key.
// Use Settings → Data to back it up, restore it or start again.
const STORAGE_KEY = 'kwc-dashboard-data-v1';

const StoreContext = createContext(null);

export const newId = (prefix = 'id') =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

function emptyData() {
  return {
    settings: {
      ...structuredClone(defaultSettings),
      stages: [],
      membershipTypes: [],
      memberStatuses: [],
      leadSources: [],
      staff: [],
    },
    members: [],
    leads: [],
  };
}

// Fill in anything missing (for example after importing an older backup).
function normalise(data) {
  const base = emptyData();
  const d = data && typeof data === 'object' ? data : {};
  const s = d.settings && typeof d.settings === 'object' ? d.settings : {};
  const list = (v) => (Array.isArray(v) ? v : []);
  return {
    settings: {
      ...base.settings,
      ...s,
      brand: { ...defaultSettings.brand, ...(s.brand || {}) },
      stages: list(s.stages),
      membershipTypes: list(s.membershipTypes),
      memberStatuses: list(s.memberStatuses),
      leadSources: list(s.leadSources),
      staff: list(s.staff),
    },
    members: list(d.members),
    leads: list(d.leads),
  };
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return normalise(JSON.parse(raw));
  } catch {
    /* fall through to sample data */
  }
  return sampleData();
}

// Which records point at each settings list, so deleting a setting can tidy them up.
const REFERENCES = {
  stages: { collection: 'leads', field: 'stageId' },
  leadSources: { collection: 'leads', field: 'sourceId' },
  staff: { collection: 'leads', field: 'ownerId' },
  membershipTypes: { collection: 'members', field: 'membershipTypeId' },
  memberStatuses: { collection: 'members', field: 'statusId' },
};

export function StoreProvider({ children }) {
  const [data, setData] = useState(load);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  const actions = useMemo(
    () => ({
      // Members and leads
      saveRecord(collection, record) {
        setData((d) => {
          const exists = d[collection].some((r) => r.id === record.id);
          return {
            ...d,
            [collection]: exists
              ? d[collection].map((r) => (r.id === record.id ? record : r))
              : [{ ...record, id: record.id || newId(collection) }, ...d[collection]],
          };
        });
      },
      deleteRecord(collection, id) {
        setData((d) => ({ ...d, [collection]: d[collection].filter((r) => r.id !== id) }));
      },

      // Simple settings fields (studio name, brand colours, ...)
      updateSettings(patch) {
        setData((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
      },

      // Settings lists (stages, membership types, ...)
      saveSettingItem(listKey, item) {
        setData((d) => {
          const list = d.settings[listKey];
          const exists = list.some((x) => x.id === item.id);
          const next = exists
            ? list.map((x) => (x.id === item.id ? item : x))
            : [...list, { ...item, id: item.id || newId(listKey) }];
          return { ...d, settings: { ...d.settings, [listKey]: next } };
        });
      },
      // replacementId: what records using the deleted item should change to ('' = none)
      deleteSettingItem(listKey, id, replacementId = '') {
        setData((d) => {
          const ref = REFERENCES[listKey];
          const next = { ...d, settings: { ...d.settings, [listKey]: d.settings[listKey].filter((x) => x.id !== id) } };
          if (ref) {
            next[ref.collection] = d[ref.collection].map((r) =>
              r[ref.field] === id ? { ...r, [ref.field]: replacementId } : r
            );
          }
          return next;
        });
      },
      moveSettingItem(listKey, id, direction) {
        setData((d) => {
          const list = [...d.settings[listKey]];
          const i = list.findIndex((x) => x.id === id);
          const j = i + direction;
          if (i < 0 || j < 0 || j >= list.length) return d;
          [list[i], list[j]] = [list[j], list[i]];
          return { ...d, settings: { ...d.settings, [listKey]: list } };
        });
      },
      countUsage(listKey, id) {
        const ref = REFERENCES[listKey];
        if (!ref) return 0;
        return data[ref.collection].filter((r) => r[ref.field] === id).length;
      },

      // Whole-app data
      importData(json) {
        setData(normalise(json));
      },
      resetToSample() {
        setData(sampleData());
      },
      clearAll() {
        setData(emptyData());
      },
    }),
    [data]
  );

  return <StoreContext.Provider value={{ data, ...actions }}>{children}</StoreContext.Provider>;
}

export function useStore() {
  return useContext(StoreContext);
}

// Small lookup helper: name of a settings item by id.
export function nameOf(list, id, fallback = '—') {
  return list.find((x) => x.id === id)?.name ?? fallback;
}
