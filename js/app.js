/* ==========================================================================
   MEDTRACK – Application Shell, Router, Global Search, Timer & Modals
   ========================================================================== */
(function (global) {
  'use strict';

  const MedTrack = (global.MedTrack = global.MedTrack || {});

  const ROUTES = [
    { id: 'dashboard',  label: 'Dashboard',        icon: 'dashboard',   section: 'Overview' },
    { id: 'planner',    label: 'Study Planner',    icon: 'calendar',    section: 'Study Core' },
    { id: 'flashcards', label: 'Flashcards',       icon: 'layers',      section: 'Study Core' },
    { id: 'quizzes',    label: 'Quiz Center',      icon: 'quiz',        section: 'Study Core' },
    { id: 'revision',   label: 'Revision Center',  icon: 'repeat',      section: 'Study Core' },
    { id: 'clinical',   label: 'Clinical & OSCE',  icon: 'stethoscope', section: 'Clinical' },
    { id: 'notes',      label: 'Notes & Resources',icon: 'notes',       section: 'Clinical' },
    { id: 'analytics',  label: 'Analytics',        icon: 'chart',       section: 'Insights' },
    { id: 'settings',   label: 'Settings & Backup',icon: 'settings',    section: 'Insights' },
  ];

  const VIEW_MAP = {
    dashboard:  () => MedTrack.Views.Dashboard,
    planner:    () => MedTrack.Views.Planner,
    flashcards: () => MedTrack.Views.Flashcards,
    quizzes:    () => MedTrack.Views.Quizzes,
    revision:   () => MedTrack.Views.Revision,
    clinical:   () => MedTrack.Views.Clinical,
    notes:      () => MedTrack.Views.Notes,
    analytics:  () => MedTrack.Views.Analytics,
    settings:   () => MedTrack.Views.Settings,
  };

  let currentRoute = 'dashboard';
  let sidebarCollapsed = false;

  function renderNav() {
    const { icon } = MedTrack.Icons;
    const m = MedTrack.State.getMetrics();
    const navEl = document.getElementById('sidebar-nav');
    if (!navEl) return;

    const badges = {
      flashcards: m.dueFlashcards.length > 0 ? { val: m.dueFlashcards.length, warn: false } : null,
      revision: m.dueRevisions.length > 0 ? { val: m.dueRevisions.length, warn: true } : null,
    };

    let lastSection = '';
    let html = '';
    for (const r of ROUTES) {
      if (r.section !== lastSection) {
        html += `<div class="nav-section-title">${r.section}</div>`;
        lastSection = r.section;
      }
      const b = badges[r.id];
      html += `
        <button class="nav-item ${currentRoute === r.id ? 'active' : ''}" data-route="${r.id}" title="${r.label}">
          ${icon(r.icon, 18)}
          <span class="nav-label">${r.label}</span>
          ${b ? `<span class="nav-badge ${b.warn ? 'warn' : ''}">${b.val}</span>` : ''}
        </button>
      `;
    }
    navEl.innerHTML = html;

    navEl.querySelectorAll('[data-route]').forEach((btn) => {
      btn.addEventListener('click', () => {
        navigate(btn.getAttribute('data-route'));
        closeMobileSidebar();
      });
    });

    // Mobile Bottom Nav
    const mobEl = document.getElementById('mobile-bottom-nav');
    if (mobEl) {
      const mobileRoutes = ['dashboard', 'planner', 'flashcards', 'quizzes', 'clinical'];
      mobEl.innerHTML = mobileRoutes.map((rid) => {
        const r = ROUTES.find((x) => x.id === rid);
        return `
          <button class="mobile-nav-btn ${currentRoute === rid ? 'active' : ''}" data-mroute="${rid}">
            ${icon(r.icon, 20)}
            <span>${r.label.split(' ')[0]}</span>
          </button>
        `;
      }).join('');
      mobEl.querySelectorAll('[data-mroute]').forEach((b) => {
        b.addEventListener('click', () => navigate(b.getAttribute('data-mroute')));
      });
    }
  }

  function refreshShell() {
    const { escapeHtml, getInitials, formatTimer } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;
    const settings = state.data.settings;
    const sync = MedTrack.Sync.getStatus();

    renderNav();

    // Update Sidebar User Card
    const userCard = document.getElementById('sidebar-user-btn');
    if (userCard) {
      const displayName = (sync.user && sync.user.name) || settings.studentName || 'Medical Student';
      const role = (sync.user && sync.user.clinicalYear) || settings.clinicalYear || 'Clinical Year';
      userCard.innerHTML = `
        <div class="user-avatar">${escapeHtml(getInitials(displayName))}</div>
        <div class="sidebar-user-info">
          <div class="sidebar-user-name">${escapeHtml(displayName)}</div>
          <div class="sidebar-user-role">${escapeHtml(role)}</div>
        </div>
      `;
    }

    // Update Topbar Title
    const routeMeta = ROUTES.find((r) => r.id === currentRoute) || ROUTES[0];
    const titleEl = document.getElementById('topbar-title');
    if (titleEl) titleEl.textContent = routeMeta.label;

    // Theme & Color Palette Buttons
    const colorBtn = document.getElementById('color-theme-btn');
    if (colorBtn) {
      colorBtn.innerHTML = icon('palette', 17);
      colorBtn.style.color = 'var(--accent-primary)';
    }

    const themeBtn = document.getElementById('theme-toggle-btn');
    if (themeBtn) {
      const isDark = settings.theme === 'dark';
      themeBtn.innerHTML = icon(isDark ? 'sun' : 'moon', 17);
      themeBtn.title = isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode';
    }

    // Pomodoro / Study Timer Pill
    updateTimerPill();

    // Sync Status Pill
    const syncPill = document.getElementById('sync-status-pill');
    if (syncPill) {
      const dotCls = sync.syncStatus === 'syncing' ? 'syncing' : (sync.serverAvailable ? '' : 'local');
      const label = sync.syncStatus === 'syncing' ? 'Syncing...' : (sync.serverAvailable ? 'Synced' : 'Local DB');
      syncPill.innerHTML = `<span class="sync-dot ${dotCls}"></span><span class="sync-label">${label}</span>`;
      syncPill.title = sync.serverAvailable ? 'Synced with MEDTRACK local backend server' : 'Saved persistently in browser IndexedDB';
    }
  }

  function navigate(routeId) {
    if (!VIEW_MAP[routeId]) routeId = 'dashboard';
    // Cleanup previous view timers/listeners
    const prevView = VIEW_MAP[currentRoute] && VIEW_MAP[currentRoute]();
    if (prevView && typeof prevView.cleanup === 'function') prevView.cleanup();

    currentRoute = routeId;
    if (global.location && global.location.hash !== `#${routeId}`) {
      try { global.history.replaceState(null, '', `#${routeId}`); } catch (_) {}
    }
    refreshShell();

    const mainEl = document.getElementById('main-content');
    if (mainEl) {
      mainEl.innerHTML = '';
      const view = VIEW_MAP[routeId]();
      if (view && typeof view.render === 'function') {
        view.render(mainEl);
      }
      mainEl.scrollTop = 0;
      window.scrollTo(0, 0);
    }
  }

  function closeMobileSidebar() {
    const shell = document.getElementById('app-shell');
    if (shell) shell.classList.remove('mobile-sidebar-open');
  }

  // Reusable Modal Manager
  function openModal({ title, body, confirmText = 'Save', cancelText = 'Cancel', size = '', hideConfirm = false, onConfirm = null, onClose = null }) {
    const { escapeHtml } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';

    backdrop.innerHTML = `
      <div class="modal-dialog ${size}" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
        <div class="modal-header">
          <h3 class="modal-title">${escapeHtml(title)}</h3>
          <button type="button" class="btn-icon ghost" data-modal-close aria-label="Close">${icon('x', 17)}</button>
        </div>
        <div class="modal-body">${body}</div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-modal-close>${escapeHtml(cancelText)}</button>
          ${hideConfirm ? '' : `<button type="button" class="btn btn-primary" data-modal-confirm>${escapeHtml(confirmText)}</button>`}
        </div>
      </div>
    `;

    const close = () => {
      if (onClose) onClose();
      backdrop.remove();
      document.removeEventListener('keydown', escHandler);
    };

    const escHandler = (e) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', escHandler);

    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });
    backdrop.querySelectorAll('[data-modal-close]').forEach((b) => b.addEventListener('click', close));

    const confirmBtn = backdrop.querySelector('[data-modal-confirm]');
    if (confirmBtn) {
      confirmBtn.addEventListener('click', async () => {
        if (!onConfirm) { close(); return; }
        confirmBtn.disabled = true;
        try {
          const result = await onConfirm(backdrop);
          if (result !== false) close();
        } catch (err) {
          MedTrack.Utils.toast(err.message || 'An error occurred', 'error');
        } finally {
          confirmBtn.disabled = false;
        }
      });
    }

    document.body.appendChild(backdrop);
    return backdrop;
  }

  function confirm(title, message, onYes) {
    const { escapeHtml } = MedTrack.Utils;
    openModal({
      title,
      size: 'sm',
      body: `<p style="font-size:13.5px;color:var(--text-secondary);line-height:1.6;">${escapeHtml(message)}</p>`,
      confirmText: 'Confirm',
      onConfirm: async () => {
        if (onYes) await onYes();
        return true;
      },
    });
  }

  function updateTimerPill() {
    const timerBtn = document.getElementById('study-timer-pill');
    if (!timerBtn) return;
    const t = MedTrack.State.timer;
    const { formatTimer } = MedTrack.Utils;
    timerBtn.classList.toggle('running', t.running);
    let label = 'Pomodoro';
    if (t.mode === 'pomodoro') {
      const phaseLbl = t.phase === 'focus' ? 'Focus' : (t.phase === 'long_break' ? 'Long Break' : 'Break');
      label = t.running || t.remainingSeconds !== t.totalPhaseSeconds
        ? `${phaseLbl} ${formatTimer(t.remainingSeconds)}`
        : `Pomodoro ${formatTimer(t.remainingSeconds)}`;
    } else {
      label = t.seconds > 0 || t.running ? formatTimer(t.seconds) : 'Stopwatch';
    }
    timerBtn.innerHTML = `<span class="timer-dot"></span><span class="tabular-nums">${label}</span>`;
  }

  // Pomodoro & Stopwatch Study Timer Modal
  function openStudyTimerModal() {
    const { escapeHtml, formatTimer } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;
    const t = state.timer;
    const activeSubjects = state.data.subjects.filter((s) => !s.archived);
    if (!t.subjectId && activeSubjects.length) t.subjectId = activeSubjects[0].id;

    const ringR = 72;
    const ringCirc = 2 * Math.PI * ringR;

    const html = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:14px;flex-wrap:wrap;">
        <div class="tabs" style="padding:2px;">
          <button type="button" class="tab-btn ${t.mode === 'pomodoro' ? 'active' : ''}" data-tm-mode="pomodoro" style="padding:5px 12px;font-size:12.5px;">Pomodoro</button>
          <button type="button" class="tab-btn ${t.mode === 'stopwatch' ? 'active' : ''}" data-tm-mode="stopwatch" style="padding:5px 12px;font-size:12.5px;">Stopwatch</button>
        </div>
        <div style="display:flex;align-items:center;gap:6px;">
          <span class="badge badge-teal" id="tm-pomo-count">Completed: ${t.completedPomodoros}</span>
          <button type="button" class="btn-icon ghost" id="tm-sound-btn" title="Toggle Completion Chime" style="width:30px;height:30px;">
            ${icon(t.soundEnabled ? 'volume' : 'volumeOff', 16)}
          </button>
        </div>
      </div>

      <div id="tm-phase-tabs" style="display:${t.mode === 'pomodoro' ? 'flex' : 'none'};justify-content:center;gap:6px;margin-bottom:14px;flex-wrap:wrap;">
        <button type="button" class="btn btn-xs ${t.phase === 'focus' ? 'btn-primary' : 'btn-secondary'}" data-tm-phase="focus">Focus (${t.focusMinutes}m)</button>
        <button type="button" class="btn btn-xs ${t.phase === 'short_break' ? 'btn-primary' : 'btn-secondary'}" data-tm-phase="short_break">Short Break (${t.shortBreakMinutes}m)</button>
        <button type="button" class="btn btn-xs ${t.phase === 'long_break' ? 'btn-primary' : 'btn-secondary'}" data-tm-phase="long_break">Long Break (${t.longBreakMinutes}m)</button>
      </div>

      <!-- Circular SVG Progress Countdown -->
      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:4px 0 14px;">
        <div style="position:relative;width:176px;height:176px;display:flex;align-items:center;justify-content:center;">
          <svg width="176" height="176" viewBox="0 0 176 176" style="transform:rotate(-90deg);">
            <circle cx="88" cy="88" r="${ringR}" fill="none" stroke="var(--bg-surface-3)" stroke-width="9"/>
            <circle id="tm-ring-fill" cx="88" cy="88" r="${ringR}" fill="none" stroke="var(--accent-primary)" stroke-width="9"
                    stroke-linecap="round" stroke-dasharray="${ringCirc.toFixed(2)}" stroke-dashoffset="0"
                    style="transition:stroke-dashoffset 280ms linear;"/>
          </svg>
          <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;">
            <div id="tm-big-clock" class="tabular-nums" style="font-size:34px;font-weight:700;color:var(--text-primary);line-height:1.1;">
              ${formatTimer(t.mode === 'pomodoro' ? t.remainingSeconds : t.seconds)}
            </div>
            <div id="tm-status-lbl" style="font-size:11.5px;color:var(--text-muted);margin-top:4px;">
              ${t.mode === 'pomodoro' ? (t.phase === 'focus' ? 'Deep Focus' : 'Recharge Break') : 'Open Study'}
            </div>
          </div>
        </div>
      </div>

      <!-- Quick Presets + Custom Minutes -->
      <div id="tm-presets-wrap" style="display:${t.mode === 'pomodoro' ? 'block' : 'none'};margin-bottom:14px;">
        <div style="display:flex;justify-content:center;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
          <button type="button" class="btn btn-xs btn-secondary" data-pomo-preset="25,5,15">Classic 25 / 5</button>
          <button type="button" class="btn btn-xs btn-secondary" data-pomo-preset="50,10,20">Med Block 50 / 10</button>
          <button type="button" class="btn btn-xs btn-secondary" data-pomo-preset="45,15,25">Lecture 45 / 15</button>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
          <div class="form-group">
            <label class="form-label" style="font-size:11px;">Focus (m)</label>
            <input type="number" min="1" max="180" class="form-input" id="tm-inp-focus" value="${t.focusMinutes}" style="height:32px;padding:4px 8px;"/>
          </div>
          <div class="form-group">
            <label class="form-label" style="font-size:11px;">Short Brk (m)</label>
            <input type="number" min="1" max="60" class="form-input" id="tm-inp-short" value="${t.shortBreakMinutes}" style="height:32px;padding:4px 8px;"/>
          </div>
          <div class="form-group">
            <label class="form-label" style="font-size:11px;">Long Brk (m)</label>
            <input type="number" min="1" max="60" class="form-input" id="tm-inp-long" value="${t.longBreakMinutes}" style="height:32px;padding:4px 8px;"/>
          </div>
        </div>
      </div>

      <div class="form-grid" style="margin-bottom:14px;">
        <div class="form-group full">
          <label class="form-label">Subject Focus (Auto-Logs Study Hours)</label>
          <select class="form-select" id="tm-subject">
            <option value="">General Medical Study</option>
            ${state.data.subjects.map((s) => `<option value="${s.id}" ${t.subjectId === s.id ? 'selected' : ''}>${escapeHtml(s.name)}${s.archived ? ' (Past)' : ''}</option>`).join('')}
          </select>
        </div>
        <div class="form-group full">
          <label class="form-label">Session Activity Note</label>
          <input class="form-input" id="tm-activity" value="${escapeHtml(t.activity || 'Pomodoro Focus Session')}" placeholder="e.g., Forensic Sexual Offences Lecture"/>
        </div>
      </div>

      <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
        <button type="button" class="btn btn-primary" id="tm-start-pause" style="min-width:120px;">${t.running ? 'Pause' : 'Start'}</button>
        <button type="button" class="btn btn-navy" id="tm-save-log">Finish & Log</button>
        <button type="button" class="btn btn-secondary" id="tm-reset">Reset</button>
      </div>
    `;

    let unsub = null;
    const dlg = openModal({
      title: 'Pomodoro & Study Timer',
      size: 'sm',
      body: html,
      hideConfirm: true,
      cancelText: 'Minimize (Runs in Topbar)',
      onClose: () => { if (unsub) unsub(); },
    });

    const syncUI = () => {
      const cur = state.timer;
      const clock = dlg.querySelector('#tm-big-clock');
      const statusLbl = dlg.querySelector('#tm-status-lbl');
      const ring = dlg.querySelector('#tm-ring-fill');
      const sp = dlg.querySelector('#tm-start-pause');
      const sl = dlg.querySelector('#tm-save-log');
      const pomoCnt = dlg.querySelector('#tm-pomo-count');
      const phaseWrap = dlg.querySelector('#tm-phase-tabs');
      const presetsWrap = dlg.querySelector('#tm-presets-wrap');
      const soundBtn = dlg.querySelector('#tm-sound-btn');

      if (phaseWrap) phaseWrap.style.display = cur.mode === 'pomodoro' ? 'flex' : 'none';
      if (presetsWrap) presetsWrap.style.display = cur.mode === 'pomodoro' ? 'block' : 'none';
      if (pomoCnt) pomoCnt.textContent = `Completed: ${cur.completedPomodoros}`;
      if (soundBtn) soundBtn.innerHTML = icon(cur.soundEnabled ? 'volume' : 'volumeOff', 16);

      dlg.querySelectorAll('[data-tm-mode]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-tm-mode') === cur.mode));
      dlg.querySelectorAll('[data-tm-phase]').forEach((b) => {
        const p = b.getAttribute('data-tm-phase');
        const active = p === cur.phase;
        b.className = `btn btn-xs ${active ? 'btn-primary' : 'btn-secondary'}`;
        if (p === 'focus') b.textContent = `Focus (${cur.focusMinutes}m)`;
        if (p === 'short_break') b.textContent = `Short Break (${cur.shortBreakMinutes}m)`;
        if (p === 'long_break') b.textContent = `Long Break (${cur.longBreakMinutes}m)`;
      });

      if (clock) clock.textContent = formatTimer(cur.mode === 'pomodoro' ? cur.remainingSeconds : cur.seconds);
      if (statusLbl) {
        statusLbl.textContent = cur.mode === 'pomodoro'
          ? (cur.phase === 'focus' ? (cur.running ? 'Focusing...' : 'Focus Session') : (cur.running ? 'On Break...' : 'Break Ready'))
          : (cur.running ? 'Recording Study...' : 'Stopwatch');
      }
      if (ring) {
        let frac = 1;
        if (cur.mode === 'pomodoro') {
          frac = cur.totalPhaseSeconds > 0 ? (cur.remainingSeconds / cur.totalPhaseSeconds) : 1;
          ring.style.stroke = cur.phase === 'focus' ? 'var(--accent-primary)' : 'var(--success-600)';
        } else {
          frac = ((cur.seconds % 3600) / 3600) || 0;
          ring.style.stroke = 'var(--accent-primary)';
        }
        ring.setAttribute('stroke-dashoffset', (ringCirc * (1 - frac)).toFixed(2));
      }
      if (sp) sp.textContent = cur.running ? 'Pause' : 'Start';
      if (sl) {
        const elapsed = cur.mode === 'pomodoro' ? cur.elapsedFocusSeconds : cur.seconds;
        sl.disabled = elapsed < 10;
      }
    };

    syncUI();
    unsub = state.subscribe((type) => {
      if (type === 'timer') syncUI();
    });

    dlg.querySelectorAll('[data-tm-mode]').forEach((b) => {
      b.addEventListener('click', () => state.setTimerMode(b.getAttribute('data-tm-mode')));
    });

    dlg.querySelectorAll('[data-tm-phase]').forEach((b) => {
      b.addEventListener('click', () => state.switchPomodoroPhase(b.getAttribute('data-tm-phase')));
    });

    dlg.querySelectorAll('[data-pomo-preset]').forEach((b) => {
      b.addEventListener('click', () => {
        const [f, s, l] = b.getAttribute('data-pomo-preset').split(',').map(Number);
        dlg.querySelector('#tm-inp-focus').value = f;
        dlg.querySelector('#tm-inp-short').value = s;
        dlg.querySelector('#tm-inp-long').value = l;
        state.setPomodoroPreset(f, s, l);
      });
    });

    const applyCustomInputs = () => {
      const f = Number(dlg.querySelector('#tm-inp-focus').value) || 25;
      const s = Number(dlg.querySelector('#tm-inp-short').value) || 5;
      const l = Number(dlg.querySelector('#tm-inp-long').value) || 15;
      state.setPomodoroPreset(f, s, l);
    };
    dlg.querySelector('#tm-inp-focus').addEventListener('change', applyCustomInputs);
    dlg.querySelector('#tm-inp-short').addEventListener('change', applyCustomInputs);
    dlg.querySelector('#tm-inp-long').addEventListener('change', applyCustomInputs);

    dlg.querySelector('#tm-sound-btn').addEventListener('click', () => {
      state.timer.soundEnabled = !state.timer.soundEnabled;
      MedTrack.Utils.toast(state.timer.soundEnabled ? 'Pomodoro chime sound ON' : 'Pomodoro chime muted', 'info');
      syncUI();
    });

    dlg.querySelector('#tm-subject').addEventListener('change', (e) => { state.timer.subjectId = e.target.value; });
    dlg.querySelector('#tm-activity').addEventListener('input', (e) => { state.timer.activity = e.target.value; });

    dlg.querySelector('#tm-start-pause').addEventListener('click', () => {
      state.timer.subjectId = dlg.querySelector('#tm-subject').value;
      state.timer.activity = dlg.querySelector('#tm-activity').value.trim() || 'Pomodoro Focus Session';
      if (state.timer.running) state.pauseTimer();
      else state.startTimer(state.timer.subjectId);
      syncUI();
    });

    dlg.querySelector('#tm-reset').addEventListener('click', () => {
      state.resetTimer();
      syncUI();
    });

    dlg.querySelector('#tm-save-log').addEventListener('click', async () => {
      state.timer.subjectId = dlg.querySelector('#tm-subject').value;
      const act = dlg.querySelector('#tm-activity').value.trim() || 'Pomodoro Study Session';
      const mins = await state.stopAndSaveTimer(act);
      if (mins > 0) {
        MedTrack.Utils.toast(`Logged ${mins} study minute${mins > 1 ? 's' : ''}!`, 'success');
        if (currentRoute === 'dashboard' || currentRoute === 'analytics') navigate(currentRoute);
      }
      dlg.remove();
      if (unsub) unsub();
    });
  }

  // Color Palette & Theme Customizer Modal
  function openColorThemeModal() {
    const { escapeHtml } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;
    const settings = state.data.settings;
    const presets = state.COLOR_PRESETS;

    const currentPreset = settings.colorPreset || 'teal_navy';
    const currentAccent = settings.customAccent || '#0D9488';
    const currentSidebar = settings.customSidebar || '#0F2544';
    const lgBackdrop = settings.liquidBackdrop || 'aurora';
    const lgTint = settings.liquidTint || '#38BDF8';
    const lgTint2 = settings.liquidTint2 || '#A855F7';
    const lgBlur = Number(settings.liquidBlur ?? 22);
    const lgOpacity = Number(settings.liquidOpacity ?? 42);
    const lgSpecular = settings.liquidSpecular !== false;
    const liquidBackdrops = state.LIQUID_BACKDROPS || [];
    const liquidSwatches = ['#38BDF8', '#A855F7', '#EC4899', '#10B981', '#F59E0B', '#E2E8F0'];

    const html = `
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div>
          <div style="font-size:12.5px;font-weight:600;color:var(--text-primary);margin-bottom:8px;">Curated Themes & Color Palettes</div>
          <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;">
            ${presets.map((p) => {
              const active = currentPreset === p.id;
              return `
                <button type="button" class="card" data-color-preset="${p.id}" style="padding:10px 12px;display:flex;align-items:center;gap:10px;cursor:pointer;text-align:left;border-color:${active ? 'var(--accent-primary)' : 'var(--border-subtle)'};background:${active ? 'var(--accent-primary-soft)' : 'var(--bg-surface)'};">
                  ${p.swatch
                    ? `<span style="display:inline-block;border-radius:99px;width:26px;height:26px;flex-shrink:0;border:1px solid var(--border-default);background:${p.swatch};"></span>`
                    : `<span style="display:inline-flex;border-radius:99px;overflow:hidden;width:26px;height:26px;flex-shrink:0;border:1px solid var(--border-default);">
                        <span style="flex:1;background:${p.sidebar};"></span>
                        <span style="flex:1;background:${p.accent};"></span>
                      </span>`}
                  <span style="font-size:12.5px;font-weight:600;color:var(--text-primary);flex:1;">${escapeHtml(p.name)}</span>
                  ${active ? `<span style="color:var(--accent-primary);">${icon('check', 15)}</span>` : ''}
                </button>
              `;
            }).join('')}
          </div>
        </div>

        ${currentPreset === 'liquid_glass' ? `
        <div style="padding:14px;border-radius:14px;background:var(--bg-surface-2);border:1px solid var(--border-default);display:flex;flex-direction:column;gap:12px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <div style="font-size:13px;font-weight:700;color:var(--text-primary);display:flex;align-items:center;gap:6px;">
              ${icon('sparkles', 15)} Liquid Glass Studio (Customize Live)
            </div>
            <button type="button" class="btn btn-ghost btn-sm" id="lg-reset-btn" style="padding:3px 8px;font-size:11.5px;">Reset Glass</button>
          </div>

          <div>
            <div style="font-size:11.5px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;">Liquid Mesh Backdrop</div>
            <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;">
              ${liquidBackdrops.map((b) => {
                const isSel = lgBackdrop === b.id;
                return `
                  <button type="button" data-lg-backdrop="${b.id}" style="padding:7px 8px;border-radius:10px;display:flex;align-items:center;gap:6px;cursor:pointer;font-size:11.5px;font-weight:600;color:var(--text-primary);background:${isSel ? 'var(--accent-primary-soft)' : 'var(--bg-surface)'};border:1px solid ${isSel ? 'var(--accent-primary)' : 'var(--border-subtle)'};">
                    <span style="width:16px;height:16px;border-radius:99px;flex-shrink:0;background:${b.preview};border:1px solid rgba(255,255,255,0.35);"></span>
                    <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(b.name)}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <div class="form-grid" style="gap:10px;">
            <div class="form-group">
              <label class="form-label" style="display:flex;justify-content:space-between;">
                <span>Glass Blur</span>
                <span id="lg-blur-val" class="tabular-nums" style="color:var(--accent-primary);font-weight:700;">${lgBlur}px</span>
              </label>
              <input type="range" id="lg-blur-range" min="8" max="36" step="1" value="${lgBlur}" style="width:100%;accent-color:var(--accent-primary);cursor:pointer;"/>
            </div>
            <div class="form-group">
              <label class="form-label" style="display:flex;justify-content:space-between;">
                <span>Glass Frost / Opacity</span>
                <span id="lg-opacity-val" class="tabular-nums" style="color:var(--accent-primary);font-weight:700;">${lgOpacity}%</span>
              </label>
              <input type="range" id="lg-opacity-range" min="14" max="82" step="2" value="${lgOpacity}" style="width:100%;accent-color:var(--accent-primary);cursor:pointer;"/>
            </div>
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
            <div>
              <div style="font-size:11.5px;font-weight:600;color:var(--text-secondary);margin-bottom:6px;">Liquid Refraction Tint</div>
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                ${liquidSwatches.map((hex) => `
                  <button type="button" data-lg-swatch="${hex}" title="${hex}" style="width:24px;height:24px;border-radius:99px;background:${hex};border:2px solid ${lgTint.toUpperCase() === hex ? '#FFFFFF' : 'rgba(255,255,255,0.22)'};box-shadow:${lgTint.toUpperCase() === hex ? '0 0 0 2px var(--accent-primary)' : 'none'};cursor:pointer;padding:0;"></button>
                `).join('')}
                <input type="color" id="lg-tint-picker" value="${escapeHtml(lgTint)}" title="Pick Any Tint Color" style="width:30px;height:26px;padding:1px;border:1px solid var(--border-default);border-radius:6px;background:var(--bg-surface);cursor:pointer;"/>
                ${lgBackdrop === 'custom_mesh' ? `
                  <span style="font-size:11px;color:var(--text-muted);margin-left:4px;">Mesh 2:</span>
                  <input type="color" id="lg-tint2-picker" value="${escapeHtml(lgTint2)}" title="Pick Secondary Mesh Color" style="width:30px;height:26px;padding:1px;border:1px solid var(--border-default);border-radius:6px;background:var(--bg-surface);cursor:pointer;"/>
                ` : ''}
              </div>
            </div>

            <label style="display:inline-flex;align-items:center;gap:7px;font-size:12px;font-weight:600;color:var(--text-primary);cursor:pointer;user-select:none;">
              <input type="checkbox" id="lg-specular-chk" ${lgSpecular ? 'checked' : ''} style="width:16px;height:16px;accent-color:var(--accent-primary);cursor:pointer;"/>
              Specular Edge Sheen
            </label>
          </div>
        </div>
        ` : ''}

        <div style="padding-top:12px;border-top:1px solid var(--border-subtle);">
          <div style="font-size:12.5px;font-weight:600;color:var(--text-primary);margin-bottom:8px;">Custom Colors (Pick Any Color)</div>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Accent Color (Buttons & Highlights)</label>
              <div style="display:flex;align-items:center;gap:8px;">
                <input type="color" id="ct-custom-accent" value="${escapeHtml(currentAccent)}" style="width:44px;height:36px;padding:2px;border:1px solid var(--border-default);border-radius:6px;background:var(--bg-surface);cursor:pointer;"/>
                <span id="ct-accent-hex" class="tabular-nums" style="font-size:12.5px;color:var(--text-secondary);">${escapeHtml(currentAccent)}</span>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Sidebar & Banner Color</label>
              <div style="display:flex;align-items:center;gap:8px;">
                <input type="color" id="ct-custom-sidebar" value="${escapeHtml(currentSidebar)}" style="width:44px;height:36px;padding:2px;border:1px solid var(--border-default);border-radius:6px;background:var(--bg-surface);cursor:pointer;"/>
                <span id="ct-sidebar-hex" class="tabular-nums" style="font-size:12.5px;color:var(--text-secondary);">${escapeHtml(currentSidebar)}</span>
              </div>
            </div>
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;padding-top:10px;border-top:1px solid var(--border-subtle);flex-wrap:wrap;gap:8px;">
          <button type="button" class="btn btn-secondary btn-sm" id="ct-toggle-mode">
            ${icon(settings.theme === 'dark' ? 'sun' : 'moon', 14)} Switch to ${settings.theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          </button>
          <button type="button" class="btn btn-ghost btn-sm" id="ct-reset-default">Reset Default Colors</button>
        </div>
      </div>
    `;

    const dlg = openModal({
      title: 'Customize MEDTRACK Themes & Colors',
      body: html,
      hideConfirm: true,
      cancelText: 'Done',
    });

    const saveColors = async (updates) => {
      await state.saveItem('settings', Object.assign({}, state.data.settings, updates));
      refreshShell();
    };

    dlg.querySelectorAll('[data-color-preset]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const pid = btn.getAttribute('data-color-preset');
        const found = presets.find((p) => p.id === pid);
        await saveColors({
          colorPreset: pid,
          customAccent: found ? found.accent : '#0D9488',
          customSidebar: found ? found.sidebar : '#0F2544',
        });
        MedTrack.Utils.toast(`Theme applied: ${found ? found.name : pid}`, 'success');
        dlg.remove();
        openColorThemeModal();
      });
    });

    // Liquid Glass Studio Live Controls
    if (currentPreset === 'liquid_glass') {
      const previewLiquid = (patch) => {
        state.applyColorPalette(Object.assign({}, state.data.settings, { colorPreset: 'liquid_glass' }, patch));
      };

      dlg.querySelectorAll('[data-lg-backdrop]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const bid = btn.getAttribute('data-lg-backdrop');
          await saveColors({ colorPreset: 'liquid_glass', liquidBackdrop: bid });
          dlg.remove();
          openColorThemeModal();
        });
      });

      const blurInp = dlg.querySelector('#lg-blur-range');
      const blurVal = dlg.querySelector('#lg-blur-val');
      if (blurInp) {
        blurInp.addEventListener('input', () => {
          const v = Number(blurInp.value);
          blurVal.textContent = `${v}px`;
          previewLiquid({ liquidBlur: v });
        });
        blurInp.addEventListener('change', () => saveColors({ colorPreset: 'liquid_glass', liquidBlur: Number(blurInp.value) }));
      }

      const opInp = dlg.querySelector('#lg-opacity-range');
      const opVal = dlg.querySelector('#lg-opacity-val');
      if (opInp) {
        opInp.addEventListener('input', () => {
          const v = Number(opInp.value);
          opVal.textContent = `${v}%`;
          previewLiquid({ liquidOpacity: v });
        });
        opInp.addEventListener('change', () => saveColors({ colorPreset: 'liquid_glass', liquidOpacity: Number(opInp.value) }));
      }

      dlg.querySelectorAll('[data-lg-swatch]').forEach((sw) => {
        sw.addEventListener('click', async () => {
          const hex = sw.getAttribute('data-lg-swatch');
          await saveColors({ colorPreset: 'liquid_glass', liquidTint: hex });
          dlg.remove();
          openColorThemeModal();
        });
      });

      const tintInp = dlg.querySelector('#lg-tint-picker');
      if (tintInp) {
        tintInp.addEventListener('input', () => previewLiquid({ liquidTint: tintInp.value }));
        tintInp.addEventListener('change', () => saveColors({ colorPreset: 'liquid_glass', liquidTint: tintInp.value }));
      }

      const tint2Inp = dlg.querySelector('#lg-tint2-picker');
      if (tint2Inp) {
        tint2Inp.addEventListener('input', () => previewLiquid({ liquidTint2: tint2Inp.value }));
        tint2Inp.addEventListener('change', () => saveColors({ colorPreset: 'liquid_glass', liquidTint2: tint2Inp.value }));
      }

      const specChk = dlg.querySelector('#lg-specular-chk');
      if (specChk) {
        specChk.addEventListener('change', () => saveColors({ colorPreset: 'liquid_glass', liquidSpecular: !!specChk.checked }));
      }

      const lgReset = dlg.querySelector('#lg-reset-btn');
      if (lgReset) {
        lgReset.addEventListener('click', async () => {
          await saveColors({
            colorPreset: 'liquid_glass',
            liquidBackdrop: 'aurora',
            liquidTint: '#38BDF8',
            liquidTint2: '#A855F7',
            liquidBlur: 22,
            liquidOpacity: 42,
            liquidSpecular: true,
          });
          dlg.remove();
          openColorThemeModal();
        });
      }
    }

    const accInp = dlg.querySelector('#ct-custom-accent');
    const sideInp = dlg.querySelector('#ct-custom-sidebar');

    const onCustomPick = async () => {
      dlg.querySelector('#ct-accent-hex').textContent = accInp.value.toUpperCase();
      dlg.querySelector('#ct-sidebar-hex').textContent = sideInp.value.toUpperCase();
      await saveColors({
        colorPreset: 'custom',
        customAccent: accInp.value,
        customSidebar: sideInp.value,
      });
    };

    accInp.addEventListener('input', () => {
      dlg.querySelector('#ct-accent-hex').textContent = accInp.value.toUpperCase();
      state.applyColorPalette(Object.assign({}, state.data.settings, { colorPreset: 'custom', customAccent: accInp.value, customSidebar: sideInp.value }));
    });
    accInp.addEventListener('change', onCustomPick);

    sideInp.addEventListener('input', () => {
      dlg.querySelector('#ct-sidebar-hex').textContent = sideInp.value.toUpperCase();
      state.applyColorPalette(Object.assign({}, state.data.settings, { colorPreset: 'custom', customAccent: accInp.value, customSidebar: sideInp.value }));
    });
    sideInp.addEventListener('change', onCustomPick);

    dlg.querySelector('#ct-toggle-mode').addEventListener('click', async () => {
      const next = state.data.settings.theme === 'dark' ? 'light' : 'dark';
      await saveColors({ theme: next });
      dlg.remove();
      openColorThemeModal();
    });

    dlg.querySelector('#ct-reset-default').addEventListener('click', async () => {
      await saveColors({ colorPreset: 'teal_navy', customAccent: '#0D9488', customSidebar: '#0F2544' });
      MedTrack.Utils.toast('Restored default Clinical Teal & Navy palette', 'info');
      dlg.remove();
      openColorThemeModal();
    });
  }

  function openLogStudyModal() {
    const { escapeHtml, toISODate } = MedTrack.Utils;
    const state = MedTrack.State;
    const html = `
      <form id="log-study-form" class="form-grid">
        <div class="form-group">
          <label class="form-label">Study Duration (Minutes) <span class="req">*</span></label>
          <input type="number" class="form-input" name="minutes" min="5" max="720" value="45" required/>
        </div>
        <div class="form-group">
          <label class="form-label">Date</label>
          <input type="date" class="form-input" name="date" value="${toISODate()}"/>
        </div>
        <div class="form-group full">
          <label class="form-label">Subject</label>
          <select class="form-select" name="subjectId">
            <option value="">General Clinical Study</option>
            ${state.data.subjects.map((s) => `<option value="${s.id}">${escapeHtml(s.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group full">
          <label class="form-label">Activity / Focus</label>
          <input class="form-input" name="activity" placeholder="e.g., Ward reading, UWorld block, OSCE review"/>
        </div>
      </form>
    `;

    openModal({
      title: 'Log Study Session',
      size: 'sm',
      body: html,
      confirmText: 'Save Study Time',
      onConfirm: async (dlg) => {
        const fd = new FormData(dlg.querySelector('#log-study-form'));
        const mins = Number(fd.get('minutes'));
        if (isNaN(mins) || mins < 5) {
          MedTrack.Utils.toast('Enter at least 5 minutes.', 'warning');
          return false;
        }
        await state.logStudySession({
          minutes: mins,
          subjectId: String(fd.get('subjectId') || ''),
          activity: String(fd.get('activity') || 'Study Session').trim(),
          date: String(fd.get('date') || toISODate()),
        });
        MedTrack.Utils.toast(`Logged ${mins} minutes of study!`, 'success');
        navigate(currentRoute);
        return true;
      },
    });
  }

  // Authentication Modal (1-Click Local Profile Switch + Login + Register)
  function openAuthModal(onDone, opts = {}) {
    const { escapeHtml } = MedTrack.Utils;
    const sync = MedTrack.Sync.getStatus();
    let mode = opts.defaultMode || 'login';
    const welcomeMode = !!opts.welcomeMode;
    let localProfiles = [];

    const renderBody = (dlg) => {
      const bodyEl = dlg.querySelector('.modal-body');
      const nonDemoProfiles = localProfiles.filter((p) => p.id !== 'usr_demo_maya');

      bodyEl.innerHTML = `
        ${welcomeMode ? `
          <div style="margin-bottom:14px;padding:11px 13px;border-radius:var(--radius-sm);background:var(--accent-primary-soft);border:1px solid var(--accent-primary);font-size:12.5px;line-height:1.5;color:var(--text-primary);">
            <strong>Welcome to MEDTRACK — FOM-SCU 5th Year!</strong><br/>
            Create your account once so your tasks, 290 MCQs, 105 flashcards &amp; 13 OSCE decks save permanently on this PC — you'll stay logged in automatically every time you open the app.
          </div>
        ` : ''}
        ${nonDemoProfiles.length ? `
          <div style="margin-bottom:14px;padding:10px 12px;border-radius:var(--radius-sm);background:var(--bg-surface-2);border:1px solid var(--border-subtle);">
            <div style="font-size:11.5px;font-weight:600;color:var(--text-muted);text-transform:uppercase;margin-bottom:8px;">Your Saved Account on This PC (1-Click Login)</div>
            <div style="display:flex;flex-direction:column;gap:6px;">
              ${nonDemoProfiles.map((p) => `
                <button type="button" class="btn btn-primary btn-sm" data-quick-profile="${p.id}" style="width:100%;justify-content:space-between;">
                  <span>${escapeHtml(p.name)}</span>
                  <span style="font-size:11px;opacity:0.85;">${escapeHtml(p.email)}</span>
                </button>
              `).join('')}
            </div>
          </div>
        ` : ''}
        <div class="tabs" style="margin-bottom:14px;width:100%;">
          <button type="button" class="tab-btn ${mode === 'login' ? 'active' : ''}" data-auth-mode="login" style="flex:1;justify-content:center;">Sign In</button>
          <button type="button" class="tab-btn ${mode === 'register' ? 'active' : ''}" data-auth-mode="register" style="flex:1;justify-content:center;">Create Account</button>
        </div>
        <form id="auth-modal-form" class="form-grid">
          ${mode === 'register' ? `
            <div class="form-group full">
              <label class="form-label">Full Name <span class="req">*</span></label>
              <input class="form-input" name="name" placeholder="e.g., Ahmed Hassan" required/>
            </div>
            <div class="form-group full">
              <label class="form-label">Clinical Year</label>
              <input class="form-input" name="clinicalYear" value="5th Year – FOM-SCU (B2)"/>
            </div>
          ` : ''}
          <div class="form-group full">
            <label class="form-label">Email <span class="req">*</span></label>
            <input type="email" class="form-input" name="email" placeholder="you@email.com" required/>
          </div>
          <div class="form-group full">
            <label class="form-label">Password <span class="req">*</span></label>
            <input type="password" class="form-input" name="password" placeholder="Min 6 characters" required/>
          </div>
          <div class="form-group full">
            <div class="form-error" id="auth-err"></div>
          </div>
        </form>
        <div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--border-subtle);text-align:center;">
          ${welcomeMode
            ? `<div style="font-size:11.5px;color:var(--text-muted);">Your account &amp; study data are stored 100% locally on your PC and stay signed in permanently.</div>`
            : `<button type="button" class="btn btn-secondary btn-sm" id="auth-demo-btn" style="width:100%;">Switch to Fresh Template Account</button>
               <div style="font-size:11.5px;color:var(--text-muted);margin-top:6px;">
                 ${sync.serverAvailable ? 'Your login stays saved permanently on this device.' : 'Running in offline local-first IndexedDB mode.'}
               </div>`}
        </div>
      `;

      // Prevent Enter key from reloading the page! Trigger confirm button cleanly instead.
      const authForm = bodyEl.querySelector('#auth-modal-form');
      if (authForm) {
        authForm.addEventListener('submit', (e) => {
          e.preventDefault();
          const confirmBtn = dlg.querySelector('[data-modal-confirm]');
          if (confirmBtn) confirmBtn.click();
        });
      }

      bodyEl.querySelectorAll('[data-auth-mode]').forEach((b) => {
        b.addEventListener('click', () => { mode = b.getAttribute('data-auth-mode'); renderBody(dlg); });
      });

      bodyEl.querySelectorAll('[data-quick-profile]').forEach((b) => {
        b.addEventListener('click', async () => {
          try {
            const user = await MedTrack.Sync.switchLocalProfile(b.getAttribute('data-quick-profile'));
            await syncAfterLogin(user);
            MedTrack.Utils.toast(`Signed in as ${user.name}`, 'success');
            dlg.remove();
            refreshShell();
            if (onDone) onDone();
          } catch (err) {
            bodyEl.querySelector('#auth-err').textContent = err.message;
          }
        });
      });

      const demoBtn = bodyEl.querySelector('#auth-demo-btn');
      if (demoBtn) {
        demoBtn.addEventListener('click', async () => {
          try {
            const user = await MedTrack.Sync.loginDemo();
            await syncAfterLogin(user);
            MedTrack.Utils.toast(`Signed in as ${user.name}`, 'success');
            dlg.remove();
            refreshShell();
            if (onDone) onDone();
          } catch (err) {
            bodyEl.querySelector('#auth-err').textContent = err.message;
          }
        });
      }
    };

    const dlg = openModal({
      title: welcomeMode ? 'Create Your MEDTRACK Account' : 'MEDTRACK Account',
      size: 'sm',
      body: '<div></div>',
      confirmText: welcomeMode ? 'Create Account & Start' : 'Continue',
      cancelText: welcomeMode ? 'Skip for Now' : 'Cancel',
      onConfirm: async (modalEl) => {
        const fd = new FormData(modalEl.querySelector('#auth-modal-form'));
        const email = String(fd.get('email') || '').trim();
        const password = String(fd.get('password') || '');
        const errEl = modalEl.querySelector('#auth-err');
        errEl.textContent = '';

        try {
          let user;
          if (mode === 'register') {
            const name = String(fd.get('name') || '').trim();
            const clinicalYear = String(fd.get('clinicalYear') || '5th Year – FOM-SCU (B2)').trim();
            if (!name || !email || password.length < 6) {
              errEl.textContent = 'Enter name, valid email, and password (6+ chars).';
              return false;
            }
            user = await MedTrack.Sync.register({ name, email, password, clinicalYear });
            await syncAfterLogin(user);
            await MedTrack.State.saveItem('settings', Object.assign({}, MedTrack.State.data.settings, {
              studentName: user.name,
              clinicalYear: user.clinicalYear,
            }));
          } else {
            if (!email || !password) {
              errEl.textContent = 'Email and password are required.';
              return false;
            }
            user = await MedTrack.Sync.login({ email, password });
            await syncAfterLogin(user);
          }
          MedTrack.Utils.toast(`Welcome, ${user.name}! You're logged in permanently.`, 'success');
          refreshShell();
          if (onDone) onDone();
          return true;
        } catch (err) {
          errEl.textContent = err.message || 'Authentication failed';
          return false;
        }
      },
    });
    renderBody(dlg);
    MedTrack.Sync.listLocalProfiles().then((list) => {
      if (list && list.length) {
        localProfiles = list;
        if (document.body.contains(dlg)) renderBody(dlg);
      }
    });
  }

  async function syncAfterLogin(user) {
    const snap = await MedTrack.Sync.pullFromServer();
    if (snap && snap.stores) {
      await MedTrack.DB.importAll(snap);
      await MedTrack.State.loadAll();
    } else if (user) {
      await MedTrack.State.saveItem('settings', Object.assign({}, MedTrack.State.data.settings, {
        studentName: user.name,
        clinicalYear: user.clinicalYear || MedTrack.State.data.settings.clinicalYear,
      }));
      await MedTrack.Sync.pushToServer();
    }
  }

  // Global Quick Search
  function setupGlobalSearch() {
    const input = document.getElementById('global-search-input');
    const resultsBox = document.getElementById('global-search-results');
    if (!input || !resultsBox) return;

    const { escapeHtml } = MedTrack.Utils;

    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      if (q.length < 2) {
        resultsBox.style.display = 'none';
        return;
      }
      const d = MedTrack.State.data;
      const hits = [];
      d.tasks.filter((t) => t.title.toLowerCase().includes(q)).slice(0, 4).forEach((t) => hits.push({ kind: 'Task', title: t.title, route: 'planner' }));
      d.topics.filter((t) => t.title.toLowerCase().includes(q)).slice(0, 4).forEach((t) => hits.push({ kind: 'Topic', title: t.title, route: 'revision' }));
      d.flashcards.filter((c) => c.front.toLowerCase().includes(q) || c.back.toLowerCase().includes(q)).slice(0, 3).forEach((c) => hits.push({ kind: 'Flashcard', title: c.front, route: 'flashcards' }));
      d.notes.filter((n) => n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)).slice(0, 4).forEach((n) => hits.push({ kind: 'Note', title: n.title, route: 'notes' }));
      d.clinicalCases.filter((c) => c.title.toLowerCase().includes(q)).slice(0, 3).forEach((c) => hits.push({ kind: 'Ward Case', title: c.title, route: 'clinical' }));

      if (!hits.length) {
        resultsBox.innerHTML = `<div style="padding:12px;text-align:center;font-size:12.5px;color:var(--text-muted);">No matches for "${escapeHtml(q)}"</div>`;
      } else {
        resultsBox.innerHTML = hits.map((h) => `
          <button class="search-result-item" data-sr-route="${h.route}">
            <span style="font-size:13px;font-weight:500;color:var(--text-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(h.title)}</span>
            <span class="badge badge-neutral">${h.kind}</span>
          </button>
        `).join('');
        resultsBox.querySelectorAll('[data-sr-route]').forEach((b) => {
          b.addEventListener('click', () => {
            resultsBox.style.display = 'none';
            input.value = '';
            navigate(b.getAttribute('data-sr-route'));
          });
        });
      }
      resultsBox.style.display = 'block';
    });

    document.addEventListener('click', (e) => {
      if (!input.contains(e.target) && !resultsBox.contains(e.target)) {
        resultsBox.style.display = 'none';
      }
    });
  }

  async function boot() {
    await MedTrack.DB.open();
    const syncInfo = await MedTrack.Sync.init();

    // If local backend has saved data for this user, hydrate IndexedDB; else seed realistic medical demo data if empty
    if (syncInfo.serverAvailable) {
      if (!syncInfo.user) {
        try { await MedTrack.Sync.resumeActiveUser(); } catch (_) {
          try { await MedTrack.Sync.loginDemo(); } catch (_) {}
        }
      }
      const serverSnap = await MedTrack.Sync.pullFromServer();
      if (serverSnap && serverSnap.stores) {
        await MedTrack.DB.importAll(serverSnap);
      } else {
        const seeded = await MedTrack.Seed.seedIfEmpty();
        if (seeded) await MedTrack.Sync.pushToServer();
      }
    } else {
      await MedTrack.Seed.seedIfEmpty();
    }

    await MedTrack.State.loadAll();

    // Shell Event Bindings
    const shell = document.getElementById('app-shell');
    document.getElementById('mobile-menu-btn').addEventListener('click', () => shell.classList.toggle('mobile-sidebar-open'));
    document.getElementById('sidebar-backdrop').addEventListener('click', closeMobileSidebar);
    document.getElementById('desktop-collapse-btn').addEventListener('click', () => {
      sidebarCollapsed = !sidebarCollapsed;
      shell.classList.toggle('sidebar-collapsed', sidebarCollapsed);
    });
    document.getElementById('brand-home-btn').addEventListener('click', () => navigate('dashboard'));

    document.getElementById('theme-toggle-btn').addEventListener('click', async () => {
      const cur = MedTrack.State.data.settings.theme === 'dark' ? 'dark' : 'light';
      const next = cur === 'dark' ? 'light' : 'dark';
      await MedTrack.State.saveItem('settings', Object.assign({}, MedTrack.State.data.settings, { theme: next }));
      refreshShell();
    });

    document.getElementById('color-theme-btn').addEventListener('click', openColorThemeModal);
    document.getElementById('study-timer-pill').addEventListener('click', openStudyTimerModal);
    document.getElementById('sync-status-pill').addEventListener('click', () => navigate('settings'));
    document.getElementById('sidebar-user-btn').addEventListener('click', () => openAuthModal(() => navigate(currentRoute)));

    setupGlobalSearch();

    MedTrack.State.subscribe((changeType) => {
      if (changeType === 'timer') {
        updateTimerPill();
      } else {
        renderNav();
      }
    });

    MedTrack.Sync.onStatusChange(() => refreshShell());

    // Initial Route from Hash
    const hashRoute = (global.location.hash || '').replace(/^#/, '');
    navigate(VIEW_MAP[hashRoute] ? hashRoute : 'dashboard');

    // First-time PC onboarding: if running locally with no personal account created yet, invite user to create theirs once
    if (syncInfo.serverAvailable) {
      try {
        const profiles = await MedTrack.Sync.listLocalProfiles();
        const hasPersonalAccount = profiles.some((p) => p.id !== 'usr_demo_maya');
        const skippedOnce = global.sessionStorage && global.sessionStorage.getItem('medtrack_skip_welcome') === '1';
        if (!hasPersonalAccount && !skippedOnce) {
          if (global.sessionStorage) global.sessionStorage.setItem('medtrack_skip_welcome', '1');
          openAuthModal(() => navigate(currentRoute), { defaultMode: 'register', welcomeMode: true });
        }
      } catch (_) {}
    }
  }

  MedTrack.App = {
    navigate,
    refreshShell,
    openModal,
    confirm,
    openStudyTimerModal,
    openColorThemeModal,
    openLogStudyModal,
    openAuthModal,
    boot,
  };

  document.addEventListener('DOMContentLoaded', boot);
})(window);
