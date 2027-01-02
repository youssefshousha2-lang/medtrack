/* ==========================================================================
   MEDTRACK – Reactive Application State, Computed Metrics & Study Timer
   ========================================================================== */
(function (global) {
  'use strict';

  const MedTrack = (global.MedTrack = global.MedTrack || {});

  const data = {
    subjects: [],
    topics: [],
    tasks: [],
    flashcards: [],
    questions: [],
    quizSessions: [],
    clinicalCases: [],
    clinicalSkills: [],
    osceStations: [],
    clinicalLogs: [],
    notes: [],
    attachments: [],
    studyLogs: [],
    settings: {
      id: 'app_settings',
      studentName: 'Maya Lin',
      clinicalYear: 'MS4 – Clinical Clerkship',
      currentRotation: 'Internal Medicine & Cardiology',
      dailyGoalHours: 3.5,
      weeklyGoalHours: 24,
      theme: 'light',
      colorPreset: 'editorial_warm',
      customAccent: '#9796AA',
      customSidebar: '#ECE5D8',
      liquidBackdrop: 'aurora',
      liquidTint: '#38BDF8',
      liquidTint2: '#A855F7',
      liquidBlur: 22,
      liquidOpacity: 42,
      liquidSpecular: true,
      ambientFx: true,
      aiProvider: 'none',
      aiApiKey: '',
      aiModel: 'gemini-2.5-flash',
    },
  };

  const COLOR_PRESETS = [
    { id: 'editorial_warm',   name: 'Editorial Warm',       accent: '#9796AA', sidebar: '#ECE5D8', darkSidebar: '#140F0C', swatch: 'linear-gradient(135deg, #ECE5D8 0%, #F8F4ED 35%, #9796AA 68%, #22150D 100%)' },
    { id: 'teal_navy',        name: 'Clinical Teal & Navy', accent: '#0D9488', sidebar: '#0F2544', darkSidebar: '#09101D' },
    { id: 'gta',            name: 'GTA',                  accent: '#EC4899', sidebar: '#151026', darkSidebar: '#0E0B1A', swatch: 'linear-gradient(135deg, #254EDB 0%, #7C3AED 36%, #EC4899 70%, #F97316 100%)' },
    { id: 'crimson_desert',   name: 'Crimson Desert',       accent: '#C84B31', sidebar: '#1C1410', darkSidebar: '#120D0A', swatch: 'linear-gradient(135deg, #1F262E 0%, #7F1D1D 38%, #C84B31 72%, #D4A152 100%)' },
    { id: 'avatar_airbender', name: 'Avatar: Airbender',    accent: '#0EA5E9', sidebar: '#0D2235', darkSidebar: '#081523', swatch: 'linear-gradient(135deg, #0284C7 0%, #22D3EE 36%, #10B981 64%, #F59E0B 100%)' },
    { id: 'winter_frost',     name: 'Winter Frost',         accent: '#38BDF8', sidebar: '#0C1C2E', darkSidebar: '#071320', swatch: 'linear-gradient(135deg, #0F172A 0%, #0284C7 42%, #38BDF8 74%, #A7F3D0 100%)' },
    { id: 'harry_potter',     name: 'Harry Potter',         accent: '#D4AF37', sidebar: '#1A0F19', darkSidebar: '#100912', swatch: 'linear-gradient(135deg, #1E1B4B 0%, #7F1D1D 45%, #B91C1C 72%, #D4AF37 100%)' },
    { id: 'cyberpunk',        name: 'Cyberpunk',            accent: '#FACC15', sidebar: '#0B0E22', darkSidebar: '#060814', swatch: 'linear-gradient(135deg, #06B6D4 0%, #1E1B4B 35%, #EC4899 70%, #FACC15 100%)' },
    { id: 'assassins_creed',  name: "Assassin's Creed",     accent: '#DC2626', sidebar: '#1B1416', darkSidebar: '#110D10', swatch: 'linear-gradient(135deg, #0F172A 0%, #38BDF8 34%, #B91C1C 68%, #F59E0B 100%)' },
    { id: 'liquid_glass',     name: 'Liquid Glass',         accent: '#38BDF8', sidebar: '#111827', darkSidebar: '#0B1120', swatch: 'linear-gradient(135deg, rgba(255,255,255,0.92) 0%, #7DD3FC 36%, #C084FC 70%, #38BDF8 100%)' },
    { id: 'royal_blue',     name: 'Royal Blue & Slate',   accent: '#2563EB', sidebar: '#0F1E3D', darkSidebar: '#091224' },
    { id: 'emerald_scrubs', name: 'Emerald Scrubs',       accent: '#059669', sidebar: '#0A2520', darkSidebar: '#071714' },
    { id: 'violet_neuro',   name: 'Violet Neurology',     accent: '#7C3AED', sidebar: '#1C1433', darkSidebar: '#100B20' },
    { id: 'crimson_cardio', name: 'Crimson Cardiology',   accent: '#E11D48', sidebar: '#29111B', darkSidebar: '#170A10' },
    { id: 'amber_focus',    name: 'Warm Amber Focus',     accent: '#D97706', sidebar: '#24190C', darkSidebar: '#140E07' },
    { id: 'midnight_mono',  name: 'Obsidian Cyan',        accent: '#06B6D4', sidebar: '#111827', darkSidebar: '#090D16' },
  ];

  const LIQUID_BACKDROPS = [
    {
      id: 'aurora',
      name: 'Aurora Prism',
      preview: 'linear-gradient(135deg, #0EA5E9, #8B5CF6, #EC4899)',
      dark: 'radial-gradient(ellipse 68% 58% at 15% 18%, rgba(14, 165, 233, 0.56), transparent 60%), radial-gradient(ellipse 60% 54% at 84% 16%, rgba(168, 85, 247, 0.52), transparent 58%), radial-gradient(ellipse 58% 52% at 72% 84%, rgba(236, 72, 153, 0.38), transparent 62%), radial-gradient(ellipse 62% 55% at 24% 86%, rgba(20, 184, 166, 0.42), transparent 62%), linear-gradient(145deg, #070D1D 0%, #0F132A 50%, #110E24 100%)',
      light: 'radial-gradient(ellipse 65% 55% at 15% 18%, rgba(56, 189, 248, 0.42), transparent 60%), radial-gradient(ellipse 58% 52% at 85% 18%, rgba(192, 132, 252, 0.40), transparent 58%), radial-gradient(ellipse 58% 50% at 72% 85%, rgba(244, 114, 182, 0.30), transparent 62%), radial-gradient(ellipse 60% 52% at 24% 86%, rgba(45, 212, 191, 0.34), transparent 62%), linear-gradient(145deg, #E8F3FF 0%, #F3ECFF 52%, #EBF8FF 100%)',
    },
    {
      id: 'glacier',
      name: 'Glacier Mist',
      preview: 'linear-gradient(135deg, #0284C7, #38BDF8, #E0F2FE)',
      dark: 'radial-gradient(ellipse 70% 56% at 18% 20%, rgba(56, 189, 248, 0.52), transparent 62%), radial-gradient(ellipse 58% 52% at 82% 24%, rgba(186, 230, 253, 0.34), transparent 58%), radial-gradient(ellipse 64% 55% at 52% 88%, rgba(2, 132, 199, 0.48), transparent 62%), linear-gradient(155deg, #061325 0%, #0B2038 52%, #071728 100%)',
      light: 'radial-gradient(ellipse 68% 56% at 18% 20%, rgba(56, 189, 248, 0.38), transparent 62%), radial-gradient(ellipse 58% 52% at 82% 24%, rgba(125, 211, 252, 0.40), transparent 58%), radial-gradient(ellipse 64% 55% at 52% 88%, rgba(14, 165, 233, 0.28), transparent 62%), linear-gradient(155deg, #E2F2FE 0%, #F2F9FF 52%, #E0F2FE 100%)',
    },
    {
      id: 'opal',
      name: 'Sunset Opal',
      preview: 'linear-gradient(135deg, #FB7185, #F59E0B, #C084FC)',
      dark: 'radial-gradient(ellipse 68% 56% at 20% 22%, rgba(244, 63, 94, 0.46), transparent 60%), radial-gradient(ellipse 58% 54% at 82% 20%, rgba(245, 158, 11, 0.42), transparent 60%), radial-gradient(ellipse 62% 54% at 62% 86%, rgba(168, 85, 247, 0.46), transparent 62%), linear-gradient(145deg, #170B18 0%, #241222 52%, #130E22 100%)',
      light: 'radial-gradient(ellipse 68% 56% at 20% 22%, rgba(251, 113, 133, 0.34), transparent 60%), radial-gradient(ellipse 58% 54% at 82% 20%, rgba(251, 191, 36, 0.34), transparent 60%), radial-gradient(ellipse 62% 54% at 62% 86%, rgba(192, 132, 252, 0.34), transparent 62%), linear-gradient(145deg, #FFF0F3 0%, #FFF7E8 52%, #F6EEFF 100%)',
    },
    {
      id: 'emerald',
      name: 'Emerald Dew',
      preview: 'linear-gradient(135deg, #059669, #2DD4BF, #38BDF8)',
      dark: 'radial-gradient(ellipse 68% 58% at 18% 20%, rgba(16, 185, 129, 0.48), transparent 62%), radial-gradient(ellipse 58% 52% at 82% 22%, rgba(45, 212, 191, 0.40), transparent 58%), radial-gradient(ellipse 64% 55% at 50% 88%, rgba(14, 165, 233, 0.38), transparent 62%), linear-gradient(150deg, #051A17 0%, #092624 52%, #071923 100%)',
      light: 'radial-gradient(ellipse 68% 58% at 18% 20%, rgba(52, 211, 153, 0.36), transparent 62%), radial-gradient(ellipse 58% 52% at 82% 22%, rgba(45, 212, 191, 0.34), transparent 58%), radial-gradient(ellipse 64% 55% at 50% 88%, rgba(56, 189, 248, 0.30), transparent 62%), linear-gradient(150deg, #E5FCF5 0%, #ECFEFF 52%, #E6F8FF 100%)',
    },
    {
      id: 'obsidian',
      name: 'Midnight Chrome',
      preview: 'linear-gradient(135deg, #111827, #64748B, #E2E8F0)',
      dark: 'radial-gradient(ellipse 66% 54% at 22% 18%, rgba(148, 163, 184, 0.34), transparent 60%), radial-gradient(ellipse 56% 50% at 80% 24%, rgba(226, 232, 240, 0.22), transparent 58%), radial-gradient(ellipse 64% 56% at 48% 88%, rgba(56, 189, 248, 0.24), transparent 62%), linear-gradient(150deg, #05070B 0%, #0F141E 52%, #090D14 100%)',
      light: 'radial-gradient(ellipse 66% 54% at 22% 18%, rgba(148, 163, 184, 0.32), transparent 60%), radial-gradient(ellipse 56% 50% at 80% 24%, rgba(203, 213, 225, 0.38), transparent 58%), radial-gradient(ellipse 64% 56% at 48% 88%, rgba(125, 211, 252, 0.26), transparent 62%), linear-gradient(150deg, #EAEEF5 0%, #F8FAFC 52%, #E6EDF6 100%)',
    },
    {
      id: 'custom_mesh',
      name: 'Custom Mesh',
      preview: 'conic-gradient(from 0deg, #38BDF8, #A855F7, #EC4899, #F59E0B, #38BDF8)',
      dark: '',
      light: '',
    },
  ];

  const listeners = new Set();

  const TIMER_STORAGE_KEY = 'medtrack_timer_state_v2';

  // Live Pomodoro & Stopwatch Study Timer State (Timestamp-anchored, immune to tab sleep)
  const timer = {
    mode: 'pomodoro',         // 'pomodoro' | 'stopwatch'
    phase: 'focus',           // 'focus' | 'short_break' | 'long_break'
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    remainingSeconds: 25 * 60,
    totalPhaseSeconds: 25 * 60,
    elapsedFocusSeconds: 0,
    completedPomodoros: 0,
    soundEnabled: true,
    running: false,
    seconds: 0,               // used in stopwatch mode
    subjectId: '',
    activity: 'Pomodoro Focus Session',
    intervalId: null,
    targetEndAt: 0,           // wall-clock ms when current Pomodoro phase finishes
    stopwatchOriginAt: 0,     // wall-clock ms anchor for stopwatch
    lastSyncAt: 0,            // wall-clock ms of last focus delta accounting
    completing: false,
  };

  function persistTimerState() {
    try {
      global.localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify({
        mode: timer.mode,
        phase: timer.phase,
        focusMinutes: timer.focusMinutes,
        shortBreakMinutes: timer.shortBreakMinutes,
        longBreakMinutes: timer.longBreakMinutes,
        remainingSeconds: timer.remainingSeconds,
        totalPhaseSeconds: timer.totalPhaseSeconds,
        elapsedFocusSeconds: timer.elapsedFocusSeconds,
        completedPomodoros: timer.completedPomodoros,
        soundEnabled: timer.soundEnabled,
        running: timer.running,
        seconds: timer.seconds,
        subjectId: timer.subjectId,
        activity: timer.activity,
        targetEndAt: timer.targetEndAt,
        stopwatchOriginAt: timer.stopwatchOriginAt,
        lastSyncAt: timer.lastSyncAt,
      }));
    } catch (_) {}
  }

  function restoreTimerState() {
    try {
      const raw = global.localStorage.getItem(TIMER_STORAGE_KEY);
      if (!raw) return;
      const s = JSON.parse(raw);
      if (!s || typeof s !== 'object') return;
      timer.mode = s.mode === 'stopwatch' ? 'stopwatch' : 'pomodoro';
      timer.phase = ['focus', 'short_break', 'long_break'].includes(s.phase) ? s.phase : 'focus';
      timer.focusMinutes = Math.max(1, Math.min(180, Number(s.focusMinutes) || 25));
      timer.shortBreakMinutes = Math.max(1, Math.min(60, Number(s.shortBreakMinutes) || 5));
      timer.longBreakMinutes = Math.max(1, Math.min(60, Number(s.longBreakMinutes) || 15));
      timer.totalPhaseSeconds = Math.max(60, Number(s.totalPhaseSeconds) || getPhaseDurationSeconds(timer.phase));
      timer.remainingSeconds = Math.max(0, Math.min(timer.totalPhaseSeconds, Number(s.remainingSeconds ?? timer.totalPhaseSeconds)));
      timer.elapsedFocusSeconds = Math.max(0, Number(s.elapsedFocusSeconds) || 0);
      timer.completedPomodoros = Math.max(0, Number(s.completedPomodoros) || 0);
      timer.soundEnabled = s.soundEnabled !== false;
      timer.seconds = Math.max(0, Number(s.seconds) || 0);
      timer.subjectId = String(s.subjectId || '');
      timer.activity = String(s.activity || 'Pomodoro Focus Session');
      timer.targetEndAt = Number(s.targetEndAt) || 0;
      timer.stopwatchOriginAt = Number(s.stopwatchOriginAt) || 0;
      timer.lastSyncAt = Number(s.lastSyncAt) || Date.now();
      if (s.running) {
        if (timer.mode === 'pomodoro' && timer.targetEndAt > Date.now()) {
          timer.remainingSeconds = Math.max(1, Math.ceil((timer.targetEndAt - Date.now()) / 1000));
          timer.running = false;
          startTimer(timer.subjectId);
        } else if (timer.mode === 'pomodoro' && timer.targetEndAt > 0 && timer.targetEndAt <= Date.now()) {
          timer.remainingSeconds = 0;
          timer.running = false;
          timer.targetEndAt = 0;
          persistTimerState();
        } else if (timer.mode === 'stopwatch' && timer.stopwatchOriginAt > 0) {
          timer.seconds = Math.max(0, Math.floor((Date.now() - timer.stopwatchOriginAt) / 1000));
          timer.running = false;
          startTimer(timer.subjectId);
        }
      }
    } catch (_) {}
  }

  function sendTimerNotification(title, body) {
    try {
      if ('Notification' in global && global.Notification.permission === 'granted') {
        new global.Notification(title, { body, icon: 'assets/icon-192.png', silent: false });
      }
    } catch (_) {}
  }

  function hexToRgb(hex) {
    const clean = String(hex || '').replace('#', '').trim();
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { r: 13, g: 148, b: 136 };
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }

  function shiftHex(hex, delta) {
    const { r, g, b } = hexToRgb(hex);
    const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
    const toHex = (v) => clamp(v).toString(16).padStart(2, '0');
    return `#${toHex(r + delta)}${toHex(g + delta)}${toHex(b + delta)}`;
  }

  function playChime() {
    if (!timer.soundEnabled) return;
    try {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5 pleasant triad chime
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.14);
        gain.gain.setValueAtTime(0.001, ctx.currentTime + i * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.14, ctx.currentTime + i * 0.14 + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.14 + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + i * 0.14);
        osc.stop(ctx.currentTime + i * 0.14 + 0.48);
      });
    } catch (_) {}
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function emit(changeType = 'data') {
    for (const fn of listeners) {
      try { fn(changeType); } catch (e) { console.error(e); }
    }
  }

  async function loadAll() {
    const stores = MedTrack.DB.STORES;
    for (const s of stores) {
      const rows = await MedTrack.DB.getAll(s);
      if (s === 'settings') {
        const found = rows.find((r) => r.id === 'app_settings');
        if (found) data.settings = Object.assign({}, data.settings, found);
      } else {
        data[s] = rows;
      }
    }
    data.subjects.sort((a, b) => {
      const aArch = a.archived ? 1 : 0;
      const bArch = b.archived ? 1 : 0;
      if (aArch !== bArch) return aArch - bArch;
      const ao = a.priorityOrder != null ? Number(a.priorityOrder) : 500;
      const bo = b.priorityOrder != null ? Number(b.priorityOrder) : 500;
      if (ao !== bo) return ao - bo;
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
    data.tasks.sort((a, b) => (a.order || 0) - (b.order || 0));
    data.quizSessions.sort((a, b) => String(b.date).localeCompare(String(a.date)));
    data.clinicalCases.sort((a, b) => String(b.date).localeCompare(String(a.date)));
    data.clinicalLogs.sort((a, b) => String(b.date).localeCompare(String(a.date)));
    data.notes.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
    applyTheme(data.settings.theme || 'light');
    emit('load');
  }

  function applyTheme(theme) {
    const t = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    applyColorPalette(data.settings, t);
  }

  function applyColorPalette(settings, themeOverride) {
    const root = document.documentElement;
    const isDark = (themeOverride || (settings && settings.theme)) === 'dark';
    const presetId = (settings && settings.colorPreset) || 'editorial_warm';
    root.setAttribute('data-palette', presetId);

    let accent = '#9796AA';
    let sidebar = isDark ? '#140F0C' : '#ECE5D8';

    if (presetId === 'custom') {
      accent = (settings && settings.customAccent) || '#0D9488';
      sidebar = (settings && settings.customSidebar) || (isDark ? '#09101D' : '#0F2544');
    } else if (presetId === 'liquid_glass') {
      accent = (settings && settings.liquidTint) || '#38BDF8';
      sidebar = isDark ? '#0B1120' : '#111827';
    } else {
      const found = COLOR_PRESETS.find((p) => p.id === presetId) || COLOR_PRESETS[0];
      accent = found.accent;
      sidebar = isDark ? found.darkSidebar : found.sidebar;
    }

    // Apply live Liquid Glass customization variables
    if (presetId === 'liquid_glass') {
      const lgTint = (settings && settings.liquidTint) || '#38BDF8';
      const lgTint2 = (settings && settings.liquidTint2) || '#A855F7';
      const lgBlur = Math.max(8, Math.min(36, Number((settings && settings.liquidBlur) ?? 22)));
      const lgOpPct = Math.max(14, Math.min(82, Number((settings && settings.liquidOpacity) ?? 42)));
      const lgOp = lgOpPct / 100;
      const lgSpec = (settings && settings.liquidSpecular) !== false;
      const lgBackdropId = (settings && settings.liquidBackdrop) || 'aurora';
      const c1 = hexToRgb(lgTint);
      const c2 = hexToRgb(lgTint2);

      let meshBg = '';
      if (lgBackdropId === 'custom_mesh') {
        meshBg = isDark
          ? `radial-gradient(ellipse 68% 56% at 16% 20%, rgba(${c1.r}, ${c1.g}, ${c1.b}, 0.56), transparent 60%), radial-gradient(ellipse 62% 54% at 84% 20%, rgba(${c2.r}, ${c2.g}, ${c2.b}, 0.52), transparent 60%), radial-gradient(ellipse 64% 56% at 50% 88%, rgba(${c1.r}, ${c1.g}, ${c1.b}, 0.36), transparent 64%), linear-gradient(145deg, #070C18 0%, #101628 52%, #0A0E1B 100%)`
          : `radial-gradient(ellipse 68% 56% at 16% 20%, rgba(${c1.r}, ${c1.g}, ${c1.b}, 0.38), transparent 60%), radial-gradient(ellipse 62% 54% at 84% 20%, rgba(${c2.r}, ${c2.g}, ${c2.b}, 0.36), transparent 60%), radial-gradient(ellipse 64% 56% at 50% 88%, rgba(${c1.r}, ${c1.g}, ${c1.b}, 0.28), transparent 64%), linear-gradient(145deg, #EDF4FC 0%, #F7F2FF 52%, #EEF7FC 100%)`;
      } else {
        const bObj = LIQUID_BACKDROPS.find((b) => b.id === lgBackdropId) || LIQUID_BACKDROPS[0];
        meshBg = isDark ? bObj.dark : bObj.light;
      }

      root.setAttribute('data-liquid-specular', lgSpec ? 'on' : 'off');
      root.style.setProperty('--lg-blur', `${lgBlur}px`);
      root.style.setProperty('--lg-tint-rgb', `${c1.r}, ${c1.g}, ${c1.b}`);
      root.style.setProperty('--lg-tint2-rgb', `${c2.r}, ${c2.g}, ${c2.b}`);
      root.style.setProperty('--lg-backdrop', meshBg);
      if (isDark) {
        root.style.setProperty('--lg-surface', `rgba(15, 22, 36, ${lgOp.toFixed(2)})`);
        root.style.setProperty('--lg-surface-2', `rgba(24, 34, 54, ${Math.min(0.88, lgOp + 0.08).toFixed(2)})`);
        root.style.setProperty('--lg-surface-3', `rgba(36, 49, 74, ${Math.min(0.92, lgOp + 0.14).toFixed(2)})`);
        root.style.setProperty('--lg-sidebar', `rgba(11, 17, 30, ${Math.min(0.86, lgOp + 0.18).toFixed(2)})`);
      } else {
        root.style.setProperty('--lg-surface', `rgba(255, 255, 255, ${Math.min(0.88, lgOp + 0.12).toFixed(2)})`);
        root.style.setProperty('--lg-surface-2', `rgba(255, 255, 255, ${Math.min(0.92, lgOp + 0.22).toFixed(2)})`);
        root.style.setProperty('--lg-surface-3', `rgba(241, 246, 253, ${Math.min(0.94, lgOp + 0.26).toFixed(2)})`);
        root.style.setProperty('--lg-sidebar', `rgba(15, 23, 42, ${Math.min(0.86, lgOp + 0.30).toFixed(2)})`);
      }
    } else {
      root.removeAttribute('data-liquid-specular');
    }

    const { r, g, b } = hexToRgb(accent);
    const accentMain = isDark ? shiftHex(accent, 14) : accent;
    const accentHover = shiftHex(accent, isDark ? -6 : -18);
    const accentLight = shiftHex(accent, 36);
    const sidebarHover = shiftHex(sidebar, 16);
    const sidebarActive = shiftHex(sidebar, 28);

    root.style.setProperty('--accent-primary', accentMain);
    root.style.setProperty('--accent-primary-hover', accentHover);
    root.style.setProperty('--accent-primary-soft', `rgba(${r}, ${g}, ${b}, ${isDark ? 0.16 : 0.11})`);
    root.style.setProperty('--border-focus', accentMain);
    root.style.setProperty('--teal-400', accentLight);
    root.style.setProperty('--teal-500', accentMain);
    root.style.setProperty('--teal-600', accent);
    root.style.setProperty('--teal-700', shiftHex(accent, -22));
    root.style.setProperty('--teal-50', `rgba(${r}, ${g}, ${b}, ${isDark ? 0.13 : 0.08})`);
    root.style.setProperty('--teal-100', `rgba(${r}, ${g}, ${b}, ${isDark ? 0.24 : 0.18})`);

    if (presetId === 'editorial_warm') {
      root.style.setProperty('--bg-sidebar', isDark ? '#140F0C' : '#ECE5D8');
      root.style.setProperty('--bg-sidebar-hover', isDark ? 'rgba(255, 248, 240, 0.07)' : 'rgba(34, 21, 13, 0.06)');
      root.style.setProperty('--bg-sidebar-active', isDark ? '#8C8BA1' : '#9796AA');
      root.style.setProperty('--navy-900', isDark ? '#241710' : '#22150D');
    } else {
      root.style.setProperty('--bg-sidebar', sidebar);
      root.style.setProperty('--bg-sidebar-hover', sidebarHover);
      root.style.setProperty('--bg-sidebar-active', sidebarActive);
      root.style.setProperty('--navy-900', sidebar);
    }

    if (MedTrack.Ambient && typeof MedTrack.Ambient.refresh === 'function') {
      MedTrack.Ambient.refresh();
    }
  }

  async function saveItem(store, item) {
    await MedTrack.DB.put(store, item);
    if (store === 'settings') {
      data.settings = Object.assign({}, data.settings, item);
      applyTheme(data.settings.theme);
    } else {
      const idx = data[store].findIndex((x) => x.id === item.id);
      if (idx >= 0) data[store][idx] = item;
      else data[store].push(item);
      if (store === 'subjects') {
        data.subjects.sort((a, b) => {
          const aArch = a.archived ? 1 : 0;
          const bArch = b.archived ? 1 : 0;
          if (aArch !== bArch) return aArch - bArch;
          const ao = a.priorityOrder != null ? Number(a.priorityOrder) : 500;
          const bo = b.priorityOrder != null ? Number(b.priorityOrder) : 500;
          if (ao !== bo) return ao - bo;
          return String(a.name || '').localeCompare(String(b.name || ''));
        });
      }
      if (store === 'tasks') data.tasks.sort((a, b) => (a.order || 0) - (b.order || 0));
      if (store === 'quizSessions') data.quizSessions.sort((a, b) => String(b.date).localeCompare(String(a.date)));
      if (store === 'clinicalCases') data.clinicalCases.sort((a, b) => String(b.date).localeCompare(String(a.date)));
      if (store === 'clinicalLogs') data.clinicalLogs.sort((a, b) => String(b.date).localeCompare(String(a.date)));
      if (store === 'notes') data.notes.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
    }
    MedTrack.Sync.schedulePush();
    emit(store);
    return item;
  }

  async function bulkSave(store, items) {
    await MedTrack.DB.bulkPut(store, items);
    for (const item of items) {
      const idx = data[store].findIndex((x) => x.id === item.id);
      if (idx >= 0) data[store][idx] = item;
      else data[store].push(item);
    }
    if (store === 'tasks') data.tasks.sort((a, b) => (a.order || 0) - (b.order || 0));
    MedTrack.Sync.schedulePush();
    emit(store);
  }

  async function deleteItem(store, id) {
    await MedTrack.DB.remove(store, id);
    if (Array.isArray(data[store])) {
      data[store] = data[store].filter((x) => x.id !== id);
    }
    MedTrack.Sync.schedulePush();
    emit(store);
  }

  async function deleteSubjectCascade(subjectId) {
    await deleteItem('subjects', subjectId);
    const topicIds = data.topics.filter((t) => t.subjectId === subjectId).map((t) => t.id);
    for (const tId of topicIds) await deleteTopicCascade(tId);
    const orphanTasks = data.tasks.filter((t) => t.subjectId === subjectId);
    for (const tk of orphanTasks) await deleteItem('tasks', tk.id);
    const orphanCards = data.flashcards.filter((c) => c.subjectId === subjectId);
    for (const c of orphanCards) await deleteItem('flashcards', c.id);
    const orphanQs = data.questions.filter((q) => q.subjectId === subjectId);
    for (const q of orphanQs) await deleteItem('questions', q.id);
  }

  async function deleteTopicCascade(topicId) {
    await deleteItem('topics', topicId);
    const tTasks = data.tasks.filter((t) => t.topicId === topicId);
    for (const tk of tTasks) await deleteItem('tasks', tk.id);
  }

  async function logStudySession({ minutes, subjectId = '', activity = 'Study Session', date = null }) {
    const mins = Math.max(1, Math.round(Number(minutes) || 0));
    const entry = {
      id: MedTrack.Utils.uid('log'),
      date: date || MedTrack.Utils.toISODate(),
      minutes: mins,
      subjectId,
      activity: activity.trim() || 'Study Session',
      createdAt: new Date().toISOString(),
    };
    return saveItem('studyLogs', entry);
  }

  // Pomodoro & Stopwatch Timer Controls (Wall-Clock Synced – Never Stalls in Background Tabs)
  function getPhaseDurationSeconds(phase) {
    if (phase === 'short_break') return Math.max(1, Number(timer.shortBreakMinutes || 5)) * 60;
    if (phase === 'long_break') return Math.max(1, Number(timer.longBreakMinutes || 15)) * 60;
    return Math.max(1, Number(timer.focusMinutes || 25)) * 60;
  }

  function setTimerMode(mode) {
    pauseTimer();
    timer.mode = mode === 'stopwatch' ? 'stopwatch' : 'pomodoro';
    if (timer.mode === 'pomodoro') {
      timer.totalPhaseSeconds = getPhaseDurationSeconds(timer.phase);
      if (timer.remainingSeconds <= 0 || timer.remainingSeconds > timer.totalPhaseSeconds) {
        timer.remainingSeconds = timer.totalPhaseSeconds;
      }
    }
    persistTimerState();
    emit('timer');
  }

  function setPomodoroPreset(focusMins, shortMins, longMins) {
    pauseTimer();
    timer.mode = 'pomodoro';
    timer.focusMinutes = Math.max(1, Math.min(180, Number(focusMins) || 25));
    timer.shortBreakMinutes = Math.max(1, Math.min(60, Number(shortMins) || 5));
    if (longMins != null) timer.longBreakMinutes = Math.max(1, Math.min(60, Number(longMins) || 15));
    timer.phase = 'focus';
    timer.totalPhaseSeconds = getPhaseDurationSeconds('focus');
    timer.remainingSeconds = timer.totalPhaseSeconds;
    timer.elapsedFocusSeconds = 0;
    persistTimerState();
    emit('timer');
  }

  function switchPomodoroPhase(phase) {
    pauseTimer();
    timer.mode = 'pomodoro';
    timer.phase = phase;
    timer.totalPhaseSeconds = getPhaseDurationSeconds(phase);
    timer.remainingSeconds = timer.totalPhaseSeconds;
    if (phase === 'focus') timer.elapsedFocusSeconds = 0;
    persistTimerState();
    emit('timer');
  }

  async function handlePomodoroComplete() {
    if (timer.completing) return;
    timer.completing = true;
    try {
      pauseTimer();
      playChime();
      if (timer.phase === 'focus') {
        const minsLogged = Math.max(1, Math.round(timer.totalPhaseSeconds / 60));
        timer.completedPomodoros += 1;
        timer.elapsedFocusSeconds = 0;
        try {
          await logStudySession({
            minutes: minsLogged,
            subjectId: timer.subjectId,
            activity: `${timer.activity || 'Pomodoro Focus'} (${minsLogged}m)`,
          });
        } catch (err) {
          console.error('Timer auto-log error:', err);
        }
        const nextPhase = timer.completedPomodoros % 4 === 0 ? 'long_break' : 'short_break';
        timer.phase = nextPhase;
        timer.totalPhaseSeconds = getPhaseDurationSeconds(nextPhase);
        timer.remainingSeconds = timer.totalPhaseSeconds;
        const msg = `Pomodoro #${timer.completedPomodoros} complete! Logged ${minsLogged}m — time for a ${nextPhase === 'long_break' ? 'Long Break' : 'Short Break'}!`;
        MedTrack.Utils.toast(msg, 'success', 5500);
        sendTimerNotification('MEDTRACK Pomodoro Complete', msg);
      } else {
        timer.phase = 'focus';
        timer.totalPhaseSeconds = getPhaseDurationSeconds('focus');
        timer.remainingSeconds = timer.totalPhaseSeconds;
        const msg = 'Break finished! Ready for your next Pomodoro focus block.';
        MedTrack.Utils.toast(msg, 'info', 4500);
        sendTimerNotification('MEDTRACK Break Finished', msg);
      }
      persistTimerState();
      emit('timer');
    } finally {
      timer.completing = false;
    }
  }

  function syncTimerClock() {
    if (!timer.running || timer.completing) return;
    const now = Date.now();
    if (timer.mode === 'pomodoro') {
      if (!timer.targetEndAt) {
        timer.targetEndAt = now + Math.max(1, timer.remainingSeconds) * 1000;
      }
      const nextRem = Math.max(0, Math.ceil((timer.targetEndAt - now) / 1000));
      if (timer.phase === 'focus' && timer.lastSyncAt > 0) {
        const elapsedDelta = Math.max(0, Math.floor((now - timer.lastSyncAt) / 1000));
        if (elapsedDelta > 0) {
          timer.elapsedFocusSeconds = Math.min(timer.totalPhaseSeconds, timer.elapsedFocusSeconds + elapsedDelta);
          timer.lastSyncAt += elapsedDelta * 1000;
        }
      }
      if (nextRem !== timer.remainingSeconds) {
        timer.remainingSeconds = nextRem;
        persistTimerState();
        emit('timer');
      }
      if (timer.remainingSeconds <= 0) {
        handlePomodoroComplete();
      }
    } else {
      if (!timer.stopwatchOriginAt) {
        timer.stopwatchOriginAt = now - timer.seconds * 1000;
      }
      const nextSec = Math.max(0, Math.floor((now - timer.stopwatchOriginAt) / 1000));
      if (nextSec !== timer.seconds) {
        timer.seconds = nextSec;
        persistTimerState();
        emit('timer');
      }
    }
  }

  function startTimer(subjectId) {
    if (subjectId !== undefined) timer.subjectId = subjectId;
    if (timer.running) {
      syncTimerClock();
      return;
    }
    if (timer.mode === 'pomodoro' && timer.remainingSeconds <= 0) {
      timer.totalPhaseSeconds = getPhaseDurationSeconds(timer.phase);
      timer.remainingSeconds = timer.totalPhaseSeconds;
    }
    const now = Date.now();
    if (timer.mode === 'pomodoro') {
      timer.targetEndAt = now + timer.remainingSeconds * 1000;
      timer.lastSyncAt = now;
    } else {
      timer.stopwatchOriginAt = now - timer.seconds * 1000;
    }
    timer.running = true;
    if (timer.intervalId) clearInterval(timer.intervalId);
    // 250ms wall-clock check ensures crisp zero-drift transitions
    timer.intervalId = setInterval(syncTimerClock, 250);
    // Gently request notification permission once on user Start click
    try {
      if ('Notification' in global && global.Notification.permission === 'default') {
        global.Notification.requestPermission().catch(() => {});
      }
    } catch (_) {}
    persistTimerState();
    emit('timer');
  }

  function pauseTimer() {
    if (timer.running) syncTimerClock();
    timer.running = false;
    timer.targetEndAt = 0;
    timer.stopwatchOriginAt = 0;
    timer.lastSyncAt = 0;
    if (timer.intervalId) {
      clearInterval(timer.intervalId);
      timer.intervalId = null;
    }
    persistTimerState();
    emit('timer');
  }

  async function stopAndSaveTimer(activity = 'Focused Study Session') {
    pauseTimer();
    const rawSecs = timer.mode === 'pomodoro' ? timer.elapsedFocusSeconds : timer.seconds;
    const mins = Math.max(1, Math.round(rawSecs / 60));
    const hadSeconds = rawSecs >= 10;
    timer.seconds = 0;
    timer.elapsedFocusSeconds = 0;
    if (timer.mode === 'pomodoro') {
      timer.totalPhaseSeconds = getPhaseDurationSeconds(timer.phase);
      timer.remainingSeconds = timer.totalPhaseSeconds;
    }
    persistTimerState();
    emit('timer');
    if (hadSeconds) {
      await logStudySession({ minutes: mins, subjectId: timer.subjectId, activity });
      return mins;
    }
    return 0;
  }

  function resetTimer() {
    pauseTimer();
    timer.seconds = 0;
    timer.elapsedFocusSeconds = 0;
    if (timer.mode === 'pomodoro') {
      timer.totalPhaseSeconds = getPhaseDurationSeconds(timer.phase);
      timer.remainingSeconds = timer.totalPhaseSeconds;
    }
    persistTimerState();
    emit('timer');
  }

  // Immediately re-sync wall clock when returning from another app/tab or waking PC/iPhone
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && timer.running) syncTimerClock();
    });
  }
  if (typeof global !== 'undefined' && global.addEventListener) {
    global.addEventListener('focus', () => {
      if (timer.running) syncTimerClock();
    });
    global.addEventListener('pageshow', () => {
      if (timer.running) syncTimerClock();
    });
  }

  // Lookup Helpers
  function getSubject(id) {
    return data.subjects.find((s) => s.id === id) || null;
  }

  function getTopic(id) {
    return data.topics.find((t) => t.id === id) || null;
  }

  // Live Computed Analytics & Dashboard Metrics
  function getMetrics() {
    const { toISODate, addDays } = MedTrack.Utils;
    const today = toISODate();
    const tomorrow = addDays(today, 1);
    const weekStart = addDays(today, -6);

    const archivedSubIds = new Set(data.subjects.filter((s) => !!s.archived).map((s) => s.id));
    const isTaskActive = (t) => !archivedSubIds.has(t.subjectId);

    const topicsTotal = data.topics.length;
    const completedTopics = data.topics.filter((t) => t.status === 'completed');
    const inProgressTopics = data.topics.filter((t) => t.status === 'in_progress');
    const notStartedTopics = data.topics.filter((t) => t.status === 'not_started');
    const pendingTopics = data.topics.filter((t) => t.status !== 'completed');

    const tasksTotal = data.tasks.length;
    const completedTasks = data.tasks.filter((t) => t.status === 'completed');
    const inProgressTasks = data.tasks.filter((t) => t.status === 'in_progress');
    const notStartedTasks = data.tasks.filter((t) => t.status === 'not_started');
    const overdueTasks = data.tasks.filter((t) => t.status !== 'completed' && t.deadline && t.deadline < today);

    // Focused daily lists (ONLY active/non-archived rotations, unfinished first, completed sunk to bottom)
    const sortDoneBottom = (a, b) => {
      const ad = a.status === 'completed' ? 1 : 0;
      const bd = b.status === 'completed' ? 1 : 0;
      if (ad !== bd) return ad - bd;
      return (a.order || 0) - (b.order || 0);
    };

    const todayTasks = data.tasks
      .filter((t) => isTaskActive(t) && t.deadline === today)
      .sort(sortDoneBottom);

    const overdueActiveTasks = data.tasks
      .filter((t) => isTaskActive(t) && t.status !== 'completed' && t.deadline && t.deadline < today)
      .sort((a, b) => String(b.deadline).localeCompare(String(a.deadline)) || (a.order || 0) - (b.order || 0));

    const tomorrowTasks = data.tasks
      .filter((t) => isTaskActive(t) && t.deadline === tomorrow)
      .sort(sortDoneBottom);

    // Overall completion combines topics and tasks
    let overallCompletionPct = 0;
    if (tasksTotal > 0 && topicsTotal > 0) {
      const taskPct = (completedTasks.length / tasksTotal) * 100;
      const topicPct = (completedTopics.length / topicsTotal) * 100;
      overallCompletionPct = Math.round((taskPct * 0.55) + (topicPct * 0.45));
    } else if (topicsTotal > 0) {
      overallCompletionPct = Math.round((completedTopics.length / topicsTotal) * 100);
    } else if (tasksTotal > 0) {
      overallCompletionPct = Math.round((completedTasks.length / tasksTotal) * 100);
    }

    // Study Hours (Today & Last 7 days)
    const dailyStudyMinutes = data.studyLogs
      .filter((l) => l.date === today)
      .reduce((sum, l) => sum + (Number(l.minutes) || 0), 0);
    const weeklyStudyMinutes = data.studyLogs
      .filter((l) => l.date >= weekStart && l.date <= today)
      .reduce((sum, l) => sum + (Number(l.minutes) || 0), 0);

    // Study Streak (consecutive days with logged study or completed task or quiz)
    const activeDates = new Set();
    data.studyLogs.forEach((l) => { if (l.date && l.minutes > 0) activeDates.add(l.date); });
    data.tasks.forEach((t) => { if (t.completedAt) activeDates.add(String(t.completedAt).slice(0, 10)); });
    data.quizSessions.forEach((q) => { if (q.date) activeDates.add(String(q.date).slice(0, 10)); });

    let studyStreak = 0;
    let cursor = today;
    if (!activeDates.has(today) && activeDates.has(addDays(today, -1))) {
      cursor = addDays(today, -1);
    }
    while (activeDates.has(cursor)) {
      studyStreak += 1;
      cursor = addDays(cursor, -1);
    }

    // Flashcard Stats
    const dueFlashcards = data.flashcards.filter((c) => MedTrack.SRS.isCardDue(c, today));
    const flaggedFlashcards = data.flashcards.filter((c) => !!c.flagged);
    const masteredFlashcards = data.flashcards.filter((c) => MedTrack.SRS.getCardMastery(c) === 'mastered');
    const difficultFlashcards = data.flashcards.filter((c) => MedTrack.SRS.getCardMastery(c) === 'difficult');
    const learningFlashcards = data.flashcards.filter((c) => MedTrack.SRS.getCardMastery(c) === 'learning');
    const newFlashcards = data.flashcards.filter((c) => MedTrack.SRS.getCardMastery(c) === 'new');

    const totalCardReviews = data.flashcards.reduce((s, c) => s + (Number(c.totalReviews) || 0), 0);
    const totalCardCorrect = data.flashcards.reduce((s, c) => s + (Number(c.correctReviews) || 0), 0);
    const flashcardRetentionPct = totalCardReviews > 0 ? Math.round((totalCardCorrect / totalCardReviews) * 100) : 0;

    // Quiz Performance by Subject and Topic
    const subjectQuizStats = {};
    const topicQuizStats = {};

    for (const session of data.quizSessions) {
      for (const ans of session.answers || []) {
        if (ans.subjectId) {
          subjectQuizStats[ans.subjectId] = subjectQuizStats[ans.subjectId] || { attempts: 0, correct: 0 };
          subjectQuizStats[ans.subjectId].attempts += 1;
          if (ans.correct) subjectQuizStats[ans.subjectId].correct += 1;
        }
        if (ans.topicId) {
          topicQuizStats[ans.topicId] = topicQuizStats[ans.topicId] || { attempts: 0, correct: 0 };
          topicQuizStats[ans.topicId].attempts += 1;
          if (ans.correct) topicQuizStats[ans.topicId].correct += 1;
        }
      }
    }
    Object.values(subjectQuizStats).forEach((s) => {
      s.accuracy = s.attempts ? Math.round((s.correct / s.attempts) * 100) : 0;
    });
    Object.values(topicQuizStats).forEach((s) => {
      s.accuracy = s.attempts ? Math.round((s.correct / s.attempts) * 100) : 0;
    });

    // Flashcard Difficulty per Topic
    const topicCardStats = {};
    for (const c of data.flashcards) {
      if (!c.topicId) continue;
      topicCardStats[c.topicId] = topicCardStats[c.topicId] || { total: 0, difficult: 0, mastered: 0 };
      topicCardStats[c.topicId].total += 1;
      const m = MedTrack.SRS.getCardMastery(c);
      if (m === 'difficult') topicCardStats[c.topicId].difficult += 1;
      if (m === 'mastered') topicCardStats[c.topicId].mastered += 1;
    }

    // Subject Breakdown
    const subjectStats = data.subjects.map((sub) => {
      const subTopics = data.topics.filter((t) => t.subjectId === sub.id);
      const subCompletedTopics = subTopics.filter((t) => t.status === 'completed');
      const subTasks = data.tasks.filter((t) => t.subjectId === sub.id);
      const subCompletedTasks = subTasks.filter((t) => t.status === 'completed');
      const subCards = data.flashcards.filter((c) => c.subjectId === sub.id);
      const subReviews = subCards.reduce((s, c) => s + (c.totalReviews || 0), 0);
      const subCorrect = subCards.reduce((s, c) => s + (c.correctReviews || 0), 0);
      const cardRetention = subReviews ? Math.round((subCorrect / subReviews) * 100) : null;
      const quizAcc = subjectQuizStats[sub.id] ? subjectQuizStats[sub.id].accuracy : null;

      let completionPct = 0;
      if (subTopics.length && subTasks.length) {
        completionPct = Math.round(((subCompletedTopics.length / subTopics.length) * 50) + ((subCompletedTasks.length / subTasks.length) * 50));
      } else if (subTopics.length) {
        completionPct = Math.round((subCompletedTopics.length / subTopics.length) * 100);
      } else if (subTasks.length) {
        completionPct = Math.round((subCompletedTasks.length / subTasks.length) * 100);
      }

      // Composite strength score
      const parts = [completionPct];
      if (quizAcc !== null) parts.push(quizAcc);
      if (cardRetention !== null) parts.push(cardRetention);
      const strengthScore = Math.round(parts.reduce((a, b) => a + b, 0) / parts.length);

      const isFinishedOrArchived = !!sub.archived || (subTasks.length > 0 && subCompletedTasks.length === subTasks.length);

      return {
        subject: sub,
        topicsTotal: subTopics.length,
        topicsCompleted: subCompletedTopics.length,
        tasksTotal: subTasks.length,
        tasksCompleted: subCompletedTasks.length,
        completionPct,
        quizAccuracy: quizAcc,
        quizAttempts: subjectQuizStats[sub.id] ? subjectQuizStats[sub.id].attempts : 0,
        cardCount: subCards.length,
        cardRetention,
        strengthScore,
        isCompletedOrArchived: isFinishedOrArchived,
      };
    }).sort((a, b) => {
      const ad = a.isCompletedOrArchived ? 1 : 0;
      const bd = b.isCompletedOrArchived ? 1 : 0;
      if (ad !== bd) return ad - bd;
      const ao = a.subject.priorityOrder != null ? Number(a.subject.priorityOrder) : 500;
      const bo = b.subject.priorityOrder != null ? Number(b.subject.priorityOrder) : 500;
      if (ao !== bo) return ao - bo;
      return String(a.subject.name || '').localeCompare(String(b.subject.name || ''));
    });

    // Intelligent Revision Queue (active rotations prioritized first; archived rotations pushed to bottom)
    const revisionItems = data.topics.map((topic) => {
      const sub = getSubject(topic.subjectId);
      const evalRes = MedTrack.SRS.evaluateTopicRevisionStatus(topic, {
        topicQuizStats,
        topicCardStats,
      });
      return Object.assign({ topic, subject: sub, isArchived: !!(sub && sub.archived) }, evalRes);
    });

    revisionItems.sort((a, b) => {
      if (a.isArchived !== b.isArchived) return a.isArchived ? 1 : -1;
      if (b.urgency !== a.urgency) return b.urgency - a.urgency;
      return String(a.topic.nextRevisionDate || '9999').localeCompare(String(b.topic.nextRevisionDate || '9999'));
    });

    const activeRevisions = revisionItems.filter((r) => !r.isArchived);

    const upcomingRevisions = activeRevisions
      .filter((r) => r.topic.nextRevisionDate || r.needsRevision)
      .sort((a, b) => String(a.topic.nextRevisionDate || today).localeCompare(String(b.topic.nextRevisionDate || today)));

    const dueRevisions = activeRevisions.filter(
      (r) => (r.topic.nextRevisionDate && r.topic.nextRevisionDate <= today) || r.urgency >= 40
    );

    const weakTopics = activeRevisions.filter((r) => r.isWeak);

    // Clinical Skills Summary
    const skillsSummary = {
      total: data.clinicalSkills.length,
      competent: data.clinicalSkills.filter((s) => s.status === 'competent').length,
      practiced: data.clinicalSkills.filter((s) => s.status === 'practiced').length,
      notPracticed: data.clinicalSkills.filter((s) => s.status === 'not_practiced').length,
    };

    const avgQuizScore = data.quizSessions.length
      ? Math.round(data.quizSessions.reduce((s, q) => s + (q.scorePct || 0), 0) / data.quizSessions.length)
      : 0;

    return {
      today,
      topicsTotal,
      completedTopics,
      inProgressTopics,
      notStartedTopics,
      pendingTopics,
      tasksTotal,
      completedTasks,
      inProgressTasks,
      notStartedTasks,
      overdueTasks,
      todayTasks,
      overdueActiveTasks,
      tomorrowTasks,
      overallCompletionPct,
      dailyStudyMinutes,
      weeklyStudyMinutes,
      dailyStudyHours: Number((dailyStudyMinutes / 60).toFixed(1)),
      weeklyStudyHours: Number((weeklyStudyMinutes / 60).toFixed(1)),
      studyStreak,
      dueFlashcards,
      flaggedFlashcards,
      masteredFlashcards,
      difficultFlashcards,
      learningFlashcards,
      newFlashcards,
      flashcardRetentionPct,
      subjectQuizStats,
      topicQuizStats,
      topicCardStats,
      subjectStats,
      revisionItems,
      upcomingRevisions,
      dueRevisions,
      weakTopics,
      skillsSummary,
      avgQuizScore,
    };
  }

  MedTrack.State = {
    data,
    timer,
    COLOR_PRESETS,
    LIQUID_BACKDROPS,
    subscribe,
    emit,
    loadAll,
    applyTheme,
    applyColorPalette,
    saveItem,
    bulkSave,
    deleteItem,
    deleteSubjectCascade,
    deleteTopicCascade,
    logStudySession,
    setTimerMode,
    setPomodoroPreset,
    switchPomodoroPhase,
    startTimer,
    pauseTimer,
    stopAndSaveTimer,
    resetTimer,
    syncTimerClock,
    restoreTimerState,
    persistTimerState,
    getSubject,
    getTopic,
    getMetrics,
  };
})(window);
