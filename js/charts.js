/* ==========================================================================
   MEDTRACK – Bespoke Interactive SVG Charts Engine (Zero External CDN)
   ========================================================================== */
(function (global) {
  'use strict';

  const MedTrack = (global.MedTrack = global.MedTrack || {});

  function bindTooltips(container) {
    const tooltip = container.querySelector('.chart-tooltip');
    if (!tooltip) return;
    container.querySelectorAll('[data-tip]').forEach((el) => {
      el.addEventListener('mouseenter', () => {
        tooltip.innerHTML = el.getAttribute('data-tip');
        tooltip.style.opacity = '1';
      });
      el.addEventListener('mousemove', (e) => {
        const rect = container.getBoundingClientRect();
        const x = Math.min(rect.width - 140, Math.max(8, e.clientX - rect.left + 12));
        const y = Math.max(4, e.clientY - rect.top - 34);
        tooltip.style.left = `${x}px`;
        tooltip.style.top = `${y}px`;
      });
      el.addEventListener('mouseleave', () => {
        tooltip.style.opacity = '0';
      });
    });
  }

  function renderBarChart(container, { labels, values, unit = '', color = '#0D9488', goalValue = null, goalLabel = '', height = 220 }) {
    const { escapeHtml } = MedTrack.Utils;
    if (!labels || !labels.length) {
      container.innerHTML = '<div class="empty-state">No data available for this range yet.</div>';
      return;
    }

    const w = 560;
    const h = height;
    const padL = 42;
    const padR = 16;
    const padT = 18;
    const padB = 34;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const maxVal = Math.max(1, ...values, goalValue || 0) * 1.15;

    const barSlot = plotW / labels.length;
    const barW = Math.min(36, Math.max(10, barSlot * 0.56));

    let gridSvg = '';
    const ticks = 4;
    for (let i = 0; i <= ticks; i++) {
      const val = (maxVal / ticks) * i;
      const y = padT + plotH - (val / maxVal) * plotH;
      gridSvg += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}" stroke="var(--border-subtle)" stroke-width="1"/>`;
      gridSvg += `<text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="10.5" fill="var(--text-muted)">${val >= 10 ? Math.round(val) : val.toFixed(1)}</text>`;
    }

    let goalSvg = '';
    if (goalValue && goalValue > 0) {
      const gy = padT + plotH - (goalValue / maxVal) * plotH;
      goalSvg = `
        <line x1="${padL}" y1="${gy.toFixed(1)}" x2="${w - padR}" y2="${gy.toFixed(1)}" stroke="#D97706" stroke-width="1.4" stroke-dasharray="5 4"/>
        <text x="${w - padR - 4}" y="${(gy - 5).toFixed(1)}" text-anchor="end" font-size="10" font-weight="600" fill="#D97706">${escapeHtml(goalLabel || `Goal: ${goalValue}${unit}`)}</text>
      `;
    }

    let barsSvg = '';
    labels.forEach((lbl, i) => {
      const v = Number(values[i] || 0);
      const bh = Math.max(v > 0 ? 3 : 0, (v / maxVal) * plotH);
      const x = padL + i * barSlot + (barSlot - barW) / 2;
      const y = padT + plotH - bh;
      const tip = escapeHtml(`<strong>${lbl}</strong>: ${v}${unit}`);
      barsSvg += `
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}"
              rx="4" fill="${color}" opacity="0.92" style="cursor:pointer" data-tip="${tip}"/>
        <text x="${(x + barW / 2).toFixed(1)}" y="${h - 12}" text-anchor="middle" font-size="10.5" fill="var(--text-secondary)">${escapeHtml(lbl)}</text>
      `;
    });

    container.innerHTML = `
      <div class="chart-container">
        <svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}" preserveAspectRatio="xMidYMid meet">
          ${gridSvg}
          ${barsSvg}
          ${goalSvg}
        </svg>
        <div class="chart-tooltip"></div>
      </div>
    `;
    bindTooltips(container);
  }

  function renderLineChart(container, { points, unit = '%', color = '#0D9488', maxY = 100, height = 220 }) {
    const { escapeHtml } = MedTrack.Utils;
    if (!points || !points.length) {
      container.innerHTML = '<div class="empty-state">Complete a quiz to track performance trends over time.</div>';
      return;
    }

    const w = 560;
    const h = height;
    const padL = 42;
    const padR = 24;
    const padT = 18;
    const padB = 34;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const yMax = Math.max(maxY, ...points.map((p) => p.value));

    let gridSvg = '';
    for (let i = 0; i <= 4; i++) {
      const val = (yMax / 4) * i;
      const y = padT + plotH - (val / yMax) * plotH;
      gridSvg += `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}" stroke="var(--border-subtle)" stroke-width="1"/>`;
      gridSvg += `<text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="10.5" fill="var(--text-muted)">${Math.round(val)}${unit}</text>`;
    }

    const coords = points.map((p, idx) => {
      const x = points.length === 1 ? padL + plotW / 2 : padL + (idx / (points.length - 1)) * plotW;
      const y = padT + plotH - (p.value / yMax) * plotH;
      return { x, y, p };
    });

    const linePath = coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
    const areaPath = coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

    let dotsSvg = '';
    coords.forEach((c) => {
      const tip = escapeHtml(`<strong>${c.p.title || c.p.label}</strong> (${c.p.label}): ${c.p.value}${unit}`);
      dotsSvg += `
        <circle cx="${c.x.toFixed(1)}" cy="${c.y.toFixed(1)}" r="5" fill="var(--bg-surface)" stroke="${color}" stroke-width="2.5" style="cursor:pointer" data-tip="${tip}"/>
        <text x="${c.x.toFixed(1)}" y="${h - 12}" text-anchor="middle" font-size="10.5" fill="var(--text-secondary)">${escapeHtml(c.p.label)}</text>
      `;
    });

    container.innerHTML = `
      <div class="chart-container">
        <svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}">
          ${gridSvg}
          ${areaPath ? `<path d="${areaPath}" fill="${color}" opacity="0.11"/>` : ''}
          ${coords.length > 1 ? `<path d="${linePath}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>` : ''}
          ${dotsSvg}
        </svg>
        <div class="chart-tooltip"></div>
      </div>
    `;
    bindTooltips(container);
  }

  function renderDonutChart(container, { segments, centerLabel = '', centerSub = '', size = 168 }) {
    const { escapeHtml } = MedTrack.Utils;
    const total = segments.reduce((s, seg) => s + (Number(seg.value) || 0), 0);
    const r = 60;
    const cx = 84;
    const cy = 84;
    const circ = 2 * Math.PI * r;

    let offset = 0;
    let ringsSvg = '';
    if (total === 0) {
      ringsSvg = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--bg-surface-3)" stroke-width="18"/>`;
    } else {
      for (const seg of segments) {
        if (!seg.value) continue;
        const frac = seg.value / total;
        const dash = frac * circ;
        const tip = escapeHtml(`<strong>${seg.label}</strong>: ${seg.value} (${Math.round(frac * 100)}%)`);
        ringsSvg += `
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${seg.color}" stroke-width="18"
                  stroke-dasharray="${dash.toFixed(2)} ${(circ - dash).toFixed(2)}"
                  stroke-dashoffset="${(-offset).toFixed(2)}"
                  transform="rotate(-90 ${cx} ${cy})"
                  style="cursor:pointer" data-tip="${tip}"/>
        `;
        offset += dash;
      }
    }

    const legendHtml = segments.map((seg) => {
      const pct = total ? Math.round((seg.value / total) * 100) : 0;
      return `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12.5px;">
          <span style="display:flex;align-items:center;gap:7px;color:var(--text-secondary);">
            <span style="width:10px;height:10px;border-radius:3px;background:${seg.color};flex-shrink:0;"></span>
            ${escapeHtml(seg.label)}
          </span>
          <strong class="tabular-nums" style="color:var(--text-primary);">${seg.value} <span style="font-weight:400;color:var(--text-muted);">(${pct}%)</span></strong>
        </div>
      `;
    }).join('');

    container.innerHTML = `
      <div class="chart-container" style="display:flex;align-items:center;gap:22px;flex-wrap:wrap;">
        <svg viewBox="0 0 168 168" width="${size}" height="${size}" style="flex-shrink:0;">
          ${ringsSvg}
          <text x="${cx}" y="${cy - 2}" text-anchor="middle" font-size="22" font-weight="700" fill="var(--text-primary)">${escapeHtml(centerLabel)}</text>
          <text x="${cx}" y="${cy + 16}" text-anchor="middle" font-size="11" fill="var(--text-muted)">${escapeHtml(centerSub)}</text>
        </svg>
        <div style="flex:1;min-width:150px;display:flex;flex-direction:column;gap:8px;">
          ${legendHtml}
        </div>
        <div class="chart-tooltip"></div>
      </div>
    `;
    bindTooltips(container);
  }

  MedTrack.Charts = {
    renderBarChart,
    renderLineChart,
    renderDonutChart,
  };
})(window);
