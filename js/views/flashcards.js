/* ==========================================================================
   MEDTRACK – Interactive Flashcards System v2
   - Front & Back Clinical Images (Upload, Drag-Drop, Ctrl+V Paste, Lightbox Zoom)
   - Persistent Flag / Bookmark Queue ("Marked to Revisit Anytime")
   - SM-2 Spaced Repetition + In-Session "Again (Repeat Now)" Re-Queue
   - Cram / Revisit Mode (Practice without changing SRS dates)
   - JSON, CSV & HTML Flashcard Deck Import & Export (with images)
   ========================================================================== */
(function (global) {
  'use strict';

  const MedTrack = (global.MedTrack = global.MedTrack || {});

  const ui = {
    mode: 'browse', // 'browse' | 'study' | 'html_viewer'
    subjectFilter: 'all',
    topicFilter: 'all',
    statusFilter: 'html_decks', // 'html_decks' | 'all' | 'due' | 'flagged' | 'difficult' | 'mastered' | 'with_images'
    search: '',
    studyQueue: [],
    studyIndex: 0,
    studyTitle: 'Active Recall Session',
    studyCramMode: false, // true = revisit without altering SM-2 schedule
    flipped: false,
    sessionStats: { reviewed: 0, again: 0, easy: 0, medium: 0, hard: 0 },
    htmlDecks: [],
    htmlDecksLoaded: false,
    activeHtmlDeck: null,
  };

  let keyHandler = null;

  function detachKeys() {
    if (keyHandler) {
      document.removeEventListener('keydown', keyHandler);
      keyHandler = null;
    }
  }

  // Smart Image Compression for Crisp Medical Slides / X-Rays without huge DB bloat
  function compressImageFile(file, maxWidth = 1200, quality = 0.84) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read image file'));
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        // Keep SVGs or small images (< 180 KB) untouched
        if (file.type === 'image/svg+xml' || file.size < 180 * 1024) {
          resolve(dataUrl);
          return;
        }
        const img = new Image();
        img.onerror = () => resolve(dataUrl);
        img.onload = () => {
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxWidth) {
            h = Math.round((h * maxWidth) / w);
            w = maxWidth;
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          try {
            const compressed = canvas.toDataURL('image/jpeg', quality);
            resolve(compressed.length < dataUrl.length ? compressed : dataUrl);
          } catch (_) {
            resolve(dataUrl);
          }
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    });
  }

  function openImageLightbox(src, title = 'Clinical Flashcard Image') {
    if (!src) return;
    MedTrack.App.openModal({
      title,
      size: 'lg',
      body: `<div style="text-align:center;"><img src="${src}" alt="Zoomed clinical image" style="max-width:100%;max-height:74vh;border-radius:8px;object-fit:contain;"/></div>`,
      hideConfirm: true,
      cancelText: 'Close',
    });
  }

  function getFilteredCards() {
    const state = MedTrack.State;
    const today = MedTrack.Utils.toISODate();
    const q = ui.search.trim().toLowerCase();

    return state.data.flashcards.filter((c) => {
      if (ui.subjectFilter !== 'all' && c.subjectId !== ui.subjectFilter) return false;
      if (ui.topicFilter !== 'all' && c.topicId !== ui.topicFilter) return false;
      const mastery = MedTrack.SRS.getCardMastery(c);
      if (ui.statusFilter === 'due' && !MedTrack.SRS.isCardDue(c, today)) return false;
      if (ui.statusFilter === 'flagged' && !c.flagged) return false;
      if (ui.statusFilter === 'difficult' && mastery !== 'difficult') return false;
      if (ui.statusFilter === 'mastered' && mastery !== 'mastered') return false;
      if (ui.statusFilter === 'new' && mastery !== 'new') return false;
      if (ui.statusFilter === 'with_images' && !(c.frontImage || c.backImage)) return false;
      if (q) {
        const hay = `${c.front || ''} ${c.back || ''} ${(c.tags || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function render(container) {
    detachKeys();
    if (ui.mode === 'study') {
      renderStudyMode(container);
      return;
    }
    if (ui.mode === 'html_viewer' && ui.activeHtmlDeck) {
      renderHtmlDeckViewer(container);
      return;
    }
    renderBrowseMode(container);
    if (!ui.htmlDecksLoaded) {
      ui.htmlDecksLoaded = true;
      MedTrack.Sync.listHtmlDecks().then((list) => {
        ui.htmlDecks = list;
        if (ui.mode === 'browse') {
          const badge = container.querySelector('#fc-html-tab-count');
          if (badge) badge.textContent = String(list.length);
          const kpiCnt = container.querySelector('#fc-html-kpi-count');
          if (kpiCnt) kpiCnt.textContent = String(list.length);
          if (ui.statusFilter === 'html_decks') renderHtmlDecksGrid(container);
        }
      });
    }
  }

  function renderHtmlDeckViewer(container) {
    const { escapeHtml, formatBytes } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const deck = ui.activeHtmlDeck;
    const sub = MedTrack.State.getSubject(deck.subjectId);
    const viewUrl = MedTrack.Sync.getHtmlDeckViewUrl(deck.id);

    container.innerHTML = `
      <div class="page-header" style="margin-bottom:14px;">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm" id="hdeck-back-btn">${icon('chevronLeft', 15)} Back to HTML Decks</button>
          <div>
            <h1 class="page-title" style="font-size:18px;">${escapeHtml(deck.title)}</h1>
            <p class="page-subtitle">
              ${sub ? escapeHtml(sub.name) + ' • ' : ''}${escapeHtml(deck.fileName || '')} (${formatBytes(deck.sizeBytes || 0)})
            </p>
          </div>
        </div>
        <div class="page-actions">
          <button class="btn btn-secondary btn-sm" id="hdeck-convert-btn">${icon('layers', 14)} Copy Cards to SRS</button>
          <a class="btn btn-secondary btn-sm" href="${viewUrl}" target="_blank" rel="noopener">${icon('arrowRight', 14)} Open in New Tab</a>
          <button class="btn btn-primary btn-sm" id="hdeck-fs-btn">Fullscreen</button>
        </div>
      </div>

      <div class="card" style="overflow:hidden;border-radius:var(--radius-md);-webkit-overflow-scrolling:touch;">
        <iframe id="hdeck-iframe" src="${viewUrl}" title="${escapeHtml(deck.title)}"
                style="width:100%;height:calc(100dvh - 210px);min-height:480px;border:none;display:block;background:#0f172a;"></iframe>
      </div>
    `;

    container.querySelector('#hdeck-back-btn').addEventListener('click', () => {
      ui.mode = 'browse';
      ui.activeHtmlDeck = null;
      ui.statusFilter = 'html_decks';
      render(container);
    });

    container.querySelector('#hdeck-fs-btn').addEventListener('click', () => {
      const iframe = container.querySelector('#hdeck-iframe');
      if (iframe && iframe.requestFullscreen) {
        iframe.requestFullscreen().catch(() => window.open(viewUrl, '_blank', 'noopener'));
      } else if (iframe && iframe.webkitRequestFullscreen) {
        iframe.webkitRequestFullscreen();
      } else {
        window.open(viewUrl, '_blank', 'noopener');
      }
    });

    container.querySelector('#hdeck-convert-btn').addEventListener('click', () => {
      convertHtmlDeckToSrs(deck, () => {
        MedTrack.Utils.toast('Converted cards are now available in your MEDTRACK SRS Flashcards!', 'success');
      });
    });
  }

  async function convertHtmlDeckToSrs(deck, onDone) {
    const { uid, toISODate } = MedTrack.Utils;
    const state = MedTrack.State;
    try {
      const htmlText = await MedTrack.Sync.fetchHtmlDeckText(deck.id);
      const { cards: extracted } = parseHtmlFlashcards(htmlText);
      if (!extracted.length) {
        MedTrack.Utils.toast('Could not extract structured cards from this HTML file — use "Open Deck" to study it directly.', 'warning', 4500);
        return;
      }
      const existingFronts = new Set(state.data.flashcards.map((c) => (c.front || '').trim().toLowerCase()));
      const fallbackSub = deck.subjectId || (state.data.subjects[0] ? state.data.subjects[0].id : '');
      const toAdd = [];
      for (const ec of extracted) {
        const key = (ec.front || '').trim().toLowerCase();
        if (key && existingFronts.has(key)) continue;
        existingFronts.add(key);
        toAdd.push({
          id: uid('fc'),
          subjectId: fallbackSub,
          topicId: '',
          front: ec.front,
          back: ec.back,
          frontImage: ec.frontImage || '',
          backImage: ec.backImage || '',
          flagged: false,
          tags: ec.tags && ec.tags.length ? ec.tags : [deck.title],
          easeFactor: 2.5,
          interval: 0,
          repetitions: 0,
          lapses: 0,
          lastRating: null,
          nextReviewDate: toISODate(),
          lastReviewedAt: null,
          totalReviews: 0,
          correctReviews: 0,
        });
      }
      if (!toAdd.length) {
        MedTrack.Utils.toast('All cards from this HTML deck are already in your MEDTRACK SRS library.', 'info');
        return;
      }
      await state.bulkSave('flashcards', toAdd);
      const withImgs = toAdd.filter((c) => c.frontImage || c.backImage).length;
      MedTrack.Utils.toast(`Added ${toAdd.length} cards (${withImgs} with images) to MEDTRACK SRS!`, 'success', 4500);
      if (onDone) onDone();
    } catch (err) {
      MedTrack.Utils.toast(err.message || 'Conversion failed', 'error');
    }
  }

  function renderHtmlDecksGrid(container) {
    const { escapeHtml, formatBytes, formatDate } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;
    const gridHost = container.querySelector('#fc-grid-host');
    if (!gridHost) return;

    const q = ui.search.trim().toLowerCase();
    const list = ui.htmlDecks.filter((d) => {
      if (ui.subjectFilter !== 'all' && d.subjectId !== ui.subjectFilter) return false;
      if (q && !(`${d.title} ${d.fileName || ''}`.toLowerCase().includes(q))) return false;
      return true;
    });

    if (!list.length) {
      gridHost.innerHTML = `
        <div class="card"><div class="empty-state">
          <div class="empty-state-icon">${icon('file', 24)}</div>
          <strong>No HTML Flashcard Decks in this view</strong>
          <p style="font-size:13px;max-width:460px;">Upload any interactive <code>.html</code> flashcard file (with images) to open and study it natively right inside MEDTRACK.</p>
          <button class="btn btn-primary btn-sm" id="hdeck-empty-add">${icon('upload', 14)} Add HTML Deck</button>
        </div></div>
      `;
      const addBtn = gridHost.querySelector('#hdeck-empty-add');
      if (addBtn) addBtn.addEventListener('click', () => openUploadHtmlDeckModal(() => render(container)));
      return;
    }

    gridHost.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;flex-wrap:wrap;gap:8px;">
        <span style="font-size:13px;color:var(--text-secondary);">Showing <strong>${list.length}</strong> interactive HTML flashcard deck${list.length === 1 ? '' : 's'} — click <strong>Open Deck</strong> to launch with all original images & controls.</span>
        <button class="btn btn-primary btn-sm" id="hdeck-inline-add">${icon('upload', 14)} Add HTML Deck (.html)</button>
      </div>
      <div class="grid-2">
        ${list.map((deck) => {
          const sub = state.getSubject(deck.subjectId);
          return `
            <div class="card card-padded" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;border-left:4px solid ${sub ? sub.color : 'var(--accent-primary)'};">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:8px;">
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    ${sub ? `<span class="badge badge-neutral"><span class="subject-dot" style="background:${sub.color}"></span>${escapeHtml(sub.name)}</span>` : '<span class="badge badge-neutral">General</span>'}
                    <span class="badge badge-teal">Interactive HTML</span>
                    <span class="badge badge-neutral">${formatBytes(deck.sizeBytes || 0)}</span>
                  </div>
                  <button class="btn-icon ghost" style="width:28px;height:28px;color:var(--danger-600);" data-hdeck-del="${deck.id}" title="Remove HTML Deck">${icon('trash', 14)}</button>
                </div>
                <h3 style="font-size:15.5px;margin-bottom:4px;">${escapeHtml(deck.title)}</h3>
                <div style="font-size:12px;color:var(--text-muted);word-break:break-all;">${escapeHtml(deck.fileName || '')} • Added ${formatDate(deck.addedAt)}</div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;padding-top:10px;border-top:1px solid var(--border-subtle);">
                <button class="btn btn-primary btn-sm" style="flex:1;" data-hdeck-open="${deck.id}">${icon('play', 14)} Open Deck</button>
                <button class="btn btn-secondary btn-sm" data-hdeck-srs="${deck.id}" title="Extract cards & images into MEDTRACK SRS">${icon('layers', 14)} Copy to SRS</button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    gridHost.querySelector('#hdeck-inline-add').addEventListener('click', () => openUploadHtmlDeckModal(() => render(container)));

    gridHost.querySelectorAll('[data-hdeck-open]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const deck = ui.htmlDecks.find((d) => d.id === btn.getAttribute('data-hdeck-open'));
        if (!deck) return;
        ui.activeHtmlDeck = deck;
        ui.mode = 'html_viewer';
        render(container);
      });
    });

    gridHost.querySelectorAll('[data-hdeck-srs]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const deck = ui.htmlDecks.find((d) => d.id === btn.getAttribute('data-hdeck-srs'));
        if (!deck) return;
        btn.disabled = true;
        btn.textContent = 'Copying...';
        await convertHtmlDeckToSrs(deck, () => render(container));
        btn.disabled = false;
      });
    });

    gridHost.querySelectorAll('[data-hdeck-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const deck = ui.htmlDecks.find((d) => d.id === btn.getAttribute('data-hdeck-del'));
        if (!deck) return;
        MedTrack.App.confirm(`Remove "${deck.title}"?`, 'This removes the saved copy from MEDTRACK (your original file on disk is untouched).', async () => {
          await MedTrack.Sync.deleteHtmlDeck(deck.id);
          ui.htmlDecks = ui.htmlDecks.filter((d) => d.id !== deck.id);
          MedTrack.Utils.toast('HTML deck removed', 'info');
          render(container);
        });
      });
    });
  }

  function openUploadHtmlDeckModal(onDone) {
    const { escapeHtml, readFileAsText } = MedTrack.Utils;
    const state = MedTrack.State;
    const subjects = state.data.subjects;

    const html = `
      <form id="hdeck-up-form" class="form-grid">
        <div class="form-group full">
          <p style="font-size:13px;color:var(--text-secondary);">Select one or more interactive <strong>.html</strong> flashcard files (including files with embedded images). They will be stored locally in MEDTRACK so you can open them anytime in 1 click!</p>
        </div>
        <div class="form-group full">
          <label class="form-label">Subject</label>
          <select class="form-select" name="subjectId">
            <option value="">— General —</option>
            ${subjects.map((s) => `<option value="${s.id}" ${ui.subjectFilter === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group full">
          <label class="form-label">Custom Title (Optional — uses filename if blank or multiple files)</label>
          <input class="form-input" name="title" placeholder="e.g., Toxicology OSCE Static Flashcards"/>
        </div>
        <div class="form-group full">
          <label class="form-label">Select HTML Flashcard File(s) <span class="req">*</span></label>
          <input type="file" class="form-input" id="hdeck-up-files" accept=".html,.htm,text/html" multiple/>
          <div class="form-error" id="hdeck-up-err"></div>
        </div>
      </form>
    `;

    MedTrack.App.openModal({
      title: 'Add Interactive HTML Flashcard Deck',
      body: html,
      confirmText: 'Add to MEDTRACK',
      onConfirm: async (dlg) => {
        const files = Array.from(dlg.querySelector('#hdeck-up-files').files || []);
        const errEl = dlg.querySelector('#hdeck-up-err');
        errEl.textContent = '';
        if (!files.length) {
          errEl.textContent = 'Please select at least one .html file.';
          return false;
        }
        const fd = new FormData(dlg.querySelector('#hdeck-up-form'));
        const subjectId = String(fd.get('subjectId') || '');
        const customTitle = String(fd.get('title') || '').trim();

        for (const f of files) {
          const text = await readFileAsText(f);
          const title = (files.length === 1 && customTitle) ? customTitle : f.name.replace(/\.html?$/i, '').replace(/[_]+/g, ' ').trim();
          const saved = await MedTrack.Sync.uploadHtmlDeck({
            title,
            subjectId,
            fileName: f.name,
            htmlText: text,
          });
          ui.htmlDecks.unshift(saved);
        }
        ui.statusFilter = 'html_decks';
        MedTrack.Utils.toast(`Added ${files.length} HTML flashcard deck${files.length > 1 ? 's' : ''} to MEDTRACK!`, 'success');
        if (onDone) onDone();
        return true;
      },
    });
  }

  function renderCardsGridOnly(container) {
    const { escapeHtml, formatRelativeDate } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;
    const m = state.getMetrics();
    const cards = getFilteredCards();

    const gridHost = container.querySelector('#fc-grid-host');
    const practiceBtn = container.querySelector('#fc-study-all-btn');
    if (practiceBtn) {
      practiceBtn.textContent = `Practice Filtered (${cards.length})`;
      practiceBtn.disabled = cards.length === 0;
    }
    if (!gridHost) return;

    if (cards.length === 0) {
      gridHost.innerHTML = `
        <div class="card"><div class="empty-state">
          <div class="empty-state-icon">${icon('layers', 24)}</div>
          <strong>No flashcards match these filters</strong>
          <p style="font-size:13px;">Create a new flashcard with text or images, or import a JSON, CSV, or HTML deck.</p>
          <button class="btn btn-primary btn-sm" id="fc-empty-new">${icon('plus', 14)} Create Flashcard</button>
        </div></div>
      `;
      const emptyNew = gridHost.querySelector('#fc-empty-new');
      if (emptyNew) emptyNew.addEventListener('click', () => openCardModal(null, () => render(container)));
      return;
    }

    gridHost.innerHTML = `
      <div class="grid-2" id="fc-cards-grid">
        ${cards.map((card) => {
          const sub = state.getSubject(card.subjectId);
          const top = state.getTopic(card.topicId);
          const mastery = MedTrack.SRS.getCardMastery(card);
          const due = MedTrack.SRS.isCardDue(card, m.today);
          const masteryBadge =
            mastery === 'mastered' ? '<span class="badge badge-success">Mastered</span>' :
            mastery === 'difficult' ? '<span class="badge badge-danger">Difficult</span>' :
            mastery === 'new' ? '<span class="badge badge-navy">New</span>' :
            '<span class="badge badge-teal">Learning</span>';

          return `
            <div class="card card-padded" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;border-color:${card.flagged ? 'var(--warning-600)' : 'var(--border-subtle)'};">
              <div>
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    ${sub ? `<span class="badge badge-neutral"><span class="subject-dot" style="background:${sub.color}"></span>${escapeHtml(sub.name)}</span>` : ''}
                    ${masteryBadge}
                    ${due ? '<span class="badge badge-warning">Due</span>' : ''}
                    ${card.flagged ? '<span class="badge badge-warning">Flagged</span>' : ''}
                    ${(card.frontImage || card.backImage) ? `<span class="badge badge-navy">${icon('image', 11)} Image</span>` : ''}
                  </div>
                  <div style="display:flex;gap:3px;">
                    <button class="btn-icon ghost" style="width:28px;height:28px;color:${card.flagged ? 'var(--warning-600)' : 'var(--text-muted)'};" data-fc-flag="${card.id}" title="${card.flagged ? 'Remove Flag' : 'Flag card to revisit anytime'}">${icon('flag', 14)}</button>
                    <button class="btn-icon ghost" style="width:28px;height:28px;" data-fc-edit="${card.id}" title="Edit">${icon('edit', 14)}</button>
                    <button class="btn-icon ghost" style="width:28px;height:28px;color:var(--danger-600);" data-fc-del="${card.id}" title="Delete">${icon('trash', 14)}</button>
                  </div>
                </div>

                ${card.frontImage ? `
                  <div style="margin-bottom:8px;text-align:center;background:var(--bg-surface-2);padding:6px;border-radius:var(--radius-sm);border:1px solid var(--border-subtle);">
                    <img src="${card.frontImage}" alt="Card front" style="max-width:100%;max-height:150px;object-fit:contain;border-radius:4px;cursor:zoom-in;" data-fc-zoom="${card.id}" data-side="front"/>
                  </div>
                ` : ''}

                <div style="font-weight:600;font-size:14.5px;margin-bottom:8px;color:var(--text-primary);white-space:pre-wrap;">${escapeHtml(card.front)}</div>

                <div style="font-size:13px;color:var(--text-secondary);background:var(--bg-surface-2);padding:10px 12px;border-radius:var(--radius-sm);white-space:pre-wrap;border-left:3px solid var(--accent-primary);">
                  ${card.backImage ? `
                    <div style="margin-bottom:8px;text-align:center;">
                      <img src="${card.backImage}" alt="Card back" style="max-width:100%;max-height:140px;object-fit:contain;border-radius:4px;cursor:zoom-in;" data-fc-zoom="${card.id}" data-side="back"/>
                    </div>
                  ` : ''}
                  ${escapeHtml(card.back)}
                </div>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--text-muted);padding-top:8px;border-top:1px solid var(--border-subtle);flex-wrap:wrap;gap:6px;">
                <span>${top ? escapeHtml(top.title) : 'General'} • Interval: ${card.interval || 0}d • Ease: ${(card.easeFactor || 2.5).toFixed(2)}</span>
                <span>Next review: <strong>${formatRelativeDate(card.nextReviewDate)}</strong></span>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    gridHost.querySelectorAll('[data-fc-zoom]').forEach((img) => {
      img.addEventListener('click', () => {
        const card = state.data.flashcards.find((c) => c.id === img.getAttribute('data-fc-zoom'));
        if (!card) return;
        const side = img.getAttribute('data-side');
        openImageLightbox(side === 'back' ? card.backImage : card.frontImage, side === 'back' ? 'Answer Image' : 'Question Image');
      });
    });

    gridHost.querySelectorAll('[data-fc-flag]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const card = state.data.flashcards.find((c) => c.id === btn.getAttribute('data-fc-flag'));
        if (!card) return;
        const nextFlag = !card.flagged;
        await state.saveItem('flashcards', Object.assign({}, card, { flagged: nextFlag }));
        MedTrack.Utils.toast(nextFlag ? 'Card flagged — saved in your Flagged list to revisit anytime!' : 'Removed flag from card', nextFlag ? 'success' : 'info');
        render(container);
      });
    });

    gridHost.querySelectorAll('[data-fc-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = state.data.flashcards.find((c) => c.id === btn.getAttribute('data-fc-edit'));
        openCardModal(card, () => render(container));
      });
    });

    gridHost.querySelectorAll('[data-fc-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = state.data.flashcards.find((c) => c.id === btn.getAttribute('data-fc-del'));
        if (!card) return;
        MedTrack.App.confirm('Delete flashcard?', 'This flashcard and its review history will be deleted.', async () => {
          await state.deleteItem('flashcards', card.id);
          MedTrack.Utils.toast('Flashcard deleted', 'info');
          render(container);
        });
      });
    });
  }

  function renderBrowseMode(container) {
    const { escapeHtml } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;
    const m = state.getMetrics();

    const subjects = state.data.subjects;
    const topicsForSub = ui.subjectFilter === 'all'
      ? state.data.topics
      : state.data.topics.filter((t) => t.subjectId === ui.subjectFilter);
    const cards = getFilteredCards();
    const dueInFilter = cards.filter((c) => MedTrack.SRS.isCardDue(c, m.today));
    const flaggedCards = state.data.flashcards.filter((c) => !!c.flagged && (ui.subjectFilter === 'all' || c.subjectId === ui.subjectFilter));
    const imgCardsCount = state.data.flashcards.filter((c) => !!(c.frontImage || c.backImage)).length;

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1 class="page-title">Flashcards & Spaced Repetition</h1>
          <p class="page-subtitle">Active recall cards with clinical images, persistent Flagging to revisit anytime, and SM-2 spaced repetition.</p>
        </div>
        <div class="page-actions">
          <button class="btn btn-secondary" id="fc-add-html-btn">${icon('file', 15)} Add HTML Deck</button>
          <button class="btn btn-secondary" id="fc-import-btn">${icon('upload', 15)} Import</button>
          <button class="btn btn-secondary" id="fc-export-btn">${icon('download', 15)} Export</button>
          <button class="btn btn-navy" id="fc-new-btn">${icon('plus', 15)} New Card</button>
          ${flaggedCards.length > 0 ? `
            <button class="btn btn-secondary" id="fc-study-flagged-btn" style="border-color:var(--warning-600);color:var(--warning-700);">
              ${icon('flag', 14)} Study Flagged (${flaggedCards.length})
            </button>
          ` : ''}
          <button class="btn btn-primary" id="fc-start-due-btn" ${dueInFilter.length === 0 ? 'disabled' : ''}>
            ${icon('play', 15)} Study Due (${dueInFilter.length})
          </button>
        </div>
      </div>

      <!-- Summary KPI Strip -->
      <section class="grid-4" style="margin-bottom:18px;">
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">HTML Visual Decks</span><span class="kpi-icon">${icon('file', 18)}</span></div>
          <div class="kpi-value" id="fc-html-kpi-count">${ui.htmlDecks.length}</div>
          <div class="kpi-meta">Interactive OSCE & lecture decks with images</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Custom SRS Cards</span><span class="kpi-icon navy">${icon('layers', 18)}</span></div>
          <div class="kpi-value">${state.data.flashcards.length}</div>
          <div class="kpi-meta">${m.dueFlashcards.length} due today • ${imgCardsCount} with images</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Flagged to Revisit</span><span class="kpi-icon warning">${icon('flag', 18)}</span></div>
          <div class="kpi-value">${m.flaggedFlashcards.length}</div>
          <div class="kpi-meta">Stays pinned until you unflag</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-top"><span class="kpi-label">Mastered / Retention</span><span class="kpi-icon success">${icon('checkCircle', 18)}</span></div>
          <div class="kpi-value">${m.masteredFlashcards.length} <span style="font-size:14px;font-weight:500;color:var(--text-muted);">(${m.flashcardRetentionPct}%)</span></div>
          <div class="kpi-meta">${m.difficultFlashcards.length} difficult cards</div>
        </div>
      </section>

      <!-- Filters Toolbar -->
      <div class="toolbar">
        <div class="tabs">
          <button class="tab-btn ${ui.statusFilter === 'html_decks' ? 'active' : ''}" data-fc-status="html_decks">${icon('file', 12)} HTML Decks (<span id="fc-html-tab-count">${ui.htmlDecks.length}</span>)</button>
          <button class="tab-btn ${ui.statusFilter === 'all' ? 'active' : ''}" data-fc-status="all">All SRS (${state.data.flashcards.length})</button>
          <button class="tab-btn ${ui.statusFilter === 'due' ? 'active' : ''}" data-fc-status="due">Due Today (${m.dueFlashcards.length})</button>
          <button class="tab-btn ${ui.statusFilter === 'flagged' ? 'active' : ''}" data-fc-status="flagged">${icon('flag', 12)} Flagged (${m.flaggedFlashcards.length})</button>
          <button class="tab-btn ${ui.statusFilter === 'difficult' ? 'active' : ''}" data-fc-status="difficult">Difficult (${m.difficultFlashcards.length})</button>
          <button class="tab-btn ${ui.statusFilter === 'mastered' ? 'active' : ''}" data-fc-status="mastered">Mastered (${m.masteredFlashcards.length})</button>
          <button class="tab-btn ${ui.statusFilter === 'with_images' ? 'active' : ''}" data-fc-status="with_images">${icon('image', 12)} Images (${imgCardsCount})</button>
        </div>

        <div class="toolbar-group">
          <select class="form-select" id="fc-filter-sub" style="width:auto;min-width:150px;height:36px;">
            <option value="all">All Subjects</option>
            ${subjects.map((s) => `<option value="${s.id}" ${ui.subjectFilter === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
          </select>
          <select class="form-select" id="fc-filter-top" style="width:auto;min-width:150px;height:36px;">
            <option value="all">All Topics</option>
            ${topicsForSub.map((t) => `<option value="${t.id}" ${ui.topicFilter === t.id ? 'selected' : ''}>${escapeHtml(t.title)}</option>`).join('')}
          </select>
          <input type="search" class="form-input" id="fc-search" placeholder="Search cards..." value="${escapeHtml(ui.search)}" style="width:170px;height:36px;"/>
          <button class="btn btn-secondary btn-sm" id="fc-study-all-btn" ${cards.length === 0 ? 'disabled' : ''}>Practice Filtered (${cards.length})</button>
        </div>
      </div>

      <div id="fc-grid-host"></div>
    `;

    if (ui.statusFilter === 'html_decks') {
      renderHtmlDecksGrid(container);
    } else {
      renderCardsGridOnly(container);
    }

    // Bind events
    container.querySelector('#fc-add-html-btn').addEventListener('click', () => openUploadHtmlDeckModal(() => render(container)));
    container.querySelector('#fc-new-btn').addEventListener('click', () => openCardModal(null, () => render(container)));
    container.querySelector('#fc-start-due-btn').addEventListener('click', () => startSession(dueInFilter, container, { title: 'Due Cards Review', cramMode: false }));
    const studyFlaggedBtn = container.querySelector('#fc-study-flagged-btn');
    if (studyFlaggedBtn) {
      studyFlaggedBtn.addEventListener('click', () => startSession(flaggedCards, container, { title: 'Flagged Cards Review', cramMode: true }));
    }
    container.querySelector('#fc-study-all-btn').addEventListener('click', () => startSession(getFilteredCards(), container, { title: ui.statusFilter === 'flagged' ? 'Flagged Cards Review' : 'Practice Filtered Cards', cramMode: ui.statusFilter === 'flagged' }));
    container.querySelector('#fc-export-btn').addEventListener('click', () => openExportModal(getFilteredCards()));
    container.querySelector('#fc-import-btn').addEventListener('click', () => openImportModal(() => render(container)));

    container.querySelectorAll('[data-fc-status]').forEach((btn) => {
      btn.addEventListener('click', () => { ui.statusFilter = btn.getAttribute('data-fc-status'); render(container); });
    });
    container.querySelector('#fc-filter-sub').addEventListener('change', (e) => { ui.subjectFilter = e.target.value; ui.topicFilter = 'all'; render(container); });
    container.querySelector('#fc-filter-top').addEventListener('change', (e) => { ui.topicFilter = e.target.value; render(container); });

    // Fixed: live search updates ONLY the cards grid so cursor never loses focus!
    container.querySelector('#fc-search').addEventListener('input', (e) => {
      ui.search = e.target.value;
      if (ui.statusFilter === 'html_decks') renderHtmlDecksGrid(container);
      else renderCardsGridOnly(container);
    });
  }

  function startSession(cards, container, opts = {}) {
    if (!cards.length) {
      MedTrack.Utils.toast('No flashcards to study in this selection.', 'warning');
      return;
    }
    ui.mode = 'study';
    ui.studyQueue = MedTrack.Utils.shuffle(cards).map((c) => c.id);
    ui.studyIndex = 0;
    ui.studyTitle = opts.title || 'Active Recall Session';
    ui.studyCramMode = !!opts.cramMode;
    ui.flipped = false;
    ui.sessionStats = { reviewed: 0, again: 0, easy: 0, medium: 0, hard: 0 };
    renderStudyMode(container);
  }

  async function logPartialStudyIfNeeded(lastSubjectId) {
    if (ui.sessionStats.reviewed > 0) {
      const mins = Math.max(1, Math.round(ui.sessionStats.reviewed * 1.2));
      await MedTrack.State.logStudySession({
        minutes: mins,
        subjectId: lastSubjectId || '',
        activity: `Reviewed ${ui.sessionStats.reviewed} flashcards (${ui.studyTitle})`,
      });
    }
  }

  function renderStudyMode(container) {
    detachKeys();
    const { escapeHtml } = MedTrack.Utils;
    const { icon } = MedTrack.Icons;
    const state = MedTrack.State;

    if (ui.studyIndex >= ui.studyQueue.length) {
      const st = ui.sessionStats;
      container.innerHTML = `
        <div class="card card-padded" style="max-width:620px;margin:24px auto;text-align:center;">
          <div class="empty-state-icon" style="margin:0 auto 14px;background:var(--success-50);color:var(--success-600);width:56px;height:56px;">${icon('checkCircle', 28)}</div>
          <h2 style="font-size:21px;">Study Session Complete!</h2>
          <p style="color:var(--text-secondary);margin-top:6px;">
            You completed <strong>${st.reviewed}</strong> card reviews.
            ${ui.studyCramMode ? 'Your flagged cards remain pinned so you can review them again anytime.' : 'Spaced repetition intervals have been updated automatically.'}
          </p>
          <div class="grid-4" style="margin:22px 0;">
            <div style="padding:10px;border-radius:var(--radius-sm);background:var(--danger-50);">
              <div style="font-size:11.5px;color:var(--danger-700);">Again</div>
              <div style="font-size:20px;font-weight:700;color:var(--danger-700);">${st.again}</div>
            </div>
            <div style="padding:10px;border-radius:var(--radius-sm);background:var(--danger-50);">
              <div style="font-size:11.5px;color:var(--danger-700);">Hard</div>
              <div style="font-size:20px;font-weight:700;color:var(--danger-700);">${st.hard}</div>
            </div>
            <div style="padding:10px;border-radius:var(--radius-sm);background:var(--warning-50);">
              <div style="font-size:11.5px;color:var(--warning-700);">Medium</div>
              <div style="font-size:20px;font-weight:700;color:var(--warning-700);">${st.medium}</div>
            </div>
            <div style="padding:10px;border-radius:var(--radius-sm);background:var(--success-50);">
              <div style="font-size:11.5px;color:var(--success-700);">Easy</div>
              <div style="font-size:20px;font-weight:700;color:var(--success-700);">${st.easy}</div>
            </div>
          </div>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
            <button class="btn btn-secondary" id="fc-repeat-session">${icon('refresh', 14)} Study Again</button>
            <button class="btn btn-primary" id="fc-done-back">Back to Flashcards Deck</button>
          </div>
        </div>
      `;
      container.querySelector('#fc-done-back').addEventListener('click', () => {
        ui.mode = 'browse';
        render(container);
      });
      container.querySelector('#fc-repeat-session').addEventListener('click', () => {
        const uniqueIds = Array.from(new Set(ui.studyQueue));
        const cards = uniqueIds.map((id) => state.data.flashcards.find((c) => c.id === id)).filter(Boolean);
        startSession(cards, container, { title: ui.studyTitle, cramMode: ui.studyCramMode });
      });
      return;
    }

    const cardId = ui.studyQueue[ui.studyIndex];
    const card = state.data.flashcards.find((c) => c.id === cardId);
    if (!card) {
      ui.studyIndex += 1;
      renderStudyMode(container);
      return;
    }

    const sub = state.getSubject(card.subjectId);
    const top = state.getTopic(card.topicId);
    const previews = MedTrack.SRS.previewCardIntervals(card);
    const progressPct = Math.round((ui.studyIndex / ui.studyQueue.length) * 100);
    const hasImg = !!(card.frontImage || card.backImage);

    container.innerHTML = `
      <div class="page-header" style="max-width:740px;margin:0 auto 14px;">
        <div>
          <h1 class="page-title" style="font-size:19px;">${escapeHtml(ui.studyTitle)}</h1>
          <p class="page-subtitle">
            Card ${ui.studyIndex + 1} of ${ui.studyQueue.length} •
            <kbd>Space</kbd> Flip • <kbd>F</kbd> Flag to revisit • <kbd>1–4</kbd> Rate
          </p>
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm" id="fc-study-cram-toggle" title="Toggle Revisit/Cram mode (keep SRS schedule unchanged)" style="${ui.studyCramMode ? 'border-color:var(--accent-primary);color:var(--accent-primary);' : ''}">
            ${ui.studyCramMode ? 'Revisit Mode: ON' : 'SRS Mode: ON'}
          </button>
          <button class="btn btn-secondary btn-sm" id="fc-study-flag-btn" style="${card.flagged ? 'border-color:var(--warning-600);background:var(--warning-50);color:var(--warning-700);' : ''}">
            ${icon('flag', 14)} ${card.flagged ? 'Flagged ✓' : 'Flag (F)'}
          </button>
          <button class="btn btn-secondary btn-sm" id="fc-exit-study">${icon('x', 14)} End</button>
        </div>
      </div>

      <div style="max-width:740px;margin:0 auto 16px;">
        <div class="progress-track"><div class="progress-fill" style="width:${progressPct}%"></div></div>
      </div>

      <div class="flashcard-stage" style="max-width:740px;">
        <div class="flashcard-3d ${hasImg ? 'has-image' : ''} ${ui.flipped ? 'flipped' : ''}" id="fc-3d-card" tabindex="0" role="button" aria-label="Flip flashcard">
          <div class="flashcard-face front">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <span class="badge badge-navy">${sub ? escapeHtml(sub.name) : 'Medicine'}${top ? ' • ' + escapeHtml(top.title) : ''}</span>
              <div style="display:flex;align-items:center;gap:6px;">
                ${card.flagged ? '<span class="badge badge-warning">Flagged</span>' : ''}
                <span style="font-size:11.5px;font-weight:600;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.06em;">Question</span>
              </div>
            </div>
            <div class="flashcard-body">
              ${card.frontImage ? `
                <div class="fc-study-img-wrap">
                  <img src="${card.frontImage}" alt="Question figure" class="fc-study-img"/>
                  <button type="button" class="fc-img-zoom-btn" data-zoom-side="front">Zoom</button>
                </div>
              ` : ''}
              ${card.front ? `<div class="flashcard-question">${escapeHtml(card.front)}</div>` : ''}
            </div>
            <div style="text-align:center;font-size:12.5px;color:var(--accent-primary);font-weight:500;">Click card or press Space to reveal answer</div>
          </div>

          <div class="flashcard-face back">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <span class="badge badge-teal">Answer & Explanation</span>
              <span style="font-size:12px;color:var(--text-muted);">Ease: ${(card.easeFactor || 2.5).toFixed(2)} • Reviews: ${card.totalReviews || 0}</span>
            </div>
            <div class="flashcard-body">
              ${card.backImage ? `
                <div class="fc-study-img-wrap">
                  <img src="${card.backImage}" alt="Answer figure" class="fc-study-img"/>
                  <button type="button" class="fc-img-zoom-btn" data-zoom-side="back">Zoom</button>
                </div>
              ` : ''}
              <div class="flashcard-answer">${escapeHtml(card.back)}</div>
            </div>
            <div style="text-align:center;font-size:12px;color:var(--text-muted);">
              ${ui.studyCramMode ? 'Revisit mode active — schedule unchanged; press Again to repeat shortly or Next to continue' : 'Rate recall below — "Again" repeats this card in a few cards!'}
            </div>
          </div>
        </div>
      </div>

      ${ui.flipped ? `
        <div class="srs-rating-bar" style="max-width:740px;">
          <button class="srs-btn again" data-rate="again">
            <strong style="color:var(--danger-700);">1 • Again</strong>
            <span>Repeat in this session</span>
          </button>
          <button class="srs-btn hard" data-rate="hard">
            <strong style="color:var(--danger-600);">2 • Hard</strong>
            <span>${ui.studyCramMode ? 'Next (no SRS change)' : `In ${previews.hard} day${previews.hard > 1 ? 's' : ''}`}</span>
          </button>
          <button class="srs-btn medium" data-rate="medium">
            <strong style="color:var(--warning-700);">3 • Medium</strong>
            <span>${ui.studyCramMode ? 'Next (no SRS change)' : `In ${previews.medium} day${previews.medium > 1 ? 's' : ''}`}</span>
          </button>
          <button class="srs-btn easy" data-rate="easy">
            <strong style="color:var(--success-700);">4 • Easy</strong>
            <span>${ui.studyCramMode ? 'Next (no SRS change)' : `In ${previews.easy} day${previews.easy > 1 ? 's' : ''}`}</span>
          </button>
        </div>
      ` : `
        <div style="text-align:center;margin-top:18px;">
          <button class="btn btn-primary" id="fc-flip-btn">Show Answer (Space)</button>
        </div>
      `}
    `;

    const doFlip = () => {
      ui.flipped = !ui.flipped;
      renderStudyMode(container);
    };

    const doFlagToggle = async () => {
      const nextFlag = !card.flagged;
      await state.saveItem('flashcards', Object.assign({}, card, { flagged: nextFlag }));
      MedTrack.Utils.toast(nextFlag ? 'Flagged! Card stays saved in your Flagged tab.' : 'Flag removed', nextFlag ? 'success' : 'info');
      renderStudyMode(container);
    };

    const doRate = async (rating) => {
      if (rating === 'again') {
        // Re-insert this card 3 positions ahead (or at end) so student sees it again in THIS session!
        const insertPos = Math.min(ui.studyQueue.length, ui.studyIndex + 4);
        ui.studyQueue.splice(insertPos, 0, card.id);
        if (!ui.studyCramMode) {
          const updated = Object.assign({}, card, MedTrack.SRS.computeNextCardReview(card, 'hard'));
          await state.saveItem('flashcards', updated);
        }
        ui.sessionStats.again += 1;
      } else {
        if (!ui.studyCramMode) {
          const updated = Object.assign({}, card, MedTrack.SRS.computeNextCardReview(card, rating));
          await state.saveItem('flashcards', updated);
        }
        ui.sessionStats[rating] += 1;
      }

      ui.sessionStats.reviewed += 1;
      ui.studyIndex += 1;
      ui.flipped = false;

      if (ui.studyIndex >= ui.studyQueue.length) {
        await logPartialStudyIfNeeded(card.subjectId);
      }
      renderStudyMode(container);
    };

    container.querySelector('#fc-exit-study').addEventListener('click', async () => {
      detachKeys();
      await logPartialStudyIfNeeded(card.subjectId);
      ui.mode = 'browse';
      render(container);
    });

    container.querySelector('#fc-study-flag-btn').addEventListener('click', doFlagToggle);
    container.querySelector('#fc-study-cram-toggle').addEventListener('click', () => {
      ui.studyCramMode = !ui.studyCramMode;
      MedTrack.Utils.toast(ui.studyCramMode ? 'Revisit Mode: practice freely without changing due dates' : 'SRS Mode: ratings update next review dates', 'info');
      renderStudyMode(container);
    });

    container.querySelectorAll('[data-zoom-side]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const side = btn.getAttribute('data-zoom-side');
        openImageLightbox(side === 'back' ? card.backImage : card.frontImage, side === 'back' ? 'Answer Image' : 'Question Image');
      });
    });

    container.querySelector('#fc-3d-card').addEventListener('click', doFlip);
    const flipBtn = container.querySelector('#fc-flip-btn');
    if (flipBtn) flipBtn.addEventListener('click', doFlip);

    container.querySelectorAll('[data-rate]').forEach((btn) => {
      btn.addEventListener('click', () => doRate(btn.getAttribute('data-rate')));
    });

    keyHandler = (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (document.querySelector('.modal-backdrop')) return;
      if (e.code === 'Space') {
        e.preventDefault();
        doFlip();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        doFlagToggle();
      } else if (ui.flipped && e.key === '1') {
        doRate('again');
      } else if (ui.flipped && e.key === '2') {
        doRate('hard');
      } else if (ui.flipped && e.key === '3') {
        doRate('medium');
      } else if (ui.flipped && e.key === '4') {
        doRate('easy');
      }
    };
    document.addEventListener('keydown', keyHandler);
  }

  // CREATE / EDIT CARD MODAL WITH IMAGE UPLOAD, DRAG-DROP & CTRL+V PASTE
  function openCardModal(existing, onDone) {
    const { escapeHtml, uid, toISODate } = MedTrack.Utils;
    const state = MedTrack.State;
    const subjects = state.data.subjects;
    if (!subjects.length) {
      MedTrack.Utils.toast('Please add a Medical Subject in Study Planner first.', 'warning');
      return;
    }

    const defaultSub = existing ? existing.subjectId : (ui.subjectFilter !== 'all' ? ui.subjectFilter : subjects[0].id);
    const buildTopics = (subId, sel) => {
      const tops = state.data.topics.filter((t) => t.subjectId === subId);
      return '<option value="">— General —</option>' + tops.map((t) => `<option value="${t.id}" ${t.id === sel ? 'selected' : ''}>${escapeHtml(t.title)}</option>`).join('');
    };

    let frontImage = existing ? (existing.frontImage || '') : '';
    let backImage = existing ? (existing.backImage || '') : '';

    const html = `
      <form id="fc-form" class="form-grid">
        <div class="form-group">
          <label class="form-label">Subject <span class="req">*</span></label>
          <select class="form-select" name="subjectId" id="fc-modal-sub">
            ${subjects.map((s) => `<option value="${s.id}" ${s.id === defaultSub ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Topic</label>
          <select class="form-select" name="topicId" id="fc-modal-top">${buildTopics(defaultSub, existing ? existing.topicId : '')}</select>
        </div>

        <div class="form-group full">
          <label class="form-label">Front Side (Question / Spot Case) <span class="req">*</span></label>
          <textarea class="form-textarea" name="front" style="min-height:76px;" placeholder="e.g., Identify the finding on this otoscopy slide and state first-line management...">${escapeHtml(existing ? existing.front : '')}</textarea>
          <div class="form-error" data-err="front"></div>
        </div>

        <div class="form-group">
          <label class="form-label">Front Image (Optional — Upload or Click & Ctrl+V)</label>
          <div class="fc-dropzone" id="fc-drop-front" tabindex="0">
            <div id="fc-prev-front" style="width:100%;"></div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;">
              <label class="btn btn-secondary btn-xs" style="cursor:pointer;">
                Upload Image
                <input type="file" id="fc-file-front" accept="image/*" style="display:none;"/>
              </label>
              <button type="button" class="btn btn-danger-soft btn-xs" id="fc-clr-front" style="display:none;">Remove</button>
            </div>
            <span style="font-size:11px;color:var(--text-muted);">Tip: Click here and press Ctrl+V to paste a screenshot</span>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Back Image (Optional — Upload or Click & Ctrl+V)</label>
          <div class="fc-dropzone" id="fc-drop-back" tabindex="0">
            <div id="fc-prev-back" style="width:100%;"></div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:center;">
              <label class="btn btn-secondary btn-xs" style="cursor:pointer;">
                Upload Image
                <input type="file" id="fc-file-back" accept="image/*" style="display:none;"/>
              </label>
              <button type="button" class="btn btn-danger-soft btn-xs" id="fc-clr-back" style="display:none;">Remove</button>
            </div>
            <span style="font-size:11px;color:var(--text-muted);">Tip: Click here and press Ctrl+V to paste a diagram</span>
          </div>
        </div>

        <div class="form-group full">
          <label class="form-label">Back Side (Answer & Explanation) <span class="req">*</span></label>
          <textarea class="form-textarea" name="back" style="min-height:105px;" placeholder="Diagnosis, key features, management & clinical pearls...">${escapeHtml(existing ? existing.back : '')}</textarea>
          <div class="form-error" data-err="back"></div>
        </div>

        <div class="form-group">
          <label class="form-label">Tags (comma-separated)</label>
          <input class="form-input" name="tags" value="${escapeHtml(existing && existing.tags ? existing.tags.join(', ') : '')}" placeholder="e.g., OSCE Static, X-Ray, High-Yield"/>
        </div>

        <div class="form-group" style="justify-content:flex-end;">
          <label style="display:inline-flex;align-items:center;gap:8px;cursor:pointer;padding:8px 10px;border:1px solid var(--border-subtle);border-radius:var(--radius-sm);background:var(--bg-surface-2);">
            <input type="checkbox" name="flagged" ${existing && existing.flagged ? 'checked' : ''} style="width:16px;height:16px;accent-color:var(--warning-600);"/>
            <span style="font-size:13px;font-weight:500;">Flag card to revisit anytime</span>
          </label>
        </div>
      </form>
    `;

    const dlg = MedTrack.App.openModal({
      title: existing ? 'Edit Flashcard' : 'Create Custom Flashcard',
      size: 'lg',
      body: html,
      confirmText: existing ? 'Save Flashcard' : 'Add Flashcard',
      onConfirm: async (modalEl) => {
        const fd = new FormData(modalEl.querySelector('#fc-form'));
        const front = String(fd.get('front') || '').trim();
        const back = String(fd.get('back') || '').trim();
        modalEl.querySelector('[data-err="front"]').textContent = '';
        modalEl.querySelector('[data-err="back"]').textContent = '';
        let ok = true;
        if (!front && !frontImage) { modalEl.querySelector('[data-err="front"]').textContent = 'Enter a front question or attach a front image.'; ok = false; }
        if (!back && !backImage) { modalEl.querySelector('[data-err="back"]').textContent = 'Enter a back answer or attach a back image.'; ok = false; }
        if (!ok) return false;

        const tags = String(fd.get('tags') || '').split(',').map((t) => t.trim()).filter(Boolean);
        const item = Object.assign(
          {
            id: uid('fc'),
            easeFactor: 2.5,
            interval: 0,
            repetitions: 0,
            lapses: 0,
            lastRating: null,
            nextReviewDate: toISODate(),
            lastReviewedAt: null,
            totalReviews: 0,
            correctReviews: 0,
          },
          existing || {},
          {
            subjectId: String(fd.get('subjectId')),
            topicId: String(fd.get('topicId') || ''),
            front: front || 'Identify the clinical image:',
            back: back || '',
            frontImage,
            backImage,
            flagged: fd.get('flagged') === 'on',
            tags,
          }
        );
        await state.saveItem('flashcards', item);
        MedTrack.Utils.toast(existing ? 'Flashcard updated' : 'Flashcard created', 'success');
        if (onDone) onDone();
        return true;
      },
    });

    const subSel = dlg.querySelector('#fc-modal-sub');
    const topSel = dlg.querySelector('#fc-modal-top');
    subSel.addEventListener('change', () => { topSel.innerHTML = buildTopics(subSel.value, ''); });

    function wireImageZone(side) {
      const zone = dlg.querySelector(`#fc-drop-${side}`);
      const fileInp = dlg.querySelector(`#fc-file-${side}`);
      const prevEl = dlg.querySelector(`#fc-prev-${side}`);
      const clrBtn = dlg.querySelector(`#fc-clr-${side}`);

      const getVal = () => (side === 'front' ? frontImage : backImage);
      const setVal = (v) => {
        if (side === 'front') frontImage = v;
        else backImage = v;
        renderPrev();
      };

      const renderPrev = () => {
        const v = getVal();
        prevEl.innerHTML = v ? `<img src="${v}" style="max-width:100%;max-height:110px;border-radius:5px;object-fit:contain;border:1px solid var(--border-subtle);"/>` : '';
        clrBtn.style.display = v ? 'inline-flex' : 'none';
      };
      renderPrev();

      const handleFile = async (file) => {
        if (!file || !file.type.startsWith('image/')) return;
        if (file.size > 8 * 1024 * 1024) {
          MedTrack.Utils.toast('Image must be under 8 MB.', 'warning');
          return;
        }
        const dataUrl = await compressImageFile(file);
        setVal(dataUrl);
        MedTrack.Utils.toast(`${side === 'front' ? 'Front' : 'Back'} image added`, 'success');
      };

      fileInp.addEventListener('change', (e) => {
        if (e.target.files && e.target.files[0]) handleFile(e.target.files[0]);
      });
      clrBtn.addEventListener('click', () => { fileInp.value = ''; setVal(''); });

      zone.addEventListener('paste', (e) => {
        const items = e.clipboardData && e.clipboardData.items;
        if (!items) return;
        for (const it of items) {
          if (it.type && it.type.startsWith('image/')) {
            e.preventDefault();
            handleFile(it.getAsFile());
            break;
          }
        }
      });

      zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('dragover'); });
      zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
      zone.addEventListener('drop', (e) => {
        e.preventDefault();
        zone.classList.remove('dragover');
        const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
        if (f) handleFile(f);
      });
    }

    wireImageZone('front');
    wireImageZone('back');
  }

  function openExportModal(filteredCards) {
    const state = MedTrack.State;
    const html = `
      <div style="display:flex;flex-direction:column;gap:14px;">
        <p style="font-size:13.5px;color:var(--text-secondary);">Export your flashcards (JSON preserves all embedded images, flags, and spaced repetition data).</p>
        <div class="form-group">
          <label class="form-label">Scope</label>
          <select class="form-select" id="fc-exp-scope">
            <option value="all">All Flashcards (${state.data.flashcards.length})</option>
            <option value="filtered">Currently Filtered (${filteredCards.length})</option>
          </select>
        </div>
        <div style="display:flex;gap:10px;">
          <button class="btn btn-primary" id="fc-exp-json" style="flex:1;">Export as JSON (With Images & Flags)</button>
          <button class="btn btn-secondary" id="fc-exp-csv" style="flex:1;">Export as CSV (Text / Anki)</button>
        </div>
      </div>
    `;
    const dlg = MedTrack.App.openModal({
      title: 'Export Flashcards',
      body: html,
      hideConfirm: true,
      cancelText: 'Close',
    });

    const getSet = () => dlg.querySelector('#fc-exp-scope').value === 'filtered' ? filteredCards : state.data.flashcards;

    dlg.querySelector('#fc-exp-json').addEventListener('click', () => {
      const list = getSet();
      const payload = {
        app: 'MEDTRACK',
        type: 'flashcards',
        exportedAt: new Date().toISOString(),
        cards: list.map((c) => Object.assign({}, c, {
          subjectName: (state.getSubject(c.subjectId) || {}).name || '',
          topicTitle: (state.getTopic(c.topicId) || {}).title || '',
        })),
      };
      MedTrack.Utils.downloadFile(`medtrack-flashcards-${MedTrack.Utils.toISODate()}.json`, JSON.stringify(payload, null, 2));
      MedTrack.Utils.toast(`Exported ${list.length} flashcards (JSON)`, 'success');
    });

    dlg.querySelector('#fc-exp-csv').addEventListener('click', () => {
      const list = getSet();
      const rows = list.map((c) => [
        (state.getSubject(c.subjectId) || {}).name || '',
        (state.getTopic(c.topicId) || {}).title || '',
        c.front,
        c.back,
        (c.tags || []).join(';'),
      ]);
      const csv = MedTrack.Utils.toCSV(['Subject', 'Topic', 'Front', 'Back', 'Tags'], rows);
      MedTrack.Utils.downloadFile(`medtrack-flashcards-${MedTrack.Utils.toISODate()}.csv`, csv, 'text/csv;charset=utf-8');
      MedTrack.Utils.toast(`Exported ${list.length} flashcards (CSV)`, 'success');
    });
  }

  // Parse HTML Flashcard Files (supports embedded base64 images & common HTML flashcard templates)
  function parseHtmlFlashcards(htmlText) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlText, 'text/html');
    const results = [];
    let skippedLocalImgs = 0;

    const pickImg = (el) => {
      if (!el) return '';
      const img = el.querySelector('img');
      if (!img) return '';
      const src = (img.getAttribute('src') || '').trim();
      if (src.startsWith('data:image/') || src.startsWith('http://') || src.startsWith('https://')) {
        return src;
      }
      if (src) skippedLocalImgs += 1;
      return '';
    };

    const cleanText = (el) => (el ? el.textContent.replace(/\s+\n/g, '\n').replace(/[ \t]+/g, ' ').trim() : '');

    // Pattern 1: DOM flashcard blocks (.flashcard, .flip-card, .card)
    const cardEls = doc.querySelectorAll('.flashcard, .flip-card, .fc-card, [data-flashcard]');
    cardEls.forEach((el) => {
      const frontEl = el.querySelector('.front, .flashcard-front, .flip-card-front, .question, [data-front]');
      const backEl = el.querySelector('.back, .flashcard-back, .flip-card-back, .answer, [data-back]');
      if (!frontEl && !backEl) return;
      const front = cleanText(frontEl);
      const back = cleanText(backEl);
      const frontImage = pickImg(frontEl);
      const backImage = pickImg(backEl);
      if ((front || frontImage) && (back || backImage)) {
        results.push({ front: front || 'Identify the image:', back: back || '', frontImage, backImage });
      }
    });

    // Pattern 2: <details><summary>Question</summary>Answer</details>
    if (!results.length) {
      doc.querySelectorAll('details').forEach((det) => {
        const sum = det.querySelector('summary');
        if (!sum) return;
        const clone = det.cloneNode(true);
        const sClone = clone.querySelector('summary');
        if (sClone) sClone.remove();
        const front = cleanText(sum);
        const back = cleanText(clone);
        const frontImage = pickImg(sum);
        const backImage = pickImg(clone);
        if ((front || frontImage) && (back || backImage)) {
          results.push({ front, back, frontImage, backImage });
        }
      });
    }

    // Pattern 3: Embedded JSON array in <script> (supports ALL_CARDS, CARDS, cards, flashcards, deck, DATA)
    if (!results.length) {
      const extractJsonArrayAt = (str, startBracketIdx) => {
        let depth = 0;
        let inStr = false;
        let quote = '';
        let esc = false;
        for (let i = startBracketIdx; i < str.length; i++) {
          const ch = str[i];
          if (inStr) {
            if (esc) { esc = false; continue; }
            if (ch === '\\') { esc = true; continue; }
            if (ch === quote) inStr = false;
          } else {
            if (ch === '"' || ch === "'") { inStr = true; quote = ch; }
            else if (ch === '[') depth += 1;
            else if (ch === ']') {
              depth -= 1;
              if (depth === 0) return str.slice(startBracketIdx, i + 1);
            }
          }
        }
        return null;
      };

      const scripts = Array.from(doc.querySelectorAll('script')).map((s) => s.textContent || '');
      const varRegex = /(?:const|let|var)\s+(?:ALL_CARDS|CARDS|cards|flashcards|deck|FLASHCARDS|DATA)\s*=\s*\[/g;
      for (const sc of scripts) {
        varRegex.lastIndex = 0;
        let m;
        while ((m = varRegex.exec(sc)) !== null) {
          const bracketIdx = m.index + m[0].length - 1;
          const arrStr = extractJsonArrayAt(sc, bracketIdx);
          if (!arrStr) continue;
          try {
            const parsed = JSON.parse(arrStr);
            if (!Array.isArray(parsed) || !parsed.length) continue;
            for (const c of parsed) {
              if (!c || typeof c !== 'object') continue;
              const f = c.front || c.question || c.q || '';
              let b = c.back || c.answer || c.a || '';
              if (c.tip) b = (b ? b + '\n\n' : '') + 'Tip: ' + String(c.tip).trim();
              let fi = c.frontImage || c.front_image || c.img || c.image || '';
              if (!fi && Array.isArray(c.imgs) && c.imgs[0]) fi = c.imgs[0];
              if (!fi && Array.isArray(c.images) && c.images[0]) fi = c.images[0];
              const bi = c.backImage || c.back_image || '';
              const cat = c.category || c.cat || c.t || c.s || '';
              if ((f || fi) && (b || bi)) {
                results.push({
                  front: String(f || 'Identify the image:').trim(),
                  back: String(b || '').trim(),
                  frontImage: (String(fi).startsWith('data:image/') || String(fi).startsWith('http')) ? String(fi) : '',
                  backImage: (String(bi).startsWith('data:image/') || String(bi).startsWith('http')) ? String(bi) : '',
                  tags: cat ? [String(cat).trim()] : [],
                });
              }
            }
            if (results.length) break;
          } catch (_) {}
        }
        if (results.length) break;
      }
    }

    return { cards: results, skippedLocalImgs };
  }

  function openImportModal(onDone) {
    const { escapeHtml, uid, toISODate, readFileAsText, parseCSV } = MedTrack.Utils;
    const state = MedTrack.State;
    const subjects = state.data.subjects;

    const html = `
      <div style="display:flex;flex-direction:column;gap:14px;">
        <p style="font-size:13px;color:var(--text-secondary);">
          Import flashcards from <strong>.json</strong> (recommended — supports embedded images & flags), <strong>.html</strong> flashcard files (with embedded base64/URL images), or <strong>.csv</strong> files.
        </p>
        <div class="form-group">
          <label class="form-label">Subject for Imported Cards</label>
          <select class="form-select" id="fc-imp-sub">
            ${subjects.map((s) => `<option value="${s.id}" ${ui.subjectFilter === s.id ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Topic (Optional)</label>
          <select class="form-select" id="fc-imp-top">
            <option value="">— General —</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label">Select JSON, HTML, or CSV File <span class="req">*</span></label>
          <input type="file" class="form-input" id="fc-imp-file" accept=".json,.csv,.html,.htm,text/csv,application/json,text/html"/>
          <div class="form-error" id="fc-imp-err"></div>
        </div>
      </div>
    `;

    const dlgRef = MedTrack.App.openModal({
      title: 'Import Flashcards (JSON / HTML / CSV)',
      body: html,
      confirmText: 'Import Cards',
      onConfirm: async (dlg) => {
        const fileInput = dlg.querySelector('#fc-imp-file');
        const errEl = dlg.querySelector('#fc-imp-err');
        errEl.textContent = '';
        if (!fileInput.files || !fileInput.files[0]) {
          errEl.textContent = 'Please select a JSON, HTML, or CSV file.';
          return false;
        }
        const file = fileInput.files[0];
        const fallbackSub = dlg.querySelector('#fc-imp-sub').value;
        const fallbackTop = dlg.querySelector('#fc-imp-top').value;

        try {
          const text = await readFileAsText(file);
          const imported = [];
          const findSub = (name) => {
            if (!name) return fallbackSub;
            const found = state.data.subjects.find((s) => s.name.toLowerCase() === name.trim().toLowerCase());
            return found ? found.id : fallbackSub;
          };
          const findTop = (title, subId) => {
            if (!title) return fallbackTop || '';
            const found = state.data.topics.find((t) => t.subjectId === subId && t.title.toLowerCase() === title.trim().toLowerCase());
            return found ? found.id : (fallbackTop || '');
          };

          const lowerName = file.name.toLowerCase();
          if (lowerName.endsWith('.json')) {
            const parsed = JSON.parse(text);
            const arr = Array.isArray(parsed) ? parsed : (parsed.cards || parsed.flashcards || []);
            if (!Array.isArray(arr) || !arr.length) throw new Error('No flashcards found in JSON file.');
            for (const c of arr) {
              const front = String(c.front || c.question || '').trim();
              const back = String(c.back || c.answer || '').trim();
              const frontImage = String(c.frontImage || c.front_image || c.image || c.img || '');
              const backImage = String(c.backImage || c.back_image || '');
              if ((!front && !frontImage) || (!back && !backImage)) continue;
              const sid = state.getSubject(c.subjectId) ? c.subjectId : findSub(c.subjectName);
              const tid = state.getTopic(c.topicId) ? c.topicId : findTop(c.topicTitle, sid);
              imported.push({
                id: uid('fc'),
                subjectId: sid,
                topicId: tid,
                front: front || 'Identify the image:',
                back,
                frontImage,
                backImage,
                flagged: !!c.flagged,
                tags: Array.isArray(c.tags) ? c.tags : [],
                easeFactor: Number(c.easeFactor || 2.5),
                interval: Number(c.interval || 0),
                repetitions: Number(c.repetitions || 0),
                lapses: Number(c.lapses || 0),
                lastRating: c.lastRating || null,
                nextReviewDate: c.nextReviewDate || toISODate(),
                lastReviewedAt: c.lastReviewedAt || null,
                totalReviews: Number(c.totalReviews || 0),
                correctReviews: Number(c.correctReviews || 0),
              });
            }
          } else if (lowerName.endsWith('.html') || lowerName.endsWith('.htm')) {
            const { cards: htmlCards, skippedLocalImgs } = parseHtmlFlashcards(text);
            if (!htmlCards.length) {
              throw new Error('Could not detect flashcard elements in this HTML file. Export/generate as MEDTRACK JSON with embedded base64 images for guaranteed import.');
            }
            for (const hc of htmlCards) {
              imported.push({
                id: uid('fc'),
                subjectId: fallbackSub,
                topicId: fallbackTop || '',
                front: hc.front,
                back: hc.back,
                frontImage: hc.frontImage || '',
                backImage: hc.backImage || '',
                flagged: false,
                tags: ['Imported HTML'],
                easeFactor: 2.5,
                interval: 0,
                repetitions: 0,
                lapses: 0,
                lastRating: null,
                nextReviewDate: toISODate(),
                lastReviewedAt: null,
                totalReviews: 0,
                correctReviews: 0,
              });
            }
            if (skippedLocalImgs > 0) {
              MedTrack.Utils.toast(`Note: ${skippedLocalImgs} relative local images could not be read by browser security; embed images as Base64/JSON for automatic image import.`, 'warning', 5500);
            }
          } else {
            const rows = parseCSV(text);
            if (!rows.length) throw new Error('CSV file is empty.');
            const hasHeader = rows[0].some((h) => /front|question/i.test(h));
            const startIdx = hasHeader ? 1 : 0;
            for (let i = startIdx; i < rows.length; i++) {
              const r = rows[i];
              let subName = '', topTitle = '', front = '', back = '', tags = [], frontImage = '', backImage = '';
              if (r.length >= 4) {
                [subName, topTitle, front, back] = r;
                tags = (r[4] || '').split(/[;,]/).map((x) => x.trim()).filter(Boolean);
                frontImage = (r[5] || '').trim();
                backImage = (r[6] || '').trim();
              } else if (r.length >= 2) {
                [front, back] = r;
              }
              if (!front || !back) continue;
              const sid = findSub(subName);
              imported.push({
                id: uid('fc'),
                subjectId: sid,
                topicId: findTop(topTitle, sid),
                front: front.trim(),
                back: back.trim(),
                frontImage,
                backImage,
                flagged: false,
                tags,
                easeFactor: 2.5,
                interval: 0,
                repetitions: 0,
                lapses: 0,
                lastRating: null,
                nextReviewDate: toISODate(),
                lastReviewedAt: null,
                totalReviews: 0,
                correctReviews: 0,
              });
            }
          }

          if (!imported.length) throw new Error('No valid flashcards were found in the selected file.');
          await state.bulkSave('flashcards', imported);
          MedTrack.Utils.toast(`Imported ${imported.length} flashcards successfully!`, 'success');
          if (onDone) onDone();
          return true;
        } catch (err) {
          errEl.textContent = err.message || 'Failed to parse file.';
          return false;
        }
      },
    });

    const impSub = dlgRef.querySelector('#fc-imp-sub');
    const impTop = dlgRef.querySelector('#fc-imp-top');
    const fillImpTopics = () => {
      const tops = state.data.topics.filter((t) => t.subjectId === impSub.value);
      impTop.innerHTML = '<option value="">— General —</option>' + tops.map((t) => `<option value="${t.id}">${escapeHtml(t.title)}</option>`).join('');
    };
    fillImpTopics();
    impSub.addEventListener('change', fillImpTopics);
  }

  MedTrack.Views = MedTrack.Views || {};
  MedTrack.Views.Flashcards = { render, cleanup: detachKeys };
})(window);
