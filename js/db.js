/* ==========================================================================
   MEDTRACK – Persistent Local-First IndexedDB Database Layer
   ========================================================================== */
(function (global) {
  'use strict';

  const MedTrack = (global.MedTrack = global.MedTrack || {});

  const DB_NAME = 'MedTrackStudyHubDB';
  const DB_VERSION = 1;

  const STORES = [
    'subjects',
    'topics',
    'tasks',
    'flashcards',
    'questions',
    'quizSessions',
    'clinicalCases',
    'clinicalSkills',
    'osceStations',
    'clinicalLogs',
    'notes',
    'attachments',
    'studyLogs',
    'settings',
  ];

  let dbInstance = null;
  let useMemoryFallback = false;
  const fallbackData = {};

  function initFallback() {
    useMemoryFallback = true;
    try {
      const saved = global.localStorage.getItem('medtrack_fallback_db');
      if (saved) {
        const parsed = JSON.parse(saved);
        STORES.forEach((s) => { fallbackData[s] = parsed[s] || {}; });
        return;
      }
    } catch (_) {}
    STORES.forEach((s) => { fallbackData[s] = {}; });
  }

  function saveFallback() {
    try {
      global.localStorage.setItem('medtrack_fallback_db', JSON.stringify(fallbackData));
    } catch (_) {}
  }

  function open() {
    if (dbInstance) return Promise.resolve(dbInstance);
    if (useMemoryFallback) return Promise.resolve(null);

    return new Promise((resolve) => {
      if (!global.indexedDB) {
        initFallback();
        resolve(null);
        return;
      }

      const req = global.indexedDB.open(DB_NAME, DB_VERSION);

      req.onupgradeneeded = (event) => {
        const db = event.target.result;
        for (const name of STORES) {
          if (!db.objectStoreNames.contains(name)) {
            const store = db.createObjectStore(name, { keyPath: 'id' });
            if (name === 'topics' || name === 'tasks' || name === 'flashcards' || name === 'questions' || name === 'notes') {
              store.createIndex('subjectId', 'subjectId', { unique: false });
            }
            if (name === 'tasks' || name === 'flashcards' || name === 'questions' || name === 'notes') {
              store.createIndex('topicId', 'topicId', { unique: false });
            }
            if (name === 'attachments') {
              store.createIndex('noteId', 'noteId', { unique: false });
            }
            if (name === 'studyLogs') {
              store.createIndex('date', 'date', { unique: false });
            }
          }
        }
      };

      req.onsuccess = (event) => {
        dbInstance = event.target.result;
        resolve(dbInstance);
      };

      req.onerror = () => {
        initFallback();
        resolve(null);
      };
    });
  }

  async function getAll(storeName) {
    const db = await open();
    if (!db) {
      return Object.values(fallbackData[storeName] || {});
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async function get(storeName, id) {
    const db = await open();
    if (!db) {
      return (fallbackData[storeName] || {})[id] || null;
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async function put(storeName, item) {
    const db = await open();
    if (!db) {
      fallbackData[storeName] = fallbackData[storeName] || {};
      fallbackData[storeName][item.id] = item;
      saveFallback();
      return item;
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).put(item);
      tx.oncomplete = () => resolve(item);
      tx.onerror = () => reject(tx.error);
    });
  }

  async function bulkPut(storeName, items) {
    if (!items || !items.length) return;
    const db = await open();
    if (!db) {
      fallbackData[storeName] = fallbackData[storeName] || {};
      for (const item of items) fallbackData[storeName][item.id] = item;
      saveFallback();
      return;
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      for (const item of items) store.put(item);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function remove(storeName, id) {
    const db = await open();
    if (!db) {
      if (fallbackData[storeName]) delete fallbackData[storeName][id];
      saveFallback();
      return;
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function clearStore(storeName) {
    const db = await open();
    if (!db) {
      fallbackData[storeName] = {};
      saveFallback();
      return;
    }
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async function clearAll() {
    for (const s of STORES) {
      await clearStore(s);
    }
  }

  async function exportAll() {
    const snapshot = {
      app: 'MEDTRACK',
      schemaVersion: DB_VERSION,
      exportedAt: new Date().toISOString(),
      stores: {},
    };
    for (const s of STORES) {
      snapshot.stores[s] = await getAll(s);
    }
    return snapshot;
  }

  async function importAll(snapshot) {
    if (!snapshot || typeof snapshot !== 'object' || !snapshot.stores) {
      throw new Error('Invalid MEDTRACK backup file format.');
    }
    await clearAll();
    for (const s of STORES) {
      const items = snapshot.stores[s];
      if (Array.isArray(items) && items.length > 0) {
        await bulkPut(s, items);
      }
    }
    return true;
  }

  MedTrack.DB = {
    STORES,
    open,
    getAll,
    get,
    put,
    bulkPut,
    remove,
    clearStore,
    clearAll,
    exportAll,
    importAll,
    isFallback: () => useMemoryFallback,
  };
})(window);
