/* ==========================================================================
   MEDTRACK – Settings, Account Authentication, Backup/Restore & Data Tools
   ========================================================================== */
(function (global) {
  'use strict';

  const MedTrack = (global.MedTrack = global.MedTrack || {});

  function render(container) {
    const { escapeHtml, toISODate } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;
    const settings = state.data.settings;
    const sync = MedTrack.Sync.getStatus();

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Settings, Account & Data Backup</h1>
          <p class="page-subtitle">Manage your clinical profile, persistence sync, full JSON backups, and optional AI configuration.</p>
        </div>
      </div>

      <div class="grid-2" style="align-items:start;">
        <!-- Student Profile & Preferences -->
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">${icon('user', 16)} Clinical Student Profile & Goals</h2>
          </div>
          <div class="card-body">
            <form id="settings-profile-form" class="form-grid">
              <div class="form-group full">
                <label class="form-label">Display Name <span class="req">*</span></label>
                <input class="form-input" name="studentName" value="${escapeHtml(settings.studentName || '')}" required/>
              </div>
              <div class="form-group">
                <label class="form-label">Training Stage / Year</label>
                <input class="form-input" name="clinicalYear" value="${escapeHtml(settings.clinicalYear || '')}" placeholder="e.g., MS4 – Clinical Clerkship"/>
              </div>
              <div class="form-group">
                <label class="form-label">Current Clinical Rotation</label>
                <input class="form-input" name="currentRotation" value="${escapeHtml(settings.currentRotation || '')}" placeholder="e.g., Internal Medicine"/>
              </div>
              <div class="form-group">
                <label class="form-label">Daily Study Goal (Hours)</label>
                <input type="number" step="0.5" min="0.5" max="16" class="form-input" name="dailyGoalHours" value="${settings.dailyGoalHours || 3.5}"/>
              </div>
              <div class="form-group">
                <label class="form-label">Weekly Study Goal (Hours)</label>
                <input type="number" step="1" min="1" max="100" class="form-input" name="weeklyGoalHours" value="${settings.weeklyGoalHours || 24}"/>
              </div>
              <div class="form-group">
                <label class="form-label">Appearance Theme</label>
                <select class="form-select" name="theme">
                  <option value="light" ${settings.theme !== 'dark' ? 'selected' : ''}>Clinical Light Mode</option>
                  <option value="dark" ${settings.theme === 'dark' ? 'selected' : ''}>Night Shift Dark Mode</option>
                </select>
              </div>
              <div class="form-group" style="justify-content:flex-end;">
                <label class="form-label">Color Palette</label>
                <button type="button" class="btn btn-secondary" id="st-open-colors">${icon('palette', 15)} Customize App Colors</button>
              </div>
              <div class="form-group full">
                <button type="submit" class="btn btn-primary">${icon('check', 15)} Save Profile & Preferences</button>
              </div>
            </form>
          </div>
        </div>

        <!-- Account Auth & Storage Status -->
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">${icon('shield', 16)} Account & Persistence Sync</h2>
            <span class="badge ${sync.serverAvailable ? 'badge-success' : 'badge-teal'}">
              ${sync.serverAvailable ? 'Local Server Active' : 'Local-First IndexedDB'}
            </span>
          </div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:14px;">
            <div style="padding:12px 14px;border-radius:var(--radius-sm);background:var(--bg-surface-2);border:1px solid var(--border-subtle);font-size:13px;">
              <div><strong>Storage Engine:</strong> ${MedTrack.DB.isFallback() ? 'Browser LocalStorage Fallback' : 'Browser IndexedDB (Persistent Binary & Structured DB)'}</div>
              <div style="margin-top:4px;"><strong>Backend Sync:</strong> ${sync.serverAvailable ? 'Connected to MEDTRACK Local Server (auto-saves to disk in /data/)' : 'Running offline (start via start-medtrack.bat to enable disk sync & multi-account auth)'}</div>
              <div style="margin-top:4px;"><strong>Signed in as:</strong> ${sync.user ? `${escapeHtml(sync.user.name)} (${escapeHtml(sync.user.email)})` : 'Local Guest Profile'}</div>
            </div>

            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-navy btn-sm" id="st-open-auth">${icon('user', 14)} ${sync.user ? 'Switch / Manage Account' : 'Sign In / Create Account'}</button>
              ${sync.serverAvailable ? `<button class="btn btn-secondary btn-sm" id="st-sync-now">${icon('refresh', 14)} Sync to Disk Now</button>` : ''}
              ${sync.serverAvailable ? `<button class="btn btn-secondary btn-sm" id="st-check-update">${icon('download', 14)} Check for App Updates</button>` : ''}
              ${sync.user ? `<button class="btn btn-secondary btn-sm" id="st-logout-btn">Sign Out</button>` : ''}
            </div>

            <div style="padding-top:12px;border-top:1px solid var(--border-subtle);">
              <h3 style="font-size:14px;margin-bottom:8px;">Backup & Restore Full Study Database</h3>
              <p style="font-size:12.5px;color:var(--text-secondary);margin-bottom:10px;">Export a complete JSON snapshot (subjects, tasks, flashcards, quizzes, clinical logs, notes, and attached PDFs/images) or restore from a previous backup.</p>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="btn btn-primary btn-sm" id="st-export-db">${icon('download', 14)} Download Full JSON Backup</button>
                <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                  ${icon('upload', 14)} Restore from Backup
                  <input type="file" id="st-import-db" accept=".json,application/json,text/plain" style="display:none;"/>
                </label>
              </div>
            </div>
          </div>
        </div>

        <!-- Optional BYOK AI Configuration for Note-to-Quiz -->
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">${icon('sparkles', 16)} Optional AI Question Drafting (BYOK)</h2>
          </div>
          <div class="card-body">
            <p style="font-size:12.5px;color:var(--text-secondary);margin-bottom:12px;">
              MEDTRACK includes an offline Note-to-Quiz extractor out of the box. Optionally, supply your own API key (stored locally on your device only) to draft clinical practice questions from your notes. AI drafts are always clearly marked <strong>unverified</strong> and instructed never to fabricate references.
            </p>
            <form id="settings-ai-form" class="form-grid">
              <div class="form-group">
                <label class="form-label">AI Provider</label>
                <select class="form-select" name="aiProvider">
                  <option value="none" ${!settings.aiProvider || settings.aiProvider === 'none' ? 'selected' : ''}>Offline Extractor Only (Default)</option>
                  <option value="gemini" ${settings.aiProvider === 'gemini' ? 'selected' : ''}>Google Gemini API</option>
                  <option value="openai" ${settings.aiProvider === 'openai' ? 'selected' : ''}>OpenAI API</option>
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Model Name</label>
                <input class="form-input" name="aiModel" value="${escapeHtml(settings.aiModel || 'gemini-2.5-flash')}" placeholder="gemini-2.5-flash or gpt-4o-mini"/>
              </div>
              <div class="form-group full">
                <label class="form-label">API Key (Stored locally in IndexedDB)</label>
                <input type="password" class="form-input" name="aiApiKey" value="${escapeHtml(settings.aiApiKey || '')}" placeholder="Optional API key..."/>
              </div>
              <div class="form-group full">
                <button type="submit" class="btn btn-secondary">${icon('check', 15)} Save AI Settings</button>
              </div>
            </form>
          </div>
        </div>

        <!-- Demo Data & Reset Management -->
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">${icon('refresh', 16)} Demo Data & Workspace Reset</h2>
          </div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:12px;">
            <p style="font-size:13px;color:var(--text-secondary);">
              Ready to replace the realistic medical demo data with your own clerkship curriculum? Export a backup first if needed, then start fresh or restore demo samples anytime.
            </p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <button class="btn btn-secondary" id="st-reset-demo">${icon('refresh', 15)} Reload Demo Data</button>
              <button class="btn btn-danger-soft" id="st-clear-all">${icon('trash', 15)} Clear Data (Start Fresh)</button>
            </div>
          </div>
        </div>
      </div>
    `;

    // Profile Save
    container.querySelector('#settings-profile-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const updated = Object.assign({}, settings, {
        studentName: String(fd.get('studentName') || 'Medical Student').trim(),
        clinicalYear: String(fd.get('clinicalYear') || '').trim(),
        currentRotation: String(fd.get('currentRotation') || '').trim(),
        dailyGoalHours: Math.max(0.5, Number(fd.get('dailyGoalHours') || 3.5)),
        weeklyGoalHours: Math.max(1, Number(fd.get('weeklyGoalHours') || 24)),
        theme: String(fd.get('theme') || 'light'),
      });
      await state.saveItem('settings', updated);
      MedTrack.Utils.toast('Profile and preferences saved', 'success');
      MedTrack.App.refreshShell();
      render(container);
    });

    // AI Config Save
    container.querySelector('#settings-ai-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      await state.saveItem('settings', Object.assign({}, settings, {
        aiProvider: String(fd.get('aiProvider') || 'none'),
        aiModel: String(fd.get('aiModel') || 'gemini-2.5-flash').trim(),
        aiApiKey: String(fd.get('aiApiKey') || '').trim(),
      }));
      MedTrack.Utils.toast('AI drafting settings saved locally', 'success');
    });

    // Color Customizer button
    const colorBtn = container.querySelector('#st-open-colors');
    if (colorBtn) colorBtn.addEventListener('click', () => MedTrack.App.openColorThemeModal());

    // Account & Sync Controls
    container.querySelector('#st-open-auth').addEventListener('click', () => MedTrack.App.openAuthModal(() => render(container)));

    const syncNowBtn = container.querySelector('#st-sync-now');
    if (syncNowBtn) {
      syncNowBtn.addEventListener('click', async () => {
        const ok = await MedTrack.Sync.pushToServer();
        MedTrack.Utils.toast(ok ? 'Synced database to local server disk!' : 'Sync failed — check server status.', ok ? 'success' : 'error');
        render(container);
      });
    }

    const checkUpdBtn = container.querySelector('#st-check-update');
    if (checkUpdBtn) {
      checkUpdBtn.addEventListener('click', async () => {
        checkUpdBtn.disabled = true;
        try {
          const res = await fetch('/api/update/check', { method: 'POST' });
          const info = await res.json();
          if (info && info.updateApplied) {
            MedTrack.Utils.toast(`Updated to v${info.latestVersion}! Reloading...`, 'success');
            setTimeout(() => window.location.reload(), 1200);
          } else if (info && info.lastError) {
            MedTrack.Utils.toast(`Update check offline: ${info.lastError}`, 'info');
          } else {
            MedTrack.Utils.toast(`You are on the latest version (v${(info && info.currentVersion) || '10'})!`, 'success');
          }
        } catch (_) {
          MedTrack.Utils.toast('Could not reach update server right now.', 'info');
        } finally {
          checkUpdBtn.disabled = false;
        }
      });
    }

    const logoutBtn = container.querySelector('#st-logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async () => {
        await MedTrack.Sync.logout();
        MedTrack.Utils.toast('Signed out', 'info');
        MedTrack.App.refreshShell();
        render(container);
      });
    }

    // Export & Import DB
    container.querySelector('#st-export-db').addEventListener('click', async () => {
      const snap = await MedTrack.DB.exportAll();
      MedTrack.Utils.downloadFile(`medtrack-backup-${toISODate()}.json`, JSON.stringify(snap, null, 2));
      MedTrack.Utils.toast('Full MEDTRACK backup downloaded!', 'success');
    });

    container.querySelector('#st-import-db').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const text = (await MedTrack.Utils.readFileAsText(file)).replace(/^\uFEFF/, '');
        const parsed = JSON.parse(text);
        MedTrack.App.confirm('Restore backup?', 'This will replace your current MEDTRACK workspace with the contents of this backup file.', async () => {
          await MedTrack.DB.importAll(parsed);
          await state.loadAll();
          MedTrack.Sync.schedulePush();
          MedTrack.Utils.toast('Backup restored successfully!', 'success');
          MedTrack.App.refreshShell();
          render(container);
        });
      } catch (err) {
        MedTrack.Utils.toast(`Invalid backup file: ${err.message}`, 'error');
      }
      e.target.value = '';
    });

    // Demo Reset & Clear
    container.querySelector('#st-reset-demo').addEventListener('click', () => {
      MedTrack.App.confirm('Reload medical demo data?', 'This replaces all current records with the realistic clinical demo dataset.', async () => {
        await MedTrack.Seed.resetToDemo();
        await state.loadAll();
        MedTrack.Sync.schedulePush();
        MedTrack.Utils.toast('Demo clinical study data restored', 'success');
        MedTrack.App.refreshShell();
        render(container);
      });
    });

    container.querySelector('#st-clear-all').addEventListener('click', () => {
      MedTrack.App.confirm('Clear all data and start fresh?', 'All demo/current tasks, notes, flashcards, quizzes, and clinical logs will be cleared. Your profile settings will be kept.', async () => {
        await MedTrack.Seed.clearToBlank(true);
        await state.loadAll();
        MedTrack.Sync.schedulePush();
        MedTrack.Utils.toast('Workspace cleared — ready for your own medical curriculum!', 'info');
        MedTrack.App.refreshShell();
        render(container);
      });
    });
  }

  MedTrack.Views = MedTrack.Views || {};
  MedTrack.Views.Settings = { render };
})(window);
