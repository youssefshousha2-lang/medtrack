/* ==========================================================================
   MEDTRACK – Medical Notes & Resources Workspace
   Markdown Editor/Preview, Subject/Topic Linking, Persistent PDF & Image
   Attachments, Full-Text Search, Favorites & Important Pinning
   ========================================================================== */
(function (global) {
  'use strict';

  const MedTrack = (global.MedTrack = global.MedTrack || {});

  const ui = {
    selectedNoteId: null,
    subjectFilter: 'all',
    flagFilter: 'all', // 'all' | 'favorite' | 'important'
    search: '',
    editorMode: 'preview', // 'preview' | 'edit'
  };

  function getFilteredNotes() {
    const state = MedTrack.State;
    const q = ui.search.trim().toLowerCase();
    return state.data.notes.filter((n) => {
      if (ui.subjectFilter !== 'all' && n.subjectId !== ui.subjectFilter) return false;
      if (ui.flagFilter === 'favorite' && !n.favorite) return false;
      if (ui.flagFilter === 'important' && !n.important) return false;
      if (q) {
        const atts = state.data.attachments.filter((a) => a.noteId === n.id).map((a) => a.name).join(' ');
        const hay = `${n.title} ${n.content} ${(n.tags || []).join(' ')} ${atts}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => {
      if (!!b.important !== !!a.important) return b.important ? 1 : -1;
      return String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''));
    });
  }

  function render(container) {
    const { escapeHtml, formatDate, renderMarkdown, formatBytes } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;

    const filtered = getFilteredNotes();
    if (!ui.selectedNoteId || !state.data.notes.some((n) => n.id === ui.selectedNoteId)) {
      ui.selectedNoteId = filtered[0] ? filtered[0].id : (state.data.notes[0] ? state.data.notes[0].id : null);
    }
    const activeNote = state.data.notes.find((n) => n.id === ui.selectedNoteId) || null;
    const activeAttachments = activeNote ? state.data.attachments.filter((a) => a.noteId === activeNote.id) : [];

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Medical Notes & Study Resources</h1>
          <p class="page-subtitle">Organize structured clinical notes, attach PDFs and diagnostic images, and search instantly.</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-primary" id="nt-new-btn">${icon('plus', 15)} New Medical Note</button>
        </div>
      </div>

      <div class="toolbar">
        <div class="tabs">
          <button class="tab-btn ${ui.flagFilter === 'all' ? 'active' : ''}" data-nt-flag="all">All Notes (${state.data.notes.length})</button>
          <button class="tab-btn ${ui.flagFilter === 'favorite' ? 'active' : ''}" data-nt-flag="favorite">${icon('star', 13)} Favorites (${state.data.notes.filter((n) => n.favorite).length})</button>
          <button class="tab-btn ${ui.flagFilter === 'important' ? 'active' : ''}" data-nt-flag="important">${icon('pin', 13)} Important (${state.data.notes.filter((n) => n.important).length})</button>
        </div>

        <div class="toolbar-group">
          <select class="form-select" id="nt-sub-filter" style="width:auto;min-width:155px;height:36px;">
            <option value="all">All Subjects</option>
            ${state.data.subjects.map((s) => `<option value="${s.id}" ${ui.subjectFilter === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
          </select>
          <input type="search" class="form-input" id="nt-search" placeholder="Search all notes & attachments..." value="${escapeHtml(ui.search)}" style="width:235px;height:36px;"/>
        </div>
      </div>

      <div class="notes-layout">
        <!-- Left Note List -->
        <div style="display:flex;flex-direction:column;gap:8px;max-height:74vh;overflow-y:auto;padding-right:4px;">
          ${filtered.length === 0 ? `
            <div class="card card-padded" style="text-align:center;color:var(--text-muted);font-size:13px;">No notes found. Create one to start building your medical library.</div>
          ` : filtered.map((n) => {
            const sub = state.getSubject(n.subjectId);
            const attCount = state.data.attachments.filter((a) => a.noteId === n.id).length;
            return `
              <button class="note-list-item ${activeNote && activeNote.id === n.id ? 'active' : ''}" data-nt-select="${n.id}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <span style="display:flex;align-items:center;gap:6px;font-size:11.5px;color:var(--text-secondary);">
                    ${sub ? `<span class="subject-dot" style="background:${sub.color}"></span>${escapeHtml(sub.code || sub.name)}` : 'General'}
                  </span>
                  <span style="display:flex;align-items:center;gap:5px;color:var(--warning-600);">
                    ${n.important ? icon('pin', 13) : ''}
                    ${n.favorite ? icon('star', 13) : ''}
                    ${attCount ? `<span style="color:var(--text-muted);font-size:11px;display:inline-flex;align-items:center;gap:2px;">${icon('paperclip', 12)}${attCount}</span>` : ''}
                  </span>
                </div>
                <div style="font-weight:600;font-size:13.5px;color:var(--text-primary);line-height:1.35;">${escapeHtml(n.title)}</div>
                <div style="font-size:11.5px;color:var(--text-muted);">Updated ${formatDate(n.updatedAt, { month: 'short', day: 'numeric' })}</div>
              </button>
            `;
          }).join('')}
        </div>

        <!-- Right Active Note Workspace -->
        <div class="card">
          ${!activeNote ? `
            <div class="empty-state">
              <div class="empty-state-icon">${icon('notes', 24)}</div>
              <strong>Select or create a medical note</strong>
              <button class="btn btn-primary btn-sm" id="nt-empty-new">${icon('plus', 14)} Create Note</button>
            </div>
          ` : (() => {
            const sub = state.getSubject(activeNote.subjectId);
            const top = state.getTopic(activeNote.topicId);
            const topicsForActive = state.data.topics.filter((t) => t.subjectId === activeNote.subjectId);
            return `
              <div class="card-header">
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <div class="tabs">
                    <button class="tab-btn ${ui.editorMode === 'preview' ? 'active' : ''}" data-nt-mode="preview">Read View</button>
                    <button class="tab-btn ${ui.editorMode === 'edit' ? 'active' : ''}" data-nt-mode="edit">Edit Note</button>
                  </div>
                  <button class="btn btn-secondary btn-sm" id="nt-toggle-imp" title="Mark Important" style="color:${activeNote.important ? 'var(--warning-700)' : 'inherit'};">
                    ${icon('pin', 14)} ${activeNote.important ? 'Important' : 'Mark Important'}
                  </button>
                  <button class="btn btn-secondary btn-sm" id="nt-toggle-fav" title="Favorite" style="color:${activeNote.favorite ? 'var(--warning-600)' : 'inherit'};">
                    ${icon('star', 14)} ${activeNote.favorite ? 'Favorited' : 'Favorite'}
                  </button>
                </div>
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                  <button class="btn btn-secondary btn-sm" id="nt-to-quiz">${icon('sparkles', 14)} Draft Quiz</button>
                  <button class="btn btn-danger-soft btn-sm" id="nt-del-btn">${icon('trash', 14)}</button>
                </div>
              </div>

              <div class="card-body">
                ${ui.editorMode === 'preview' ? `
                  <div style="margin-bottom:14px;">
                    <div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:8px;">
                      ${sub ? `<span class="badge badge-teal"><span class="subject-dot" style="background:${sub.color}"></span>${escapeHtml(sub.name)}</span>` : ''}
                      ${top ? `<span class="badge badge-navy">${escapeHtml(top.title)}</span>` : ''}
                      ${(activeNote.tags || []).map((tg) => `<span class="badge badge-neutral">#${escapeHtml(tg)}</span>`).join('')}
                    </div>
                    <h2 style="font-size:21px;">${escapeHtml(activeNote.title)}</h2>
                  </div>
                  <div class="markdown-preview" style="padding-bottom:18px;border-bottom:1px solid var(--border-subtle);">
                    ${renderMarkdown(activeNote.content)}
                  </div>
                ` : `
                  <form id="nt-edit-form" style="display:flex;flex-direction:column;gap:12px;padding-bottom:18px;border-bottom:1px solid var(--border-subtle);">
                    <div class="form-group">
                      <label class="form-label">Note Title <span class="req">*</span></label>
                      <input class="form-input" name="title" value="${escapeHtml(activeNote.title)}"/>
                    </div>
                    <div class="form-grid">
                      <div class="form-group">
                        <label class="form-label">Medical Subject</label>
                        <select class="form-select" name="subjectId" id="nt-ed-sub">
                          <option value="">— Unlinked —</option>
                          ${state.data.subjects.map((s) => `<option value="${s.id}" ${s.id === activeNote.subjectId ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
                        </select>
                      </div>
                      <div class="form-group">
                        <label class="form-label">Topic</label>
                        <select class="form-select" name="topicId" id="nt-ed-top">
                          <option value="">— General —</option>
                          ${topicsForActive.map((t) => `<option value="${t.id}" ${t.id === activeNote.topicId ? 'selected' : ''}>${escapeHtml(t.title)}</option>`).join('')}
                        </select>
                      </div>
                    </div>
                    <div class="form-group">
                      <label class="form-label">Tags (comma-separated)</label>
                      <input class="form-input" name="tags" value="${escapeHtml((activeNote.tags || []).join(', '))}" placeholder="Cardiology, OSCE, High-Yield"/>
                    </div>
                    <div class="form-group">
                      <div style="display:flex;justify-content:space-between;align-items:center;">
                        <label class="form-label">Note Content (Markdown supported)</label>
                        <div style="display:flex;gap:4px;">
                          <button type="button" class="btn btn-xs btn-secondary" data-md-ins="## Heading\n">H2</button>
                          <button type="button" class="btn btn-xs btn-secondary" data-md-ins="**bold**">Bold</button>
                          <button type="button" class="btn btn-xs btn-secondary" data-md-ins="- ">Bullet</button>
                          <button type="button" class="btn btn-xs btn-secondary" data-md-ins="> **Clinical Pearl:** ">Pearl</button>
                        </div>
                      </div>
                      <textarea class="form-textarea" id="nt-ed-content" name="content" style="min-height:260px;font-family:var(--font-mono);font-size:13px;">${escapeHtml(activeNote.content)}</textarea>
                    </div>
                    <div style="display:flex;justify-content:flex-end;gap:8px;">
                      <button type="submit" class="btn btn-primary">${icon('check', 15)} Save Note</button>
                    </div>
                  </form>
                `}

                <!-- Persistent PDF & Image Attachments -->
                <div style="margin-top:16px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
                    <h3 style="font-size:14px;display:flex;align-items:center;gap:6px;">${icon('paperclip', 15)} Attached PDFs & Images (${activeAttachments.length})</h3>
                    <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                      ${icon('upload', 14)} Attach PDF / Image
                      <input type="file" id="nt-upload-att" accept="image/*,application/pdf,.pdf" style="display:none;" multiple/>
                    </label>
                  </div>

                  ${activeAttachments.length === 0 ? `
                    <div style="font-size:12.5px;color:var(--text-muted);padding:12px;border:1px dashed var(--border-default);border-radius:var(--radius-sm);text-align:center;">
                      No attachments yet. Upload lecture PDFs, guidelines, ECG strips, or clinical diagrams (stored persistently in IndexedDB).
                    </div>
                  ` : `
                    <div class="grid-2">
                      ${activeAttachments.map((att) => {
                        const isImg = (att.mimeType || '').startsWith('image/');
                        return `
                          <div style="border:1px solid var(--border-subtle);border-radius:var(--radius-sm);padding:10px;background:var(--bg-surface-2);display:flex;flex-direction:column;gap:8px;">
                            ${isImg ? `<img src="${att.dataUrl}" alt="${escapeHtml(att.name)}" style="width:100%;max-height:160px;object-fit:contain;border-radius:4px;background:var(--bg-surface);cursor:zoom-in;" data-att-preview="${att.id}"/>` : `
                              <div style="display:flex;align-items:center;gap:10px;padding:12px;background:var(--bg-surface);border-radius:4px;">
                                <span style="color:var(--danger-600);">${icon('file', 24)}</span>
                                <div style="min-width:0;flex:1;">
                                  <div style="font-weight:600;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(att.name)}</div>
                                  <div style="font-size:11.5px;color:var(--text-muted);">PDF Document • ${formatBytes(att.size)}</div>
                                </div>
                              </div>
                            `}
                            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                              <span style="font-size:11.5px;color:var(--text-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(att.name)}</span>
                              <div style="display:flex;gap:4px;flex-shrink:0;">
                                <button class="btn btn-xs btn-secondary" data-att-preview="${att.id}">View</button>
                                <button class="btn btn-xs btn-secondary" data-att-dl="${att.id}">Save</button>
                                <button class="btn-icon ghost" style="width:24px;height:24px;color:var(--danger-600);" data-att-del="${att.id}">${icon('trash', 12)}</button>
                              </div>
                            </div>
                          </div>
                        `;
                      }).join('')}
                    </div>
                  `}
                </div>
              </div>
            `;
          })()}
        </div>
      </div>
    `;

    // Bind global controls
    const createNoteFn = async () => {
      const firstSub = ui.subjectFilter !== 'all' ? ui.subjectFilter : (state.data.subjects[0] ? state.data.subjects[0].id : '');
      const newNote = {
        id: MedTrack.Utils.uid('note'),
        subjectId: firstSub,
        topicId: '',
        title: 'Untitled Medical Note',
        content: '# Clinical Topic\n\n## Key Points\n- **Pathophysiology:** \n- **Presentation:** \n- **Management:** \n\n> **Clinical Pearl:** ',
        tags: [],
        favorite: false,
        important: false,
        updatedAt: MedTrack.Utils.toISODate(),
      };
      await state.saveItem('notes', newNote);
      ui.selectedNoteId = newNote.id;
      ui.editorMode = 'edit';
      MedTrack.Utils.toast('Created new medical note', 'success');
      render(container);
    };

    container.querySelector('#nt-new-btn').addEventListener('click', createNoteFn);
    const emptyNew = container.querySelector('#nt-empty-new');
    if (emptyNew) emptyNew.addEventListener('click', createNoteFn);

    container.querySelectorAll('[data-nt-flag]').forEach((b) => {
      b.addEventListener('click', () => { ui.flagFilter = b.getAttribute('data-nt-flag'); render(container); });
    });
    container.querySelector('#nt-sub-filter').addEventListener('change', (e) => { ui.subjectFilter = e.target.value; render(container); });
    container.querySelector('#nt-search').addEventListener('input', (e) => { ui.search = e.target.value; render(container); });

    container.querySelectorAll('[data-nt-select]').forEach((b) => {
      b.addEventListener('click', () => {
        ui.selectedNoteId = b.getAttribute('data-nt-select');
        ui.editorMode = 'preview';
        render(container);
      });
    });

    if (!activeNote) return;

    container.querySelectorAll('[data-nt-mode]').forEach((b) => {
      b.addEventListener('click', () => { ui.editorMode = b.getAttribute('data-nt-mode'); render(container); });
    });

    container.querySelector('#nt-toggle-imp').addEventListener('click', async () => {
      await state.saveItem('notes', Object.assign({}, activeNote, { important: !activeNote.important }));
      render(container);
    });
    container.querySelector('#nt-toggle-fav').addEventListener('click', async () => {
      await state.saveItem('notes', Object.assign({}, activeNote, { favorite: !activeNote.favorite }));
      render(container);
    });
    container.querySelector('#nt-to-quiz').addEventListener('click', () => {
      MedTrack.Views.Quizzes.openGeneratorForNote(activeNote.id);
    });
    container.querySelector('#nt-del-btn').addEventListener('click', () => {
      MedTrack.App.confirm(`Delete note "${activeNote.title}"?`, 'The note and its attached files will be permanently removed.', async () => {
        for (const a of activeAttachments) await state.deleteItem('attachments', a.id);
        await state.deleteItem('notes', activeNote.id);
        ui.selectedNoteId = null;
        MedTrack.Utils.toast('Note deleted', 'info');
        render(container);
      });
    });

    if (ui.editorMode === 'edit') {
      const form = container.querySelector('#nt-edit-form');
      const edSub = form.querySelector('#nt-ed-sub');
      const edTop = form.querySelector('#nt-ed-top');
      edSub.addEventListener('change', () => {
        const tops = state.data.topics.filter((t) => t.subjectId === edSub.value);
        edTop.innerHTML = '<option value="">— General —</option>' + tops.map((t) => `<option value="${t.id}">${escapeHtml(t.title)}</option>`).join('');
      });

      form.querySelectorAll('[data-md-ins]').forEach((b) => {
        b.addEventListener('click', () => {
          const ta = form.querySelector('#nt-ed-content');
          const snippet = b.getAttribute('data-md-ins').replace(/\\n/g, '\n');
          const start = ta.selectionStart || 0;
          ta.value = ta.value.slice(0, start) + snippet + ta.value.slice(ta.selectionEnd || start);
          ta.focus();
        });
      });

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const title = String(fd.get('title') || '').trim();
        if (!title) {
          MedTrack.Utils.toast('Note title cannot be empty.', 'warning');
          return;
        }
        const tags = String(fd.get('tags') || '').split(',').map((t) => t.trim()).filter(Boolean);
        await state.saveItem('notes', Object.assign({}, activeNote, {
          title,
          subjectId: String(fd.get('subjectId') || ''),
          topicId: String(fd.get('topicId') || ''),
          tags,
          content: String(fd.get('content') || ''),
          updatedAt: MedTrack.Utils.toISODate(),
        }));
        ui.editorMode = 'preview';
        MedTrack.Utils.toast('Note saved', 'success');
        render(container);
      });
    }

    // Attachments upload, preview, download, delete
    const uploadInput = container.querySelector('#nt-upload-att');
    uploadInput.addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      for (const file of files) {
        if (file.size > 8 * 1024 * 1024) {
          MedTrack.Utils.toast(`"${file.name}" exceeds 8 MB limit.`, 'warning');
          continue;
        }
        const dataUrl = await MedTrack.Utils.readFileAsDataURL(file);
        await state.saveItem('attachments', {
          id: MedTrack.Utils.uid('att'),
          noteId: activeNote.id,
          name: file.name,
          mimeType: file.type || (file.name.toLowerCase().endsWith('.pdf') ? 'application/pdf' : 'application/octet-stream'),
          size: file.size,
          dataUrl,
          createdAt: MedTrack.Utils.toISODate(),
        });
      }
      if (files.length) {
        MedTrack.Utils.toast(`Attached ${files.length} file${files.length > 1 ? 's' : ''}`, 'success');
        render(container);
      }
    });

    container.querySelectorAll('[data-att-preview]').forEach((el) => {
      el.addEventListener('click', () => {
        const att = activeAttachments.find((a) => a.id === el.getAttribute('data-att-preview'));
        if (!att) return;
        const isImg = (att.mimeType || '').startsWith('image/');
        const bodyHtml = isImg
          ? `<div style="text-align:center;"><img src="${att.dataUrl}" style="max-width:100%;max-height:70vh;border-radius:6px;"/></div>`
          : `<iframe src="${att.dataUrl}" style="width:100%;height:70vh;border:1px solid var(--border-subtle);border-radius:6px;" title="${escapeHtml(att.name)}"></iframe>`;
        MedTrack.App.openModal({ title: att.name, size: 'lg', body: bodyHtml, hideConfirm: true, cancelText: 'Close' });
      });
    });

    container.querySelectorAll('[data-att-dl]').forEach((b) => {
      b.addEventListener('click', () => {
        const att = activeAttachments.find((a) => a.id === b.getAttribute('data-att-dl'));
        if (!att) return;
        const a = document.createElement('a');
        a.href = att.dataUrl;
        a.download = att.name;
        a.click();
      });
    });

    container.querySelectorAll('[data-att-del]').forEach((b) => {
      b.addEventListener('click', async () => {
        await state.deleteItem('attachments', b.getAttribute('data-att-del'));
        MedTrack.Utils.toast('Attachment removed', 'info');
        render(container);
      });
    });
  }

  MedTrack.Views = MedTrack.Views || {};
  MedTrack.Views.Notes = { render };
})(window);
