/* ==========================================================================
   MEDTRACK – Clinical Training & OSCE Section
   Ward Cases, Clinical Skills Matrix (Not Practiced/Practiced/Competent),
   Timed OSCE Stations with Rubrics, and History/Exam/Reasoning Logs
   ========================================================================== */
(function (global) {
  'use strict';

  const MedTrack = (global.MedTrack = global.MedTrack || {});

  const ui = {
    tab: 'cases', // 'cases' | 'skills' | 'osce' | 'logs'
    subjectFilter: 'all',
    caseCategory: 'all',
    caseTypeFilter: 'all',
    skillCategory: 'all',
    search: '',
  };

  const CATEGORY_COLORS = {
    'Internal Medicine': '#0D9488',
    'Obs & Gyn': '#EC4899',
    'Surgery': '#DC2626',
    'Neurology & Neurosurgery': '#7C3AED',
    'Orthopedics': '#D97706',
    'ENT': '#2563EB',
    'Urology': '#0284C7',
    'Rheumatology': '#9333EA',
    'Psychiatry': '#6366F1',
    'Pediatrics': '#10B981',
    'Occupational & Toxicology': '#F97316',
    'Forensic Medicine': '#E11D48',
    'Ophthalmology': '#06B6D4',
  };

  function getCaseCategory(c, state) {
    if (c.category) return c.category;
    const sub = state.getSubject(c.subjectId);
    return sub ? sub.name : 'General Clinical';
  }

  function getCategoryColor(cat, c, state) {
    if (CATEGORY_COLORS[cat]) return CATEGORY_COLORS[cat];
    const sub = c && state.getSubject(c.subjectId);
    return (sub && sub.color) || '#0D9488';
  }

  let osceTimerId = null;

  function stopOsceTimer() {
    if (osceTimerId) {
      clearInterval(osceTimerId);
      osceTimerId = null;
    }
  }

  function render(container) {
    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;
    const m = state.getMetrics();

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Clinical Training & OSCE Portfolio</h1>
          <p class="page-subtitle">Record anonymized ward cases, track clinical skill competency, and run timed OSCE station checklists.</p>
        </div>
        <div class="page-actions">
          ${ui.tab === 'cases' ? `
            <button class="btn btn-secondary" id="cl-import-doc-btn" title="Upload Word (.docx) or PDF (.pdf) clinical case files to auto-extract &amp; save">
              ${icon('upload', 15)} Import Word / PDF
            </button>
          ` : ''}
          <button class="btn btn-primary" id="cl-primary-add">
            ${icon('plus', 15)} ${
              ui.tab === 'cases' ? 'Log Ward Case' :
              ui.tab === 'skills' ? 'Add Clinical Skill' :
              ui.tab === 'osce' ? 'New OSCE Station' :
              'Log Practice Entry'
            }
          </button>
        </div>
      </div>

      <!-- Clinical KPI Strip -->
      <section class="grid-4" style="margin-bottom:18px;">
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Ward Cases Logged</span><span class="kpi-icon navy">${icon('stethoscope', 18)}</span></div>
          <div class="kpi-value">${state.data.clinicalCases.length}</div>
          <div class="kpi-meta">Anonymized clinical encounters</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Competent Skills</span><span class="kpi-icon success">${icon('checkCircle', 18)}</span></div>
          <div class="kpi-value">${m.skillsSummary.competent} <span style="font-size:14px;font-weight:500;color:var(--text-muted);">/ ${m.skillsSummary.total}</span></div>
          <div class="kpi-meta">${m.skillsSummary.practiced} Practiced • ${m.skillsSummary.notPracticed} Not Practiced</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">OSCE Stations Completed</span><span class="kpi-icon">${icon('clock', 18)}</span></div>
          <div class="kpi-value">${state.data.osceStations.filter((s) => s.completed).length} <span style="font-size:14px;font-weight:500;color:var(--text-muted);">/ ${state.data.osceStations.length}</span></div>
          <div class="kpi-meta">Timed rubric practice stations</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">History & Exam Logs</span><span class="kpi-icon warning">${icon('notes', 18)}</span></div>
          <div class="kpi-value">${state.data.clinicalLogs.length}</div>
          <div class="kpi-meta">History, physical & reasoning practice</div>
        </div>
      </section>

      <div class="toolbar">
        <div class="tabs">
          <button class="tab-btn ${ui.tab === 'cases' ? 'active' : ''}" data-cl-tab="cases">Ward Cases (${state.data.clinicalCases.length})</button>
          <button class="tab-btn ${ui.tab === 'skills' ? 'active' : ''}" data-cl-tab="skills">Clinical Skills (${state.data.clinicalSkills.length})</button>
          <button class="tab-btn ${ui.tab === 'osce' ? 'active' : ''}" data-cl-tab="osce">OSCE Stations (${state.data.osceStations.length})</button>
          <button class="tab-btn ${ui.tab === 'logs' ? 'active' : ''}" data-cl-tab="logs">History, Exam & Reasoning (${state.data.clinicalLogs.length})</button>
        </div>
      </div>

      <div id="clinical-body"></div>
    `;

    container.querySelectorAll('[data-cl-tab]').forEach((b) => {
      b.addEventListener('click', () => { ui.tab = b.getAttribute('data-cl-tab'); render(container); });
    });

    container.querySelector('#cl-primary-add').addEventListener('click', () => {
      if (ui.tab === 'cases') openCaseModal(null, () => render(container));
      else if (ui.tab === 'skills') openSkillModal(null, () => render(container));
      else if (ui.tab === 'osce') openOsceModal(null, () => render(container));
      else openLogModal(null, () => render(container));
    });

    const importDocBtn = container.querySelector('#cl-import-doc-btn');
    if (importDocBtn) {
      importDocBtn.addEventListener('click', () => openImportDocModal(() => render(container)));
    }

    const body = container.querySelector('#clinical-body');
    if (ui.tab === 'cases') renderCasesTab(body, container);
    else if (ui.tab === 'skills') renderSkillsTab(body, container);
    else if (ui.tab === 'osce') renderOsceTab(body, container);
    else renderLogsTab(body, container);
  }

  // TAB 1: WARD CASES (Grouped by Medical Specialty + Full Case Sheet Reader)
  function renderCasesTab(body, rootContainer) {
    const { escapeHtml, formatDate } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;

    // Build dynamic specialty list with counts
    const catCounts = new Map();
    const typeSet = new Set();
    for (const c of state.data.clinicalCases) {
      const cat = getCaseCategory(c, state);
      catCounts.set(cat, (catCounts.get(cat) || 0) + 1);
      if (c.caseType) typeSet.add(c.caseType);
    }
    const categories = Array.from(catCounts.entries()).sort((a, b) => b[1] - a[1]);
    const caseTypes = Array.from(typeSet).sort();

    body.innerHTML = `
      ${categories.length ? `
        <div style="display:flex;flex-wrap:wrap;gap:7px;margin-bottom:14px;">
          <button type="button" class="btn btn-xs ${ui.caseCategory === 'all' ? 'btn-primary' : 'btn-secondary'}" data-cc-cat="all">
            All Specialties (${state.data.clinicalCases.length})
          </button>
          ${categories.map(([cat, cnt]) => {
            const col = getCategoryColor(cat, null, state);
            const active = ui.caseCategory === cat;
            return `
              <button type="button" class="btn btn-xs ${active ? 'btn-primary' : 'btn-secondary'}" data-cc-cat="${escapeHtml(cat)}">
                <span class="subject-dot" style="background:${active ? '#fff' : col};"></span>
                ${escapeHtml(cat)} (${cnt})
              </button>
            `;
          }).join('')}
        </div>
      ` : ''}

      <div class="toolbar">
        <div class="toolbar-group" style="flex-wrap:wrap;">
          <select class="form-select" id="cc-type-f" style="width:auto;height:36px;">
            <option value="all">All Case Types</option>
            ${caseTypes.map((t) => `<option value="${escapeHtml(t)}" ${ui.caseTypeFilter === t ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('')}
          </select>
          <input type="search" class="form-input" id="cc-search" placeholder="Search diagnosis, symptoms, history, or specialty..." value="${escapeHtml(ui.search)}" style="width:290px;height:36px;"/>
        </div>
        <span id="cc-count-lbl" style="font-size:12.5px;color:var(--text-muted);"></span>
      </div>

      <div id="cc-list-wrap"></div>
    `;

    const renderCasesList = () => {
      const q = ui.search.trim().toLowerCase();
      const list = state.data.clinicalCases.filter((c) => {
        const cat = getCaseCategory(c, state);
        if (ui.caseCategory !== 'all' && cat !== ui.caseCategory) return false;
        if (ui.caseTypeFilter !== 'all' && (c.caseType || '') !== ui.caseTypeFilter) return false;
        if (q && !(`${c.title} ${cat} ${c.caseType || ''} ${c.patientSummary || ''} ${c.chiefComplaint || ''} ${c.historyNotes || ''} ${c.examFindings || ''} ${c.reasoning || ''} ${c.setting || ''}`.toLowerCase().includes(q))) return false;
        return true;
      });

      const countLbl = body.querySelector('#cc-count-lbl');
      if (countLbl) countLbl.textContent = `Showing ${list.length} of ${state.data.clinicalCases.length} clinical cases`;

      const wrap = body.querySelector('#cc-list-wrap');
      if (!wrap) return;

      if (list.length === 0) {
        wrap.innerHTML = state.data.clinicalCases.length === 0 ? `
          <div class="card">
            <div class="empty-state">
              <div class="empty-state-icon">${icon('stethoscope', 24)}</div>
              <strong>No clinical ward cases logged yet</strong>
              <p>Upload any Word (<code>.docx</code>) or PDF (<code>.pdf</code>) clinical case file and MEDTRACK will automatically extract the patient history, exam, investigations, management, and key learning point.</p>
              <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:12px;">
                <button type="button" class="btn btn-primary btn-sm" id="cc-empty-import-doc">${icon('upload', 14)} Import Word / PDF Case</button>
                <button type="button" class="btn btn-secondary btn-sm" id="cc-empty-log-case">${icon('plus', 14)} Log Manually</button>
              </div>
            </div>
          </div>
        ` : `<div class="card"><div class="empty-state"><strong>No clinical cases match your filter.</strong></div></div>`;
        const eImp = wrap.querySelector('#cc-empty-import-doc');
        if (eImp) eImp.addEventListener('click', () => openImportDocModal(() => render(rootContainer)));
        const eLog = wrap.querySelector('#cc-empty-log-case');
        if (eLog) eLog.addEventListener('click', () => openCaseModal(null, () => render(rootContainer)));
        return;
      }

      // Group visible cases by Specialty
      const groups = new Map();
      for (const c of list) {
        const cat = getCaseCategory(c, state);
        if (!groups.has(cat)) groups.set(cat, []);
        groups.get(cat).push(c);
      }

      wrap.innerHTML = Array.from(groups.entries()).map(([cat, items]) => {
        const col = getCategoryColor(cat, items[0], state);
        return `
          <div style="margin-bottom:22px;">
            <div style="display:flex;align-items:center;gap:9px;margin-bottom:10px;padding-bottom:6px;border-bottom:1px solid var(--border-subtle);">
              <span class="subject-dot" style="background:${col};width:11px;height:11px;"></span>
              <h2 style="font-size:15.5px;font-weight:700;margin:0;">${escapeHtml(cat)}</h2>
              <span class="badge badge-neutral">${items.length} ${items.length === 1 ? 'Case' : 'Cases'}</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:14px;">
              ${items.map((c) => `
                <div class="card card-padded" style="border-left:3px solid ${col};">
                  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:10px;flex-wrap:wrap;">
                    <div style="flex:1;min-width:240px;">
                      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:5px;">
                        <span class="badge badge-teal"><span class="subject-dot" style="background:${col}"></span>${escapeHtml(cat)}</span>
                        ${c.caseType ? `<span class="badge badge-navy">${escapeHtml(c.caseType)}</span>` : ''}
                        ${c.setting ? `<span class="badge badge-neutral">${escapeHtml(c.setting)}</span>` : ''}
                      </div>
                      <h3 style="font-size:15.5px;line-height:1.35;">${escapeHtml(c.title)}</h3>
                    </div>
                    <div style="display:flex;align-items:center;gap:5px;">
                      ${c.fullText ? `<button type="button" class="btn btn-primary btn-xs" data-cc-read="${c.id}">${icon('book', 13)} Read Full Case</button>` : ''}
                      <button class="btn-icon ghost" data-cc-edit="${c.id}" title="Edit">${icon('edit', 14)}</button>
                      <button class="btn-icon ghost" style="color:var(--danger-600);" data-cc-del="${c.id}" title="Delete">${icon('trash', 14)}</button>
                    </div>
                  </div>

                  <div class="grid-2" style="gap:10px;font-size:12.5px;line-height:1.55;">
                    <div style="background:var(--bg-surface-2);padding:10px 12px;border-radius:var(--radius-sm);">
                      <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:var(--accent-primary);margin-bottom:5px;">1. Personal History</div>
                      <div style="white-space:pre-line;color:var(--text-primary);">${escapeHtml(c.patientSummary || '—')}</div>
                    </div>
                    <div style="background:var(--bg-surface-2);padding:10px 12px;border-radius:var(--radius-sm);">
                      <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:var(--accent-primary);margin-bottom:5px;">2. Present History &amp; Exam</div>
                      <div><strong>CC:</strong> ${escapeHtml(c.chiefComplaint || '—')}</div>
                      <div style="margin-top:4px;white-space:pre-line;"><strong>Present Hx:</strong> ${escapeHtml(c.historyNotes || '—')}</div>
                      <div style="margin-top:4px;white-space:pre-line;"><strong>Exam:</strong> ${escapeHtml(c.examFindings || '—')}</div>
                    </div>
                    <div style="background:var(--bg-surface-2);padding:10px 12px;border-radius:var(--radius-sm);">
                      <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:var(--accent-primary);margin-bottom:5px;">3. Investigations &amp; Labs</div>
                      <div style="white-space:pre-line;color:var(--text-primary);">${escapeHtml(c.investigations || '—')}</div>
                    </div>
                    <div style="background:var(--bg-surface-2);padding:10px 12px;border-radius:var(--radius-sm);">
                      <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:var(--accent-primary);margin-bottom:5px;">4. Clinical Reasoning &amp; Management</div>
                      <div style="white-space:pre-line;color:var(--text-primary);">${escapeHtml(c.reasoning || '—')}</div>
                    </div>
                  </div>

                  ${c.learningPoints ? `
                    <div style="margin-top:10px;padding:9px 12px;border-left:3px solid var(--accent-primary);background:var(--accent-primary-soft);border-radius:0 6px 6px 0;font-size:12.5px;line-height:1.55;">
                      <strong style="color:var(--accent-primary);">★ Key Learning Point:</strong> ${escapeHtml(c.learningPoints)}
                    </div>
                  ` : ''}
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }).join('');

      wrap.querySelectorAll('[data-cc-read]').forEach((b) => {
        b.addEventListener('click', () => {
          const item = state.data.clinicalCases.find((x) => x.id === b.getAttribute('data-cc-read'));
          if (item) openFullCaseModal(item);
        });
      });
      wrap.querySelectorAll('[data-cc-edit]').forEach((b) => {
        b.addEventListener('click', () => openCaseModal(state.data.clinicalCases.find((x) => x.id === b.getAttribute('data-cc-edit')), () => render(rootContainer)));
      });
      wrap.querySelectorAll('[data-cc-del]').forEach((b) => {
        b.addEventListener('click', () => {
          const id = b.getAttribute('data-cc-del');
          MedTrack.App.confirm('Delete ward case?', 'This clinical case record will be removed.', async () => {
            await state.deleteItem('clinicalCases', id);
            MedTrack.Utils.toast('Ward case deleted', 'info');
            render(rootContainer);
          });
        });
      });
    };

    renderCasesList();

    body.querySelectorAll('[data-cc-cat]').forEach((b) => {
      b.addEventListener('click', () => {
        ui.caseCategory = b.getAttribute('data-cc-cat');
        renderCasesTab(body, rootContainer);
      });
    });
    body.querySelector('#cc-type-f').addEventListener('change', (e) => { ui.caseTypeFilter = e.target.value; renderCasesList(); });
    body.querySelector('#cc-search').addEventListener('input', (e) => { ui.search = e.target.value; renderCasesList(); });
  }

  function openFullCaseModal(c) {
    const { escapeHtml } = MedTrack.Utils;
    const cat = getCaseCategory(c, MedTrack.State);
    const html = `
      <div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:12px;">
        <span class="badge badge-teal">${escapeHtml(cat)}</span>
        ${c.caseType ? `<span class="badge badge-navy">${escapeHtml(c.caseType)}</span>` : ''}
        ${c.setting ? `<span class="badge badge-neutral">${escapeHtml(c.setting)}</span>` : ''}
        ${c.sourceFile ? `<span class="badge badge-neutral">${escapeHtml(c.sourceFile)}</span>` : ''}
      </div>
      <div style="background:var(--bg-surface-2);border:1px solid var(--border-subtle);border-radius:var(--radius-sm);padding:14px 16px;max-height:62vh;overflow-y:auto;white-space:pre-wrap;font-size:13.5px;line-height:1.65;color:var(--text-primary);">${escapeHtml(c.fullText || c.historyNotes || '')}</div>
    `;
    MedTrack.App.openModal({
      title: c.title,
      size: 'lg',
      body: html,
      hideConfirm: true,
      cancelText: 'Close',
    });
  }

  // TAB 2: CLINICAL SKILLS MATRIX
  function renderSkillsTab(body, rootContainer) {
    const { escapeHtml, formatDate, toISODate } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;

    const categories = ['History-Taking', 'Physical Examination', 'Procedural Skills', 'Communication', 'Investigations'];
    const filtered = state.data.clinicalSkills.filter((sk) => ui.skillCategory === 'all' || sk.category === ui.skillCategory);

    body.innerHTML = `
      <div class="toolbar">
        <div class="tabs">
          <button class="tab-btn ${ui.skillCategory === 'all' ? 'active' : ''}" data-sk-cat="all">All Categories</button>
          ${categories.map((cat) => `<button class="tab-btn ${ui.skillCategory === cat ? 'active' : ''}" data-sk-cat="${cat}">${cat}</button>`).join('')}
        </div>
      </div>

      <div class="card">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Clinical Skill</th>
                <th>Category</th>
                <th>Competency Status</th>
                <th>Practiced</th>
                <th>Supervisor / Self Notes</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.length === 0 ? '<tr><td colspan="6" style="text-align:center;padding:24px;color:var(--text-muted);">No skills in this category.</td></tr>' : filtered.map((sk) => `
                <tr>
                  <td><strong>${escapeHtml(sk.name)}</strong></td>
                  <td><span class="badge badge-neutral">${escapeHtml(sk.category)}</span></td>
                  <td>
                    <select class="form-select" style="width:auto;height:30px;padding:2px 8px;font-size:12.5px;font-weight:600;color:${sk.status === 'competent' ? 'var(--success-700)' : sk.status === 'practiced' ? 'var(--warning-700)' : 'var(--text-secondary)'};" data-sk-status="${sk.id}" aria-label="Skill competency">
                      <option value="not_practiced" ${sk.status === 'not_practiced' ? 'selected' : ''}>Not Practiced</option>
                      <option value="practiced" ${sk.status === 'practiced' ? 'selected' : ''}>Practiced</option>
                      <option value="competent" ${sk.status === 'competent' ? 'selected' : ''}>Competent</option>
                    </select>
                  </td>
                  <td class="tabular-nums">
                    <strong>${sk.practiceCount || 0}×</strong>
                    <button class="btn btn-xs btn-secondary" style="margin-left:6px;" data-sk-inc="${sk.id}" title="Log +1 practice">+1</button>
                    <div style="font-size:11px;color:var(--text-muted);">${sk.lastPracticed ? formatDate(sk.lastPracticed, { month: 'short', day: 'numeric' }) : 'Never'}</div>
                  </td>
                  <td style="max-width:260px;font-size:12.5px;color:var(--text-secondary);">${escapeHtml(sk.notes || '—')}</td>
                  <td style="text-align:right;">
                    <button class="btn-icon ghost" style="width:28px;height:28px;" data-sk-edit="${sk.id}">${icon('edit', 14)}</button>
                    <button class="btn-icon ghost" style="width:28px;height:28px;color:var(--danger-600);" data-sk-del="${sk.id}">${icon('trash', 14)}</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    body.querySelectorAll('[data-sk-cat]').forEach((b) => {
      b.addEventListener('click', () => { ui.skillCategory = b.getAttribute('data-sk-cat'); renderSkillsTab(body, rootContainer); });
    });

    body.querySelectorAll('[data-sk-status]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        const sk = state.data.clinicalSkills.find((x) => x.id === sel.getAttribute('data-sk-status'));
        if (!sk) return;
        const status = sel.value;
        const practiceCount = status !== 'not_practiced' && !sk.practiceCount ? 1 : sk.practiceCount;
        await state.saveItem('clinicalSkills', Object.assign({}, sk, {
          status,
          practiceCount,
          lastPracticed: status !== 'not_practiced' ? toISODate() : sk.lastPracticed,
        }));
        MedTrack.Utils.toast(`Marked "${sk.name}" as ${sel.options[sel.selectedIndex].text}`, 'success');
        render(rootContainer);
      });
    });

    body.querySelectorAll('[data-sk-inc]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const sk = state.data.clinicalSkills.find((x) => x.id === btn.getAttribute('data-sk-inc'));
        if (!sk) return;
        await state.saveItem('clinicalSkills', Object.assign({}, sk, {
          practiceCount: (sk.practiceCount || 0) + 1,
          status: sk.status === 'not_practiced' ? 'practiced' : sk.status,
          lastPracticed: toISODate(),
        }));
        MedTrack.Utils.toast(`Logged practice session for "${sk.name}"`, 'success');
        render(rootContainer);
      });
    });

    body.querySelectorAll('[data-sk-edit]').forEach((b) => {
      b.addEventListener('click', () => openSkillModal(state.data.clinicalSkills.find((x) => x.id === b.getAttribute('data-sk-edit')), () => render(rootContainer)));
    });
    body.querySelectorAll('[data-sk-del]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-sk-del');
        MedTrack.App.confirm('Delete skill?', 'Remove this clinical skill from your matrix?', async () => {
          await state.deleteItem('clinicalSkills', id);
          render(rootContainer);
        });
      });
    });
  }

  // TAB 3: OSCE STATIONS
  function renderOsceTab(body, rootContainer) {
    const { escapeHtml, formatDate } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;

    body.innerHTML = state.data.osceStations.length === 0 ? `<div class="card"><div class="empty-state"><strong>No OSCE stations yet.</strong></div></div>` : `
      <div class="grid-2">
        ${state.data.osceStations.map((st) => {
          const sub = state.getSubject(st.subjectId);
          const doneItems = (st.checklist || []).filter((i) => i.done).length;
          const totalItems = (st.checklist || []).length;
          return `
            <div class="card card-padded" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:8px;">
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    ${sub ? `<span class="badge badge-neutral"><span class="subject-dot" style="background:${sub.color}"></span>${escapeHtml(sub.name)}</span>` : ''}
                    <span class="badge badge-navy">${escapeHtml(st.stationType || 'OSCE')}</span>
                    <span class="badge ${st.completed ? 'badge-success' : 'badge-warning'}">${st.completed ? `Completed${st.scorePct != null ? ` (${st.scorePct}%)` : ''}` : 'Planned'}</span>
                  </div>
                  <div style="display:flex;gap:3px;">
                    <button class="btn-icon ghost" style="width:28px;height:28px;" data-osce-edit="${st.id}">${icon('edit', 14)}</button>
                    <button class="btn-icon ghost" style="width:28px;height:28px;color:var(--danger-600);" data-osce-del="${st.id}">${icon('trash', 14)}</button>
                  </div>
                </div>
                <h3 style="font-size:15.5px;margin-bottom:6px;">${escapeHtml(st.title)}</h3>
                <div style="font-size:12.5px;color:var(--text-secondary);margin-bottom:10px;">
                  ${icon('clock', 12)} ${st.durationMinutes || 8} min station • Rubric: ${doneItems}/${totalItems} items checked
                  ${st.lastAttemptDate ? ` • Last practiced: ${formatDate(st.lastAttemptDate)}` : ''}
                </div>
                <ul style="margin:0;padding-left:18px;font-size:12.5px;color:var(--text-secondary);">
                  ${(st.checklist || []).slice(0, 4).map((item) => `<li style="${item.done ? 'color:var(--success-700);' : ''}">${item.done ? '✓ ' : ''}${escapeHtml(item.text)}</li>`).join('')}
                  ${totalItems > 4 ? `<li style="list-style:none;color:var(--text-muted);">+${totalItems - 4} more checklist items</li>` : ''}
                </ul>
                ${st.feedback ? `<div style="margin-top:10px;font-size:12.5px;background:var(--bg-surface-2);padding:8px 10px;border-radius:6px;"><strong>Feedback:</strong> ${escapeHtml(st.feedback)}</div>` : ''}
              </div>
              <div style="padding-top:10px;border-top:1px solid var(--border-subtle);display:flex;justify-content:flex-end;">
                <button class="btn btn-primary btn-sm" data-osce-run="${st.id}">${icon('play', 14)} Run Timed OSCE Checklist</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    body.querySelectorAll('[data-osce-run]').forEach((b) => {
      b.addEventListener('click', () => {
        const st = state.data.osceStations.find((x) => x.id === b.getAttribute('data-osce-run'));
        openOsceRunnerModal(st, () => render(rootContainer));
      });
    });
    body.querySelectorAll('[data-osce-edit]').forEach((b) => {
      b.addEventListener('click', () => openOsceModal(state.data.osceStations.find((x) => x.id === b.getAttribute('data-osce-edit')), () => render(rootContainer)));
    });
    body.querySelectorAll('[data-osce-del]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-osce-del');
        MedTrack.App.confirm('Delete OSCE station?', 'This station and its checklist will be deleted.', async () => {
          await state.deleteItem('osceStations', id);
          render(rootContainer);
        });
      });
    });
  }

  function openOsceRunnerModal(station, onDone) {
    stopOsceTimer();
    const { escapeHtml, formatTimer, toISODate } = MedTrack.Utils;
    let remaining = (station.durationMinutes || 8) * 60;
    let running = false;
    const items = (station.checklist || []).map((x) => Object.assign({}, x));

    const html = `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 16px;background:var(--bg-surface-2);border-radius:var(--radius-sm);margin-bottom:14px;">
        <div>
          <div style="font-size:12px;color:var(--text-muted);">Station Countdown</div>
          <div id="osce-run-clock" class="tabular-nums" style="font-size:26px;font-weight:700;color:var(--navy-900);">${formatTimer(remaining)}</div>
        </div>
        <div style="display:flex;gap:8px;">
          <button type="button" class="btn btn-primary btn-sm" id="osce-toggle-timer">Start Timer</button>
          <button type="button" class="btn btn-secondary btn-sm" id="osce-reset-timer">Reset</button>
        </div>
      </div>

      <div style="font-weight:600;font-size:13.5px;margin-bottom:8px;">Examiner / Self-Assessment Checklist</div>
      <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;" id="osce-check-list">
        ${items.map((it, idx) => `
          <label style="display:flex;align-items:flex-start;gap:10px;padding:9px 12px;border:1px solid var(--border-subtle);border-radius:6px;cursor:pointer;">
            <input type="checkbox" class="osce-cb" data-idx="${idx}" ${it.done ? 'checked' : ''} style="margin-top:3px;width:16px;height:16px;accent-color:var(--accent-primary);"/>
            <span style="font-size:13.5px;">${escapeHtml(it.text)}</span>
          </label>
        `).join('')}
      </div>

      <div class="form-group">
        <label class="form-label">Examiner Feedback & Personal Reflection</label>
        <textarea class="form-textarea" id="osce-run-feedback" placeholder="What went smoothly? What missed items should you sharpen?">${escapeHtml(station.feedback || '')}</textarea>
      </div>
    `;

    const dlg = MedTrack.App.openModal({
      title: `OSCE Practice: ${station.title}`,
      size: 'lg',
      body: html,
      confirmText: 'Complete & Save Station Score',
      onClose: () => stopOsceTimer(),
      onConfirm: async (modalEl) => {
        stopOsceTimer();
        modalEl.querySelectorAll('.osce-cb').forEach((cb) => {
          items[Number(cb.getAttribute('data-idx'))].done = cb.checked;
        });
        const doneCount = items.filter((i) => i.done).length;
        const scorePct = items.length ? Math.round((doneCount / items.length) * 100) : 100;
        const feedback = modalEl.querySelector('#osce-run-feedback').value.trim();

        await MedTrack.State.saveItem('osceStations', Object.assign({}, station, {
          checklist: items,
          completed: true,
          lastAttemptDate: toISODate(),
          scorePct,
          feedback,
        }));
        await MedTrack.State.logStudySession({
          minutes: Math.max(5, station.durationMinutes || 8),
          subjectId: station.subjectId,
          activity: `OSCE Station: ${station.title} (${scorePct}%)`,
        });
        MedTrack.Utils.toast(`OSCE station completed! Rubric score: ${scorePct}%`, 'success');
        if (onDone) onDone();
        return true;
      },
    });

    const clockEl = dlg.querySelector('#osce-run-clock');
    const toggleBtn = dlg.querySelector('#osce-toggle-timer');
    toggleBtn.addEventListener('click', () => {
      if (running) {
        stopOsceTimer();
        running = false;
        toggleBtn.textContent = 'Resume Timer';
      } else {
        running = true;
        toggleBtn.textContent = 'Pause Timer';
        osceTimerId = setInterval(() => {
          remaining = Math.max(0, remaining - 1);
          clockEl.textContent = formatTimer(remaining);
          if (remaining === 0) {
            stopOsceTimer();
            running = false;
            toggleBtn.textContent = 'Time Up';
            MedTrack.Utils.toast('OSCE station bell — time is up!', 'warning');
          }
        }, 1000);
      }
    });
    dlg.querySelector('#osce-reset-timer').addEventListener('click', () => {
      stopOsceTimer();
      running = false;
      remaining = (station.durationMinutes || 8) * 60;
      clockEl.textContent = formatTimer(remaining);
      toggleBtn.textContent = 'Start Timer';
    });
  }

  // TAB 4: HISTORY, PHYSICAL EXAM & INVESTIGATIONS / CLINICAL REASONING LOGS
  function renderLogsTab(body, rootContainer) {
    const { escapeHtml, formatDate } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;

    body.innerHTML = state.data.clinicalLogs.length === 0 ? `<div class="card"><div class="empty-state"><strong>No practice logs yet.</strong></div></div>` : `
      <div style="display:flex;flex-direction:column;gap:12px;">
        ${state.data.clinicalLogs.map((l) => {
          const sub = state.getSubject(l.subjectId);
          return `
            <div class="card card-padded">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:8px;">
                <div>
                  <div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:4px;">
                    <span class="badge badge-teal">${escapeHtml(l.logType)}</span>
                    ${sub ? `<span class="badge badge-neutral">${escapeHtml(sub.name)}</span>` : ''}
                    <span style="font-size:12px;color:var(--text-muted);">${formatDate(l.date)}</span>
                  </div>
                  <h3 style="font-size:15px;">${escapeHtml(l.title)}</h3>
                </div>
                <div style="display:flex;gap:4px;">
                  <button class="btn-icon ghost" data-clog-edit="${l.id}">${icon('edit', 14)}</button>
                  <button class="btn-icon ghost" style="color:var(--danger-600);" data-clog-del="${l.id}">${icon('trash', 14)}</button>
                </div>
              </div>
              <div style="font-size:13px;color:var(--text-secondary);margin-bottom:6px;"><strong>Practice / Findings:</strong> ${escapeHtml(l.findings)}</div>
              <div style="font-size:13px;background:var(--bg-surface-2);padding:8px 11px;border-radius:6px;"><strong>Clinical Reasoning & Reflection:</strong> ${escapeHtml(l.reasoning)}</div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    body.querySelectorAll('[data-clog-edit]').forEach((b) => {
      b.addEventListener('click', () => openLogModal(state.data.clinicalLogs.find((x) => x.id === b.getAttribute('data-clog-edit')), () => render(rootContainer)));
    });
    body.querySelectorAll('[data-clog-del]').forEach((b) => {
      b.addEventListener('click', () => {
        const id = b.getAttribute('data-clog-del');
        MedTrack.App.confirm('Delete practice log?', 'Remove this clinical practice entry?', async () => {
          await state.deleteItem('clinicalLogs', id);
          render(rootContainer);
        });
      });
    });
  }

  // AUTOMATIC WORD (.docx) & PDF (.pdf) CASE IMPORTER MODAL
  function openImportDocModal(onDone) {
    const { escapeHtml, uid } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const specialtyOpts = Object.keys(CATEGORY_COLORS);
    const caseTypeOpts = ['Long Case', 'Short Case', 'Ward Case', 'SOAP Note', 'Clinical Scenario', 'Case Presentation'];

    const parsedCases = [];
    const failedFiles = [];

    const html = `
      <div style="display:flex;flex-direction:column;gap:14px;">
        <div id="cl-doc-dropzone" style="position:relative;border:2px dashed var(--border-strong);border-radius:var(--radius-md);padding:24px 18px;text-align:center;background:var(--bg-surface-2);transition:border-color 150ms ease,background 150ms ease;cursor:pointer;">
          <input type="file" id="cl-doc-input" multiple accept=".docx,.pdf,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" aria-label="Choose Word or PDF clinical case files" style="position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;"/>
          <div style="display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:12px;background:var(--accent-primary-soft);color:var(--accent-primary);margin-bottom:10px;">
            ${icon('upload', 22)}
          </div>
          <div style="font-weight:700;font-size:14.5px;color:var(--text-primary);margin-bottom:4px;">
            Drop Word (.docx) or PDF (.pdf) Case Files Here — or Click to Browse
          </div>
          <div style="font-size:12.5px;color:var(--text-muted);line-height:1.5;">
            Auto-extracts specialty, patient demographics, present history, physical exam, investigations, clinical reasoning &amp; key learning point — saved privately to your account only.
          </div>
        </div>

        <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--text-secondary);cursor:pointer;user-select:none;">
          <input type="checkbox" id="cl-doc-autosave" style="width:15px;height:15px;accent-color:var(--accent-primary);"/>
          <span>Auto-save immediately right after uploading (skip preview step)</span>
        </label>

        <div id="cl-doc-status" style="display:none;padding:10px 13px;border-radius:var(--radius-sm);font-size:13px;background:var(--accent-primary-soft);color:var(--accent-primary);font-weight:600;"></div>
        <div id="cl-doc-errors" style="display:flex;flex-direction:column;gap:8px;"></div>
        <div id="cl-doc-preview" style="display:flex;flex-direction:column;gap:12px;max-height:46vh;overflow-y:auto;"></div>
      </div>
    `;

    const saveAllParsed = async (dlg) => {
      if (!parsedCases.length) {
        MedTrack.Utils.toast('Select at least one Word (.docx) or PDF (.pdf) clinical case first.', 'warning');
        return false;
      }

      // Sync any user edits from the preview cards
      parsedCases.forEach((item, idx) => {
        const card = dlg.querySelector(`[data-imp-card="${idx}"]`);
        if (!card) return;
        const t = card.querySelector('[data-imp-field="title"]');
        const cat = card.querySelector('[data-imp-field="category"]');
        const tp = card.querySelector('[data-imp-field="caseType"]');
        const lp = card.querySelector('[data-imp-field="learningPoints"]');
        if (t && t.value.trim()) item.title = t.value.trim();
        if (cat && cat.value) {
          item.category = cat.value;
          item.setting = `${cat.value} Ward`;
        }
        if (tp && tp.value) item.caseType = tp.value;
        if (lp) item.learningPoints = lp.value.trim();
      });

      for (const item of parsedCases) {
        await MedTrack.State.saveItem('clinicalCases', Object.assign({
          id: uid('cc'),
          subjectId: '',
        }, item));
      }

      ui.caseCategory = 'all';
      ui.caseTypeFilter = 'all';
      MedTrack.Utils.toast(
        `Saved ${parsedCases.length} clinical case${parsedCases.length === 1 ? '' : 's'} automatically to Ward Cases!`,
        'success'
      );
      if (onDone) onDone();
      return true;
    };

    const dlg = MedTrack.App.openModal({
      title: 'Import Clinical Cases from Word / PDF',
      size: 'lg',
      body: html,
      confirmText: 'Save Imported Cases',
      onConfirm: async (modalEl) => saveAllParsed(modalEl),
    });

    const dropzone = dlg.querySelector('#cl-doc-dropzone');
    const fileInput = dlg.querySelector('#cl-doc-input');
    const autoSaveCb = dlg.querySelector('#cl-doc-autosave');
    const statusEl = dlg.querySelector('#cl-doc-status');
    const errorsEl = dlg.querySelector('#cl-doc-errors');
    const previewEl = dlg.querySelector('#cl-doc-preview');
    const confirmBtn = dlg.querySelector('[data-modal-confirm]');

    const updateConfirmLabel = () => {
      if (!confirmBtn) return;
      confirmBtn.textContent = parsedCases.length
        ? `Save ${parsedCases.length} Imported Case${parsedCases.length === 1 ? '' : 's'}`
        : 'Save Imported Cases';
    };

    const renderPreview = () => {
      updateConfirmLabel();

      errorsEl.innerHTML = failedFiles.map((f) => `
        <div style="padding:10px 12px;border-radius:var(--radius-sm);background:rgba(220,38,38,0.08);border:1px solid rgba(220,38,38,0.3);font-size:12.5px;color:var(--danger-600);">
          <strong>${escapeHtml(f.name)}:</strong> ${escapeHtml(f.error)}
        </div>
      `).join('');

      if (!parsedCases.length) {
        previewEl.innerHTML = '';
        return;
      }

      previewEl.innerHTML = parsedCases.map((c, idx) => {
        const col = CATEGORY_COLORS[c.category] || '#0D9488';
        return `
          <div class="card card-padded" data-imp-card="${idx}" style="border-left:3px solid ${col};background:var(--bg-surface-1);">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                <span class="badge badge-teal">${escapeHtml(c.sourceFile || 'Uploaded Case')}</span>
                <span class="badge badge-neutral">${(c.fullText || '').split(/\s+/).filter(Boolean).length} words extracted</span>
              </div>
              <button type="button" class="btn-icon ghost" data-imp-remove="${idx}" title="Remove from import" style="color:var(--danger-600);">${icon('trash', 14)}</button>
            </div>

            <div class="form-grid" style="margin-bottom:10px;">
              <div class="form-group full">
                <label class="form-label">Auto-Detected Case Title</label>
                <input class="form-input" data-imp-field="title" value="${escapeHtml(c.title)}"/>
              </div>
              <div class="form-group">
                <label class="form-label">Auto-Detected Specialty</label>
                <select class="form-select" data-imp-field="category">
                  ${specialtyOpts.map((cat) => `<option value="${escapeHtml(cat)}" ${c.category === cat ? 'selected' : ''}>${escapeHtml(cat)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Case Type</label>
                <select class="form-select" data-imp-field="caseType">
                  ${caseTypeOpts.map((tp) => `<option value="${tp}" ${c.caseType === tp ? 'selected' : ''}>${tp}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="grid-2" style="gap:8px;font-size:12px;line-height:1.45;margin-bottom:10px;">
              <div style="background:var(--bg-surface-2);padding:8px 10px;border-radius:6px;">
                <div style="font-size:10.5px;font-weight:700;text-transform:uppercase;color:var(--accent-primary);margin-bottom:3px;">1. Personal History</div>
                <div style="white-space:pre-line;max-height:74px;overflow:hidden;">${escapeHtml(c.patientSummary || '—')}</div>
              </div>
              <div style="background:var(--bg-surface-2);padding:8px 10px;border-radius:6px;">
                <div style="font-size:10.5px;font-weight:700;text-transform:uppercase;color:var(--accent-primary);margin-bottom:3px;">2. Present History &amp; Exam</div>
                <div style="max-height:74px;overflow:hidden;"><strong>CC:</strong> ${escapeHtml(c.chiefComplaint || '—')}<br/>${escapeHtml((c.historyNotes || c.examFindings || '').slice(0, 150))}</div>
              </div>
              <div style="background:var(--bg-surface-2);padding:8px 10px;border-radius:6px;">
                <div style="font-size:10.5px;font-weight:700;text-transform:uppercase;color:var(--accent-primary);margin-bottom:3px;">3. Investigations &amp; Labs</div>
                <div style="white-space:pre-line;max-height:66px;overflow:hidden;">${escapeHtml(c.investigations || '—')}</div>
              </div>
              <div style="background:var(--bg-surface-2);padding:8px 10px;border-radius:6px;">
                <div style="font-size:10.5px;font-weight:700;text-transform:uppercase;color:var(--accent-primary);margin-bottom:3px;">4. Reasoning &amp; Management</div>
                <div style="white-space:pre-line;max-height:66px;overflow:hidden;">${escapeHtml(c.reasoning || '—')}</div>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">★ Key Learning Point</label>
              <input class="form-input" data-imp-field="learningPoints" value="${escapeHtml(c.learningPoints || '')}"/>
            </div>
          </div>
        `;
      }).join('');

      previewEl.querySelectorAll('[data-imp-remove]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const i = Number(btn.getAttribute('data-imp-remove'));
          parsedCases.splice(i, 1);
          renderPreview();
        });
      });
    };

    const handleFiles = async (fileList) => {
      const files = Array.from(fileList || []);
      if (!files.length) return;
      if (!MedTrack.CaseImporter) {
        MedTrack.Utils.toast('Case importer module failed to load. Please refresh the page.', 'error');
        return;
      }

      statusEl.style.display = 'block';
      statusEl.textContent = `Reading & auto-structuring ${files.length} file${files.length === 1 ? '' : 's'}...`;

      let newlyAdded = 0;
      for (const file of files) {
        try {
          const rawText = await MedTrack.CaseImporter.extractTextFromFile(file);
          if (!rawText || rawText.trim().length < 15) {
            failedFiles.push({
              name: file.name,
              error: 'No selectable text found (this file may be empty or a scanned image-only PDF).',
            });
            continue;
          }
          const parsed = MedTrack.CaseImporter.parseClinicalCaseText(rawText, file.name);
          parsedCases.push(parsed);
          newlyAdded++;
        } catch (err) {
          failedFiles.push({ name: file.name, error: err && err.message ? err.message : 'Failed to read file' });
        }
      }

      statusEl.style.display = 'none';
      fileInput.value = '';
      renderPreview();

      if (newlyAdded > 0 && autoSaveCb && autoSaveCb.checked && failedFiles.length === 0) {
        const saved = await saveAllParsed(dlg);
        if (saved) dlg.remove();
      }
    };

    fileInput.addEventListener('change', (e) => handleFiles(e.target.files));

    ['dragenter', 'dragover'].forEach((ev) => {
      dropzone.addEventListener(ev, (e) => {
        e.preventDefault();
        dropzone.style.borderColor = 'var(--accent-primary)';
        dropzone.style.background = 'var(--accent-primary-soft)';
      });
    });
    ['dragleave', 'drop'].forEach((ev) => {
      dropzone.addEventListener(ev, (e) => {
        e.preventDefault();
        dropzone.style.borderColor = 'var(--border-strong)';
        dropzone.style.background = 'var(--bg-surface-2)';
      });
    });
    dropzone.addEventListener('drop', (e) => {
      if (e.dataTransfer && e.dataTransfer.files) handleFiles(e.dataTransfer.files);
    });
  }

  // MODALS
  function openCaseModal(existing, onDone) {
    const { escapeHtml, uid, toISODate } = MedTrack.Utils;
    const subjects = MedTrack.State.data.subjects;
    const c = existing || { date: toISODate(), subjectId: subjects[0] ? subjects[0].id : '', category: 'Internal Medicine', caseType: 'Long Case', setting: 'Inpatient Ward' };
    const specialtyOpts = Object.keys(CATEGORY_COLORS);

    const html = `
      <form id="cc-form" class="form-grid">
        <div class="form-group full">
          <label class="form-label">Case Title <span class="req">*</span></label>
          <input class="form-input" name="title" value="${escapeHtml(c.title || '')}" placeholder="e.g., Acute Decompensated Heart Failure"/>
          <div class="form-error" data-err="title"></div>
        </div>
        <div class="form-group">
          <label class="form-label">Medical Specialty</label>
          <select class="form-select" name="category">
            ${specialtyOpts.map((cat) => `<option value="${escapeHtml(cat)}" ${c.category === cat ? 'selected' : ''}>${escapeHtml(cat)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Case Type</label>
          <select class="form-select" name="caseType">
            ${['Long Case', 'Short Case', 'SOAP Note', 'Clinical Scenario', 'Case Presentation', 'Case Study'].map((tp) => `<option value="${tp}" ${c.caseType === tp ? 'selected' : ''}>${tp}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Clinical Setting</label>
          <input class="form-input" name="setting" value="${escapeHtml(c.setting || '')}" placeholder="Ward / Outpatient Clinic / ER / ICU"/>
        </div>
        <div class="form-group">
          <label class="form-label">Date</label>
          <input type="date" class="form-input" name="date" value="${escapeHtml(c.date || toISODate())}"/>
        </div>
        <div class="form-group full">
          <label class="form-label">Anonymized Patient Summary</label>
          <input class="form-input" name="patientSummary" value="${escapeHtml(c.patientSummary || '')}" placeholder="e.g., 64M, HTN, T2DM (no PHI)"/>
        </div>
        <div class="form-group full">
          <label class="form-label">Chief Complaint <span class="req">*</span></label>
          <input class="form-input" name="chiefComplaint" value="${escapeHtml(c.chiefComplaint || '')}" placeholder="Primary presenting symptom & duration"/>
          <div class="form-error" data-err="cc"></div>
        </div>
        <div class="form-group full"><label class="form-label">History Highlights</label><textarea class="form-textarea" name="historyNotes">${escapeHtml(c.historyNotes || '')}</textarea></div>
        <div class="form-group full"><label class="form-label">Physical Examination Findings</label><textarea class="form-textarea" name="examFindings">${escapeHtml(c.examFindings || '')}</textarea></div>
        <div class="form-group full"><label class="form-label">Investigations & Labs</label><textarea class="form-textarea" name="investigations">${escapeHtml(c.investigations || '')}</textarea></div>
        <div class="form-group full"><label class="form-label">Clinical Reasoning & Management</label><textarea class="form-textarea" name="reasoning">${escapeHtml(c.reasoning || '')}</textarea></div>
        <div class="form-group full"><label class="form-label">Key Learning Points</label><input class="form-input" name="learningPoints" value="${escapeHtml(c.learningPoints || '')}"/></div>
      </form>
    `;

    MedTrack.App.openModal({
      title: existing ? 'Edit Ward Case' : 'Log Clinical Ward Case',
      size: 'lg',
      body: html,
      confirmText: 'Save Case',
      onConfirm: async (dlg) => {
        const fd = new FormData(dlg.querySelector('#cc-form'));
        const title = String(fd.get('title') || '').trim();
        const cc = String(fd.get('chiefComplaint') || '').trim();
        dlg.querySelector('[data-err="title"]').textContent = '';
        dlg.querySelector('[data-err="cc"]').textContent = '';
        let ok = true;
        if (!title) { dlg.querySelector('[data-err="title"]').textContent = 'Case title is required.'; ok = false; }
        if (!cc) { dlg.querySelector('[data-err="cc"]').textContent = 'Chief complaint is required.'; ok = false; }
        if (!ok) return false;

        await MedTrack.State.saveItem('clinicalCases', {
          id: existing ? existing.id : uid('cc'),
          title,
          category: String(fd.get('category') || 'Internal Medicine'),
          caseType: String(fd.get('caseType') || 'Long Case'),
          subjectId: existing ? (existing.subjectId || '') : '',
          setting: String(fd.get('setting') || '').trim(),
          date: String(fd.get('date') || toISODate()),
          patientSummary: String(fd.get('patientSummary') || '').trim(),
          chiefComplaint: cc,
          historyNotes: String(fd.get('historyNotes') || '').trim(),
          examFindings: String(fd.get('examFindings') || '').trim(),
          investigations: String(fd.get('investigations') || '').trim(),
          reasoning: String(fd.get('reasoning') || '').trim(),
          learningPoints: String(fd.get('learningPoints') || '').trim(),
          sourceFile: existing ? (existing.sourceFile || '') : '',
          fullText: existing ? (existing.fullText || '') : '',
        });
        MedTrack.Utils.toast('Ward case saved', 'success');
        if (onDone) onDone();
        return true;
      },
    });
  }

  function openSkillModal(existing, onDone) {
    const { escapeHtml, uid } = MedTrack.Utils;
    const categories = ['History-Taking', 'Physical Examination', 'Procedural Skills', 'Communication', 'Investigations'];
    const sk = existing || { category: categories[0], status: 'not_practiced', practiceCount: 0 };

    const html = `
      <form id="sk-form" class="form-grid">
        <div class="form-group full">
          <label class="form-label">Clinical Skill Name <span class="req">*</span></label>
          <input class="form-input" name="name" value="${escapeHtml(sk.name || '')}" placeholder="e.g., Lumbar Puncture, Respiratory Exam"/>
          <div class="form-error" data-err="name"></div>
        </div>
        <div class="form-group">
          <label class="form-label">Category</label>
          <select class="form-select" name="category">
            ${categories.map((c) => `<option value="${c}" ${sk.category === c ? 'selected' : ''}>${c}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Status</label>
          <select class="form-select" name="status">
            <option value="not_practiced" ${sk.status === 'not_practiced' ? 'selected' : ''}>Not Practiced</option>
            <option value="practiced" ${sk.status === 'practiced' ? 'selected' : ''}>Practiced</option>
            <option value="competent" ${sk.status === 'competent' ? 'selected' : ''}>Competent</option>
          </select>
        </div>
        <div class="form-group full">
          <label class="form-label">Notes / Feedback</label>
          <textarea class="form-textarea" name="notes">${escapeHtml(sk.notes || '')}</textarea>
        </div>
      </form>
    `;

    MedTrack.App.openModal({
      title: existing ? 'Edit Clinical Skill' : 'Add Clinical Skill',
      body: html,
      confirmText: 'Save Skill',
      onConfirm: async (dlg) => {
        const fd = new FormData(dlg.querySelector('#sk-form'));
        const name = String(fd.get('name') || '').trim();
        if (!name) { dlg.querySelector('[data-err="name"]').textContent = 'Skill name is required.'; return false; }
        await MedTrack.State.saveItem('clinicalSkills', Object.assign(
          { id: uid('sk'), practiceCount: 0, lastPracticed: null },
          existing || {},
          {
            name,
            category: String(fd.get('category')),
            status: String(fd.get('status')),
            notes: String(fd.get('notes') || '').trim(),
          }
        ));
        MedTrack.Utils.toast('Clinical skill saved', 'success');
        if (onDone) onDone();
        return true;
      },
    });
  }

  function openOsceModal(existing, onDone) {
    const { escapeHtml, uid } = MedTrack.Utils;
    const subjects = MedTrack.State.data.subjects;
    const st = existing || { subjectId: subjects[0] ? subjects[0].id : '', stationType: 'History & Examination', durationMinutes: 8, checklist: [] };
    const checklistText = (st.checklist || []).map((i) => i.text).join('\n');

    const html = `
      <form id="osce-form" class="form-grid">
        <div class="form-group full">
          <label class="form-label">OSCE Station Title <span class="req">*</span></label>
          <input class="form-input" name="title" value="${escapeHtml(st.title || '')}" placeholder="e.g., Abdominal Pain Assessment & Imaging"/>
          <div class="form-error" data-err="title"></div>
        </div>
        <div class="form-group">
          <label class="form-label">Specialty</label>
          <select class="form-select" name="subjectId">
            ${subjects.map((s) => `<option value="${s.id}" ${s.id === st.subjectId ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Station Type</label>
          <input class="form-input" name="stationType" value="${escapeHtml(st.stationType || '')}" placeholder="History / Exam / Counseling / Procedure"/>
        </div>
        <div class="form-group">
          <label class="form-label">Duration (Minutes)</label>
          <input type="number" class="form-input" name="durationMinutes" min="2" max="30" value="${st.durationMinutes || 8}"/>
        </div>
        <div class="form-group full">
          <label class="form-label">Rubric Checklist Items (one per line) <span class="req">*</span></label>
          <textarea class="form-textarea" name="checklist" style="min-height:120px;" placeholder="Wash hands and introduce self&#10;Take focused SOCRATES history&#10;Perform targeted physical exam">${escapeHtml(checklistText)}</textarea>
          <div class="form-error" data-err="checklist"></div>
        </div>
      </form>
    `;

    MedTrack.App.openModal({
      title: existing ? 'Edit OSCE Station' : 'Create OSCE Station',
      body: html,
      confirmText: 'Save Station',
      onConfirm: async (dlg) => {
        const fd = new FormData(dlg.querySelector('#osce-form'));
        const title = String(fd.get('title') || '').trim();
        const lines = String(fd.get('checklist') || '').split('\n').map((l) => l.trim()).filter(Boolean);
        dlg.querySelector('[data-err="title"]').textContent = '';
        dlg.querySelector('[data-err="checklist"]').textContent = '';
        if (!title) { dlg.querySelector('[data-err="title"]').textContent = 'Station title is required.'; return false; }
        if (!lines.length) { dlg.querySelector('[data-err="checklist"]').textContent = 'Enter at least one checklist rubric item.'; return false; }

        const oldDoneMap = {};
        (st.checklist || []).forEach((i) => { oldDoneMap[i.text] = i.done; });
        const checklist = lines.map((text) => ({ text, done: !!oldDoneMap[text] }));

        await MedTrack.State.saveItem('osceStations', Object.assign(
          { id: uid('osce'), completed: false, lastAttemptDate: null, scorePct: null, feedback: '' },
          existing || {},
          {
            title,
            subjectId: String(fd.get('subjectId') || ''),
            stationType: String(fd.get('stationType') || 'OSCE').trim(),
            durationMinutes: Math.max(2, Number(fd.get('durationMinutes') || 8)),
            checklist,
          }
        ));
        MedTrack.Utils.toast('OSCE station saved', 'success');
        if (onDone) onDone();
        return true;
      },
    });
  }

  function openLogModal(existing, onDone) {
    const { escapeHtml, uid, toISODate } = MedTrack.Utils;
    const subjects = MedTrack.State.data.subjects;
    const l = existing || { date: toISODate(), logType: 'History-Taking', subjectId: subjects[0] ? subjects[0].id : '' };

    const html = `
      <form id="clog-form" class="form-grid">
        <div class="form-group full">
          <label class="form-label">Practice Session Title <span class="req">*</span></label>
          <input class="form-input" name="title" value="${escapeHtml(l.title || '')}" placeholder="e.g., Thyroid Examination & Neck Swelling Reasoning"/>
          <div class="form-error" data-err="title"></div>
        </div>
        <div class="form-group">
          <label class="form-label">Practice Focus</label>
          <select class="form-select" name="logType">
            <option value="History-Taking" ${l.logType === 'History-Taking' ? 'selected' : ''}>History-Taking</option>
            <option value="Physical Examination" ${l.logType === 'Physical Examination' ? 'selected' : ''}>Physical Examination</option>
            <option value="Investigations & Reasoning" ${l.logType === 'Investigations & Reasoning' ? 'selected' : ''}>Investigations & Reasoning</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Specialty</label>
          <select class="form-select" name="subjectId">
            ${subjects.map((s) => `<option value="${s.id}" ${s.id === l.subjectId ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Date</label>
          <input type="date" class="form-input" name="date" value="${escapeHtml(l.date || toISODate())}"/>
        </div>
        <div class="form-group full">
          <label class="form-label">Findings / What You Practiced <span class="req">*</span></label>
          <textarea class="form-textarea" name="findings">${escapeHtml(l.findings || '')}</textarea>
          <div class="form-error" data-err="findings"></div>
        </div>
        <div class="form-group full">
          <label class="form-label">Investigations & Clinical Reasoning Notes</label>
          <textarea class="form-textarea" name="reasoning">${escapeHtml(l.reasoning || '')}</textarea>
        </div>
      </form>
    `;

    MedTrack.App.openModal({
      title: existing ? 'Edit Clinical Practice Log' : 'Log History / Exam / Reasoning Practice',
      body: html,
      confirmText: 'Save Entry',
      onConfirm: async (dlg) => {
        const fd = new FormData(dlg.querySelector('#clog-form'));
        const title = String(fd.get('title') || '').trim();
        const findings = String(fd.get('findings') || '').trim();
        dlg.querySelector('[data-err="title"]').textContent = '';
        dlg.querySelector('[data-err="findings"]').textContent = '';
        if (!title) { dlg.querySelector('[data-err="title"]').textContent = 'Title is required.'; return false; }
        if (!findings) { dlg.querySelector('[data-err="findings"]').textContent = 'Findings/practice notes are required.'; return false; }

        await MedTrack.State.saveItem('clinicalLogs', {
          id: existing ? existing.id : uid('clog'),
          title,
          logType: String(fd.get('logType')),
          subjectId: String(fd.get('subjectId') || ''),
          date: String(fd.get('date') || toISODate()),
          findings,
          reasoning: String(fd.get('reasoning') || '').trim(),
        });
        MedTrack.Utils.toast('Practice entry saved', 'success');
        if (onDone) onDone();
        return true;
      },
    });
  }

  MedTrack.Views = MedTrack.Views || {};
  MedTrack.Views.Clinical = { render, cleanup: stopOsceTimer };
})(window);
