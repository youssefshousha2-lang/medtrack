/* ==========================================================================
   MEDTRACK – Main Dashboard View
   Today-First College Study Focus + Active Rotations on Top + Completed Sunk Below
   ========================================================================== */
(function (global) {
  'use strict';

  const MedTrack = (global.MedTrack = global.MedTrack || {});

  const ui = {
    dayTab: 'today', // 'today' | 'overdue' | 'tomorrow'
    showArchivedSubjects: false,
  };

  function render(container) {
    const { escapeHtml, formatDate, formatRelativeDate, formatMinutes, getGreeting } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;
    const m = state.getMetrics();
    const settings = state.data.settings;
    const dailyGoalMins = Math.round((settings.dailyGoalHours || 3) * 60);
    const dailyPct = Math.min(100, Math.round((m.dailyStudyMinutes / Math.max(1, dailyGoalMins)) * 100));

    const todayOpen = m.todayTasks.filter((t) => t.status !== 'completed').length;
    const todayDone = m.todayTasks.filter((t) => t.status === 'completed').length;
    const todayPct = m.todayTasks.length ? Math.round((todayDone / m.todayTasks.length) * 100) : 100;

    const displayedTasks =
      ui.dayTab === 'overdue' ? m.overdueActiveTasks :
      ui.dayTab === 'tomorrow' ? m.tomorrowTasks :
      m.todayTasks;

    const upcomingRevs = m.upcomingRevisions.slice(0, 5);
    const activeSubjects = m.subjectStats.filter((st) => !st.isCompletedOrArchived);
    const completedSubjects = m.subjectStats.filter((st) => st.isCompletedOrArchived);

    const activeBlock = settings.currentRotation || 'Clinical Clerkship';
    const nextDueTask = m.todayTasks.find((t) => t.status !== 'completed') || m.overdueActiveTasks[0] || null;
    const nextDueSub = nextDueTask ? state.getSubject(nextDueTask.subjectId) : null;

    container.innerHTML = `
      <!-- Editorial Recessed Overview Tray (Matches Reference 3-Card Layout with Dark Espresso Center Focus Card) -->
      <section class="editorial-tray">
        <div class="editorial-tray-header">
          <div>
            <h1 class="editorial-tray-title">My Active Study Focus</h1>
            <p style="font-size:12.5px;color:var(--text-secondary);margin-top:2px;">${formatDate(m.today, { weekday: 'long', month: 'long', day: 'numeric' })} • ${escapeHtml(settings.clinicalYear || 'Clinical Year')}</p>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-secondary btn-sm" id="dash-log-study-btn">${icon('clock', 15)} Log Study Hours</button>
            <button class="btn btn-primary btn-sm" id="dash-add-task-btn">${icon('plus', 15)} New Task</button>
          </div>
        </div>

        <div class="editorial-cards-grid">
          <!-- Left Alabaster Card: Today's College Lectures -->
          <div class="editorial-card">
            <div class="editorial-card-top">
              <div class="editorial-card-avatar">${icon('checkCircle', 19)}</div>
              <button type="button" class="editorial-arrow-btn" data-nav="planner" title="Open Study Planner">↗</button>
            </div>
            <div>
              <div class="editorial-card-title">${todayDone}/${m.todayTasks.length} Tasks Today</div>
              <div class="editorial-card-sub">${nextDueTask ? escapeHtml(nextDueTask.title) : 'All scheduled lectures completed today!'}</div>
            </div>
            <div class="editorial-tag-row">
              <span class="editorial-tag">${todayPct}% Done</span>
              <span class="editorial-tag soft">${nextDueSub ? escapeHtml(nextDueSub.name) : `${m.overdueActiveTasks.length} Catch Up`}</span>
            </div>
          </div>

          <!-- Center Signature Dark Espresso Highlight Card: Active Clinical Block -->
          <div class="editorial-card editorial-focus-card">
            <div class="editorial-card-top">
              <div class="editorial-card-avatar">${icon('stethoscope', 19)}</div>
              <button type="button" class="editorial-arrow-btn" data-nav="quizzes" title="Open Quiz Center">↗</button>
            </div>
            <div>
              <div class="editorial-card-title">${escapeHtml(activeBlock)}</div>
              <div class="editorial-card-sub">${m.completedTopics.length} topics mastered • ${m.overallCompletionPct}% overall progress</div>
            </div>
            <div class="editorial-tag-row">
              <span class="editorial-tag">${m.studyStreak}-Day Streak</span>
              <span class="editorial-tag">${state.data.questions.length} MCQs Ready</span>
            </div>
          </div>

          <!-- Right Alabaster Card: Study Hours & Reviews Due -->
          <div class="editorial-card">
            <div class="editorial-card-top">
              <div class="editorial-card-avatar">${icon('layers', 19)}</div>
              <button type="button" class="editorial-arrow-btn" data-nav="flashcards" title="Open Flashcards">↗</button>
            </div>
            <div>
              <div class="editorial-card-title">${m.dailyStudyHours}h Today • ${m.weeklyStudyHours}h Week</div>
              <div class="editorial-card-sub">Daily goal ${settings.dailyGoalHours || 3}h (${dailyPct}%) • Spaced repetition active</div>
            </div>
            <div class="editorial-tag-row">
              <span class="editorial-tag">${m.dueFlashcards.length} Cards Due</span>
              <span class="editorial-tag soft">${m.dueRevisions.length} Revisions Due</span>
            </div>
          </div>
        </div>
      </section>

      <!-- PRIMARY FOCUS: Today's College Lectures & Tasks (Only What's Due Today!) -->
      <section class="grid-dashboard-main" style="margin-bottom:20px;">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${icon('checkCircle', 17)} Today's Study Tasks</h2>
              <p class="card-subtitle">
                ${ui.dayTab === 'today'
                  ? (m.todayTasks.length ? `${todayDone}/${m.todayTasks.length} completed today (${todayPct}%) • Finished tasks sink automatically` : 'No lectures scheduled for today — enjoy revision or review catch-up items!')
                  : ui.dayTab === 'overdue'
                  ? 'Unfinished lectures from previous days of your active rotation'
                  : 'Preview of tomorrow\'s scheduled college lectures & sections'}
              </p>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <div class="tabs" style="padding:2px;">
                <button class="tab-btn ${ui.dayTab === 'today' ? 'active' : ''}" data-day-tab="today" style="padding:4px 10px;font-size:12px;">Today (${m.todayTasks.length})</button>
                ${m.overdueActiveTasks.length > 0 ? `<button class="tab-btn ${ui.dayTab === 'overdue' ? 'active' : ''}" data-day-tab="overdue" style="padding:4px 10px;font-size:12px;color:${ui.dayTab === 'overdue' ? '' : 'var(--warning-700)'};">Catch Up (${m.overdueActiveTasks.length})</button>` : ''}
                <button class="tab-btn ${ui.dayTab === 'tomorrow' ? 'active' : ''}" data-day-tab="tomorrow" style="padding:4px 10px;font-size:12px;">Tomorrow (${m.tomorrowTasks.length})</button>
              </div>
              <button class="btn btn-secondary btn-sm" data-nav="planner">Full Schedule ${icon('arrowRight', 14)}</button>
            </div>
          </div>
          <div class="card-body">
            ${displayedTasks.length === 0 ? `
              <div class="empty-state" style="padding:28px 18px;">
                <div class="empty-state-icon">${icon('checkCircle', 22)}</div>
                <strong>${ui.dayTab === 'today' ? 'All done for today!' : ui.dayTab === 'overdue' ? 'Zero overdue tasks — right on track!' : 'No classes scheduled tomorrow'}</strong>
                <p style="font-size:13px;">Check your flashcards or open the full Study Planner to preview the week.</p>
                <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
                  <button class="btn btn-primary btn-sm" id="dash-empty-add-task">${icon('plus', 14)} Add Task</button>
                  <button class="btn btn-secondary btn-sm" data-nav="flashcards">${icon('layers', 14)} Flashcards</button>
                </div>
              </div>
            ` : `
              <div class="task-list">
                ${displayedTasks.map((task) => {
                  const sub = state.getSubject(task.subjectId);
                  const top = state.getTopic(task.topicId);
                  const prioClass = task.priority === 'High' ? 'badge-danger' : task.priority === 'Medium' ? 'badge-warning' : 'badge-neutral';
                  return `
                    <div class="task-row ${task.status === 'completed' ? 'completed' : ''}">
                      <input type="checkbox" class="task-checkbox" data-toggle-task="${task.id}" ${task.status === 'completed' ? 'checked' : ''} aria-label="Mark completed"/>
                      <div class="task-content">
                        <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
                          <span class="task-title">${escapeHtml(task.title)}</span>
                          <span class="badge ${prioClass}" style="font-size:10.5px;">${escapeHtml(task.priority)}</span>
                        </div>
                        <div class="task-meta">
                          ${sub ? `<span style="display:inline-flex;align-items:center;gap:5px;"><span class="subject-dot" style="background:${sub.color}"></span>${escapeHtml(sub.name)}</span>` : ''}
                          ${top ? `<span>• ${escapeHtml(top.title)}</span>` : ''}
                          <span>• ${formatMinutes(task.estimatedMinutes)}</span>
                          ${ui.dayTab !== 'today' && task.deadline ? `<span>• ${formatDate(task.deadline, { weekday: 'short', month: 'short', day: 'numeric' })}</span>` : ''}
                        </div>
                        ${task.notes ? `<div style="margin-top:5px;font-size:12px;color:var(--text-secondary);background:var(--bg-surface-2);padding:6px 9px;border-radius:6px;">${escapeHtml(task.notes)}</div>` : ''}
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            `}
          </div>
        </div>

        <!-- Right Column: Upcoming Active Revisions -->
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${icon('repeat', 17)} Upcoming Revision Sessions</h2>
              <p class="card-subtitle">Active rotation spaced-repetition reminders</p>
            </div>
            <button class="btn btn-secondary btn-sm" data-nav="revision">Revision Center ${icon('arrowRight', 14)}</button>
          </div>
          <div class="card-body">
            ${upcomingRevs.length === 0 ? `
              <div class="empty-state" style="padding:28px 18px;">
                <p>No active revision sessions due yet.</p>
              </div>
            ` : `
              <div class="task-list">
                ${upcomingRevs.map((item) => {
                  const t = item.topic;
                  const sub = item.subject;
                  const isOverdue = t.nextRevisionDate && t.nextRevisionDate < m.today;
                  const isToday = t.nextRevisionDate === m.today;
                  const dateBadge = isOverdue ? 'badge-danger' : isToday ? 'badge-warning' : 'badge-teal';
                  return `
                    <div class="task-row" style="align-items:center;">
                      <div class="task-content">
                        <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
                          ${sub ? `<span class="subject-dot" style="background:${sub.color}"></span>` : ''}
                          <span class="task-title">${escapeHtml(t.title)}</span>
                          ${item.isWeak ? `<span class="badge badge-danger">Weak</span>` : ''}
                        </div>
                        <div class="task-meta">
                          <span>${sub ? escapeHtml(sub.name) : ''}</span>
                          <span>• Revised ${t.revisionCount || 0}×</span>
                          <span>• Confidence ${t.confidence || 3}/5</span>
                        </div>
                      </div>
                      <div class="task-actions" style="flex-direction:column;align-items:flex-end;gap:5px;">
                        <span class="badge ${dateBadge}">${formatRelativeDate(t.nextRevisionDate)}</span>
                        <button class="btn btn-xs btn-secondary" data-quick-revise="${t.id}">Mark Revised</button>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            `}
          </div>
        </div>
      </section>

      <!-- Compact KPI Metrics Grid -->
      <section class="grid-4" style="margin-bottom:20px;">
        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Today's Progress</span>
            <span class="kpi-icon">${icon('checkCircle', 18)}</span>
          </div>
          <div class="kpi-value">${todayDone}/${m.todayTasks.length}</div>
          <div class="progress-track"><div class="progress-fill" style="width:${todayPct}%"></div></div>
          <div class="kpi-meta">${todayOpen} remaining today • Overall ${m.overallCompletionPct}%</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Topics Breakdown</span>
            <span class="kpi-icon navy">${icon('book', 18)}</span>
          </div>
          <div class="kpi-value">${m.completedTopics.length} <span style="font-size:14px;font-weight:500;color:var(--text-muted);">done • ${m.pendingTopics.length} pending</span></div>
          <div class="kpi-meta" style="gap:8px;flex-wrap:wrap;">
            <span class="badge badge-teal">${m.inProgressTopics.length} In Progress</span>
            <span class="badge badge-neutral">${m.notStartedTopics.length} Not Started</span>
          </div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Daily & Weekly Study Hours</span>
            <span class="kpi-icon success">${icon('clock', 18)}</span>
          </div>
          <div class="kpi-value">${m.dailyStudyHours}h <span style="font-size:14px;font-weight:500;color:var(--text-muted);">/ ${m.weeklyStudyHours}h wk</span></div>
          <div class="progress-track"><div class="progress-fill" style="width:${dailyPct}%;background:var(--success-600);"></div></div>
          <div class="kpi-meta">Daily goal: ${settings.dailyGoalHours || 3}h (${dailyPct}%)</div>
        </div>

        <div class="kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">Flashcards & Revisions</span>
            <span class="kpi-icon warning">${icon('flame', 18)}</span>
          </div>
          <div class="kpi-value">${m.studyStreak} <span style="font-size:14px;font-weight:500;color:var(--text-muted);">day streak</span></div>
          <div class="kpi-meta" style="gap:8px;flex-wrap:wrap;">
            <span class="badge badge-warning">${m.dueFlashcards.length} cards due</span>
            <span class="badge badge-teal">${m.flaggedFlashcards.length} flagged</span>
          </div>
        </div>
      </section>

      <!-- Quick Access Strip -->
      <section style="margin-bottom:20px;">
        <div class="quick-access-grid">
          <button class="quick-tile" data-nav="flashcards">
            <span class="quick-tile-icon">${icon('layers', 20)}</span>
            <div>
              <div class="quick-tile-title">Flashcards & HTML Decks</div>
              <div class="quick-tile-sub">${m.dueFlashcards.length} due • HTML Decks ready</div>
            </div>
          </button>
          <button class="quick-tile" data-nav="quizzes">
            <span class="quick-tile-icon" style="background:var(--accent-navy-soft);color:var(--navy-700);">${icon('quiz', 20)}</span>
            <div>
              <div class="quick-tile-title">Quiz Center</div>
              <div class="quick-tile-sub">Avg score ${m.avgQuizScore}% (${state.data.questions.length} Qs)</div>
            </div>
          </button>
          <button class="quick-tile" data-nav="planner">
            <span class="quick-tile-icon" style="background:var(--success-50);color:var(--success-600);">${icon('calendar', 20)}</span>
            <div>
              <div class="quick-tile-title">3-Week Timetable</div>
              <div class="quick-tile-sub">${todayOpen} open tasks today</div>
            </div>
          </button>
          <button class="quick-tile" data-nav="analytics">
            <span class="quick-tile-icon" style="background:var(--warning-50);color:var(--warning-600);">${icon('chart', 20)}</span>
            <div>
              <div class="quick-tile-title">Analytics & Reports</div>
              <div class="quick-tile-sub">Live performance trends</div>
            </div>
          </button>
        </div>
      </section>

      <!-- Bottom Row: Active Subjects on Top (Completed Rotations Sunk to Bottom) + Clinical Readiness -->
      <section class="grid-2">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">${icon('book', 17)} Active Rotations Progress</h2>
            <button class="btn btn-ghost btn-sm" data-nav="planner">Manage Subjects</button>
          </div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:13px;">
            ${activeSubjects.length === 0 ? '<p style="color:var(--text-muted);">No active subjects right now.</p>' : activeSubjects.map((st) => `
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;font-size:13px;">
                  <span style="display:flex;align-items:center;gap:8px;font-weight:600;">
                    <span class="subject-dot" style="background:${st.subject.color}"></span>
                    ${escapeHtml(st.subject.name)}
                  </span>
                  <span class="tabular-nums" style="color:var(--text-secondary);font-size:12.5px;">
                    ${st.tasksCompleted}/${st.tasksTotal} tasks • <strong>${st.completionPct}%</strong>
                  </span>
                </div>
                <div class="progress-track">
                  <div class="progress-fill" style="width:${st.completionPct}%;background:${st.subject.color};"></div>
                </div>
              </div>
            `).join('')}

            ${completedSubjects.length > 0 ? `
              <div style="margin-top:8px;padding-top:12px;border-top:1px solid var(--border-subtle);">
                <button type="button" class="btn btn-ghost btn-xs" id="dash-toggle-arch" style="padding:2px 6px;color:var(--text-muted);">
                  ${icon(ui.showArchivedSubjects ? 'chevronDown' : 'chevronRight', 13)} Completed / Past Rotations (${completedSubjects.length})
                </button>
                ${ui.showArchivedSubjects ? `
                  <div style="display:flex;flex-direction:column;gap:10px;margin-top:10px;opacity:0.72;">
                    ${completedSubjects.map((st) => `
                      <div>
                        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;font-size:12.5px;">
                          <span style="display:flex;align-items:center;gap:7px;">
                            <span class="subject-dot" style="background:${st.subject.color}"></span>
                            ${escapeHtml(st.subject.name)}
                            <span class="badge badge-success" style="font-size:10px;">Done</span>
                          </span>
                          <span class="tabular-nums" style="color:var(--text-muted);font-size:11.5px;">${st.tasksCompleted}/${st.tasksTotal} tasks</span>
                        </div>
                        <div class="progress-track"><div class="progress-fill" style="width:${st.completionPct}%;background:${st.subject.color};"></div></div>
                      </div>
                    `).join('')}
                  </div>
                ` : ''}
              </div>
            ` : ''}
          </div>
        </div>

        <div class="card">
          <div class="card-header">
            <h2 class="card-title">${icon('stethoscope', 17)} Clinical & OSCE Readiness</h2>
            <button class="btn btn-ghost btn-sm" data-nav="clinical">Open Clinical Log</button>
          </div>
          <div class="card-body">
            <div class="grid-3" style="margin-bottom:16px;">
              <div style="padding:12px;border-radius:var(--radius-sm);background:var(--bg-surface-2);border:1px solid var(--border-subtle);">
                <div style="font-size:11.5px;color:var(--text-muted);">Ward Cases</div>
                <div class="tabular-nums" style="font-size:20px;font-weight:700;margin-top:2px;">${state.data.clinicalCases.length}</div>
              </div>
              <div style="padding:12px;border-radius:var(--radius-sm);background:var(--bg-surface-2);border:1px solid var(--border-subtle);">
                <div style="font-size:11.5px;color:var(--text-muted);">Competent Skills</div>
                <div class="tabular-nums" style="font-size:20px;font-weight:700;margin-top:2px;color:var(--success-600);">${m.skillsSummary.competent}/${m.skillsSummary.total}</div>
              </div>
              <div style="padding:12px;border-radius:var(--radius-sm);background:var(--bg-surface-2);border:1px solid var(--border-subtle);">
                <div style="font-size:11.5px;color:var(--text-muted);">OSCE Completed</div>
                <div class="tabular-nums" style="font-size:20px;font-weight:700;margin-top:2px;">${state.data.osceStations.filter((o) => o.completed).length}/${state.data.osceStations.length}</div>
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-secondary btn-sm" data-nav="clinical">${icon('stethoscope', 14)} Practice OSCE</button>
              <button class="btn btn-secondary btn-sm" data-nav="notes">${icon('notes', 14)} Medical Notes (${state.data.notes.length})</button>
            </div>
          </div>
        </div>
      </section>
    `;

    // Day Tab Switcher
    container.querySelectorAll('[data-day-tab]').forEach((b) => {
      b.addEventListener('click', () => { ui.dayTab = b.getAttribute('data-day-tab'); render(container); });
    });

    const archBtn = container.querySelector('#dash-toggle-arch');
    if (archBtn) {
      archBtn.addEventListener('click', () => { ui.showArchivedSubjects = !ui.showArchivedSubjects; render(container); });
    }

    container.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => MedTrack.App.navigate(btn.getAttribute('data-nav')));
    });

    // Quick Task Completion toggle (also auto-updates parent topic!)
    container.querySelectorAll('[data-toggle-task]').forEach((cb) => {
      cb.addEventListener('change', async () => {
        const taskId = cb.getAttribute('data-toggle-task');
        const task = state.data.tasks.find((t) => t.id === taskId);
        if (!task) return;
        const completed = cb.checked;
        const updated = Object.assign({}, task, {
          status: completed ? 'completed' : 'not_started',
          completedAt: completed ? MedTrack.Utils.toISODate() : null,
        });
        await state.saveItem('tasks', updated);
        if (task.topicId) {
          const parentTopic = state.getTopic(task.topicId);
          if (parentTopic) {
            const siblings = state.data.tasks.filter((t) => t.topicId === task.topicId);
            const allDone = siblings.length > 0 && siblings.every((t) => t.status === 'completed');
            const anyDone = siblings.some((t) => t.status === 'completed');
            const desiredStatus = allDone ? 'completed' : (anyDone ? 'in_progress' : 'not_started');
            if (desiredStatus !== parentTopic.status) {
              await state.saveItem('topics', Object.assign({}, parentTopic, { status: desiredStatus }));
            }
          }
        }
        if (completed) MedTrack.Utils.toast(`Completed: ${task.title}`, 'success');
        render(container);
      });
    });

    container.querySelectorAll('[data-quick-revise]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const topicId = btn.getAttribute('data-quick-revise');
        const topic = state.getTopic(topicId);
        if (!topic) return;
        const nextRev = MedTrack.SRS.computeNextTopicRevision(topic, 'moderate');
        await state.saveItem('topics', Object.assign({}, topic, nextRev));
        await state.logStudySession({ minutes: 20, subjectId: topic.subjectId, activity: `Revised topic: ${topic.title}` });
        MedTrack.Utils.toast(`Revision logged! Next review in ${nextRev.revisionHistory[0].intervalDays} days.`, 'success');
        render(container);
      });
    });

    const logBtn = container.querySelector('#dash-log-study-btn');
    if (logBtn) logBtn.addEventListener('click', () => MedTrack.App.openLogStudyModal());

    const addBtn = container.querySelector('#dash-add-task-btn');
    const emptyAdd = container.querySelector('#dash-empty-add-task');
    const openAdd = () => {
      if (MedTrack.Views && MedTrack.Views.Planner && MedTrack.Views.Planner.openTaskModal) {
        MedTrack.Views.Planner.openTaskModal(null, () => render(container));
      } else {
        MedTrack.App.navigate('planner');
      }
    };
    if (addBtn) addBtn.addEventListener('click', openAdd);
    if (emptyAdd) emptyAdd.addEventListener('click', openAdd);
  }

  MedTrack.Views = MedTrack.Views || {};
  MedTrack.Views.Dashboard = { render };
})(window);
