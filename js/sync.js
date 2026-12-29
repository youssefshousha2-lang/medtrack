/* ==========================================================================
   MEDTRACK – Hybrid Sync & Authentication Client
   Supports Local Backend REST Sync + Offline Local-First IndexedDB
   and provides a clean pluggable CloudSyncAdapter interface.
   ========================================================================== */
(function (global) {
  'use strict';

  const MedTrack = (global.MedTrack = global.MedTrack || {});

  const TOKEN_KEY = 'medtrack_auth_token';
  const USER_KEY  = 'medtrack_auth_user';

  let serverAvailable = false;
  let currentUser = null;
  let syncStatus = 'local'; // 'synced' | 'syncing' | 'local' | 'error'
  let lastSyncedAt = null;
  let syncTimer = null;
  let statusListeners = [];

  function isHttpOrigin() {
    return global.location && (global.location.protocol === 'http:' || global.location.protocol === 'https:');
  }

  function getToken() {
    try { return global.localStorage.getItem(TOKEN_KEY) || ''; } catch (_) { return ''; }
  }

  function setSession(token, user) {
    currentUser = user || null;
    try {
      if (token) global.localStorage.setItem(TOKEN_KEY, token);
      else global.localStorage.removeItem(TOKEN_KEY);
      if (user) global.localStorage.setItem(USER_KEY, JSON.stringify(user));
      else global.localStorage.removeItem(USER_KEY);
    } catch (_) {}
    notifyStatus();
  }

  function loadCachedUser() {
    try {
      const raw = global.localStorage.getItem(USER_KEY);
      if (raw) currentUser = JSON.parse(raw);
    } catch (_) {}
  }

  function onStatusChange(fn) {
    statusListeners.push(fn);
  }

  function notifyStatus() {
    const info = getStatus();
    for (const fn of statusListeners) {
      try { fn(info); } catch (_) {}
    }
  }

  function getStatus() {
    return {
      serverAvailable,
      syncStatus,
      lastSyncedAt,
      user: currentUser,
    };
  }

  async function apiFetch(path, options = {}) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, options.headers || {});
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(path, Object.assign({}, options, { headers }));
    let data = null;
    try { data = await res.json(); } catch (_) {}
    if (!res.ok) {
      throw new Error((data && data.error) || `Request failed (${res.status})`);
    }
    return data;
  }

  function isStaticHostingOrigin() {
    const host = (global.location && global.location.hostname || '').toLowerCase();
    return host.endsWith('.github.io') || host.endsWith('.pages.dev') || host.endsWith('.vercel.app') || host.endsWith('.netlify.app');
  }

  async function init() {
    loadCachedUser();
    if (!isHttpOrigin() || isStaticHostingOrigin()) {
      serverAvailable = false;
      syncStatus = 'local';
      notifyStatus();
      return { serverAvailable: false, user: currentUser };
    }

    try {
      const health = await apiFetch('/api/health', { method: 'GET' });
      serverAvailable = !!(health && health.status === 'ok');
    } catch (_) {
      serverAvailable = false;
    }

    if (serverAvailable) {
      if (getToken()) {
        try {
          const me = await apiFetch('/api/auth/me', { method: 'GET' });
          currentUser = me.user;
          setSession(getToken(), currentUser);
        } catch (_) {
          // Token expired after upgrade/restart — seamlessly resume last active local user!
          try { await resumeActiveUser(); } catch (_) { setSession('', null); }
        }
      } else {
        // Fresh browser/window on this PC — automatically resume the owner's local account
        try { await resumeActiveUser(); } catch (_) {}
      }
      syncStatus = 'synced';
    } else {
      syncStatus = 'local';
    }

    notifyStatus();
    return { serverAvailable, user: currentUser };
  }

  async function register({ name, email, password, clinicalYear }) {
    if (!serverAvailable) {
      // Offline local profile
      const localUser = {
        id: MedTrack.Utils.uid('usr'),
        name: name.trim(),
        email: email.trim().toLowerCase(),
        clinicalYear: clinicalYear || 'Clinical Year',
        localOnly: true,
      };
      setSession('local_session', localUser);
      return localUser;
    }
    const res = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password, clinicalYear }),
    });
    setSession(res.token, res.user);
    return res.user;
  }

  async function login({ email, password }) {
    if (!serverAvailable) {
      const localUser = {
        id: 'usr_local',
        name: email.split('@')[0] || 'Medical Student',
        email: email.trim().toLowerCase(),
        clinicalYear: 'Clinical Year',
        localOnly: true,
      };
      setSession('local_session', localUser);
      return localUser;
    }
    const res = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setSession(res.token, res.user);
    return res.user;
  }

  async function resumeActiveUser() {
    if (!serverAvailable) return currentUser;
    const res = await apiFetch('/api/auth/resume', { method: 'POST', body: '{}' });
    setSession(res.token, res.user);
    return res.user;
  }

  async function listLocalProfiles() {
    if (!serverAvailable) return [];
    try {
      const res = await apiFetch('/api/auth/profiles', { method: 'GET' });
      return Array.isArray(res.profiles) ? res.profiles : [];
    } catch (_) {
      return [];
    }
  }

  async function switchLocalProfile(userId) {
    if (!serverAvailable) return null;
    const res = await apiFetch('/api/auth/switch', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });
    setSession(res.token, res.user);
    return res.user;
  }

  async function loginDemo() {
    if (!serverAvailable) {
      const demo = {
        id: 'usr_demo_maya',
        name: 'Maya Lin',
        email: 'maya.lin@medtrack.local',
        clinicalYear: 'MS4 – Clinical Clerkship',
        localOnly: true,
      };
      setSession('local_demo', demo);
      return demo;
    }
    const res = await apiFetch('/api/auth/demo', { method: 'POST', body: '{}' });
    setSession(res.token, res.user);
    return res.user;
  }

  async function logout() {
    if (serverAvailable && getToken()) {
      try { await apiFetch('/api/auth/logout', { method: 'POST', body: '{}' }); } catch (_) {}
    }
    setSession('', null);
  }

  async function pullFromServer() {
    if (!serverAvailable) return null;
    try {
      syncStatus = 'syncing';
      notifyStatus();
      const res = await apiFetch('/api/sync/pull', { method: 'GET' });
      syncStatus = 'synced';
      lastSyncedAt = new Date().toISOString();
      notifyStatus();
      return res && res.hasData ? res.snapshot : null;
    } catch (_) {
      syncStatus = 'error';
      notifyStatus();
      return null;
    }
  }

  async function pushToServer() {
    if (!serverAvailable) return false;
    try {
      syncStatus = 'syncing';
      notifyStatus();
      const snapshot = await MedTrack.DB.exportAll();
      await apiFetch('/api/sync/push', {
        method: 'POST',
        body: JSON.stringify(snapshot),
      });
      syncStatus = 'synced';
      lastSyncedAt = new Date().toISOString();
      notifyStatus();
      return true;
    } catch (_) {
      syncStatus = 'error';
      notifyStatus();
      return false;
    }
  }

  function schedulePush() {
    if (!serverAvailable) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => {
      pushToServer();
    }, 700);
  }

  function getHtmlDeckViewUrl(deckId) {
    const clean = encodeURIComponent(deckId);
    if (serverAvailable) return `/api/html-decks/${clean}/view`;
    return `bundled-decks/${clean}.html`;
  }

  async function listHtmlDecks() {
    if (serverAvailable) {
      try {
        const res = await apiFetch('/api/html-decks', { method: 'GET' });
        return Array.isArray(res.decks) ? res.decks : [];
      } catch (_) {
        return [];
      }
    }
    try {
      const res = await fetch('bundled-decks/index.json');
      if (!res.ok) return [];
      const arr = await res.json();
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  async function uploadHtmlDeck({ title, subjectId, fileName, htmlText }) {
    if (!serverAvailable) {
      throw new Error('Local server is required to store HTML deck files.');
    }
    const headers = {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Deck-Title': encodeURIComponent(title || fileName || 'HTML Deck'),
      'X-Deck-Subject': encodeURIComponent(subjectId || ''),
      'X-Deck-Filename': encodeURIComponent(fileName || 'deck.html'),
    };
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch('/api/html-decks', {
      method: 'POST',
      headers,
      body: htmlText,
    });
    const data = await res.json();
    if (!res.ok) throw new Error((data && data.error) || 'Failed to upload HTML deck');
    return data.deck;
  }

  async function deleteHtmlDeck(deckId) {
    if (!serverAvailable) return false;
    await apiFetch(`/api/html-decks/${encodeURIComponent(deckId)}`, { method: 'DELETE' });
    return true;
  }

  async function fetchHtmlDeckText(deckId) {
    const res = await fetch(getHtmlDeckViewUrl(deckId));
    if (!res.ok) throw new Error('Could not load HTML deck content.');
    return res.text();
  }

  MedTrack.Sync = {
    init,
    getStatus,
    onStatusChange,
    register,
    login,
    resumeActiveUser,
    listLocalProfiles,
    switchLocalProfile,
    loginDemo,
    logout,
    pullFromServer,
    pushToServer,
    schedulePush,
    listHtmlDecks,
    getHtmlDeckViewUrl,
    uploadHtmlDeck,
    deleteHtmlDeck,
    fetchHtmlDeckText,
  };
})(window);
