/* ==========================================================================
   MEDTRACK – Analytics & Progress Tracking (100% Live Computed from DB)
   ========================================================================== */
(function (global) {
  'use strict';

  const MedTrack = (global.MedTrack = global.MedTrack || {});

  const ui = {
    daysRange: 7, // 7 | 14 | 30
  };

  function render(container) {
    const { escapeHtml, toISODate, addDays, formatDate, formatMinutes } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;
    const m = state.getMetrics();
    const today = m.today;

    // Build daily study & productivity series
    const dayOffsets = Array.from({ length: ui.daysRange }, (_, i) => i - (ui.daysRange - 1));
    const dailySeries = dayOffsets.map((off) => {
      const iso = addDays(today, off);
      const mins = state.data.studyLogs.filter((l) => l.date === iso).reduce((s, l) => s + (Number(l.minutes) || 0), 0);
      const tasksDone = state.data.tasks.filter((t) => t.completedAt && String(t.completedAt).slice(0, 10) === iso).length;
      const quizzesDone = state.data.quizSessions.filter((q) => q.date === iso).length;
      return {
        iso,
        label: ui.daysRange <= 7
          ? MedTrack.Utils.parseISODate(iso).toLocaleDateString(undefined, { weekday: 'short' })
          : formatDate(iso, { month: 'short', day: 'numeric' }),
        hours: Number((mins / 60).toFixed(2)),
        mins,
        tasksDone,
        quizzesDone,
        productivityScore: Math.round(mins / 15) + tasksDone * 3 + quizzesDone * 5,
      };
    });

    const totalRangeMins = dailySeries.reduce((s, d) => s + d.mins, 0);
    const avgDailyHours = Number(((totalRangeMins / 60) / ui.daysRange).toFixed(1));

    // Weekly Study Hours (last 4 weeks)
    const weeklySeries = [];
    for (let w = 3; w >= 0; w--) {
      const endIso = addDays(today, -w * 7);
      const startIso = addDays(endIso, -6);
      const wMins = state.data.studyLogs
        .filter((l) => l.date >= startIso && l.date <= endIso)
        .reduce((s, l) => s + (Number(l.minutes) || 0), 0);
      weeklySeries.push({
        label: w === 0 ? 'This Wk' : `${w}w ago`,
        hours: Number((wMins / 60).toFixed(1)),
      });
    }

    // Quiz Performance Chronologically
    const quizPoints = state.data.quizSessions
      .slice()
      .sort((a, b) => String(a.date).localeCompare(String(b.date)))
      .map((s) => ({
        label: formatDate(s.date, { month: 'short', day: 'numeric' }),
        title: s.title,
        value: s.scorePct || 0,
      }));

    // Strongest & Weakest Subjects
    const rankedSubjects = m.subjectStats.slice().sort((a, b) => b.strengthScore - a.strengthScore);
    const strongest = rankedSubjects.slice(0, 3);
    const weakest = rankedSubjects.slice().reverse().slice(0, 3);

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Analytics & Progress Tracking</h1>
          <p class="page-subtitle">Real-time academic insights calculated directly from your saved study logs, tasks, flashcards, and quizzes.</p>
        </div>
        <div class="page-actions">
          <div class="tabs">
            <button class="tab-btn ${ui.daysRange === 7 ? 'active' : ''}" data-an-range="7">7 Days</button>
            <button class="tab-btn ${ui.daysRange === 14 ? 'active' : ''}" data-an-range="14">14 Days</button>
            <button class="tab-btn ${ui.daysRange === 30 ? 'active' : ''}" data-an-range="30">30 Days</button>
          </div>
          <button class="btn btn-secondary btn-sm" id="an-export-report">${icon('download', 14)} Export CSV Summary</button>
        </div>
      </div>

      <!-- KPI Overview Row -->
      <section class="grid-4" style="margin-bottom:20px;">
        <div class="kpi-card">
          <div class="kpi-label">Total Study (${ui.daysRange}d)</div>
          <div class="kpi-value">${(totalRangeMins / 60).toFixed(1)}h</div>
          <div class="kpi-meta">Avg ${avgDailyHours}h / day • Streak: ${m.studyStreak}d</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Avg Quiz Score</div>
          <div class="kpi-value">${m.avgQuizScore}%</div>
          <div class="kpi-meta">Across ${state.data.quizSessions.length} completed quizzes</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Flashcard Retention</div>
          <div class="kpi-value">${m.flashcardRetentionPct}%</div>
          <div class="kpi-meta">${m.masteredFlashcards.length} mastered / ${state.data.flashcards.length} total</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Overall Completion</div>
          <div class="kpi-value">${m.overallCompletionPct}%</div>
          <div class="kpi-meta">${m.completedTasks.length} of ${m.tasksTotal} tasks done</div>
        </div>
      </section>

      <!-- Row 1: Weekly Study Hours & Daily Productivity -->
      <section class="grid-2" style="margin-bottom:18px;">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${icon('clock', 16)} Weekly Study Hours (4-Week Trend)</h2>
              <p class="card-subtitle">Weekly target: ${state.data.settings.weeklyGoalHours || 24}h</p>
            </div>
          </div>
          <div class="card-body" id="chart-weekly-hours"></div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${icon('activity', 16)} Daily Study & Productivity (${ui.daysRange}d)</h2>
              <p class="card-subtitle">Daily logged hours vs your ${state.data.settings.dailyGoalHours || 3.5}h daily goal</p>
            </div>
          </div>
          <div class="card-body" id="chart-daily-prod"></div>
        </div>
      </section>

      <!-- Row 2: Quiz Performance Over Time & Subject Completion -->
      <section class="grid-2" style="margin-bottom:18px;">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${icon('quiz', 16)} Quiz Performance Over Time</h2>
              <p class="card-subtitle">Percentage score progression across saved attempts</p>
            </div>
          </div>
          <div class="card-body" id="chart-quiz-trend"></div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${icon('book', 16)} Subject Completion Percentages</h2>
              <p class="card-subtitle">Combined progress of topics & study tasks per specialty</p>
            </div>
          </div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:12px;">
            ${m.subjectStats.length === 0 ? '<p style="color:var(--text-muted);">No subjects tracked yet.</p>' : m.subjectStats.map((st) => `
              <div>
                <div style="display:flex;justify-content:space-between;font-size:13px;margin-bottom:4px;">
                  <span style="display:flex;align-items:center;gap:7px;font-weight:600;">
                    <span class="subject-dot" style="background:${st.subject.color}"></span>
                    ${escapeHtml(st.subject.name)}
                  </span>
                  <span class="tabular-nums" style="color:var(--text-secondary);">
                    ${st.completionPct}% <span style="font-size:11.5px;color:var(--text-muted);">(${st.topicsCompleted}/${st.topicsTotal} topics • ${st.tasksCompleted}/${st.tasksTotal} tasks)</span>
                  </span>
                </div>
                <div class="progress-track lg"><div class="progress-fill" style="width:${st.completionPct}%;background:${st.subject.color};"></div></div>
              </div>
            `).join('')}
          </div>
        </div>
      </section>

      <!-- Row 3: Flashcard Retention Donut & Tasks Breakdown Donut -->
      <section class="grid-2" style="margin-bottom:18px;">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${icon('layers', 16)} Flashcard Retention & Mastery</h2>
              <p class="card-subtitle">Distribution across spaced repetition stages</p>
            </div>
          </div>
          <div class="card-body" id="chart-fc-donut"></div>
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${icon('checkCircle', 16)} Completed vs Pending Tasks</h2>
              <p class="card-subtitle">Current workload breakdown across all subjects</p>
            </div>
          </div>
          <div class="card-body" id="chart-tasks-donut"></div>
        </div>
      </section>

      <!-- Row 4: Strongest vs Weakest Subjects -->
      <section class="grid-2">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title" style="color:var(--success-700);">${icon('checkCircle', 16)} Strongest Subjects</h2>
          </div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:10px;">
            ${strongest.length === 0 ? '<p style="color:var(--text-muted);">Not enough data yet.</p>' : strongest.map((st, idx) => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:var(--radius-sm);background:var(--bg-surface-2);border:1px solid var(--border-subtle);">
                <div style="display:flex;align-items:center;gap:9px;">
                  <span class="badge badge-success">#${idx + 1}</span>
                  <div>
                    <div style="font-weight:600;font-size:13.5px;">${escapeHtml(st.subject.name)}</div>
                    <div style="font-size:11.5px;color:var(--text-muted);">Completion ${st.completionPct}% • Quiz ${st.quizAccuracy !== null ? st.quizAccuracy + '%' : '—'} • Cards ${st.cardRetention !== null ? st.cardRetention + '%' : '—'}</div>
                  </div>
                </div>
                <strong class="tabular-nums" style="font-size:15px;color:var(--success-700);">${st.strengthScore}%</strong>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title" style="color:var(--danger-700);">${icon('alert', 16)} Weakest Subjects (Focus Areas)</h2>
          </div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:10px;">
            ${weakest.length === 0 ? '<p style="color:var(--text-muted);">Not enough data yet.</p>' : weakest.map((st) => `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border-radius:var(--radius-sm);background:var(--bg-surface-2);border:1px solid var(--border-subtle);">
                <div style="display:flex;align-items:center;gap:9px;">
                  <span class="subject-dot" style="background:${st.subject.color};width:10px;height:10px;"></span>
                  <div>
                    <div style="font-weight:600;font-size:13.5px;">${escapeHtml(st.subject.name)}</div>
                    <div style="font-size:11.5px;color:var(--text-muted);">Completion ${st.completionPct}% • Quiz ${st.quizAccuracy !== null ? st.quizAccuracy + '%' : '—'} • Cards ${st.cardRetention !== null ? st.cardRetention + '%' : '—'}</div>
                  </div>
                </div>
                <strong class="tabular-nums" style="font-size:15px;color:${st.strengthScore < 65 ? 'var(--danger-700)' : 'var(--warning-700)'};">${st.strengthScore}%</strong>
              </div>
            `).join('')}
          </div>
        </div>
      </section>
    `;

    // Render Interactive SVG Charts
    MedTrack.Charts.renderBarChart(container.querySelector('#chart-weekly-hours'), {
      labels: weeklySeries.map((w) => w.label),
      values: weeklySeries.map((w) => w.hours),
      unit: 'h',
      color: '#1F4478',
      goalValue: Number(state.data.settings.weeklyGoalHours || 24),
      goalLabel: `Weekly Goal (${state.data.settings.weeklyGoalHours || 24}h)`,
    });

    const dailyLabels = dailySeries.map((d, i) => (ui.daysRange > 14 && i % 4 !== 0 && i !== dailySeries.length - 1 ? '' : d.label));
    MedTrack.Charts.renderBarChart(container.querySelector('#chart-daily-prod'), {
      labels: dailyLabels.map((l, i) => l || dailySeries[i].label.slice(-2)),
      values: dailySeries.map((d) => d.hours),
      unit: 'h',
      color: '#0D9488',
      goalValue: Number(state.data.settings.dailyGoalHours || 3.5),
      goalLabel: `Daily Goal (${state.data.settings.dailyGoalHours || 3.5}h)`,
    });

    MedTrack.Charts.renderLineChart(container.querySelector('#chart-quiz-trend'), {
      points: quizPoints,
      unit: '%',
      color: '#0D9488',
      maxY: 100,
    });

    MedTrack.Charts.renderDonutChart(container.querySelector('#chart-fc-donut'), {
      centerLabel: `${m.flashcardRetentionPct}%`,
      centerSub: 'Retention',
      segments: [
        { label: 'Mastered', value: m.masteredFlashcards.length, color: '#059669' },
        { label: 'Learning', value: m.learningFlashcards.length, color: '#0D9488' },
        { label: 'Difficult', value: m.difficultFlashcards.length, color: '#E11D48' },
        { label: 'New', value: m.newFlashcards.length, color: '#64748B' },
      ],
    });

    const pendingNotOverdue = Math.max(0, m.notStartedTasks.length - m.overdueTasks.length);
    MedTrack.Charts.renderDonutChart(container.querySelector('#chart-tasks-donut'), {
      centerLabel: `${m.completedTasks.length}/${m.tasksTotal}`,
      centerSub: 'Completed',
      segments: [
        { label: 'Completed', value: m.completedTasks.length, color: '#059669' },
        { label: 'In Progress', value: m.inProgressTasks.length, color: '#0D9488' },
        { label: 'Not Started', value: pendingNotOverdue, color: '#94A3B8' },
        { label: 'Overdue', value: m.overdueTasks.length, color: '#E11D48' },
      ],
    });

    // Range Switcher & Export CSV
    container.querySelectorAll('[data-an-range]').forEach((b) => {
      b.addEventListener('click', () => { ui.daysRange = Number(b.getAttribute('data-an-range')); render(container); });
    });

    container.querySelector('#an-export-report').addEventListener('click', () => {
      const rows = m.subjectStats.map((st) => [
        st.subject.name,
        `${st.topicsCompleted}/${st.topicsTotal}`,
        `${st.tasksCompleted}/${st.tasksTotal}`,
        `${st.completionPct}%`,
        st.quizAccuracy !== null ? `${st.quizAccuracy}%` : 'N/A',
        st.cardRetention !== null ? `${st.cardRetention}%` : 'N/A',
        `${st.strengthScore}%`,
      ]);
      const csv = MedTrack.Utils.toCSV(
        ['Subject', 'Topics Completed', 'Tasks Completed', 'Completion %', 'Quiz Accuracy', 'Flashcard Retention', 'Composite Score'],
        rows
      );
      MedTrack.Utils.downloadFile(`medtrack-analytics-${toISODate()}.csv`, csv, 'text/csv;charset=utf-8');
      MedTrack.Utils.toast('Exported analytics summary CSV', 'success');
    });
  }

  MedTrack.Views = MedTrack.Views || {};
  MedTrack.Views.Analytics = { render };
})(window);
