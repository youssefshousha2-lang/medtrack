/* ==========================================================================
   MEDTRACK – Study Planner & Task Management View
   Subjects -> Topics -> Tasks CRUD, Reordering (Drag & Arrows),
   and Daily / Weekly / Monthly Calendar Views
   ========================================================================== */
(function (global) {
  'use strict';

  const MedTrack = (global.MedTrack = global.MedTrack || {});

  const ui = {
    mode: 'tasks', // 'tasks' | 'day' | 'week' | 'month'
    taskViewMode: 'grouped', // 'grouped' | 'flat'
    dateScope: 'all', // 'today' | 'all'
    collapsedGroups: {},
    showArchivedSubjects: false,
    showCompletedGroups: false,
    subjectFilter: 'all',
    topicFilter: 'all',
    statusFilter: 'all',
    priorityFilter: 'all',
    search: '',
    calendarDate: null,
  };

  function getCalDate() {
    if (!ui.calendarDate) ui.calendarDate = MedTrack.Utils.toISODate();
    return ui.calendarDate;
  }

  function render(container) {
    const { escapeHtml } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;

    const subjects = state.data.subjects;
    const topicsForFilter = ui.subjectFilter === 'all'
      ? state.data.topics
      : state.data.topics.filter((t) => t.subjectId === ui.subjectFilter);

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Study Planner & Task Management</h1>
          <p class="page-subtitle">Organize clinical subjects, topics, and tasks with daily, weekly, and monthly schedules.</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-secondary" id="pl-add-subject-btn">${icon('plus', 15)} Subject</button>
          <button class="btn btn-secondary" id="pl-add-topic-btn">${icon('plus', 15)} Topic</button>
          <button class="btn btn-primary" id="pl-add-task-btn">${icon('plus', 15)} Add Study Task</button>
        </div>
      </div>

      <!-- Mode Switcher & Filters -->
      <div class="toolbar">
        <div class="tabs" role="tablist">
          <button class="tab-btn ${ui.mode === 'tasks' ? 'active' : ''}" data-pl-mode="tasks">${icon('checkCircle', 14)} Subjects & Tasks</button>
          <button class="tab-btn ${ui.mode === 'day' ? 'active' : ''}" data-pl-mode="day">${icon('calendar', 14)} Daily</button>
          <button class="tab-btn ${ui.mode === 'week' ? 'active' : ''}" data-pl-mode="week">${icon('calendar', 14)} Weekly</button>
          <button class="tab-btn ${ui.mode === 'month' ? 'active' : ''}" data-pl-mode="month">${icon('calendar', 14)} Monthly</button>
        </div>

        <div class="toolbar-group">
          <select class="form-select" id="pl-filter-subject" style="width:auto;min-width:155px;height:36px;">
            <option value="all">All Subjects (${subjects.length})</option>
            ${subjects.map((s) => `<option value="${s.id}" ${ui.subjectFilter === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
          </select>
          ${ui.mode === 'tasks' ? `
            <select class="form-select" id="pl-filter-topic" style="width:auto;min-width:150px;height:36px;">
              <option value="all">All Topics</option>
              ${topicsForFilter.map((t) => `<option value="${t.id}" ${ui.topicFilter === t.id ? 'selected' : ''}>${escapeHtml(t.title)}</option>`).join('')}
            </select>
            <select class="form-select" id="pl-filter-status" style="width:auto;height:36px;">
              <option value="all" ${ui.statusFilter === 'all' ? 'selected' : ''}>All Status</option>
              <option value="not_started" ${ui.statusFilter === 'not_started' ? 'selected' : ''}>Not Started</option>
              <option value="in_progress" ${ui.statusFilter === 'in_progress' ? 'selected' : ''}>In Progress</option>
              <option value="completed" ${ui.statusFilter === 'completed' ? 'selected' : ''}>Completed</option>
            </select>
            <select class="form-select" id="pl-filter-priority" style="width:auto;height:36px;">
              <option value="all" ${ui.priorityFilter === 'all' ? 'selected' : ''}>All Priority</option>
              <option value="High" ${ui.priorityFilter === 'High' ? 'selected' : ''}>High</option>
              <option value="Medium" ${ui.priorityFilter === 'Medium' ? 'selected' : ''}>Medium</option>
              <option value="Low" ${ui.priorityFilter === 'Low' ? 'selected' : ''}>Low</option>
            </select>
            <input type="search" class="form-input" id="pl-search" placeholder="Filter tasks..." value="${escapeHtml(ui.search)}" style="width:170px;height:36px;"/>
          ` : ''}
        </div>
      </div>

      <div id="planner-body"></div>
    `;

    // Bind top actions
    container.querySelector('#pl-add-subject-btn').addEventListener('click', () => openSubjectModal(null, () => render(container)));
    container.querySelector('#pl-add-topic-btn').addEventListener('click', () => openTopicModal(null, () => render(container)));
    container.querySelector('#pl-add-task-btn').addEventListener('click', () => openTaskModal(null, () => render(container)));

    container.querySelectorAll('[data-pl-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.mode = btn.getAttribute('data-pl-mode');
        render(container);
      });
    });

    const subSel = container.querySelector('#pl-filter-subject');
    subSel.addEventListener('change', () => {
      ui.subjectFilter = subSel.value;
      ui.topicFilter = 'all';
      render(container);
    });

    if (ui.mode === 'tasks') {
      container.querySelector('#pl-filter-topic').addEventListener('change', (e) => { ui.topicFilter = e.target.value; render(container); });
      container.querySelector('#pl-filter-status').addEventListener('change', (e) => { ui.statusFilter = e.target.value; render(container); });
      container.querySelector('#pl-filter-priority').addEventListener('change', (e) => { ui.priorityFilter = e.target.value; render(container); });
      container.querySelector('#pl-search').addEventListener('input', (e) => { ui.search = e.target.value; renderTasksMode(container.querySelector('#planner-body'), container); });
      renderTasksMode(container.querySelector('#planner-body'), container);
    } else if (ui.mode === 'day') {
      renderDayCalendar(container.querySelector('#planner-body'), container);
    } else if (ui.mode === 'week') {
      renderWeekCalendar(container.querySelector('#planner-body'), container);
    } else {
      renderMonthCalendar(container.querySelector('#planner-body'), container);
    }
  }

  function getFilteredTasks() {
    const state = MedTrack.State;
    const today = MedTrack.Utils.toISODate();
    const q = ui.search.trim().toLowerCase();
    return state.data.tasks.filter((t) => {
      if (ui.dateScope === 'today') {
        const sub = state.getSubject(t.subjectId);
        if (sub && sub.archived) return false;
        if (t.deadline !== today) return false;
      }
      if (ui.subjectFilter !== 'all' && t.subjectId !== ui.subjectFilter) return false;
      if (ui.topicFilter !== 'all' && t.topicId !== ui.topicFilter) return false;
      if (ui.statusFilter !== 'all' && t.status !== ui.statusFilter) return false;
      if (ui.priorityFilter !== 'all' && t.priority !== ui.priorityFilter) return false;
      if (q && !(t.title.toLowerCase().includes(q) || (t.notes || '').toLowerCase().includes(q))) return false;
      return true;
    });
  }

  function renderTasksMode(body, rootContainer) {
    const { escapeHtml, formatMinutes, formatRelativeDate } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;
    const m = state.getMetrics();
    const filteredTasks = getFilteredTasks();

    const visibleTopics = ui.subjectFilter === 'all'
      ? state.data.topics
      : state.data.topics.filter((t) => t.subjectId === ui.subjectFilter);

    const activeSubStats = m.subjectStats.filter((st) => !st.isCompletedOrArchived);
    const archivedSubStats = m.subjectStats.filter((st) => st.isCompletedOrArchived);

    const renderSubjectCard = (st, isArchivedSection) => {
      const sub = st.subject;
      const active = ui.subjectFilter === sub.id;
      return `
        <div class="card" style="padding:14px 16px;cursor:pointer;opacity:${isArchivedSection ? '0.78' : '1'};border-color:${active ? 'var(--accent-primary)' : 'var(--border-subtle)'};background:${active ? 'var(--accent-primary-soft)' : 'var(--bg-surface)'};" data-select-subject="${sub.id}">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
            <div style="display:flex;align-items:center;gap:8px;min-width:0;">
              <span class="subject-dot" style="background:${sub.color};width:11px;height:11px;"></span>
              <div style="min-width:0;">
                <div style="font-weight:600;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                  ${escapeHtml(sub.name)}
                  ${sub.archived ? '<span class="badge badge-success" style="font-size:10px;margin-left:5px;">Done</span>' : ''}
                </div>
                <div style="font-size:11.5px;color:var(--text-muted);">${escapeHtml(sub.rotation || sub.code || 'Clinical Subject')}</div>
              </div>
            </div>
            <div style="display:flex;gap:3px;" onclick="event.stopPropagation()">
              <button class="btn-icon ghost" style="width:28px;height:28px;color:${sub.archived ? 'var(--accent-primary)' : 'var(--success-600)'};" data-toggle-arch-subject="${sub.id}" title="${sub.archived ? 'Move back to Active Top' : 'Mark Finished & Move to Bottom'}">${icon(sub.archived ? 'chevronUp' : 'checkCircle', 14)}</button>
              <button class="btn-icon ghost" style="width:28px;height:28px;" data-edit-subject="${sub.id}" title="Edit Subject">${icon('edit', 14)}</button>
              <button class="btn-icon ghost" style="width:28px;height:28px;color:var(--danger-600);" data-del-subject="${sub.id}" title="Delete Subject">${icon('trash', 14)}</button>
            </div>
          </div>
          <div style="margin-top:10px;">
            <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--text-secondary);margin-bottom:4px;">
              <span>${st.topicsCompleted}/${st.topicsTotal} topics • ${st.tasksCompleted}/${st.tasksTotal} tasks</span>
              <strong>${st.completionPct}%</strong>
            </div>
            <div class="progress-track"><div class="progress-fill" style="width:${st.completionPct}%;background:${sub.color};"></div></div>
          </div>
        </div>
      `;
    };

    body.innerHTML = `
      <!-- Subjects Strip (Active on Top, Completed/Past Rotations Sunk to Bottom) -->
      <div class="card" style="margin-bottom:18px;">
        <div class="card-header">
          <h2 class="card-title">${icon('book', 16)} Active Subjects & Rotations (${activeSubStats.length})</h2>
          <span style="font-size:12px;color:var(--text-muted);">Click a subject to filter • Finished subjects move automatically to the bottom</span>
        </div>
        <div class="card-body">
          ${m.subjectStats.length === 0 ? `
            <div class="empty-state" style="padding:22px;">
              <p>No medical subjects created yet. Add your first subject (e.g., Forensic Medicine, Toxicology).</p>
            </div>
          ` : `
            ${activeSubStats.length > 0 ? `<div class="grid-3">${activeSubStats.map((st) => renderSubjectCard(st, false)).join('')}</div>` : '<p style="font-size:13px;color:var(--text-muted);">All subjects are marked completed.</p>'}
            ${archivedSubStats.length > 0 ? `
              <div style="margin-top:16px;padding-top:14px;border-top:1px dashed var(--border-default);">
                <button type="button" class="btn btn-ghost btn-sm" id="pl-toggle-arch-subs" style="padding:4px 8px;color:var(--text-muted);margin-bottom:${ui.showArchivedSubjects ? '12px' : '0'};">
                  ${icon(ui.showArchivedSubjects ? 'chevronDown' : 'chevronRight', 14)} Completed / Past Rotations (${archivedSubStats.length}) — ${archivedSubStats.map((s) => escapeHtml(s.subject.name)).join(', ')}
                </button>
                ${ui.showArchivedSubjects ? `<div class="grid-3">${archivedSubStats.map((st) => renderSubjectCard(st, true)).join('')}</div>` : ''}
              </div>
            ` : ''}
          `}
        </div>
      </div>

      <!-- Topics + Tasks Split -->
      <div class="grid-dashboard-main">
        <!-- Reorderable / Grouped Tasks List -->
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${icon('checkCircle', 16)} Study Tasks (${filteredTasks.length})</h2>
              <p class="card-subtitle">${ui.taskViewMode === 'grouped' ? 'Active sections on top • Completed tasks & finished rotations sink automatically to the bottom' : 'Drag rows or use arrows to reorder • Click checkbox to complete'}</p>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <div class="tabs" style="padding:2px;">
                <button class="tab-btn ${ui.dateScope === 'today' ? 'active' : ''}" data-date-scope="today" style="padding:4px 10px;font-size:12px;">Today Only</button>
                <button class="tab-btn ${ui.dateScope === 'all' ? 'active' : ''}" data-date-scope="all" style="padding:4px 10px;font-size:12px;">Full Plan</button>
              </div>
              <div class="tabs" style="padding:2px;">
                <button class="tab-btn ${ui.taskViewMode === 'grouped' ? 'active' : ''}" data-task-view="grouped" style="padding:4px 10px;font-size:12px;">Grouped</button>
                <button class="tab-btn ${ui.taskViewMode === 'flat' ? 'active' : ''}" data-task-view="flat" style="padding:4px 10px;font-size:12px;">Flat List</button>
              </div>
            </div>
          </div>
          <div class="card-body">
            ${filteredTasks.length === 0 ? `
              <div class="empty-state">
                <div class="empty-state-icon">${icon('checkCircle', 22)}</div>
                <strong>No study tasks match your filters</strong>
                <button class="btn btn-primary btn-sm" id="pl-inline-add-task">${icon('plus', 14)} Add Study Task</button>
              </div>
            ` : (ui.taskViewMode === 'grouped' ? (() => {
              const groups = [];
              const groupMap = {};
              for (const task of filteredTasks) {
                const key = task.topicId || `unassigned_${task.subjectId || 'none'}`;
                if (!groupMap[key]) {
                  const tp = state.getTopic(task.topicId);
                  const sub = state.getSubject(task.subjectId || (tp && tp.subjectId));
                  groupMap[key] = {
                    key,
                    topic: tp,
                    subject: sub,
                    title: tp ? tp.title : (sub ? `${sub.name} – General Tasks` : 'General Tasks'),
                    tasks: [],
                  };
                  groups.push(groupMap[key]);
                }
                groupMap[key].tasks.push(task);
              }

              // Sort tasks inside each group: unfinished first (by deadline then order), completed sunk to bottom!
              for (const grp of groups) {
                grp.tasks.sort((a, b) => {
                  const ad = a.status === 'completed' ? 1 : 0;
                  const bd = b.status === 'completed' ? 1 : 0;
                  if (ad !== bd) return ad - bd;
                  const dlCmp = String(a.deadline || '9999').localeCompare(String(b.deadline || '9999'));
                  if (dlCmp !== 0) return dlCmp;
                  return (a.order || 0) - (b.order || 0);
                });
                const doneCnt = grp.tasks.filter((t) => t.status === 'completed').length;
                grp.isGroupFinishedOrArchived = !!(grp.subject && grp.subject.archived) || (grp.tasks.length > 0 && doneCnt === grp.tasks.length);
                const firstOpen = grp.tasks.find((t) => t.status !== 'completed');
                grp.earliestDeadline = firstOpen ? (firstOpen.deadline || '9999') : '9999';
              }

              const activeGroups = groups.filter((g) => !g.isGroupFinishedOrArchived).sort((a, b) => {
                const dlCmp = String(a.earliestDeadline).localeCompare(String(b.earliestDeadline));
                if (dlCmp !== 0) return dlCmp;
                const ao = a.subject && a.subject.priorityOrder != null ? Number(a.subject.priorityOrder) : 500;
                const bo = b.subject && b.subject.priorityOrder != null ? Number(b.subject.priorityOrder) : 500;
                return ao - bo;
              });
              const bottomGroups = groups.filter((g) => g.isGroupFinishedOrArchived);

              const renderGroupCard = (grp, muted) => {
                const doneCnt = grp.tasks.filter((t) => t.status === 'completed').length;
                const totalCnt = grp.tasks.length;
                const pct = totalCnt ? Math.round((doneCnt / totalCnt) * 100) : 0;
                const totalMins = grp.tasks.reduce((s, t) => s + (Number(t.estimatedMinutes) || 0), 0);
                const collapsed = !!ui.collapsedGroups[grp.key];
                const accent = grp.subject ? grp.subject.color : 'var(--accent-primary)';
                return `
                  <div style="border:1px solid var(--border-subtle);border-radius:var(--radius-md);overflow:hidden;background:var(--bg-surface-2);opacity:${muted ? '0.82' : '1'};">
                    <div style="padding:12px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;cursor:pointer;border-left:4px solid ${accent};background:var(--bg-surface);" data-toggle-group="${escapeHtml(grp.key)}">
                      <div style="flex:1;min-width:0;">
                        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                          <span style="color:var(--text-muted);display:inline-flex;">${icon(collapsed ? 'chevronRight' : 'chevronDown', 15)}</span>
                          ${grp.subject ? `<span class="badge badge-neutral" style="font-size:11px;"><span class="subject-dot" style="background:${accent}"></span>${escapeHtml(grp.subject.name)}</span>` : ''}
                          <strong style="font-size:14px;color:var(--text-primary);">${escapeHtml(grp.title)}</strong>
                          ${doneCnt === totalCnt && totalCnt > 0 ? '<span class="badge badge-success" style="font-size:10.5px;">Completed</span>' : (grp.subject && grp.subject.archived ? '<span class="badge badge-neutral" style="font-size:10.5px;">Past Rotation</span>' : '')}
                        </div>
                        <div style="display:flex;align-items:center;gap:10px;margin-top:7px;">
                          <div class="progress-track" style="max-width:180px;"><div class="progress-fill" style="width:${pct}%;background:${accent};"></div></div>
                          <span class="tabular-nums" style="font-size:12px;color:var(--text-secondary);"><strong>${doneCnt}/${totalCnt}</strong> tasks • ${formatMinutes(totalMins)}</span>
                        </div>
                      </div>
                      <div onclick="event.stopPropagation()">
                        <button class="btn btn-secondary btn-xs" data-add-subtask-sub="${grp.subject ? grp.subject.id : ''}" data-add-subtask-top="${grp.topic ? grp.topic.id : ''}" title="Add subtask under this topic">${icon('plus', 12)} Subtask</button>
                      </div>
                    </div>
                    ${collapsed ? '' : `
                      <div style="padding:10px 12px 12px 18px;display:flex;flex-direction:column;gap:7px;border-top:1px solid var(--border-subtle);">
                        ${grp.tasks.map((task) => {
                          const prioCls = task.priority === 'High' ? 'badge-danger' : task.priority === 'Medium' ? 'badge-warning' : 'badge-neutral';
                          const isTodayTask = task.deadline === m.today;
                          const overdue = task.status !== 'completed' && task.deadline && task.deadline < m.today && !(grp.subject && grp.subject.archived);
                          return `
                            <div class="task-row ${task.status === 'completed' ? 'completed' : ''}" data-task-id="${task.id}" style="padding:10px 12px;${isTodayTask && task.status !== 'completed' ? 'border-color:var(--accent-primary);' : ''}">
                              <input type="checkbox" class="task-checkbox" data-toggle-task="${task.id}" ${task.status === 'completed' ? 'checked' : ''} aria-label="Complete subtask"/>
                              <div class="task-content">
                                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                                  <span class="task-title">${escapeHtml(task.title)}</span>
                                  ${isTodayTask && task.status !== 'completed' ? '<span class="badge badge-teal" style="font-size:10.5px;">Today</span>' : ''}
                                  <span class="badge ${prioCls}" style="font-size:10.5px;">${escapeHtml(task.priority)}</span>
                                </div>
                                <div class="task-meta">
                                  <span>${icon('clock', 12)} ${formatMinutes(task.estimatedMinutes)}</span>
                                  ${task.deadline ? `<span style="color:${overdue ? 'var(--danger-600)' : 'inherit'};font-weight:${overdue || isTodayTask ? '600' : '400'};">• ${MedTrack.Utils.formatDate(task.deadline, { weekday: 'short', month: 'short', day: 'numeric' })} (${formatRelativeDate(task.deadline)})</span>` : ''}
                                </div>
                                ${task.notes ? `<div style="margin-top:4px;font-size:12px;color:var(--text-secondary);background:var(--bg-surface-2);padding:5px 8px;border-radius:6px;">${escapeHtml(task.notes)}</div>` : ''}
                              </div>
                              <div class="task-actions">
                                <button class="btn-icon ghost" style="width:26px;height:26px;" data-edit-task="${task.id}" title="Edit Task">${icon('edit', 13)}</button>
                                <button class="btn-icon ghost" style="width:26px;height:26px;color:var(--danger-600);" data-del-task="${task.id}" title="Delete Task">${icon('trash', 13)}</button>
                              </div>
                            </div>
                          `;
                        }).join('')}
                      </div>
                    `}
                  </div>
                `;
              };

              const forceShowBottom = ui.subjectFilter !== 'all' || ui.showCompletedGroups;
              return `
                <div style="display:flex;flex-direction:column;gap:14px;" id="planner-task-groups">
                  ${activeGroups.map((g) => renderGroupCard(g, false)).join('')}
                  ${bottomGroups.length > 0 ? `
                    <div style="margin-top:6px;padding-top:14px;border-top:1px dashed var(--border-default);">
                      <button type="button" class="btn btn-ghost btn-sm" id="pl-toggle-done-groups" style="color:var(--text-muted);margin-bottom:${forceShowBottom ? '12px' : '0'};">
                        ${icon(forceShowBottom ? 'chevronDown' : 'chevronRight', 14)} Completed & Past Sections (${bottomGroups.length}) — Kept Safely at Bottom
                      </button>
                      ${forceShowBottom ? `<div style="display:flex;flex-direction:column;gap:12px;">${bottomGroups.map((g) => renderGroupCard(g, true)).join('')}</div>` : ''}
                    </div>
                  ` : ''}
                </div>
              `;
            })() : `
              <div class="task-list" id="planner-task-list">
                ${filteredTasks.map((task, idx) => {
                  const sub = state.getSubject(task.subjectId);
                  const top = state.getTopic(task.topicId);
                  const prioCls = task.priority === 'High' ? 'badge-danger' : task.priority === 'Medium' ? 'badge-warning' : 'badge-neutral';
                  const statusLabel = task.status === 'completed' ? 'Completed' : task.status === 'in_progress' ? 'In Progress' : 'Not Started';
                  const statusCls = task.status === 'completed' ? 'badge-success' : task.status === 'in_progress' ? 'badge-teal' : 'badge-neutral';
                  const overdue = task.status !== 'completed' && task.deadline && task.deadline < m.today;
                  return `
                    <div class="task-row ${task.status === 'completed' ? 'completed' : ''}" draggable="true" data-task-id="${task.id}">
                      <span class="drag-handle" title="Drag to reorder">${icon('grip', 15)}</span>
                      <input type="checkbox" class="task-checkbox" data-toggle-task="${task.id}" ${task.status === 'completed' ? 'checked' : ''} aria-label="Complete task"/>
                      <div class="task-content">
                        <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
                          <span class="task-title">${escapeHtml(task.title)}</span>
                          <span class="badge ${prioCls}">${escapeHtml(task.priority)}</span>
                          <span class="badge ${statusCls}">${statusLabel}</span>
                        </div>
                        <div class="task-meta">
                          ${sub ? `<span style="display:inline-flex;align-items:center;gap:5px;"><span class="subject-dot" style="background:${sub.color}"></span>${escapeHtml(sub.name)}</span>` : ''}
                          ${top ? `<span>• ${escapeHtml(top.title)}</span>` : ''}
                          <span>• ${icon('clock', 12)} ${formatMinutes(task.estimatedMinutes)}</span>
                          ${task.deadline ? `<span style="color:${overdue ? 'var(--danger-600)' : 'inherit'};font-weight:${overdue ? '600' : '400'};">• Due ${formatRelativeDate(task.deadline)}</span>` : ''}
                        </div>
                        ${task.notes ? `<div style="margin-top:5px;font-size:12px;color:var(--text-secondary);background:var(--bg-surface-2);padding:6px 9px;border-radius:6px;">${escapeHtml(task.notes)}</div>` : ''}
                      </div>
                      <div class="task-actions">
                        <button class="btn-icon ghost" style="width:26px;height:26px;" data-move-task="${task.id}" data-dir="up" title="Move Up" ${idx === 0 ? 'disabled' : ''}>${icon('chevronUp', 14)}</button>
                        <button class="btn-icon ghost" style="width:26px;height:26px;" data-move-task="${task.id}" data-dir="down" title="Move Down" ${idx === filteredTasks.length - 1 ? 'disabled' : ''}>${icon('chevronDown', 14)}</button>
                        <button class="btn-icon ghost" style="width:28px;height:28px;" data-edit-task="${task.id}" title="Edit Task">${icon('edit', 14)}</button>
                        <button class="btn-icon ghost" style="width:28px;height:28px;color:var(--danger-600);" data-del-task="${task.id}" title="Delete Task">${icon('trash', 14)}</button>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            `)}
          </div>
        </div>

        <!-- Topics Management Card -->
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${icon('layers', 16)} Topics (${visibleTopics.length})</h2>
              <p class="card-subtitle">Track topic mastery, status & confidence</p>
            </div>
            <button class="btn btn-secondary btn-xs" id="pl-inline-add-topic">${icon('plus', 13)} New Topic</button>
          </div>
          <div class="card-body">
            ${visibleTopics.length === 0 ? `
              <div class="empty-state" style="padding:24px;">
                <p>No topics in this subject yet.</p>
              </div>
            ` : `
              <div class="task-list">
                ${visibleTopics.slice().sort((a, b) => {
                  const sa = state.getSubject(a.subjectId);
                  const sb = state.getSubject(b.subjectId);
                  const aBot = (a.status === 'completed' || (sa && sa.archived)) ? 1 : 0;
                  const bBot = (b.status === 'completed' || (sb && sb.archived)) ? 1 : 0;
                  if (aBot !== bBot) return aBot - bBot;
                  return String(a.nextRevisionDate || '9999').localeCompare(String(b.nextRevisionDate || '9999'));
                }).map((tp) => {
                  const sub = state.getSubject(tp.subjectId);
                  const tpTasks = state.data.tasks.filter((tk) => tk.topicId === tp.id);
                  const tpDone = tpTasks.filter((tk) => tk.status === 'completed').length;
                  const isMuted = tp.status === 'completed' || (sub && sub.archived);
                  return `
                    <div class="task-row" style="align-items:center;opacity:${isMuted ? '0.68' : '1'};">
                      <div class="task-content">
                        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                          ${sub ? `<span class="subject-dot" style="background:${sub.color}"></span>` : ''}
                          <span class="task-title">${escapeHtml(tp.title)}</span>
                        </div>
                        <div class="task-meta">
                          <span>${tpDone}/${tpTasks.length} tasks done</span>
                          <span>• Confidence ${tp.confidence || 3}/5</span>
                          <span>• Revised ${tp.revisionCount || 0}×</span>
                        </div>
                      </div>
                      <div class="task-actions">
                        <select class="form-select" style="width:auto;height:28px;padding:2px 6px;font-size:11.5px;" data-topic-status="${tp.id}" aria-label="Topic status">
                          <option value="not_started" ${tp.status === 'not_started' ? 'selected' : ''}>Not Started</option>
                          <option value="in_progress" ${tp.status === 'in_progress' ? 'selected' : ''}>In Progress</option>
                          <option value="completed" ${tp.status === 'completed' ? 'selected' : ''}>Completed</option>
                        </select>
                        <button class="btn-icon ghost" style="width:26px;height:26px;" data-edit-topic="${tp.id}" title="Edit Topic">${icon('edit', 13)}</button>
                        <button class="btn-icon ghost" style="width:26px;height:26px;color:var(--danger-600);" data-del-topic="${tp.id}" title="Delete Topic">${icon('trash', 13)}</button>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            `}
          </div>
        </div>
      </div>
    `;

    const toggleArchSubsBtn = body.querySelector('#pl-toggle-arch-subs');
    if (toggleArchSubsBtn) {
      toggleArchSubsBtn.addEventListener('click', () => {
        ui.showArchivedSubjects = !ui.showArchivedSubjects;
        renderTasksMode(body, rootContainer);
      });
    }

    const toggleDoneGroupsBtn = body.querySelector('#pl-toggle-done-groups');
    if (toggleDoneGroupsBtn) {
      toggleDoneGroupsBtn.addEventListener('click', () => {
        ui.showCompletedGroups = !ui.showCompletedGroups;
        renderTasksMode(body, rootContainer);
      });
    }

    body.querySelectorAll('[data-date-scope]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.dateScope = btn.getAttribute('data-date-scope');
        renderTasksMode(body, rootContainer);
      });
    });

    body.querySelectorAll('[data-toggle-arch-subject]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const sub = state.getSubject(btn.getAttribute('data-toggle-arch-subject'));
        if (!sub) return;
        const nextArch = !sub.archived;
        await state.saveItem('subjects', Object.assign({}, sub, { archived: nextArch }));
        if (nextArch && ui.subjectFilter === sub.id) ui.subjectFilter = 'all';
        MedTrack.Utils.toast(nextArch ? `"${sub.name}" moved to Completed Rotations at bottom` : `"${sub.name}" restored to Active Rotations`, 'info');
        render(rootContainer);
      });
    });

    // Subject card interactions
    body.querySelectorAll('[data-select-subject]').forEach((card) => {
      card.addEventListener('click', () => {
        const sid = card.getAttribute('data-select-subject');
        ui.subjectFilter = ui.subjectFilter === sid ? 'all' : sid;
        ui.topicFilter = 'all';
        render(rootContainer);
      });
    });

    body.querySelectorAll('[data-edit-subject]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sub = state.getSubject(btn.getAttribute('data-edit-subject'));
        openSubjectModal(sub, () => render(rootContainer));
      });
    });

    body.querySelectorAll('[data-del-subject]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sub = state.getSubject(btn.getAttribute('data-del-subject'));
        if (!sub) return;
        MedTrack.App.confirm(`Delete "${sub.name}"?`, 'This will also remove its associated topics, tasks, flashcards, and quiz questions.', async () => {
          await state.deleteSubjectCascade(sub.id);
          if (ui.subjectFilter === sub.id) ui.subjectFilter = 'all';
          MedTrack.Utils.toast(`Deleted subject "${sub.name}"`, 'info');
          render(rootContainer);
        });
      });
    });

    // Inline add triggers
    const inlineTask = body.querySelector('#pl-inline-add-task');
    if (inlineTask) inlineTask.addEventListener('click', () => openTaskModal(null, () => render(rootContainer)));
    const inlineTopic = body.querySelector('#pl-inline-add-topic');
    if (inlineTopic) inlineTopic.addEventListener('click', () => openTopicModal(null, () => render(rootContainer)));

    // Topic actions
    body.querySelectorAll('[data-topic-status]').forEach((sel) => {
      sel.addEventListener('change', async () => {
        const tp = state.getTopic(sel.getAttribute('data-topic-status'));
        if (!tp) return;
        const updates = { status: sel.value };
        if (sel.value === 'completed' && !tp.nextRevisionDate) {
          updates.nextRevisionDate = MedTrack.Utils.addDays(MedTrack.Utils.toISODate(), 1);
        }
        await state.saveItem('topics', Object.assign({}, tp, updates));
        MedTrack.Utils.toast(`Topic updated to ${sel.options[sel.selectedIndex].text}`, 'success');
        render(rootContainer);
      });
    });

    body.querySelectorAll('[data-edit-topic]').forEach((btn) => {
      btn.addEventListener('click', () => openTopicModal(state.getTopic(btn.getAttribute('data-edit-topic')), () => render(rootContainer)));
    });

    body.querySelectorAll('[data-del-topic]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tp = state.getTopic(btn.getAttribute('data-del-topic'));
        if (!tp) return;
        MedTrack.App.confirm(`Delete topic "${tp.title}"?`, 'Tasks linked to this topic will also be removed.', async () => {
          await state.deleteTopicCascade(tp.id);
          MedTrack.Utils.toast(`Deleted topic "${tp.title}"`, 'info');
          render(rootContainer);
        });
      });
    });

    // Task View Switcher (Grouped vs Flat) & Collapsible Topic Groups
    body.querySelectorAll('[data-task-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.taskViewMode = btn.getAttribute('data-task-view');
        renderTasksMode(body, rootContainer);
      });
    });

    body.querySelectorAll('[data-toggle-group]').forEach((hdr) => {
      hdr.addEventListener('click', () => {
        const key = hdr.getAttribute('data-toggle-group');
        ui.collapsedGroups[key] = !ui.collapsedGroups[key];
        renderTasksMode(body, rootContainer);
      });
    });

    body.querySelectorAll('[data-add-subtask-sub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openTaskModal({
          subjectId: btn.getAttribute('data-add-subtask-sub'),
          topicId: btn.getAttribute('data-add-subtask-top'),
        }, () => render(rootContainer));
      });
    });

    // Task toggle, edit, delete, reorder
    body.querySelectorAll('[data-toggle-task]').forEach((cb) => {
      cb.addEventListener('change', async () => {
        const task = state.data.tasks.find((t) => t.id === cb.getAttribute('data-toggle-task'));
        if (!task) return;
        await state.saveItem('tasks', Object.assign({}, task, {
          status: cb.checked ? 'completed' : 'not_started',
          completedAt: cb.checked ? MedTrack.Utils.toISODate() : null,
        }));
        // Auto-update parent topic progress when all subtasks are completed
        if (task.topicId) {
          const parentTopic = state.getTopic(task.topicId);
          if (parentTopic) {
            const siblings = state.data.tasks.filter((t) => t.topicId === task.topicId);
            const allDone = siblings.length > 0 && siblings.every((t) => t.status === 'completed');
            const anyDone = siblings.some((t) => t.status === 'completed');
            const desiredStatus = allDone ? 'completed' : (anyDone ? 'in_progress' : parentTopic.status);
            if (desiredStatus !== parentTopic.status) {
              await state.saveItem('topics', Object.assign({}, parentTopic, { status: desiredStatus }));
              if (allDone) MedTrack.Utils.toast(`All subtasks finished — "${parentTopic.title}" marked Completed!`, 'success');
            }
          }
        }
        render(rootContainer);
      });
    });

    body.querySelectorAll('[data-edit-task]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const task = state.data.tasks.find((t) => t.id === btn.getAttribute('data-edit-task'));
        openTaskModal(task, () => render(rootContainer));
      });
    });

    body.querySelectorAll('[data-del-task]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const task = state.data.tasks.find((t) => t.id === btn.getAttribute('data-del-task'));
        if (!task) return;
        MedTrack.App.confirm(`Delete task?`, `"${task.title}" will be permanently removed.`, async () => {
          await state.deleteItem('tasks', task.id);
          MedTrack.Utils.toast('Task deleted', 'info');
          render(rootContainer);
        });
      });
    });

    body.querySelectorAll('[data-move-task]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-move-task');
        const dir = btn.getAttribute('data-dir');
        await reorderTasks(id, dir === 'up' ? -1 : 1, filteredTasks);
        render(rootContainer);
      });
    });

    // HTML5 Drag & Drop Reorder
    const listEl = body.querySelector('#planner-task-list');
    if (listEl) {
      let draggedId = null;
      listEl.querySelectorAll('.task-row[draggable="true"]').forEach((row) => {
        row.addEventListener('dragstart', (e) => {
          draggedId = row.getAttribute('data-task-id');
          row.classList.add('dragging');
          e.dataTransfer.effectAllowed = 'move';
        });
        row.addEventListener('dragend', () => {
          row.classList.remove('dragging');
          listEl.querySelectorAll('.drag-over').forEach((el) => el.classList.remove('drag-over'));
        });
        row.addEventListener('dragover', (e) => {
          e.preventDefault();
          row.classList.add('drag-over');
        });
        row.addEventListener('dragleave', () => row.classList.remove('drag-over'));
        row.addEventListener('drop', async (e) => {
          e.preventDefault();
          row.classList.remove('drag-over');
          const targetId = row.getAttribute('data-task-id');
          if (!draggedId || draggedId === targetId) return;
          const ordered = state.data.tasks.slice();
          const fromIdx = ordered.findIndex((t) => t.id === draggedId);
          const toIdx = ordered.findIndex((t) => t.id === targetId);
          if (fromIdx < 0 || toIdx < 0) return;
          const [moved] = ordered.splice(fromIdx, 1);
          ordered.splice(toIdx, 0, moved);
          ordered.forEach((t, i) => { t.order = i + 1; });
          await state.bulkSave('tasks', ordered);
          render(rootContainer);
        });
      });
    }
  }

  async function reorderTasks(taskId, delta, visibleList) {
    const state = MedTrack.State;
    const visIdx = visibleList.findIndex((t) => t.id === taskId);
    const swapVis = visibleList[visIdx + delta];
    if (!swapVis) return;

    const all = state.data.tasks.slice();
    const aIdx = all.findIndex((t) => t.id === taskId);
    const bIdx = all.findIndex((t) => t.id === swapVis.id);
    if (aIdx < 0 || bIdx < 0) return;
    [all[aIdx], all[bIdx]] = [all[bIdx], all[aIdx]];
    all.forEach((t, i) => { t.order = i + 1; });
    await state.bulkSave('tasks', all);
  }

  // DAILY CALENDAR VIEW
  function renderDayCalendar(body, rootContainer) {
    const { escapeHtml, formatDate, addDays, toISODate, formatMinutes } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;
    const cur = getCalDate();

    const dayTasks = state.data.tasks.filter((t) => {
      if (ui.subjectFilter !== 'all' && t.subjectId !== ui.subjectFilter) return false;
      return t.deadline === cur;
    });
    const dayRevs = state.data.topics.filter((tp) => {
      if (ui.subjectFilter !== 'all' && tp.subjectId !== ui.subjectFilter) return false;
      return tp.nextRevisionDate === cur;
    });
    const dayLogs = state.data.studyLogs.filter((l) => l.date === cur);
    const totalMins = dayLogs.reduce((s, l) => s + (l.minutes || 0), 0);

    body.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div style="display:flex;align-items:center;gap:10px;">
            <button class="btn-icon" id="cal-prev">${icon('chevronLeft', 16)}</button>
            <h2 class="card-title">${formatDate(cur, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</h2>
            <button class="btn-icon" id="cal-next">${icon('chevronRight', 16)}</button>
            <button class="btn btn-secondary btn-sm" id="cal-today">Today</button>
          </div>
          <button class="btn btn-primary btn-sm" id="cal-day-add">${icon('plus', 14)} Add Task for This Day</button>
        </div>
        <div class="card-body">
          <div class="grid-2">
            <div>
              <h3 style="font-size:14px;margin-bottom:12px;">Scheduled Tasks (${dayTasks.length})</h3>
              ${dayTasks.length === 0 ? '<p style="color:var(--text-muted);font-size:13px;">No study tasks due on this date.</p>' : `
                <div class="task-list">
                  ${dayTasks.map((tk) => {
                    const sub = state.getSubject(tk.subjectId);
                    return `
                      <div class="task-row ${tk.status === 'completed' ? 'completed' : ''}">
                        <input type="checkbox" class="task-checkbox" data-cal-toggle="${tk.id}" ${tk.status === 'completed' ? 'checked' : ''}/>
                        <div class="task-content">
                          <div class="task-title">${escapeHtml(tk.title)}</div>
                          <div class="task-meta">
                            ${sub ? `<span class="subject-dot" style="background:${sub.color}"></span><span>${escapeHtml(sub.name)}</span>` : ''}
                            <span>• ${formatMinutes(tk.estimatedMinutes)}</span>
                            <span class="badge ${tk.priority === 'High' ? 'badge-danger' : 'badge-neutral'}">${tk.priority}</span>
                          </div>
                        </div>
                        <button class="btn-icon ghost" data-cal-edit="${tk.id}">${icon('edit', 14)}</button>
                      </div>
                    `;
                  }).join('')}
                </div>
              `}
            </div>
            <div>
              <h3 style="font-size:14px;margin-bottom:12px;">Revisions & Logged Study (${formatMinutes(totalMins)})</h3>
              ${dayRevs.length ? `
                <div style="margin-bottom:14px;display:flex;flex-direction:column;gap:8px;">
                  ${dayRevs.map((tp) => `
                    <div class="task-row" style="border-left:3px solid var(--warning-600);">
                      <div class="task-content">
                        <div class="task-title">${escapeHtml(tp.title)}</div>
                        <div class="task-meta"><span class="badge badge-warning">Scheduled Revision</span> • Revised ${tp.revisionCount || 0}×</div>
                      </div>
                    </div>
                  `).join('')}
                </div>
              ` : ''}
              ${dayLogs.length === 0 ? '<p style="color:var(--text-muted);font-size:13px;">No study hours logged on this day.</p>' : `
                <div class="task-list">
                  ${dayLogs.map((l) => {
                    const sub = state.getSubject(l.subjectId);
                    return `
                      <div class="task-row">
                        <div class="task-content">
                          <div class="task-title">${escapeHtml(l.activity)}</div>
                          <div class="task-meta">${sub ? escapeHtml(sub.name) + ' • ' : ''}${formatMinutes(l.minutes)}</div>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              `}
            </div>
          </div>
        </div>
      </div>
    `;

    body.querySelector('#cal-prev').addEventListener('click', () => { ui.calendarDate = addDays(cur, -1); renderDayCalendar(body, rootContainer); });
    body.querySelector('#cal-next').addEventListener('click', () => { ui.calendarDate = addDays(cur, 1); renderDayCalendar(body, rootContainer); });
    body.querySelector('#cal-today').addEventListener('click', () => { ui.calendarDate = toISODate(); renderDayCalendar(body, rootContainer); });
    body.querySelector('#cal-day-add').addEventListener('click', () => openTaskModal({ deadline: cur }, () => renderDayCalendar(body, rootContainer)));

    body.querySelectorAll('[data-cal-toggle]').forEach((cb) => {
      cb.addEventListener('change', async () => {
        const tk = state.data.tasks.find((t) => t.id === cb.getAttribute('data-cal-toggle'));
        if (!tk) return;
        await state.saveItem('tasks', Object.assign({}, tk, { status: cb.checked ? 'completed' : 'not_started', completedAt: cb.checked ? toISODate() : null }));
        renderDayCalendar(body, rootContainer);
      });
    });
    body.querySelectorAll('[data-cal-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tk = state.data.tasks.find((t) => t.id === btn.getAttribute('data-cal-edit'));
        openTaskModal(tk, () => renderDayCalendar(body, rootContainer));
      });
    });
  }

  // WEEKLY CALENDAR VIEW
  function renderWeekCalendar(body, rootContainer) {
    const { escapeHtml, parseISODate, toISODate, addDays, formatDate } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;
    const today = toISODate();
    const cur = parseISODate(getCalDate());
    const dayOfWeek = cur.getDay(); // 0=Sun
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const weekStartIso = addDays(toISODate(cur), mondayOffset);
    const days = Array.from({ length: 7 }, (_, i) => addDays(weekStartIso, i));

    body.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div style="display:flex;align-items:center;gap:10px;">
            <button class="btn-icon" id="wk-prev">${icon('chevronLeft', 16)}</button>
            <h2 class="card-title">Week of ${formatDate(days[0], { month: 'short', day: 'numeric' })} – ${formatDate(days[6], { month: 'short', day: 'numeric', year: 'numeric' })}</h2>
            <button class="btn-icon" id="wk-next">${icon('chevronRight', 16)}</button>
            <button class="btn btn-secondary btn-sm" id="wk-today">This Week</button>
          </div>
        </div>
        <div class="card-body">
          <div class="calendar-week-grid">
            ${days.map((iso) => {
              const d = parseISODate(iso);
              const dayTasks = state.data.tasks.filter((t) => t.deadline === iso && (ui.subjectFilter === 'all' || t.subjectId === ui.subjectFilter));
              const dayRevs = state.data.topics.filter((tp) => tp.nextRevisionDate === iso && (ui.subjectFilter === 'all' || tp.subjectId === ui.subjectFilter));
              return `
                <div class="week-col ${iso === today ? 'today' : ''}">
                  <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:6px;border-bottom:1px solid var(--border-subtle);">
                    <div>
                      <div style="font-size:11px;text-transform:uppercase;color:var(--text-muted);font-weight:600;">${d.toLocaleDateString(undefined, { weekday: 'short' })}</div>
                      <div style="font-size:15px;font-weight:700;">${d.getDate()}</div>
                    </div>
                    <button class="btn-icon ghost" style="width:24px;height:24px;" data-wk-add="${iso}" title="Add task">${icon('plus', 13)}</button>
                  </div>
                  ${dayTasks.map((tk) => {
                    const sub = state.getSubject(tk.subjectId);
                    return `
                      <div class="cal-pill ${tk.status === 'completed' ? 'completed' : ''}" style="border-left-color:${sub ? sub.color : 'var(--accent-primary)'};cursor:pointer;" data-wk-edit="${tk.id}" title="${escapeHtml(tk.title)}">
                        ${escapeHtml(tk.title)}
                      </div>
                    `;
                  }).join('')}
                  ${dayRevs.map((tp) => `
                    <div class="cal-pill revision" title="Revision: ${escapeHtml(tp.title)}">Rev: ${escapeHtml(tp.title)}</div>
                  `).join('')}
                  ${dayTasks.length === 0 && dayRevs.length === 0 ? '<div style="font-size:11.5px;color:var(--text-muted);margin-top:6px;">Open day</div>' : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    body.querySelector('#wk-prev').addEventListener('click', () => { ui.calendarDate = addDays(weekStartIso, -7); renderWeekCalendar(body, rootContainer); });
    body.querySelector('#wk-next').addEventListener('click', () => { ui.calendarDate = addDays(weekStartIso, 7); renderWeekCalendar(body, rootContainer); });
    body.querySelector('#wk-today').addEventListener('click', () => { ui.calendarDate = today; renderWeekCalendar(body, rootContainer); });
    body.querySelectorAll('[data-wk-add]').forEach((btn) => {
      btn.addEventListener('click', () => openTaskModal({ deadline: btn.getAttribute('data-wk-add') }, () => renderWeekCalendar(body, rootContainer)));
    });
    body.querySelectorAll('[data-wk-edit]').forEach((el) => {
      el.addEventListener('click', () => {
        const tk = state.data.tasks.find((t) => t.id === el.getAttribute('data-wk-edit'));
        openTaskModal(tk, () => renderWeekCalendar(body, rootContainer));
      });
    });
  }

  // MONTHLY CALENDAR VIEW
  function renderMonthCalendar(body, rootContainer) {
    const { escapeHtml, parseISODate, toISODate, addDays } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;
    const today = toISODate();
    const cur = parseISODate(getCalDate());
    const year = cur.getFullYear();
    const month = cur.getMonth();
    const firstOfMonth = new Date(year, month, 1);
    const startOffset = firstOfMonth.getDay(); // Sunday = 0
    const gridStartIso = addDays(toISODate(firstOfMonth), -startOffset);
    const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStartIso, i));

    const monthLabel = firstOfMonth.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    body.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div style="display:flex;align-items:center;gap:10px;">
            <button class="btn-icon" id="mo-prev">${icon('chevronLeft', 16)}</button>
            <h2 class="card-title">${monthLabel}</h2>
            <button class="btn-icon" id="mo-next">${icon('chevronRight', 16)}</button>
            <button class="btn btn-secondary btn-sm" id="mo-today">Today</button>
          </div>
          <span style="font-size:12px;color:var(--text-muted);">Click any day to open its daily schedule</span>
        </div>
        <div class="card-body" style="padding:14px;">
          <div class="calendar-month-grid">
            ${weekdays.map((w) => `<div class="calendar-weekday">${w}</div>`).join('')}
            ${cells.map((iso) => {
              const d = parseISODate(iso);
              const isOther = d.getMonth() !== month;
              const dayTasks = state.data.tasks.filter((t) => t.deadline === iso && (ui.subjectFilter === 'all' || t.subjectId === ui.subjectFilter));
              const dayRevs = state.data.topics.filter((tp) => tp.nextRevisionDate === iso && (ui.subjectFilter === 'all' || tp.subjectId === ui.subjectFilter));
              const combined = dayTasks.slice(0, 2);
              const extra = Math.max(0, dayTasks.length + dayRevs.length - 3);
              return `
                <div class="calendar-day-cell ${isOther ? 'other-month' : ''} ${iso === today ? 'today' : ''}" data-mo-day="${iso}">
                  <div class="calendar-day-num">
                    <span>${d.getDate()}</span>
                    ${dayTasks.length ? `<span style="font-size:10.5px;color:var(--text-muted);">${dayTasks.length}</span>` : ''}
                  </div>
                  ${combined.map((tk) => {
                    const sub = state.getSubject(tk.subjectId);
                    return `<div class="cal-pill ${tk.status === 'completed' ? 'completed' : ''}" style="border-left-color:${sub ? sub.color : 'var(--accent-primary)'};">${escapeHtml(tk.title)}</div>`;
                  }).join('')}
                  ${dayRevs.slice(0, 1).map((tp) => `<div class="cal-pill revision">Rev: ${escapeHtml(tp.title)}</div>`).join('')}
                  ${extra > 0 ? `<div style="font-size:10.5px;color:var(--text-muted);font-weight:600;">+${extra} more</div>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    body.querySelector('#mo-prev').addEventListener('click', () => { ui.calendarDate = toISODate(new Date(year, month - 1, 1)); renderMonthCalendar(body, rootContainer); });
    body.querySelector('#mo-next').addEventListener('click', () => { ui.calendarDate = toISODate(new Date(year, month + 1, 1)); renderMonthCalendar(body, rootContainer); });
    body.querySelector('#mo-today').addEventListener('click', () => { ui.calendarDate = today; renderMonthCalendar(body, rootContainer); });
    body.querySelectorAll('[data-mo-day]').forEach((cell) => {
      cell.addEventListener('click', () => {
        ui.calendarDate = cell.getAttribute('data-mo-day');
        ui.mode = 'day';
        render(rootContainer);
      });
    });
  }

  // MODALS: Subject, Topic, Task
  function openSubjectModal(existing, onDone) {
    const { escapeHtml, uid, toISODate } = MedTrack.Utils;
    const colors = ['#0D9488', '#1F4478', '#0284C7', '#7C3AED', '#D97706', '#E11D48', '#059669', '#4F46E5'];
    const html = `
      <form id="subject-form" class="form-grid">
        <div class="form-group full">
          <label class="form-label">Subject Name <span class="req">*</span></label>
          <input class="form-input" name="name" value="${escapeHtml(existing ? existing.name : '')}" placeholder="e.g., Internal Medicine, Pediatrics, Dermatology" required/>
          <div class="form-error" data-err="name"></div>
        </div>
        <div class="form-group">
          <label class="form-label">Short Code</label>
          <input class="form-input" name="code" value="${escapeHtml(existing ? existing.code : '')}" placeholder="e.g., MED, PED" maxlength="6"/>
        </div>
        <div class="form-group">
          <label class="form-label">Rotation / Clerkship</label>
          <input class="form-input" name="rotation" value="${escapeHtml(existing ? existing.rotation : '')}" placeholder="e.g., Inpatient Ward"/>
        </div>
        <div class="form-group full">
          <label class="form-label">Color Tag</label>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${colors.map((c, idx) => `
              <label style="cursor:pointer;display:inline-flex;align-items:center;">
                <input type="radio" name="color" value="${c}" ${(existing ? existing.color === c : idx === 0) ? 'checked' : ''} style="margin-right:4px;"/>
                <span style="width:20px;height:20px;border-radius:6px;background:${c};display:inline-block;"></span>
              </label>
            `).join('')}
          </div>
        </div>
      </form>
    `;

    MedTrack.App.openModal({
      title: existing ? 'Edit Medical Subject' : 'Add Medical Subject',
      body: html,
      confirmText: existing ? 'Save Subject' : 'Create Subject',
      onConfirm: async (modalEl) => {
        const fd = new FormData(modalEl.querySelector('#subject-form'));
        const name = String(fd.get('name') || '').trim();
        if (!name) {
          modalEl.querySelector('[data-err="name"]').textContent = 'Subject name is required.';
          return false;
        }
        const item = Object.assign({}, existing || { id: uid('sub'), createdAt: toISODate() }, {
          name,
          code: String(fd.get('code') || name.slice(0, 4)).trim().toUpperCase(),
          rotation: String(fd.get('rotation') || '').trim(),
          color: String(fd.get('color') || colors[0]),
        });
        await MedTrack.State.saveItem('subjects', item);
        MedTrack.Utils.toast(`Saved subject "${name}"`, 'success');
        if (onDone) onDone();
        return true;
      },
    });
  }

  function openTopicModal(existing, onDone) {
    const { escapeHtml, uid } = MedTrack.Utils;
    const subjects = MedTrack.State.data.subjects;
    if (!subjects.length) {
      MedTrack.Utils.toast('Please create at least one Medical Subject first.', 'warning');
      return;
    }
    const defaultSub = existing ? existing.subjectId : (ui.subjectFilter !== 'all' ? ui.subjectFilter : subjects[0].id);

    const html = `
      <form id="topic-form" class="form-grid">
        <div class="form-group full">
          <label class="form-label">Topic Title <span class="req">*</span></label>
          <input class="form-input" name="title" value="${escapeHtml(existing ? existing.title : '')}" placeholder="e.g., Acute Coronary Syndrome, Meningitis" required/>
          <div class="form-error" data-err="title"></div>
        </div>
        <div class="form-group">
          <label class="form-label">Medical Subject <span class="req">*</span></label>
          <select class="form-select" name="subjectId">
            ${subjects.map((s) => `<option value="${s.id}" ${s.id === defaultSub ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Status</label>
          <select class="form-select" name="status">
            <option value="not_started" ${existing && existing.status === 'not_started' ? 'selected' : ''}>Not Started</option>
            <option value="in_progress" ${existing && existing.status === 'in_progress' ? 'selected' : ''}>In Progress</option>
            <option value="completed" ${existing && existing.status === 'completed' ? 'selected' : ''}>Completed</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Self-Assessment Confidence (1–5)</label>
          <select class="form-select" name="confidence">
            ${[1, 2, 3, 4, 5].map((n) => `<option value="${n}" ${(existing ? existing.confidence : 3) === n ? 'selected' : ''}>${n} / 5 ${n <= 2 ? '(Needs Focus)' : n === 5 ? '(Strong)' : ''}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Next Revision Date (Optional)</label>
          <input type="date" class="form-input" name="nextRevisionDate" value="${escapeHtml(existing && existing.nextRevisionDate ? existing.nextRevisionDate : '')}"/>
        </div>
      </form>
    `;

    MedTrack.App.openModal({
      title: existing ? 'Edit Topic' : 'Add Study Topic',
      body: html,
      confirmText: existing ? 'Save Topic' : 'Create Topic',
      onConfirm: async (modalEl) => {
        const fd = new FormData(modalEl.querySelector('#topic-form'));
        const title = String(fd.get('title') || '').trim();
        if (!title) {
          modalEl.querySelector('[data-err="title"]').textContent = 'Topic title is required.';
          return false;
        }
        const item = Object.assign(
          { id: uid('top'), revisionCount: 0, lastRevisedDate: null, revisionHistory: [] },
          existing || {},
          {
            title,
            subjectId: String(fd.get('subjectId')),
            status: String(fd.get('status') || 'not_started'),
            confidence: Number(fd.get('confidence') || 3),
            nextRevisionDate: String(fd.get('nextRevisionDate') || '') || null,
          }
        );
        await MedTrack.State.saveItem('topics', item);
        MedTrack.Utils.toast(`Saved topic "${title}"`, 'success');
        if (onDone) onDone();
        return true;
      },
    });
  }

  function openTaskModal(existingOrPreset, onDone) {
    const { escapeHtml, uid, toISODate } = MedTrack.Utils;
    const state = MedTrack.State;
    const subjects = state.data.subjects;
    if (!subjects.length) {
      MedTrack.Utils.toast('Please add a Medical Subject first.', 'warning');
      return;
    }

    const isEdit = !!(existingOrPreset && existingOrPreset.id);
    const preset = existingOrPreset || {};
    const defaultSub = preset.subjectId || (ui.subjectFilter !== 'all' ? ui.subjectFilter : subjects[0].id);

    const buildTopicOptions = (subId, selectedTopId) => {
      const tops = state.data.topics.filter((t) => t.subjectId === subId);
      if (!tops.length) return '<option value="">(No topics in subject)</option>';
      return '<option value="">— Select Topic —</option>' + tops.map((t) =>
        `<option value="${t.id}" ${t.id === selectedTopId ? 'selected' : ''}>${escapeHtml(t.title)}</option>`
      ).join('');
    };

    const html = `
      <form id="task-form" class="form-grid">
        <div class="form-group full">
          <label class="form-label">Task Title <span class="req">*</span></label>
          <input class="form-input" name="title" value="${escapeHtml(preset.title || '')}" placeholder="e.g., Review HFrEF pharmacology & contraindications" required/>
          <div class="form-error" data-err="title"></div>
        </div>
        <div class="form-group">
          <label class="form-label">Subject <span class="req">*</span></label>
          <select class="form-select" name="subjectId" id="task-modal-sub">
            ${subjects.map((s) => `<option value="${s.id}" ${s.id === defaultSub ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Topic</label>
          <select class="form-select" name="topicId" id="task-modal-top">
            ${buildTopicOptions(defaultSub, preset.topicId || '')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Priority</label>
          <select class="form-select" name="priority">
            <option value="High" ${preset.priority === 'High' ? 'selected' : ''}>High</option>
            <option value="Medium" ${!preset.priority || preset.priority === 'Medium' ? 'selected' : ''}>Medium</option>
            <option value="Low" ${preset.priority === 'Low' ? 'selected' : ''}>Low</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Estimated Study Time (mins) <span class="req">*</span></label>
          <input type="number" min="5" max="600" class="form-input" name="estimatedMinutes" value="${preset.estimatedMinutes || 30}"/>
          <div class="form-error" data-err="estimatedMinutes"></div>
        </div>
        <div class="form-group">
          <label class="form-label">Deadline</label>
          <input type="date" class="form-input" name="deadline" value="${escapeHtml(preset.deadline || toISODate())}"/>
        </div>
        <div class="form-group">
          <label class="form-label">Status</label>
          <select class="form-select" name="status">
            <option value="not_started" ${!preset.status || preset.status === 'not_started' ? 'selected' : ''}>Not Started</option>
            <option value="in_progress" ${preset.status === 'in_progress' ? 'selected' : ''}>In Progress</option>
            <option value="completed" ${preset.status === 'completed' ? 'selected' : ''}>Completed</option>
          </select>
        </div>
        <div class="form-group full">
          <label class="form-label">Personal Notes</label>
          <textarea class="form-textarea" name="notes" placeholder="Key chapters, guidelines, or focus points...">${escapeHtml(preset.notes || '')}</textarea>
        </div>
      </form>
    `;

    const modalEl = MedTrack.App.openModal({
      title: isEdit ? 'Edit Study Task' : 'New Study Task',
      body: html,
      confirmText: isEdit ? 'Save Changes' : 'Add Task',
      onConfirm: async (dlg) => {
        const fd = new FormData(dlg.querySelector('#task-form'));
        const title = String(fd.get('title') || '').trim();
        const mins = Number(fd.get('estimatedMinutes'));
        let ok = true;
        dlg.querySelector('[data-err="title"]').textContent = '';
        dlg.querySelector('[data-err="estimatedMinutes"]').textContent = '';
        if (!title) {
          dlg.querySelector('[data-err="title"]').textContent = 'Task title is required.';
          ok = false;
        }
        if (isNaN(mins) || mins < 5 || mins > 600) {
          dlg.querySelector('[data-err="estimatedMinutes"]').textContent = 'Enter between 5 and 600 minutes.';
          ok = false;
        }
        if (!ok) return false;

        const status = String(fd.get('status') || 'not_started');
        const maxOrder = state.data.tasks.reduce((max, t) => Math.max(max, t.order || 0), 0);
        const item = Object.assign(
          { id: uid('tsk'), order: maxOrder + 1 },
          isEdit ? preset : {},
          {
            title,
            subjectId: String(fd.get('subjectId')),
            topicId: String(fd.get('topicId') || ''),
            priority: String(fd.get('priority') || 'Medium'),
            estimatedMinutes: mins,
            deadline: String(fd.get('deadline') || ''),
            status,
            notes: String(fd.get('notes') || '').trim(),
            completedAt: status === 'completed' ? (preset.completedAt || toISODate()) : null,
          }
        );
        await state.saveItem('tasks', item);
        MedTrack.Utils.toast(isEdit ? 'Task updated' : 'Study task added', 'success');
        if (onDone) onDone();
        return true;
      },
    });

    // Cascading subject -> topic dropdown
    const subSelect = modalEl.querySelector('#task-modal-sub');
    const topSelect = modalEl.querySelector('#task-modal-top');
    subSelect.addEventListener('change', () => {
      topSelect.innerHTML = buildTopicOptions(subSelect.value, '');
    });
  }

  MedTrack.Views = MedTrack.Views || {};
  MedTrack.Views.Planner = { render, openTaskModal, openTopicModal, openSubjectModal };
})(window);
