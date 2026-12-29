/* ==========================================================================
   MEDTRACK – Core Utilities, Date Helpers, Markdown, CSV & Toasts
   ========================================================================== */
(function (global) {
  'use strict';

  const MedTrack = (global.MedTrack = global.MedTrack || {});

  function uid(prefix = 'id') {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      return `${prefix}_${global.crypto.randomUUID().slice(0, 12)}`;
    }
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function toISODate(date = new Date()) {
    const d = date instanceof Date ? date : new Date(date);
    if (isNaN(d.getTime())) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function parseISODate(iso) {
    if (!iso) return null;
    const parts = String(iso).slice(0, 10).split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return null;
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function addDays(isoOrDate, days) {
    const d = typeof isoOrDate === 'string' ? parseISODate(isoOrDate) : new Date(isoOrDate);
    if (!d) return toISODate();
    d.setDate(d.getDate() + Number(days || 0));
    return toISODate(d);
  }

  function daysBetween(isoA, isoB) {
    const a = parseISODate(isoA);
    const b = parseISODate(isoB);
    if (!a || !b) return 0;
    return Math.round((b.getTime() - a.getTime()) / 86400000);
  }

  function formatDate(iso, opts = { month: 'short', day: 'numeric', year: 'numeric' }) {
    if (!iso) return '—';
    const d = parseISODate(iso) || new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.toLocaleDateString(undefined, opts);
  }

  function formatRelativeDate(iso) {
    if (!iso) return 'No date';
    const today = toISODate();
    const diff = daysBetween(today, iso);
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Tomorrow';
    if (diff === -1) return 'Yesterday';
    if (diff < -1) return `${Math.abs(diff)}d overdue`;
    if (diff <= 7) return `In ${diff} days`;
    return formatDate(iso, { month: 'short', day: 'numeric' });
  }

  function formatMinutes(mins) {
    const m = Math.round(Number(mins) || 0);
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    const r = m % 60;
    return r ? `${h}h ${r}m` : `${h}h`;
  }

  function formatTimer(seconds) {
    const s = Math.max(0, Math.floor(seconds || 0));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    if (hrs > 0) {
      return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function renderMarkdown(md) {
    if (!md) return '<p class="text-muted">No content yet.</p>';
    const lines = String(md).replace(/\r\n/g, '\n').split('\n');
    let html = '';
    let inUl = false;
    let inOl = false;

    const closeLists = () => {
      if (inUl) { html += '</ul>'; inUl = false; }
      if (inOl) { html += '</ol>'; inOl = false; }
    };

    const inline = (text) => {
      let s = escapeHtml(text);
      s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
      s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
      return s;
    };

    for (const rawLine of lines) {
      const line = rawLine.trimEnd();
      if (!line.trim()) {
        closeLists();
        continue;
      }
      if (/^###\s+/.test(line)) {
        closeLists();
        html += `<h3>${inline(line.replace(/^###\s+/, ''))}</h3>`;
      } else if (/^##\s+/.test(line)) {
        closeLists();
        html += `<h2>${inline(line.replace(/^##\s+/, ''))}</h2>`;
      } else if (/^#\s+/.test(line)) {
        closeLists();
        html += `<h1>${inline(line.replace(/^#\s+/, ''))}</h1>`;
      } else if (/^>\s?/.test(line)) {
        closeLists();
        html += `<blockquote>${inline(line.replace(/^>\s?/, ''))}</blockquote>`;
      } else if (/^[-*]\s+/.test(line)) {
        if (inOl) { html += '</ol>'; inOl = false; }
        if (!inUl) { html += '<ul>'; inUl = true; }
        html += `<li>${inline(line.replace(/^[-*]\s+/, ''))}</li>`;
      } else if (/^\d+\.\s+/.test(line)) {
        if (inUl) { html += '</ul>'; inUl = false; }
        if (!inOl) { html += '<ol>'; inOl = true; }
        html += `<li>${inline(line.replace(/^\d+\.\s+/, ''))}</li>`;
      } else {
        closeLists();
        html += `<p>${inline(line)}</p>`;
      }
    }
    closeLists();
    return html;
  }

  function downloadFile(filename, content, mime = 'application/json') {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  }

  function readFileAsText(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read text file'));
      reader.readAsText(file);
    });
  }

  function formatBytes(bytes) {
    const b = Number(bytes) || 0;
    if (b < 1024) return `${b} B`;
    if (b < 1048576) return `${(b / 1024).toFixed(1)} KB`;
    return `${(b / 1048576).toFixed(2)} MB`;
  }

  function toCSV(headers, rows) {
    const esc = (v) => {
      const s = String(v == null ? '' : v);
      if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
      return s;
    };
    const lines = [headers.map(esc).join(',')];
    for (const r of rows) {
      lines.push(r.map(esc).join(','));
    }
    return lines.join('\r\n');
  }

  function parseCSV(text) {
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;
    const s = String(text || '');
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (inQuotes) {
        if (c === '"' && s[i + 1] === '"') {
          field += '"';
          i++;
        } else if (c === '"') {
          inQuotes = false;
        } else {
          field += c;
        }
      } else {
        if (c === '"') {
          inQuotes = true;
        } else if (c === ',') {
          row.push(field);
          field = '';
        } else if (c === '\n') {
          row.push(field.replace(/\r$/, ''));
          if (row.some((cell) => cell.trim() !== '')) rows.push(row);
          row = [];
          field = '';
        } else {
          field += c;
        }
      }
    }
    if (field.length > 0 || row.length > 0) {
      row.push(field.replace(/\r$/, ''));
      if (row.some((cell) => cell.trim() !== '')) rows.push(row);
    }
    return rows;
  }

  function toast(message, type = 'info', duration = 3200) {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateX(12px)';
      el.style.transition = 'all 180ms ease';
      setTimeout(() => el.remove(), 200);
    }, duration);
  }

  function getGreeting() {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }

  function getInitials(name) {
    const parts = String(name || 'MS').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'MS';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function validateRequired(fields) {
    const errors = {};
    for (const [key, { value, label, min, max }] of Object.entries(fields)) {
      const str = String(value == null ? '' : value).trim();
      if (!str) {
        errors[key] = `${label} is required.`;
      } else if (min != null && Number(value) < min) {
        errors[key] = `${label} must be at least ${min}.`;
      } else if (max != null && Number(value) > max) {
        errors[key] = `${label} must be at most ${max}.`;
      }
    }
    return errors;
  }

  MedTrack.Utils = {
    uid,
    toISODate,
    parseISODate,
    addDays,
    daysBetween,
    formatDate,
    formatRelativeDate,
    formatMinutes,
    formatTimer,
    escapeHtml,
    renderMarkdown,
    downloadFile,
    readFileAsDataURL,
    readFileAsText,
    formatBytes,
    toCSV,
    parseCSV,
    toast,
    getGreeting,
    getInitials,
    shuffle,
    validateRequired,
  };
})(window);
