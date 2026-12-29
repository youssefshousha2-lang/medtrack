/* ==========================================================================
   MEDTRACK – Medical Quiz Center
   5 Question Types (SBA, Multi-Select MCQ, True/False, Clinical Case, Image),
   Timed/Untimed, Instant Feedback/Exam Mode, History, Review Incorrect,
   Question Bank CRUD & Transparent Note-to-Quiz Draft Generator
   ========================================================================== */
(function (global) {
  'use strict';

  const MedTrack = (global.MedTrack = global.MedTrack || {});

  const QUESTION_TYPES = {
    sba:           'Single Best Answer (SBA)',
    mcq:           'Multiple Choice (Multi-Select)',
    true_false:    'True / False',
    clinical_case: 'Clinical Case Scenario',
    image:         'Image-Based Question',
  };

  const ui = {
    tab: 'setup', // 'setup' | 'running' | 'review' | 'bank' | 'history' | 'generator'
    bankSubject: 'all',
    bankChapter: 'all',
    bankType: 'all',
    bankSearch: '',
    activeQuiz: null,
    reviewSession: null,
    reviewFilter: 'all', // 'all' | 'incorrect' | 'flagged'
    quizTimerId: null,
    generatedDrafts: [],
    selectedNoteId: '',
  };

  function getUniqueChapters(questions, subjectFilterIds) {
    const map = new Map();
    for (const q of questions) {
      if (!q.chapter) continue;
      if (subjectFilterIds && subjectFilterIds.length && !subjectFilterIds.includes(q.subjectId)) continue;
      const entry = map.get(q.chapter) || { chapter: q.chapter, subjectId: q.subjectId, count: 0 };
      entry.count += 1;
      map.set(q.chapter, entry);
    }
    return Array.from(map.values());
  }

  function stopQuizTimer() {
    if (ui.quizTimerId) {
      clearInterval(ui.quizTimerId);
      ui.quizTimerId = null;
    }
  }

  function arraysEqualSorted(a, b) {
    const sa = (a || []).slice().map(Number).sort((x, y) => x - y);
    const sb = (b || []).slice().map(Number).sort((x, y) => x - y);
    return sa.length === sb.length && sa.every((v, i) => v === sb[i]);
  }

  function render(container) {
    if (ui.tab !== 'running') stopQuizTimer();
    if (ui.tab === 'running' && ui.activeQuiz) {
      renderRunningQuiz(container);
      return;
    }
    if (ui.tab === 'review' && ui.reviewSession) {
      renderReviewView(container);
      return;
    }

    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Medical Quiz Center</h1>
          <p class="page-subtitle">Practice SBA MCQs, multi-select, True/False, clinical vignettes, and image-based questions.</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-secondary" id="qz-open-gen">${icon('sparkles', 15)} Draft from Notes</button>
          <button class="btn btn-primary" id="qz-add-q-btn">${icon('plus', 15)} New Question</button>
        </div>
      </div>

      <div class="toolbar">
        <div class="tabs">
          <button class="tab-btn ${ui.tab === 'setup' ? 'active' : ''}" data-qz-tab="setup">${icon('play', 14)} Build Custom Quiz</button>
          <button class="tab-btn ${ui.tab === 'bank' ? 'active' : ''}" data-qz-tab="bank">${icon('book', 14)} Question Bank (${state.data.questions.length})</button>
          <button class="tab-btn ${ui.tab === 'history' ? 'active' : ''}" data-qz-tab="history">${icon('clock', 14)} Quiz History (${state.data.quizSessions.length})</button>
          <button class="tab-btn ${ui.tab === 'generator' ? 'active' : ''}" data-qz-tab="generator">${icon('sparkles', 14)} Note-to-Quiz</button>
        </div>
      </div>

      <div id="quiz-tab-body"></div>
    `;

    container.querySelector('#qz-add-q-btn').addEventListener('click', () => openQuestionModal(null, () => render(container)));
    container.querySelector('#qz-open-gen').addEventListener('click', () => { ui.tab = 'generator'; render(container); });
    container.querySelectorAll('[data-qz-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.tab = btn.getAttribute('data-qz-tab'); render(container); });
    });

    const body = container.querySelector('#quiz-tab-body');
    if (ui.tab === 'setup') renderSetupTab(body, container);
    else if (ui.tab === 'bank') renderBankTab(body, container);
    else if (ui.tab === 'history') renderHistoryTab(body, container);
    else if (ui.tab === 'generator') renderGeneratorTab(body, container);
  }

  // TAB 1: CUSTOM QUIZ BUILDER + PERFORMANCE BY SUBJECT
  function renderSetupTab(body, rootContainer) {
    const { escapeHtml } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;
    const m = state.getMetrics();
    const subjects = state.data.subjects;
    const allChapters = getUniqueChapters(state.data.questions, null);

    // Group chapters by subject (preserving subject priority order)
    const chapterGroups = [];
    for (const s of subjects) {
      const chaps = allChapters.filter((c) => c.subjectId === s.id);
      if (chaps.length) {
        const totalInSub = state.data.questions.filter((q) => q.subjectId === s.id).length;
        chapterGroups.push({ subject: s, chapters: chaps, total: totalInSub });
      }
    }

    body.innerHTML = `
      ${chapterGroups.length ? `
        <div class="card" style="margin-bottom:18px;">
          <div class="card-header">
            <div>
              <h2 class="card-title">${icon('book', 16)} Quick-Start by Lecture Chapter</h2>
              <p class="card-subtitle">Jump straight into any lecture's MCQ bank in Tutor (instant explanations) or Timed Exam mode.</p>
            </div>
          </div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:16px;">
            ${chapterGroups.map((grp) => `
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
                  <div style="display:flex;align-items:center;gap:8px;font-weight:700;font-size:14px;">
                    <span class="subject-dot" style="background:${grp.subject.color};width:10px;height:10px;"></span>
                    ${escapeHtml(grp.subject.name)}
                    <span class="badge badge-neutral">${grp.total} MCQs • ${grp.chapters.length} Lectures</span>
                  </div>
                  <div style="display:flex;gap:6px;">
                    <button type="button" class="btn btn-secondary btn-xs" data-qs-sub="${grp.subject.id}" data-qs-mode="instant">${icon('play', 12)} Practice All (${grp.total})</button>
                    <button type="button" class="btn btn-navy btn-xs" data-qs-sub="${grp.subject.id}" data-qs-mode="exam">${icon('clock', 12)} Full Exam (${grp.total})</button>
                  </div>
                </div>
                <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(275px,1fr));gap:10px;">
                  ${grp.chapters.map((c) => `
                    <div style="display:flex;flex-direction:column;justify-content:space-between;gap:10px;padding:11px 13px;border-radius:var(--radius-sm);border:1px solid var(--border-subtle);background:var(--bg-surface-2);border-left:3px solid ${grp.subject.color};">
                      <div>
                        <div style="font-weight:600;font-size:13px;line-height:1.35;color:var(--text-primary);">${escapeHtml(c.chapter)}</div>
                        <div style="font-size:11.5px;color:var(--text-muted);margin-top:3px;">${c.count} High-Yield MCQs • Slide-Cited Explanations</div>
                      </div>
                      <div style="display:flex;gap:6px;">
                        <button type="button" class="btn btn-primary btn-xs" style="flex:1;" data-qs-chap="${escapeHtml(c.chapter)}" data-qs-mode="instant">${icon('play', 12)} Practice</button>
                        <button type="button" class="btn btn-secondary btn-xs" style="flex:1;" data-qs-chap="${escapeHtml(c.chapter)}" data-qs-mode="exam">${icon('clock', 12)} Timed Exam</button>
                      </div>
                    </div>
                  `).join('')}
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <div class="grid-dashboard-main">
        <div class="card">
          <div class="card-header">
            <h2 class="card-title">${icon('quiz', 16)} Configure Custom Quiz</h2>
          </div>
          <div class="card-body">
            <form id="quiz-config-form" class="form-grid">
              <div class="form-group full">
                <label class="form-label">Quiz Title</label>
                <input class="form-input" name="title" value="Clinical Practice Block" placeholder="e.g., Forensic & Toxicology Block"/>
              </div>

              <div class="form-group full">
                <label class="form-label">Select Subjects (leave none checked for All Subjects)</label>
                <div style="display:flex;flex-wrap:wrap;gap:8px;padding:10px;border:1px solid var(--border-subtle);border-radius:var(--radius-sm);background:var(--bg-surface-2);">
                  ${subjects.map((s) => {
                    const count = state.data.questions.filter((q) => q.subjectId === s.id).length;
                    return `
                      <label style="display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:var(--radius-full);background:var(--bg-surface);border:1px solid var(--border-subtle);cursor:pointer;font-size:12.5px;">
                        <input type="checkbox" name="subjectIds" value="${s.id}"/>
                        <span class="subject-dot" style="background:${s.color}"></span>
                        ${escapeHtml(s.name)} <span style="color:var(--text-muted);">(${count})</span>
                      </label>
                    `;
                  }).join('')}
                </div>
              </div>

              ${allChapters.length ? `
                <div class="form-group full">
                  <label class="form-label">Filter by Lecture / Chapter (Optional)</label>
                  <select class="form-select" name="chapter" id="qz-setup-chapter">
                    <option value="all">All Lecture Chapters (${allChapters.length})</option>
                    ${allChapters.map((c) => `<option value="${escapeHtml(c.chapter)}">${escapeHtml(c.chapter)} (${c.count} Qs)</option>`).join('')}
                  </select>
                </div>
              ` : ''}

              <div class="form-group full">
                <label class="form-label">Filter by Specific Topic (Optional)</label>
                <select class="form-select" name="topicId">
                  <option value="all">All Topics</option>
                  ${state.data.topics.map((t) => {
                    const s = state.getSubject(t.subjectId);
                    return `<option value="${t.id}">${s ? escapeHtml(s.code) + ' – ' : ''}${escapeHtml(t.title)}</option>`;
                  }).join('')}
                </select>
              </div>

              <div class="form-group full">
                <label class="form-label">Question Types</label>
                <div style="display:flex;flex-wrap:wrap;gap:8px;">
                  ${Object.entries(QUESTION_TYPES).map(([k, lbl]) => `
                    <label style="display:inline-flex;align-items:center;gap:5px;font-size:12.5px;cursor:pointer;padding:4px 9px;border-radius:6px;border:1px solid var(--border-subtle);background:var(--bg-surface-2);">
                      <input type="checkbox" name="types" value="${k}" checked/> ${escapeHtml(lbl)}
                    </label>
                  `).join('')}
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">Number of Questions</label>
                <input type="number" class="form-input" name="count" min="1" max="300" value="${Math.min(25, Math.max(1, state.data.questions.length))}"/>
              </div>

              <div class="form-group">
                <label class="form-label">Feedback Mode</label>
                <select class="form-select" name="mode">
                  <option value="instant">Instant Feedback (Tutor Mode)</option>
                  <option value="exam">Exam Mode (Grade & Explain at End)</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label">Timing</label>
                <select class="form-select" name="timed" id="qz-timed-sel">
                  <option value="untimed">Untimed Practice</option>
                  <option value="timed">Timed Mode</option>
                </select>
              </div>

              <div class="form-group" id="qz-time-mins-wrap" style="opacity:0.5;">
                <label class="form-label">Time Limit (Minutes)</label>
                <input type="number" class="form-input" name="timeLimitMinutes" min="1" max="180" value="10"/>
              </div>

              <div class="form-group full" style="flex-direction:row;align-items:center;gap:10px;">
                <input type="checkbox" id="qz-rand" name="randomize" checked style="width:16px;height:16px;accent-color:var(--accent-primary);"/>
                <label for="qz-rand" style="font-size:13px;cursor:pointer;">Randomize question order</label>
              </div>

              <div class="form-group full">
                <button type="submit" class="btn btn-primary" style="height:40px;">${icon('play', 16)} Start Quiz Session</button>
              </div>
            </form>
          </div>
        </div>

        <!-- Subject & Topic Accuracy Tracker -->
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${icon('chart', 16)} Performance by Subject</h2>
              <p class="card-subtitle">Calculated from all ${state.data.quizSessions.length} saved quiz attempts</p>
            </div>
          </div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:12px;">
            ${m.subjectStats.map((st) => {
              const acc = st.quizAccuracy;
              const badgeCls = acc === null ? 'badge-neutral' : acc >= 80 ? 'badge-success' : acc >= 65 ? 'badge-warning' : 'badge-danger';
              return `
                <div style="display:flex;flex-direction:column;gap:5px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;">
                    <span style="display:flex;align-items:center;gap:7px;font-weight:600;">
                      <span class="subject-dot" style="background:${st.subject.color}"></span>
                      ${escapeHtml(st.subject.name)}
                    </span>
                    <span class="badge ${badgeCls}">${acc === null ? 'No attempts' : `${acc}% (${st.quizAttempts} Qs)`}</span>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill" style="width:${acc || 0}%;background:${acc !== null && acc < 65 ? 'var(--danger-600)' : st.subject.color};"></div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    const timedSel = body.querySelector('#qz-timed-sel');
    const minsWrap = body.querySelector('#qz-time-mins-wrap');
    timedSel.addEventListener('change', () => {
      minsWrap.style.opacity = timedSel.value === 'timed' ? '1' : '0.5';
    });

    // Quick-Start Chapter buttons
    body.querySelectorAll('[data-qs-chap]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chap = btn.getAttribute('data-qs-chap');
        const mode = btn.getAttribute('data-qs-mode') || 'instant';
        let pool = state.data.questions.filter((q) => q.chapter === chap);
        if (!pool.length) return;
        const isExam = mode === 'exam';
        if (isExam) pool = MedTrack.Utils.shuffle(pool);
        startQuizRun({
          title: chap,
          questions: pool,
          mode,
          timed: isExam,
          timeLimitSeconds: isExam ? pool.length * 60 : 0,
        }, rootContainer);
      });
    });

    // Quick-Start Full Subject buttons
    body.querySelectorAll('[data-qs-sub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const subId = btn.getAttribute('data-qs-sub');
        const mode = btn.getAttribute('data-qs-mode') || 'instant';
        const sub = state.getSubject(subId);
        let pool = state.data.questions.filter((q) => q.subjectId === subId);
        if (!pool.length) return;
        const isExam = mode === 'exam';
        pool = MedTrack.Utils.shuffle(pool);
        startQuizRun({
          title: `${sub ? sub.name : 'Subject'} — Full Bank (${pool.length} Qs)`,
          questions: pool,
          mode,
          timed: isExam,
          timeLimitSeconds: isExam ? pool.length * 60 : 0,
        }, rootContainer);
      });
    });

    // Dynamically filter chapter select when subjects checkboxes change
    const chapSel = body.querySelector('#qz-setup-chapter');
    if (chapSel) {
      const subChecks = body.querySelectorAll('input[name="subjectIds"]');
      subChecks.forEach((cb) => {
        cb.addEventListener('change', () => {
          const picked = Array.from(subChecks).filter((x) => x.checked).map((x) => x.value);
          const filtered = getUniqueChapters(state.data.questions, picked.length ? picked : null);
          const prev = chapSel.value;
          chapSel.innerHTML = `<option value="all">All Lecture Chapters (${filtered.length})</option>` +
            filtered.map((c) => `<option value="${escapeHtml(c.chapter)}" ${prev === c.chapter ? 'selected' : ''}>${escapeHtml(c.chapter)} (${c.count} Qs)</option>`).join('');
        });
      });
    }

    body.querySelector('#quiz-config-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const selectedSubs = fd.getAll('subjectIds');
      const selectedTypes = fd.getAll('types');
      const chapter = String(fd.get('chapter') || 'all');
      const topicId = String(fd.get('topicId') || 'all');
      const count = Math.max(1, Number(fd.get('count') || 25));
      const mode = String(fd.get('mode') || 'instant');
      const timed = fd.get('timed') === 'timed';
      const timeLimitMinutes = Math.max(1, Number(fd.get('timeLimitMinutes') || 10));
      const randomize = fd.get('randomize') === 'on';
      const title = String(fd.get('title') || 'Custom Medical Quiz').trim();

      let pool = state.data.questions.filter((q) => {
        if (selectedSubs.length && !selectedSubs.includes(q.subjectId)) return false;
        if (chapter !== 'all' && q.chapter !== chapter) return false;
        if (topicId !== 'all' && q.topicId !== topicId) return false;
        if (selectedTypes.length && !selectedTypes.includes(q.type)) return false;
        return true;
      });

      if (!pool.length) {
        MedTrack.Utils.toast('No questions match your selected filters. Try broadening your selection.', 'warning');
        return;
      }

      if (randomize) pool = MedTrack.Utils.shuffle(pool);
      pool = pool.slice(0, count);

      startQuizRun({
        title,
        questions: pool,
        mode,
        timed,
        timeLimitSeconds: timed ? timeLimitMinutes * 60 : 0,
      }, rootContainer);
    });
  }

  function startQuizRun({ title, questions, mode, timed, timeLimitSeconds }, rootContainer) {
    stopQuizTimer();
    ui.activeQuiz = {
      title,
      questions,
      mode,
      timed,
      timeLimitSeconds,
      remainingSeconds: timeLimitSeconds,
      elapsedSeconds: 0,
      currentIndex: 0,
      selections: {}, // qId -> array of indices
      checked: {},    // qId -> boolean (for instant mode)
      flagged: {},    // qId -> boolean
    };
    ui.tab = 'running';

    ui.quizTimerId = setInterval(() => {
      if (!ui.activeQuiz) { stopQuizTimer(); return; }
      ui.activeQuiz.elapsedSeconds += 1;
      if (ui.activeQuiz.timed) {
        ui.activeQuiz.remainingSeconds = Math.max(0, ui.activeQuiz.remainingSeconds - 1);
        const timerBadge = document.getElementById('qz-live-timer');
        if (timerBadge) timerBadge.textContent = MedTrack.Utils.formatTimer(ui.activeQuiz.remainingSeconds);
        if (ui.activeQuiz.remainingSeconds <= 0) {
          MedTrack.Utils.toast('Time is up! Submitting quiz automatically.', 'warning');
          finishActiveQuiz(rootContainer);
        }
      } else {
        const timerBadge = document.getElementById('qz-live-timer');
        if (timerBadge) timerBadge.textContent = MedTrack.Utils.formatTimer(ui.activeQuiz.elapsedSeconds);
      }
    }, 1000);

    renderRunningQuiz(rootContainer);
  }

  function renderRunningQuiz(container) {
    const { escapeHtml, formatTimer } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;
    const qz = ui.activeQuiz;
    const q = qz.questions[qz.currentIndex];
    const sub = state.getSubject(q.subjectId);
    const top = state.getTopic(q.topicId);
    const selected = qz.selections[q.id] || [];
    const isChecked = !!qz.checked[q.id];
    const isMulti = q.type === 'mcq';
    const isFlagged = !!qz.flagged[q.id];
    const letters = ['A', 'B', 'C', 'D', 'E', 'F'];

    const isAnswerCorrect = isChecked ? arraysEqualSorted(selected, q.correctIndices) : null;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title" style="font-size:19px;">${escapeHtml(qz.title)}</h1>
          <p class="page-subtitle">
            Question ${qz.currentIndex + 1} of ${qz.questions.length} •
            ${qz.mode === 'instant' ? 'Instant Feedback Mode' : 'Exam Mode'}
          </p>
        </div>
        <div class="page-actions">
          <span class="badge ${qz.timed && qz.remainingSeconds < 60 ? 'badge-danger' : 'badge-navy'}" style="font-size:13px;padding:6px 12px;">
            ${icon('clock', 14)} <span id="qz-live-timer" class="tabular-nums">${formatTimer(qz.timed ? qz.remainingSeconds : qz.elapsedSeconds)}</span>
          </span>
          <button class="btn btn-secondary btn-sm" id="qz-flag-btn">
            ${icon('flag', 14)} ${isFlagged ? 'Flagged' : 'Flag'}
          </button>
          <button class="btn btn-danger-soft btn-sm" id="qz-quit-btn">Exit</button>
          <button class="btn btn-primary btn-sm" id="qz-finish-btn">Finish & Grade</button>
        </div>
      </div>

      <div class="grid-dashboard-main">
        <div class="card card-padded">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:14px;">
            <span class="badge badge-teal">${escapeHtml(QUESTION_TYPES[q.type] || q.type)}</span>
            ${sub ? `<span class="badge badge-neutral"><span class="subject-dot" style="background:${sub.color}"></span>${escapeHtml(sub.name)}</span>` : ''}
            ${q.chapter ? `<span class="badge badge-navy">${escapeHtml(q.chapter)}</span>` : (top ? `<span class="badge badge-neutral">${escapeHtml(top.title)}</span>` : '')}
            ${q.tag ? `<span class="badge ${/trap|penal/i.test(q.tag) ? 'badge-warning' : 'badge-neutral'}">${escapeHtml(q.tag)}</span>` : ''}
            ${q.aiGenerated ? `<span class="badge badge-warning">Unverified Draft</span>` : ''}
          </div>

          ${q.vignette ? `<div class="quiz-vignette">${escapeHtml(q.vignette)}</div>` : ''}

          ${q.imageUrl ? `
            <div style="margin-bottom:16px;text-align:center;background:var(--bg-surface-2);padding:12px;border-radius:var(--radius-sm);border:1px solid var(--border-subtle);">
              <img src="${q.imageUrl}" alt="Clinical question figure" style="max-width:100%;max-height:300px;border-radius:6px;cursor:zoom-in;" id="qz-img-zoom"/>
              ${q.imageCaption ? `<div style="font-size:12px;color:var(--text-muted);margin-top:6px;">${escapeHtml(q.imageCaption)}</div>` : ''}
            </div>
          ` : ''}

          <div style="font-size:15.5px;font-weight:600;line-height:1.55;margin-bottom:16px;color:var(--text-primary);">
            ${escapeHtml(q.stem)}
            ${isMulti ? `<div style="font-size:12px;font-weight:500;color:var(--accent-primary);margin-top:4px;">Select all options that apply.</div>` : ''}
          </div>

          <div style="display:flex;flex-direction:column;gap:9px;">
            ${q.options.map((opt, idx) => {
              const isSel = selected.includes(idx);
              const isCorrectOpt = (q.correctIndices || []).includes(idx);
              let cls = '';
              if (isChecked) {
                if (isCorrectOpt) cls = 'correct';
                else if (isSel && !isCorrectOpt) cls = 'incorrect';
                cls += ' disabled';
              } else if (isSel) {
                cls = 'selected';
              }
              return `
                <button class="quiz-option ${cls}" data-opt-idx="${idx}" ${isChecked ? 'disabled' : ''}>
                  <span class="quiz-option-letter">${letters[idx] || idx + 1}</span>
                  <span style="flex:1;font-size:14px;line-height:1.5;">${escapeHtml(opt)}</span>
                </button>
              `;
            }).join('')}
          </div>

          ${qz.mode === 'instant' && !isChecked ? `
            <div style="margin-top:16px;">
              <button class="btn btn-navy" id="qz-check-btn" ${selected.length === 0 ? 'disabled' : ''}>Check Answer</button>
            </div>
          ` : ''}

          ${isChecked ? `
            <div class="quiz-explanation" style="border-color:${isAnswerCorrect ? 'var(--success-600)' : 'var(--danger-600)'};background:${isAnswerCorrect ? 'var(--success-50)' : 'var(--danger-50)'};">
              <div style="font-weight:700;margin-bottom:6px;color:${isAnswerCorrect ? 'var(--success-700)' : 'var(--danger-700)'};">
                ${isAnswerCorrect ? '✓ Correct Answer' : '✗ Incorrect'}
              </div>
              <div style="color:var(--text-primary);white-space:pre-wrap;">${escapeHtml(q.explanation || 'No explanation provided.')}</div>
            </div>
          ` : ''}

          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:20px;padding-top:16px;border-top:1px solid var(--border-subtle);">
            <button class="btn btn-secondary" id="qz-prev-btn" ${qz.currentIndex === 0 ? 'disabled' : ''}>${icon('chevronLeft', 15)} Previous</button>
            ${qz.currentIndex < qz.questions.length - 1
              ? `<button class="btn btn-primary" id="qz-next-btn">Next Question ${icon('chevronRight', 15)}</button>`
              : `<button class="btn btn-primary" id="qz-submit-last">Submit & View Score</button>`}
          </div>
        </div>

        <!-- Question Navigator Sidebar -->
        <div class="card card-padded" style="align-self:start;">
          <h3 style="font-size:14px;margin-bottom:12px;">Question Navigator</h3>
          <div class="quiz-palette" style="margin-bottom:16px;">
            ${qz.questions.map((item, i) => {
              const ans = (qz.selections[item.id] || []).length > 0;
              const chk = !!qz.checked[item.id];
              const corr = chk && arraysEqualSorted(qz.selections[item.id], item.correctIndices);
              let cls = i === qz.currentIndex ? 'current' : '';
              if (chk) cls += corr ? ' correct' : ' wrong';
              else if (ans) cls += ' answered';
              if (qz.flagged[item.id]) cls += ' flagged';
              return `<button class="palette-num ${cls}" data-jump-q="${i}">${i + 1}</button>`;
            }).join('')}
          </div>
          <div style="font-size:12px;color:var(--text-secondary);display:flex;flex-direction:column;gap:5px;">
            <div>Answered: <strong>${Object.values(qz.selections).filter((a) => a.length > 0).length} / ${qz.questions.length}</strong></div>
            <div>Flagged for review: <strong>${Object.values(qz.flagged).filter(Boolean).length}</strong></div>
          </div>
        </div>
      </div>
    `;

    // Option selection
    container.querySelectorAll('[data-opt-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (qz.checked[q.id]) return;
        const idx = Number(btn.getAttribute('data-opt-idx'));
        if (isMulti) {
          const cur = (qz.selections[q.id] || []).slice();
          const pos = cur.indexOf(idx);
          if (pos >= 0) cur.splice(pos, 1);
          else cur.push(idx);
          qz.selections[q.id] = cur;
        } else {
          qz.selections[q.id] = [idx];
        }
        renderRunningQuiz(container);
      });
    });

    const checkBtn = container.querySelector('#qz-check-btn');
    if (checkBtn) {
      checkBtn.addEventListener('click', () => {
        qz.checked[q.id] = true;
        renderRunningQuiz(container);
      });
    }

    container.querySelector('#qz-flag-btn').addEventListener('click', () => {
      qz.flagged[q.id] = !qz.flagged[q.id];
      renderRunningQuiz(container);
    });

    container.querySelector('#qz-prev-btn').addEventListener('click', () => {
      if (qz.currentIndex > 0) { qz.currentIndex -= 1; renderRunningQuiz(container); }
    });
    const nextBtn = container.querySelector('#qz-next-btn');
    if (nextBtn) nextBtn.addEventListener('click', () => { qz.currentIndex += 1; renderRunningQuiz(container); });

    const finishFn = () => finishActiveQuiz(container);
    container.querySelector('#qz-finish-btn').addEventListener('click', finishFn);
    const submitLast = container.querySelector('#qz-submit-last');
    if (submitLast) submitLast.addEventListener('click', finishFn);

    container.querySelector('#qz-quit-btn').addEventListener('click', () => {
      MedTrack.App.confirm('Exit quiz without saving?', 'Your current progress in this quiz session will be discarded.', () => {
        stopQuizTimer();
        ui.activeQuiz = null;
        ui.tab = 'setup';
        render(container);
      });
    });

    container.querySelectorAll('[data-jump-q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        qz.currentIndex = Number(btn.getAttribute('data-jump-q'));
        renderRunningQuiz(container);
      });
    });

    const imgZoom = container.querySelector('#qz-img-zoom');
    if (imgZoom) {
      imgZoom.addEventListener('click', () => {
        MedTrack.App.openModal({
          title: 'Clinical Figure Preview',
          size: 'lg',
          body: `<div style="text-align:center;"><img src="${q.imageUrl}" style="max-width:100%;max-height:70vh;border-radius:8px;"/></div>`,
          hideConfirm: true,
          cancelText: 'Close',
        });
      });
    }
  }

  async function finishActiveQuiz(container) {
    stopQuizTimer();
    const qz = ui.activeQuiz;
    if (!qz) return;
    const state = MedTrack.State;

    const answers = qz.questions.map((q) => {
      const sel = qz.selections[q.id] || [];
      const correct = arraysEqualSorted(sel, q.correctIndices);
      return {
        questionId: q.id,
        subjectId: q.subjectId,
        topicId: q.topicId,
        selected: sel,
        correct,
        flagged: !!qz.flagged[q.id],
        snapshot: {
          stem: q.stem,
          vignette: q.vignette || '',
          imageUrl: q.imageUrl || '',
          options: q.options,
          correctIndices: q.correctIndices,
          explanation: q.explanation,
          type: q.type,
        },
      };
    });

    const correctCount = answers.filter((a) => a.correct).length;
    const scorePct = Math.round((correctCount / Math.max(1, answers.length)) * 100);
    const subjectIds = Array.from(new Set(qz.questions.map((q) => q.subjectId).filter(Boolean)));

    const session = {
      id: MedTrack.Utils.uid('qs'),
      title: qz.title,
      date: MedTrack.Utils.toISODate(),
      mode: qz.mode,
      timed: qz.timed,
      durationSeconds: qz.elapsedSeconds,
      totalQuestions: answers.length,
      correctCount,
      scorePct,
      subjectIds,
      answers,
    };

    await state.saveItem('quizSessions', session);
    const mins = Math.max(2, Math.round(qz.elapsedSeconds / 60));
    await state.logStudySession({ minutes: mins, subjectId: subjectIds[0] || '', activity: `Quiz: ${qz.title} (${scorePct}%)` });

    ui.activeQuiz = null;
    ui.reviewSession = session;
    ui.reviewFilter = 'all';
    ui.tab = 'review';
    MedTrack.Utils.toast(`Quiz saved! Score: ${scorePct}% (${correctCount}/${answers.length})`, scorePct >= 70 ? 'success' : 'info');
    renderReviewView(container);
  }

  // QUIZ SCORE SUMMARY & REVIEW INCORRECT ANSWERS
  function renderReviewView(container) {
    const { escapeHtml, formatDate, formatTimer } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;
    const ses = ui.reviewSession;
    const letters = ['A', 'B', 'C', 'D', 'E', 'F'];

    const resolved = (ses.answers || []).map((ans, idx) => {
      const q = state.data.questions.find((x) => x.id === ans.questionId) || ans.snapshot || null;
      return { ans, q, num: idx + 1 };
    }).filter((x) => x.q);

    const incorrectItems = resolved.filter((x) => !x.ans.correct);
    const flaggedItems = resolved.filter((x) => x.ans.flagged);
    const visible =
      ui.reviewFilter === 'incorrect' ? incorrectItems :
      ui.reviewFilter === 'flagged' ? flaggedItems :
      resolved;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">${escapeHtml(ses.title)} — Results & Review</h1>
          <p class="page-subtitle">${formatDate(ses.date)} • ${ses.mode === 'instant' ? 'Instant Feedback' : 'Exam Mode'} • Duration: ${formatTimer(ses.durationSeconds || 0)}</p>
        </div>
        <div class="page-actions">
          ${incorrectItems.length > 0 ? `<button class="btn btn-navy" id="qz-retake-missed">${icon('refresh', 15)} Retake Missed (${incorrectItems.length})</button>` : ''}
          <button class="btn btn-secondary" id="qz-review-back">Back to Quiz Center</button>
        </div>
      </div>

      <section class="grid-4" style="margin-bottom:18px;">
        <div class="kpi-card">
          <div class="kpi-label">Final Score</div>
          <div class="kpi-value" style="color:${ses.scorePct >= 75 ? 'var(--success-600)' : ses.scorePct >= 55 ? 'var(--warning-600)' : 'var(--danger-600)'};">${ses.scorePct}%</div>
          <div class="progress-track"><div class="progress-fill" style="width:${ses.scorePct}%;"></div></div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Correct Answers</div>
          <div class="kpi-value" style="color:var(--success-600);">${ses.correctCount} / ${ses.totalQuestions}</div>
          <div class="kpi-meta">Questions answered accurately</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Incorrect to Review</div>
          <div class="kpi-value" style="color:var(--danger-600);">${ses.totalQuestions - ses.correctCount}</div>
          <div class="kpi-meta">Automatically informs weak topics</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Time Spent</div>
          <div class="kpi-value">${formatTimer(ses.durationSeconds || 0)}</div>
          <div class="kpi-meta">${ses.timed ? 'Timed session' : 'Untimed session'}</div>
        </div>
      </section>

      <div class="toolbar">
        <div class="tabs">
          <button class="tab-btn ${ui.reviewFilter === 'all' ? 'active' : ''}" data-rev-f="all">All Questions (${resolved.length})</button>
          <button class="tab-btn ${ui.reviewFilter === 'incorrect' ? 'active' : ''}" data-rev-f="incorrect">Incorrect Only (${incorrectItems.length})</button>
          <button class="tab-btn ${ui.reviewFilter === 'flagged' ? 'active' : ''}" data-rev-f="flagged">Flagged (${flaggedItems.length})</button>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;gap:14px;">
        ${visible.length === 0 ? `<div class="card"><div class="empty-state"><strong>No questions in this filter!</strong></div></div>` : visible.map(({ ans, q, num }) => {
          const sub = state.getSubject(ans.subjectId);
          return `
            <div class="card card-padded" style="border-left:4px solid ${ans.correct ? 'var(--success-600)' : 'var(--danger-600)'};">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
                <div style="display:flex;align-items:center;gap:8px;">
                  <span class="badge ${ans.correct ? 'badge-success' : 'badge-danger'}">Q${num} • ${ans.correct ? 'Correct' : 'Incorrect'}</span>
                  ${sub ? `<span class="badge badge-neutral">${escapeHtml(sub.name)}</span>` : ''}
                  ${ans.flagged ? '<span class="badge badge-warning">Flagged</span>' : ''}
                </div>
              </div>
              ${q.vignette ? `<div class="quiz-vignette">${escapeHtml(q.vignette)}</div>` : ''}
              ${q.imageUrl ? `<div style="margin-bottom:10px;"><img src="${q.imageUrl}" style="max-height:200px;border-radius:6px;"/></div>` : ''}
              <div style="font-weight:600;margin-bottom:10px;">${escapeHtml(q.stem)}</div>
              <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:12px;">
                ${q.options.map((opt, idx) => {
                  const chosen = (ans.selected || []).includes(idx);
                  const corr = (q.correctIndices || []).includes(idx);
                  const cls = corr ? 'correct' : (chosen && !corr ? 'incorrect' : '');
                  return `
                    <div class="quiz-option disabled ${cls}" style="padding:9px 12px;cursor:default;">
                      <span class="quiz-option-letter">${letters[idx]}</span>
                      <span style="flex:1;font-size:13.5px;">${escapeHtml(opt)}</span>
                      ${chosen ? '<span class="badge badge-neutral">Your Answer</span>' : ''}
                      ${corr ? '<span class="badge badge-success">Correct</span>' : ''}
                    </div>
                  `;
                }).join('')}
              </div>
              <div class="quiz-explanation">
                <strong>Explanation:</strong> ${escapeHtml(q.explanation || 'No explanation provided.')}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    container.querySelector('#qz-review-back').addEventListener('click', () => {
      ui.tab = 'setup';
      render(container);
    });
    container.querySelectorAll('[data-rev-f]').forEach((b) => {
      b.addEventListener('click', () => { ui.reviewFilter = b.getAttribute('data-rev-f'); renderReviewView(container); });
    });
    const retakeBtn = container.querySelector('#qz-retake-missed');
    if (retakeBtn) {
      retakeBtn.addEventListener('click', () => {
        const missedQs = incorrectItems
          .map((x) => state.data.questions.find((q) => q.id === x.ans.questionId))
          .filter(Boolean);
        if (!missedQs.length) return;
        startQuizRun({
          title: `Retake Missed – ${ses.title}`,
          questions: missedQs,
          mode: 'instant',
          timed: false,
          timeLimitSeconds: 0,
        }, container);
      });
    }
  }

  // TAB 2: QUESTION BANK CRUD
  function renderBankTab(body, rootContainer) {
    const { escapeHtml } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;

    const chapters = getUniqueChapters(state.data.questions, ui.bankSubject === 'all' ? null : [ui.bankSubject]);
    if (ui.bankChapter !== 'all' && !chapters.some((c) => c.chapter === ui.bankChapter)) {
      ui.bankChapter = 'all';
    }

    body.innerHTML = `
      <div class="toolbar">
        <div class="toolbar-group" style="flex-wrap:wrap;">
          <select class="form-select" id="qb-sub" style="width:auto;height:36px;">
            <option value="all">All Subjects</option>
            ${state.data.subjects.map((s) => `<option value="${s.id}" ${ui.bankSubject === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
          </select>
          ${chapters.length ? `
            <select class="form-select" id="qb-chapter" style="width:auto;max-width:290px;height:36px;">
              <option value="all">All Lecture Chapters (${chapters.length})</option>
              ${chapters.map((c) => `<option value="${escapeHtml(c.chapter)}" ${ui.bankChapter === c.chapter ? 'selected' : ''}>${escapeHtml(c.chapter)} (${c.count})</option>`).join('')}
            </select>
          ` : ''}
          <select class="form-select" id="qb-type" style="width:auto;height:36px;">
            <option value="all">All Types</option>
            ${Object.entries(QUESTION_TYPES).map(([k, v]) => `<option value="${k}" ${ui.bankType === k ? 'selected' : ''}>${escapeHtml(v)}</option>`).join('')}
          </select>
          <input type="search" class="form-input" id="qb-search" placeholder="Search questions or explanations..." value="${escapeHtml(ui.bankSearch)}" style="width:230px;height:36px;"/>
        </div>
        <span id="qb-count-label" style="font-size:12.5px;color:var(--text-muted);"></span>
      </div>
      <div id="qb-list-wrap"></div>
    `;

    const renderBankList = () => {
      const qSearch = ui.bankSearch.trim().toLowerCase();
      const list = state.data.questions.filter((q) => {
        if (ui.bankSubject !== 'all' && q.subjectId !== ui.bankSubject) return false;
        if (ui.bankChapter !== 'all' && q.chapter !== ui.bankChapter) return false;
        if (ui.bankType !== 'all' && q.type !== ui.bankType) return false;
        if (qSearch && !(
          q.stem.toLowerCase().includes(qSearch) ||
          (q.vignette || '').toLowerCase().includes(qSearch) ||
          (q.explanation || '').toLowerCase().includes(qSearch) ||
          (q.chapter || '').toLowerCase().includes(qSearch)
        )) return false;
        return true;
      });

      const countLbl = body.querySelector('#qb-count-label');
      if (countLbl) countLbl.textContent = `Showing ${list.length} of ${state.data.questions.length} questions`;

      const listWrap = body.querySelector('#qb-list-wrap');
      if (!listWrap) return;

      if (list.length === 0) {
        listWrap.innerHTML = `<div class="card"><div class="empty-state"><strong>No questions match your filters.</strong></div></div>`;
        return;
      }

      listWrap.innerHTML = `
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${list.map((q) => {
            const sub = state.getSubject(q.subjectId);
            const top = state.getTopic(q.topicId);
            return `
              <div class="card card-padded">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
                  <div style="flex:1;">
                    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:7px;">
                      <span class="badge badge-teal">${escapeHtml(QUESTION_TYPES[q.type] || q.type)}</span>
                      ${sub ? `<span class="badge badge-neutral"><span class="subject-dot" style="background:${sub.color}"></span>${escapeHtml(sub.name)}</span>` : ''}
                      ${q.chapter ? `<span class="badge badge-navy">${escapeHtml(q.chapter)}</span>` : (top ? `<span class="badge badge-neutral">${escapeHtml(top.title)}</span>` : '')}
                      ${q.tag ? `<span class="badge ${/trap|penal/i.test(q.tag) ? 'badge-warning' : 'badge-neutral'}">${escapeHtml(q.tag)}</span>` : ''}
                      ${q.imageUrl ? `<span class="badge badge-navy">${icon('image', 12)} Image</span>` : ''}
                      ${q.aiGenerated ? '<span class="badge badge-warning">Drafted – Unverified</span>' : ''}
                    </div>
                    <div style="font-weight:600;font-size:14px;color:var(--text-primary);">${escapeHtml(q.stem)}</div>
                    <div style="font-size:12.5px;color:var(--text-secondary);margin-top:5px;">
                      Correct: <strong>${(q.correctIndices || []).map((i) => q.options[i]).filter(Boolean).map(escapeHtml).join(' • ')}</strong>
                    </div>
                  </div>
                  <div style="display:flex;gap:4px;">
                    <button class="btn-icon ghost" data-qb-edit="${q.id}" title="Edit Question">${icon('edit', 14)}</button>
                    <button class="btn-icon ghost" style="color:var(--danger-600);" data-qb-del="${q.id}" title="Delete Question">${icon('trash', 14)}</button>
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;

      listWrap.querySelectorAll('[data-qb-edit]').forEach((b) => {
        b.addEventListener('click', () => {
          const q = state.data.questions.find((x) => x.id === b.getAttribute('data-qb-edit'));
          openQuestionModal(q, () => render(rootContainer));
        });
      });
      listWrap.querySelectorAll('[data-qb-del]').forEach((b) => {
        b.addEventListener('click', () => {
          const q = state.data.questions.find((x) => x.id === b.getAttribute('data-qb-del'));
          if (!q) return;
          MedTrack.App.confirm('Delete question?', 'This question will be removed from your Question Bank.', async () => {
            await state.deleteItem('questions', q.id);
            MedTrack.Utils.toast('Question deleted', 'info');
            render(rootContainer);
          });
        });
      });
    };

    renderBankList();

    body.querySelector('#qb-sub').addEventListener('change', (e) => { ui.bankSubject = e.target.value; ui.bankChapter = 'all'; renderBankTab(body, rootContainer); });
    const qbChap = body.querySelector('#qb-chapter');
    if (qbChap) qbChap.addEventListener('change', (e) => { ui.bankChapter = e.target.value; renderBankList(); });
    body.querySelector('#qb-type').addEventListener('change', (e) => { ui.bankType = e.target.value; renderBankList(); });
    body.querySelector('#qb-search').addEventListener('input', (e) => { ui.bankSearch = e.target.value; renderBankList(); });
  }

  // TAB 3: QUIZ HISTORY
  function renderHistoryTab(body, rootContainer) {
    const { escapeHtml, formatDate, formatTimer } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const sessions = MedTrack.State.data.quizSessions;

    if (!sessions.length) {
      body.innerHTML = `<div class="card"><div class="empty-state"><strong>No quiz history yet</strong><p>Complete a practice quiz to see your score history and review incorrect answers.</p></div></div>`;
      return;
    }

    body.innerHTML = `
      <div class="card">
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Quiz Title</th>
                <th>Mode</th>
                <th>Score</th>
                <th>Duration</th>
                <th style="text-align:right;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${sessions.map((s) => {
                const badgeCls = s.scorePct >= 80 ? 'badge-success' : s.scorePct >= 60 ? 'badge-warning' : 'badge-danger';
                return `
                  <tr>
                    <td>${formatDate(s.date)}</td>
                    <td><strong>${escapeHtml(s.title)}</strong></td>
                    <td><span class="badge badge-neutral">${s.mode === 'instant' ? 'Instant' : 'Exam'}${s.timed ? ' • Timed' : ''}</span></td>
                    <td><span class="badge ${badgeCls}">${s.scorePct}% (${s.correctCount}/${s.totalQuestions})</span></td>
                    <td class="tabular-nums">${formatTimer(s.durationSeconds || 0)}</td>
                    <td style="text-align:right;">
                      <button class="btn btn-secondary btn-xs" data-hist-view="${s.id}">Review Answers</button>
                      <button class="btn-icon ghost" style="width:26px;height:26px;color:var(--danger-600);" data-hist-del="${s.id}" title="Delete Record">${icon('trash', 13)}</button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    body.querySelectorAll('[data-hist-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ui.reviewSession = sessions.find((s) => s.id === btn.getAttribute('data-hist-view'));
        ui.reviewFilter = 'all';
        ui.tab = 'review';
        render(rootContainer);
      });
    });

    body.querySelectorAll('[data-hist-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-hist-del');
        MedTrack.App.confirm('Delete quiz record?', 'This will remove the attempt from quiz history and analytics.', async () => {
          await MedTrack.State.deleteItem('quizSessions', id);
          MedTrack.Utils.toast('Quiz history entry deleted', 'info');
          render(rootContainer);
        });
      });
    });
  }

  // TAB 4: NOTE-TO-QUIZ GENERATOR (Local Offline Drafts + Optional BYOK AI)
  function renderGeneratorTab(body, rootContainer) {
    const { escapeHtml } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;
    const notes = state.data.notes;
    const hasAiKey = !!(state.data.settings.aiProvider && state.data.settings.aiProvider !== 'none' && state.data.settings.aiApiKey);
    if (!ui.selectedNoteId && notes.length) ui.selectedNoteId = notes[0].id;

    body.innerHTML = `
      <div class="notice-banner" style="margin-bottom:16px;">
        ${icon('alert', 18)}
        <div>
          <strong>Clinical Verification Notice:</strong> Questions drafted from your notes (whether via local note extraction or optional external AI API) are <strong>unverified study drafts</strong>. They never fabricate medical references and must be reviewed against trusted clinical guidelines before exam preparation.
        </div>
      </div>

      <div class="card card-padded" style="margin-bottom:18px;">
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Select Source Medical Note</label>
            <select class="form-select" id="gen-note-sel">
              ${notes.length === 0 ? '<option value="">No saved notes available</option>' : notes.map((n) => {
                const sub = state.getSubject(n.subjectId);
                return `<option value="${n.id}" ${ui.selectedNoteId === n.id ? 'selected' : ''}>${sub ? `[${escapeHtml(sub.code)}] ` : ''}${escapeHtml(n.title)}</option>`;
              }).join('')}
            </select>
          </div>
          <div class="form-group" style="justify-content:flex-end;">
            <label class="form-label">Generation Method</label>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-primary" id="gen-local-btn" ${!notes.length ? 'disabled' : ''}>${icon('sparkles', 15)} Draft from Note (Offline)</button>
              <button class="btn btn-navy" id="gen-ai-btn" ${!notes.length ? 'disabled' : ''}>
                ${icon('sparkles', 15)} ${hasAiKey ? 'Generate via AI API' : 'Configure AI API in Settings'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div id="gen-drafts-area">
        ${ui.generatedDrafts.length === 0 ? `
          <div class="card"><div class="empty-state">
            <div class="empty-state-icon">${icon('sparkles', 22)}</div>
            <strong>Ready to draft practice questions from your notes</strong>
            <p style="font-size:13px;max-width:480px;">Select one of your medical notes above and click "Draft from Note" to extract recall questions directly from your note's bullet points and definitions.</p>
          </div></div>
        ` : `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <h3 style="font-size:15px;">Generated Unverified Drafts (${ui.generatedDrafts.length})</h3>
            <button class="btn btn-primary btn-sm" id="gen-save-all">Save All to Question Bank</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:12px;">
            ${ui.generatedDrafts.map((d, idx) => `
              <div class="card card-padded" style="border-left:4px solid var(--warning-600);">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <span class="badge badge-warning">Unverified Draft — Review Before Studying</span>
                    <span class="badge badge-teal">${escapeHtml(QUESTION_TYPES[d.type] || d.type)}</span>
                  </div>
                  <div style="display:flex;gap:6px;">
                    <button class="btn btn-secondary btn-xs" data-draft-save="${idx}">Save to Bank</button>
                    <button class="btn-icon ghost" style="width:26px;height:26px;" data-draft-drop="${idx}">${icon('x', 13)}</button>
                  </div>
                </div>
                <div style="font-weight:600;margin-bottom:8px;">${escapeHtml(d.stem)}</div>
                <ul style="margin:0 0 8px;padding-left:20px;font-size:13px;color:var(--text-secondary);">
                  ${d.options.map((o, oi) => `<li style="${d.correctIndices.includes(oi) ? 'font-weight:700;color:var(--success-700);' : ''}">${escapeHtml(o)} ${d.correctIndices.includes(oi) ? '(Draft Answer)' : ''}</li>`).join('')}
                </ul>
                <div style="font-size:12.5px;color:var(--text-secondary);background:var(--bg-surface-2);padding:8px 10px;border-radius:6px;">${escapeHtml(d.explanation)}</div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;

    const sel = body.querySelector('#gen-note-sel');
    if (sel) sel.addEventListener('change', (e) => { ui.selectedNoteId = e.target.value; });

    body.querySelector('#gen-local-btn').addEventListener('click', () => {
      const note = state.data.notes.find((n) => n.id === ui.selectedNoteId);
      if (!note) return;
      ui.generatedDrafts = extractDraftQuestionsFromNote(note);
      if (!ui.generatedDrafts.length) {
        MedTrack.Utils.toast('Add structured bullet points ("- Term: definition") to your note to extract drafts.', 'warning');
      } else {
        MedTrack.Utils.toast(`Drafted ${ui.generatedDrafts.length} unverified questions from "${note.title}"`, 'success');
      }
      renderGeneratorTab(body, rootContainer);
    });

    body.querySelector('#gen-ai-btn').addEventListener('click', async () => {
      if (!hasAiKey) {
        MedTrack.App.navigate('settings');
        MedTrack.Utils.toast('Add an optional Gemini or OpenAI API key in Settings to enable AI drafting.', 'info');
        return;
      }
      const note = state.data.notes.find((n) => n.id === ui.selectedNoteId);
      if (!note) return;
      const btn = body.querySelector('#gen-ai-btn');
      btn.disabled = true;
      btn.textContent = 'Drafting via AI...';
      try {
        ui.generatedDrafts = await generateDraftQuestionsViaAI(note, state.data.settings);
        MedTrack.Utils.toast(`AI drafted ${ui.generatedDrafts.length} unverified questions — please verify before saving.`, 'success');
      } catch (err) {
        MedTrack.Utils.toast(`AI generation failed: ${err.message}`, 'error', 4500);
      }
      renderGeneratorTab(body, rootContainer);
    });

    const saveAllBtn = body.querySelector('#gen-save-all');
    if (saveAllBtn) {
      saveAllBtn.addEventListener('click', async () => {
        await state.bulkSave('questions', ui.generatedDrafts);
        const n = ui.generatedDrafts.length;
        ui.generatedDrafts = [];
        MedTrack.Utils.toast(`Saved ${n} drafted questions to Question Bank`, 'success');
        ui.tab = 'bank';
        render(rootContainer);
      });
    }

    body.querySelectorAll('[data-draft-save]').forEach((b) => {
      b.addEventListener('click', async () => {
        const idx = Number(b.getAttribute('data-draft-save'));
        const draft = ui.generatedDrafts[idx];
        if (!draft) return;
        await state.saveItem('questions', draft);
        ui.generatedDrafts.splice(idx, 1);
        MedTrack.Utils.toast('Saved draft to Question Bank', 'success');
        renderGeneratorTab(body, rootContainer);
      });
    });

    body.querySelectorAll('[data-draft-drop]').forEach((b) => {
      b.addEventListener('click', () => {
        ui.generatedDrafts.splice(Number(b.getAttribute('data-draft-drop')), 1);
        renderGeneratorTab(body, rootContainer);
      });
    });
  }

  // Honest Local Note-to-Quiz Extractor (strictly uses note text, never fabricates facts/references)
  function extractDraftQuestionsFromNote(note) {
    const { uid, shuffle } = MedTrack.Utils;
    const lines = String(note.content || '').split('\n').map((l) => l.trim()).filter(Boolean);
    const pairs = [];
    for (const line of lines) {
      if (/^#+\s/.test(line)) continue; // skip Markdown headings
      const clean = line.replace(/^[-*>\d.\s]+/, '').replace(/\*\*/g, '').replace(/\*/g, '').trim();
      const m = clean.match(/^([^:(]{3,60}):\s+(.{12,})$/);
      if (m) {
        pairs.push({ term: m[1].trim(), def: m[2].trim() });
      }
    }

    const drafts = [];
    if (pairs.length >= 2) {
      for (let i = 0; i < Math.min(4, pairs.length); i++) {
        const target = pairs[i];
        const distractors = pairs.filter((_, j) => j !== i).map((p) => p.term);
        const pool = shuffle([target.term, ...distractors.slice(0, 3)]);
        while (pool.length < 4) pool.push('None of the listed options in this note');
        const correctIdx = pool.indexOf(target.term);
        drafts.push({
          id: uid('q'),
          type: 'sba',
          subjectId: note.subjectId || '',
          topicId: note.topicId || '',
          difficulty: 'Medium',
          vignette: '',
          stem: `According to your note "${note.title}", which concept corresponds to: "${target.def}"?`,
          options: pool,
          correctIndices: [correctIdx],
          explanation: `[Auto-drafted from your note "${note.title}" — NOT externally verified.] Source line: "${target.term}: ${target.def}"`,
          aiGenerated: true,
        });
      }
    } else if (lines.length > 0) {
      const factLine = lines.find((l) => !l.startsWith('#') && l.length > 20) || lines[0];
      const cleanFact = factLine.replace(/^[-*>\d.\s#]+/, '').replace(/\*\*/g, '').trim();
      drafts.push({
        id: uid('q'),
        type: 'true_false',
        subjectId: note.subjectId || '',
        topicId: note.topicId || '',
        difficulty: 'Easy',
        vignette: '',
        stem: `True or False (per your note "${note.title}"): ${cleanFact}`,
        options: ['True', 'False'],
        correctIndices: [0],
        explanation: `[Auto-drafted from your note "${note.title}" — NOT clinically verified.] Verify against primary textbooks/guidelines.`,
        aiGenerated: true,
      });
    }
    return drafts;
  }

  async function generateDraftQuestionsViaAI(note, settings) {
    const prompt = `You are drafting medical study quiz questions STRICTLY from the student's own note below.
Rules:
1. Return ONLY a JSON array of 3 objects with fields: type ("sba" or "true_false"), stem, options (array of strings), correctIndices (array of 0-based numbers), explanation.
2. Base questions ONLY on the provided note.
3. NEVER fabricate medical citations, guidelines, DOIs, or references.
4. Prefix every explanation with "[AI-generated draft from your notes — not clinically verified.] ".

Note Title: ${note.title}
Note Content:
${note.content}`;

    let rawText = '';
    if (settings.aiProvider === 'gemini') {
      const model = settings.aiModel || 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(settings.aiApiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error((data.error && data.error.message) || 'Gemini API error');
      rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } else if (settings.aiProvider === 'openai') {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${settings.aiApiKey}` },
        body: JSON.stringify({
          model: settings.aiModel || 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.3,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error((data.error && data.error.message) || 'OpenAI API error');
      rawText = data.choices?.[0]?.message?.content || '';
    }

    const jsonMatch = rawText.match(/\[[\s\S]*\]/);
    if (!jsonMatch) throw new Error('Could not parse JSON array from AI response.');
    const parsed = JSON.parse(jsonMatch[0]);
    return parsed.map((q) => ({
      id: MedTrack.Utils.uid('q'),
      type: QUESTION_TYPES[q.type] ? q.type : 'sba',
      subjectId: note.subjectId || '',
      topicId: note.topicId || '',
      difficulty: 'Medium',
      vignette: '',
      stem: String(q.stem || '').trim(),
      options: Array.isArray(q.options) ? q.options.map(String) : ['True', 'False'],
      correctIndices: Array.isArray(q.correctIndices) ? q.correctIndices.map(Number) : [0],
      explanation: String(q.explanation || '[AI-generated draft — not clinically verified.]'),
      aiGenerated: true,
    })).filter((q) => q.stem);
  }

  // QUESTION EDITOR MODAL (ALL 5 TYPES + IMAGE UPLOAD)
  function openQuestionModal(existing, onDone) {
    const { escapeHtml, uid, readFileAsDataURL } = MedTrack.Utils;
    const state = MedTrack.State;
    const subjects = state.data.subjects;
    if (!subjects.length) {
      MedTrack.Utils.toast('Create a Medical Subject in Study Planner first.', 'warning');
      return;
    }

    const q = existing || {
      type: 'sba',
      subjectId: subjects[0].id,
      topicId: '',
      difficulty: 'Medium',
      vignette: '',
      stem: '',
      imageUrl: '',
      imageCaption: '',
      options: ['', '', '', ''],
      correctIndices: [0],
      explanation: '',
    };

    const buildTopics = (subId, sel) => {
      const tops = state.data.topics.filter((t) => t.subjectId === subId);
      return '<option value="">— General —</option>' + tops.map((t) => `<option value="${t.id}" ${t.id === sel ? 'selected' : ''}>${escapeHtml(t.title)}</option>`).join('');
    };

    const opts = q.type === 'true_false' ? ['True', 'False'] : (q.options && q.options.length >= 4 ? q.options : ['', '', '', '']);
    let uploadedImageDataUrl = q.imageUrl || '';

    const html = `
      <form id="q-editor-form" class="form-grid">
        <div class="form-group">
          <label class="form-label">Question Type <span class="req">*</span></label>
          <select class="form-select" name="type" id="qe-type">
            ${Object.entries(QUESTION_TYPES).map(([k, v]) => `<option value="${k}" ${q.type === k ? 'selected' : ''}>${escapeHtml(v)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Difficulty</label>
          <select class="form-select" name="difficulty">
            <option value="Easy" ${q.difficulty === 'Easy' ? 'selected' : ''}>Easy</option>
            <option value="Medium" ${!q.difficulty || q.difficulty === 'Medium' ? 'selected' : ''}>Medium</option>
            <option value="Hard" ${q.difficulty === 'Hard' ? 'selected' : ''}>Hard</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Subject</label>
          <select class="form-select" name="subjectId" id="qe-sub">
            ${subjects.map((s) => `<option value="${s.id}" ${s.id === q.subjectId ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Topic</label>
          <select class="form-select" name="topicId" id="qe-top">${buildTopics(q.subjectId, q.topicId)}</select>
        </div>

        <div class="form-group full" id="qe-vignette-wrap">
          <label class="form-label">Clinical Vignette / Patient Case (Optional for SBA, Recommended for Clinical Cases)</label>
          <textarea class="form-textarea" name="vignette" placeholder="Age, sex, chief complaint, vitals, physical exam, labs...">${escapeHtml(q.vignette || '')}</textarea>
        </div>

        <div class="form-group full" id="qe-image-wrap" style="display:${q.type === 'image' ? 'flex' : 'none'};">
          <label class="form-label">Upload Clinical Image (ECG, CXR, Fundoscopy, Dermatology, etc.)</label>
          <input type="file" class="form-input" id="qe-img-file" accept="image/*"/>
          <input class="form-input" name="imageCaption" value="${escapeHtml(q.imageCaption || '')}" placeholder="Image caption or clinical context..." style="margin-top:6px;"/>
          <div id="qe-img-preview" style="margin-top:6px;">
            ${uploadedImageDataUrl ? `<img src="${uploadedImageDataUrl}" style="max-height:150px;border-radius:6px;border:1px solid var(--border-subtle);"/>` : ''}
          </div>
        </div>

        <div class="form-group full">
          <label class="form-label">Question Stem <span class="req">*</span></label>
          <textarea class="form-textarea" name="stem" style="min-height:70px;" placeholder="What is the single best next step in management?">${escapeHtml(q.stem || '')}</textarea>
          <div class="form-error" data-err="stem"></div>
        </div>

        <div class="form-group full">
          <label class="form-label">Answer Options & Correct Choice(s) <span class="req">*</span></label>
          <div id="qe-options-wrap" style="display:flex;flex-direction:column;gap:8px;"></div>
          <div class="form-error" data-err="options"></div>
        </div>

        <div class="form-group full">
          <label class="form-label">Detailed Explanation <span class="req">*</span></label>
          <textarea class="form-textarea" name="explanation" placeholder="Explain why the correct answer is right and key distractors are wrong...">${escapeHtml(q.explanation || '')}</textarea>
          <div class="form-error" data-err="explanation"></div>
        </div>
      </form>
    `;

    const dlg = MedTrack.App.openModal({
      title: existing ? 'Edit Medical Question' : 'Create Medical Question',
      size: 'lg',
      body: html,
      confirmText: existing ? 'Save Question' : 'Add to Question Bank',
      onConfirm: async (modalEl) => {
        const fd = new FormData(modalEl.querySelector('#q-editor-form'));
        const type = String(fd.get('type'));
        const stem = String(fd.get('stem') || '').trim();
        const explanation = String(fd.get('explanation') || '').trim();

        modalEl.querySelector('[data-err="stem"]').textContent = '';
        modalEl.querySelector('[data-err="options"]').textContent = '';
        modalEl.querySelector('[data-err="explanation"]').textContent = '';

        const optInputs = Array.from(modalEl.querySelectorAll('.qe-opt-text')).map((el) => el.value.trim());
        const checkedIdx = Array.from(modalEl.querySelectorAll('.qe-opt-correct'))
          .map((el, idx) => (el.checked ? idx : -1))
          .filter((idx) => idx >= 0);

        let ok = true;
        if (!stem) { modalEl.querySelector('[data-err="stem"]').textContent = 'Question stem is required.'; ok = false; }
        if (optInputs.some((o) => !o)) { modalEl.querySelector('[data-err="options"]').textContent = 'Please fill in all answer options.'; ok = false; }
        if (!checkedIdx.length) { modalEl.querySelector('[data-err="options"]').textContent = 'Mark at least one correct option.'; ok = false; }
        if (!explanation) { modalEl.querySelector('[data-err="explanation"]').textContent = 'Please include a clinical explanation.'; ok = false; }
        if (!ok) return false;

        const saved = {
          id: existing ? existing.id : uid('q'),
          type,
          subjectId: String(fd.get('subjectId')),
          topicId: String(fd.get('topicId') || ''),
          chapter: existing && existing.chapter ? existing.chapter : '',
          tag: existing && existing.tag ? existing.tag : '',
          difficulty: String(fd.get('difficulty') || 'Medium'),
          vignette: String(fd.get('vignette') || '').trim(),
          imageUrl: type === 'image' ? uploadedImageDataUrl : '',
          imageCaption: type === 'image' ? String(fd.get('imageCaption') || '').trim() : '',
          stem,
          options: optInputs,
          correctIndices: checkedIdx,
          explanation,
          aiGenerated: false,
        };
        await state.saveItem('questions', saved);
        MedTrack.Utils.toast(existing ? 'Question updated' : 'Question added to Question Bank', 'success');
        if (onDone) onDone();
        return true;
      },
    });

    const typeSel = dlg.querySelector('#qe-type');
    const subSel = dlg.querySelector('#qe-sub');
    const topSel = dlg.querySelector('#qe-top');
    const imgWrap = dlg.querySelector('#qe-image-wrap');
    const optsWrap = dlg.querySelector('#qe-options-wrap');

    const renderOptsEditor = (type, currentVals, currentCorrect) => {
      const isTF = type === 'true_false';
      const isMulti = type === 'mcq';
      const vals = isTF ? ['True', 'False'] : (currentVals.length >= 4 ? currentVals : ['', '', '', '']);
      const inputType = isMulti ? 'checkbox' : 'radio';
      optsWrap.innerHTML = vals.map((val, idx) => `
        <div style="display:flex;align-items:center;gap:8px;">
          <input type="${inputType}" name="qe_correct" class="qe-opt-correct" ${currentCorrect.includes(idx) ? 'checked' : ''} style="width:17px;height:17px;accent-color:var(--success-600);cursor:pointer;" title="Mark correct"/>
          <input class="form-input qe-opt-text" value="${escapeHtml(val)}" ${isTF ? 'readonly' : ''} placeholder="Option ${String.fromCharCode(65 + idx)}"/>
        </div>
      `).join('');
    };

    renderOptsEditor(q.type, opts, q.correctIndices || [0]);

    typeSel.addEventListener('change', () => {
      const t = typeSel.value;
      imgWrap.style.display = t === 'image' ? 'flex' : 'none';
      renderOptsEditor(t, t === 'true_false' ? ['True', 'False'] : ['', '', '', ''], [0]);
    });

    subSel.addEventListener('change', () => { topSel.innerHTML = buildTopics(subSel.value, ''); });

    dlg.querySelector('#qe-img-file').addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      if (file.size > 4 * 1024 * 1024) {
        MedTrack.Utils.toast('Please choose an image smaller than 4 MB.', 'warning');
        return;
      }
      uploadedImageDataUrl = await readFileAsDataURL(file);
      dlg.querySelector('#qe-img-preview').innerHTML = `<img src="${uploadedImageDataUrl}" style="max-height:160px;border-radius:6px;border:1px solid var(--border-subtle);"/>`;
    });
  }

  function openGeneratorForNote(noteId) {
    ui.selectedNoteId = noteId;
    ui.tab = 'generator';
    MedTrack.App.navigate('quizzes');
  }

  MedTrack.Views = MedTrack.Views || {};
  MedTrack.Views.Quizzes = { render, cleanup: stopQuizTimer, openGeneratorForNote };
})(window);
