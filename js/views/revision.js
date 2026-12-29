/* ==========================================================================
   MEDTRACK – Intelligent Revision Center (Spaced Repetition & Weak Topics)
   ========================================================================== */
(function (global) {
  'use strict';

  const MedTrack = (global.MedTrack = global.MedTrack || {});

  const ui = {
    tab: 'due', // 'due' | 'weak' | 'upcoming' | 'all'
    subjectFilter: 'all',
  };

  function render(container) {
    const { escapeHtml, formatDate, formatRelativeDate } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;
    const m = state.getMetrics();
    const today = m.today;

    const filterSub = (arr) =>
      ui.subjectFilter === 'all' ? arr : arr.filter((r) => r.topic.subjectId === ui.subjectFilter);

    const dueList = filterSub(m.dueRevisions);
    const weakList = filterSub(m.weakTopics);
    const upcomingList = filterSub(m.upcomingRevisions.filter((r) => r.topic.nextRevisionDate && r.topic.nextRevisionDate > today));
    const allList = filterSub(m.revisionItems);

    const activeList =
      ui.tab === 'due' ? dueList :
      ui.tab === 'weak' ? weakList :
      ui.tab === 'upcoming' ? upcomingList :
      allList;

    const totalRevisions = state.data.topics.reduce((s, t) => s + (t.revisionCount || 0), 0);

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Intelligent Revision Center</h1>
          <p class="page-subtitle">Spaced repetition topic scheduling powered by quiz accuracy, flashcard difficulty, and self-assessment.</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-primary" id="rev-schedule-btn">${icon('calendar', 15)} Schedule Manual Revision</button>
        </div>
      </div>

      <!-- Revision KPI Strip -->
      <section class="grid-4" style="margin-bottom:18px;">
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Needs Revision Now</span><span class="kpi-icon danger">${icon('alert', 18)}</span></div>
          <div class="kpi-value">${m.dueRevisions.length}</div>
          <div class="kpi-meta">Overdue, due today, or high priority</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Weak Topics Detected</span><span class="kpi-icon warning">${icon('repeat', 18)}</span></div>
          <div class="kpi-value">${m.weakTopics.length}</div>
          <div class="kpi-meta">Quiz &lt;70%, confidence ≤2/5, or hard cards</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Upcoming Scheduled</span><span class="kpi-icon">${icon('calendar', 18)}</span></div>
          <div class="kpi-value">${m.upcomingRevisions.filter((r) => r.topic.nextRevisionDate && r.topic.nextRevisionDate > today).length}</div>
          <div class="kpi-meta">Future spaced repetition reviews</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Total Revisions Completed</span><span class="kpi-icon success">${icon('checkCircle', 18)}</span></div>
          <div class="kpi-value">${totalRevisions}</div>
          <div class="kpi-meta">Across ${state.data.topics.length} medical topics</div>
        </div>
      </section>

      <div class="toolbar">
        <div class="tabs">
          <button class="tab-btn ${ui.tab === 'due' ? 'active' : ''}" data-rev-tab="due">Needs Revision (${dueList.length})</button>
          <button class="tab-btn ${ui.tab === 'weak' ? 'active' : ''}" data-rev-tab="weak">Weak Topics (${weakList.length})</button>
          <button class="tab-btn ${ui.tab === 'upcoming' ? 'active' : ''}" data-rev-tab="upcoming">Upcoming (${upcomingList.length})</button>
          <button class="tab-btn ${ui.tab === 'all' ? 'active' : ''}" data-rev-tab="all">All Topics (${allList.length})</button>
        </div>

        <select class="form-select" id="rev-sub-filter" style="width:auto;min-width:160px;height:36px;">
          <option value="all">All Subjects</option>
          ${state.data.subjects.map((s) => `<option value="${s.id}" ${ui.subjectFilter === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
        </select>
      </div>

      ${activeList.length === 0 ? `
        <div class="card"><div class="empty-state">
          <div class="empty-state-icon">${icon('checkCircle', 24)}</div>
          <strong>No topics in this queue</strong>
          <p style="font-size:13px;">Great work staying on top of your spaced repetition schedule!</p>
        </div></div>
      ` : `
        <div style="display:flex;flex-direction:column;gap:12px;">
          ${activeList.map((item) => {
            const t = item.topic;
            const sub = item.subject;
            const overdue = t.nextRevisionDate && t.nextRevisionDate < today;
            const dueToday = t.nextRevisionDate === today;
            const dateCls = overdue ? 'badge-danger' : dueToday ? 'badge-warning' : 'badge-teal';

            return `
              <div class="card card-padded" style="border-left:4px solid ${item.isWeak ? 'var(--danger-600)' : overdue ? 'var(--warning-600)' : (sub ? sub.color : 'var(--accent-primary)')};">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap;">
                  <div style="flex:1;min-width:240px;">
                    <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                      ${sub ? `<span class="badge badge-neutral"><span class="subject-dot" style="background:${sub.color}"></span>${escapeHtml(sub.name)}</span>` : ''}
                      <strong style="font-size:15px;">${escapeHtml(t.title)}</strong>
                      ${item.isWeak ? '<span class="badge badge-danger">Weak Topic</span>' : ''}
                      ${t.nextRevisionDate ? `<span class="badge ${dateCls}">Next: ${formatRelativeDate(t.nextRevisionDate)} (${formatDate(t.nextRevisionDate, { month: 'short', day: 'numeric' })})</span>` : '<span class="badge badge-neutral">Unscheduled</span>'}
                    </div>

                    ${item.reasons.length ? `
                      <div style="font-size:12.5px;color:var(--text-secondary);margin-bottom:8px;">
                        <strong>Why flagged:</strong> ${item.reasons.map(escapeHtml).join(' • ')}
                      </div>
                    ` : ''}

                    <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;font-size:12.5px;color:var(--text-muted);">
                      <span>Revised: <strong style="color:var(--text-primary);">${t.revisionCount || 0}×</strong></span>
                      <span>Last Revised: <strong style="color:var(--text-primary);">${t.lastRevisedDate ? formatDate(t.lastRevisedDate, { month: 'short', day: 'numeric' }) : 'Never'}</strong></span>
                      <span style="display:inline-flex;align-items:center;gap:5px;">Confidence:
                        <select class="form-select" style="width:auto;min-width:62px;height:26px;padding:2px 8px;font-size:12px;line-height:1.2;" data-rev-conf="${t.id}" aria-label="Confidence rating">
                          ${[1, 2, 3, 4, 5].map((n) => `<option value="${n}" ${(t.confidence || 3) === n ? 'selected' : ''}>${n}/5</option>`).join('')}
                        </select>
                      </span>
                      ${item.quizAccuracy !== null ? `<span>Quiz Accuracy: <strong style="color:${item.quizAccuracy < 70 ? 'var(--danger-600)' : 'var(--success-600)'};">${item.quizAccuracy}%</strong></span>` : ''}
                      ${item.difficultCards > 0 ? `<span>Difficult Cards: <strong style="color:var(--danger-600);">${item.difficultCards}</strong></span>` : ''}
                    </div>
                  </div>

                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    <button class="btn btn-secondary btn-sm" data-rev-resched="${t.id}">${icon('calendar', 14)} Reschedule</button>
                    <button class="btn btn-primary btn-sm" data-rev-complete="${t.id}">${icon('check', 14)} Log Revision</button>
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `}
    `;

    container.querySelectorAll('[data-rev-tab]').forEach((b) => {
      b.addEventListener('click', () => { ui.tab = b.getAttribute('data-rev-tab'); render(container); });
    });
    container.querySelector('#rev-sub-filter').addEventListener('change', (e) => { ui.subjectFilter = e.target.value; render(container); });
    container.querySelector('#rev-schedule-btn').addEventListener('click', () => openManualScheduleModal(null, () => render(container)));

    container.querySelectorAll('[data-rev-conf]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        const tp = state.getTopic(sel.getAttribute('data-rev-conf'));
        if (!tp) return;
        await state.saveItem('topics', Object.assign({}, tp, { confidence: Number(sel.value) }));
        MedTrack.Utils.toast(`Updated confidence for "${tp.title}" to ${sel.value}/5`, 'info');
        render(container);
      });
    });

    container.querySelectorAll('[data-rev-resched]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tp = state.getTopic(btn.getAttribute('data-rev-resched'));
        openManualScheduleModal(tp, () => render(container));
      });
    });

    container.querySelectorAll('[data-rev-complete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tp = state.getTopic(btn.getAttribute('data-rev-complete'));
        openCompleteRevisionModal(tp, () => render(container));
      });
    });
  }

  function openCompleteRevisionModal(topic, onDone) {
    const { escapeHtml } = MedTrack.Utils;
    const html = `
      <form id="rev-done-form" class="form-grid">
        <div class="form-group full">
          <p style="font-size:13.5px;color:var(--text-secondary);">Recording revision #${(topic.revisionCount || 0) + 1} for <strong>${escapeHtml(topic.title)}</strong>. Your recall rating will automatically schedule the next spaced repetition date.</p>
        </div>
        <div class="form-group full">
          <label class="form-label">How well did you recall this topic?</label>
          <select class="form-select" name="rating">
            <option value="struggled">Struggled — Needs another pass tomorrow (1 day)</option>
            <option value="moderate" selected>Moderate — Standard spaced repetition interval</option>
            <option value="confident">Confident — Advance to longer interval & boost confidence</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Minutes Spent Revising</label>
          <input type="number" class="form-input" name="minutes" min="5" max="360" value="25"/>
        </div>
        <div class="form-group">
          <label class="form-label">Update Topic Status</label>
          <select class="form-select" name="status">
            <option value="in_progress" ${topic.status === 'in_progress' ? 'selected' : ''}>In Progress</option>
            <option value="completed" ${topic.status === 'completed' || topic.status === 'not_started' ? 'selected' : ''}>Completed</option>
          </select>
        </div>
      </form>
    `;

    MedTrack.App.openModal({
      title: 'Log Topic Revision',
      body: html,
      confirmText: 'Complete Revision',
      onConfirm: async (dlg) => {
        const fd = new FormData(dlg.querySelector('#rev-done-form'));
        const rating = String(fd.get('rating') || 'moderate');
        const mins = Math.max(5, Number(fd.get('minutes') || 25));
        const status = String(fd.get('status') || topic.status);
        const srsUpdate = MedTrack.SRS.computeNextTopicRevision(topic, rating);
        await MedTrack.State.saveItem('topics', Object.assign({}, topic, srsUpdate, { status }));
        await MedTrack.State.logStudySession({
          minutes: mins,
          subjectId: topic.subjectId,
          activity: `Revised topic: ${topic.title}`,
        });
        MedTrack.Utils.toast(`Revision logged! Next session scheduled for ${MedTrack.Utils.formatDate(srsUpdate.nextRevisionDate)}.`, 'success');
        if (onDone) onDone();
        return true;
      },
    });
  }

  function openManualScheduleModal(presetTopic, onDone) {
    const { escapeHtml, toISODate, addDays } = MedTrack.Utils;
    const state = MedTrack.State;
    if (!state.data.topics.length) {
      MedTrack.Utils.toast('Add a topic in Study Planner first.', 'warning');
      return;
    }

    const html = `
      <form id="rev-sched-form" class="form-grid">
        <div class="form-group full">
          <label class="form-label">Topic <span class="req">*</span></label>
          <select class="form-select" name="topicId">
            ${state.data.topics.map((t) => {
              const s = state.getSubject(t.subjectId);
              return `<option value="${t.id}" ${presetTopic && presetTopic.id === t.id ? 'selected' : ''}>${s ? `[${escapeHtml(s.code)}] ` : ''}${escapeHtml(t.title)}</option>`;
            }).join('')}
          </select>
        </div>
        <div class="form-group full">
          <label class="form-label">Target Revision Date <span class="req">*</span></label>
          <input type="date" class="form-input" name="date" value="${escapeHtml(presetTopic && presetTopic.nextRevisionDate ? presetTopic.nextRevisionDate : addDays(toISODate(), 1))}" required/>
          <div class="form-error" data-err="date"></div>
        </div>
      </form>
    `;

    MedTrack.App.openModal({
      title: 'Schedule Topic Revision',
      body: html,
      confirmText: 'Save Schedule',
      onConfirm: async (dlg) => {
        const fd = new FormData(dlg.querySelector('#rev-sched-form'));
        const tid = String(fd.get('topicId'));
        const date = String(fd.get('date') || '').trim();
        if (!date) {
          dlg.querySelector('[data-err="date"]').textContent = 'Please select a revision date.';
          return false;
        }
        const tp = state.getTopic(tid);
        if (!tp) return false;
        await state.saveItem('topics', Object.assign({}, tp, { nextRevisionDate: date }));
        MedTrack.Utils.toast(`Scheduled "${tp.title}" for ${MedTrack.Utils.formatDate(date)}`, 'success');
        if (onDone) onDone();
        return true;
      },
    });
  }

  MedTrack.Views = MedTrack.Views || {};
  MedTrack.Views.Revision = { render };
})(window);
