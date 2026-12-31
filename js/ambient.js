/* ==========================================================================
   MEDTRACK – Clean Snowfall Renderer (Winter Frost Theme Only)
   Renders crisp, realistic pure-white falling snowflakes with gentle drift.
   Zero colored orbs, zero foreground clutter, pauses automatically when hidden.
   ========================================================================== */
(function (global) {
  'use strict';

  const MedTrack = (global.MedTrack = global.MedTrack || {});

  let canvas = null;
  let ctx = null;
  let rafId = null;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let activePalette = '';
  let activeEnabled = true;
  let flakes = [];
  let lastFrameAt = 0;

  function ensureCanvas() {
    if (canvas && document.body.contains(canvas)) return canvas;
    canvas = document.getElementById('medtrack-ambient-fx');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'medtrack-ambient-fx';
      canvas.setAttribute('aria-hidden', 'true');
      canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:45;display:block;';
      document.body.appendChild(canvas);
    }
    ctx = canvas.getContext('2d');
    resize();
    return canvas;
  }

  function resize() {
    if (!canvas) return;
    dpr = Math.min(2, global.devicePixelRatio || 1);
    width = global.innerWidth || 1280;
    height = global.innerHeight || 800;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function seedSnowflakes() {
    flakes = [];
    const scale = Math.max(0.55, Math.min(1.2, (width * height) / (1280 * 800)));
    const count = Math.round(85 * scale);
    for (let i = 0; i < count; i++) {
      const isCrystal = Math.random() > 0.78;
      flakes.push({
        x: rand(0, width),
        y: rand(0, height),
        r: isCrystal ? rand(2.4, 4.2) : rand(0.9, 2.3),
        vy: isCrystal ? rand(28, 52) : rand(18, 48),
        vx: rand(-8, 12),
        swayAmp: rand(8, 22),
        swayFreq: rand(0.5, 1.4),
        phase: rand(0, Math.PI * 2),
        rot: rand(0, Math.PI),
        vrot: rand(-0.45, 0.45),
        alpha: isCrystal ? rand(0.55, 0.85) : rand(0.45, 0.88),
        isCrystal,
      });
    }
  }

  function drawSnowCrystal(x, y, r, rot, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
    ctx.lineWidth = 0.9;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(-r, 0);
      ctx.lineTo(r, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  function frame(ts) {
    if (!activeEnabled || activePalette !== 'winter_frost' || document.hidden) {
      rafId = null;
      return;
    }
    const dt = lastFrameAt ? Math.min(0.05, (ts - lastFrameAt) / 1000) : 0.016;
    lastFrameAt = ts;
    const t = ts / 1000;

    ctx.clearRect(0, 0, width, height);

    for (const f of flakes) {
      f.y += f.vy * dt;
      f.x += (f.vx + Math.sin(t * f.swayFreq + f.phase) * f.swayAmp) * dt;
      f.rot += f.vrot * dt;

      if (f.y > height + 10) {
        f.y = -10;
        f.x = rand(0, width);
      }
      if (f.x > width + 14) f.x = -14;
      if (f.x < -14) f.x = width + 14;

      if (f.isCrystal) {
        drawSnowCrystal(f.x, f.y, f.r, f.rot, f.alpha);
      } else {
        ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    rafId = global.requestAnimationFrame(frame);
  }

  function stop() {
    if (rafId) {
      global.cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (ctx && canvas) ctx.clearRect(0, 0, width, height);
    if (canvas) canvas.style.display = 'none';
  }

  function refresh() {
    const root = document.documentElement;
    const palette = root.getAttribute('data-palette') || 'teal_navy';
    const settings = (MedTrack.State && MedTrack.State.data && MedTrack.State.data.settings) || {};
    const enabled = settings.ambientFx !== false;

    activeEnabled = enabled;
    root.setAttribute('data-ambient-fx', enabled ? 'on' : 'off');

    if (!enabled || palette !== 'winter_frost') {
      activePalette = palette;
      stop();
      return;
    }

    ensureCanvas();
    canvas.style.display = 'block';
    if (activePalette !== 'winter_frost' || flakes.length === 0) {
      activePalette = 'winter_frost';
      seedSnowflakes();
    }
    if (!rafId && !document.hidden) {
      lastFrameAt = 0;
      rafId = global.requestAnimationFrame(frame);
    }
  }

  global.addEventListener('resize', () => {
    if (canvas && activeEnabled && activePalette === 'winter_frost') {
      resize();
      seedSnowflakes();
    }
  });

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (rafId) { global.cancelAnimationFrame(rafId); rafId = null; }
      } else if (activeEnabled && activePalette === 'winter_frost') {
        lastFrameAt = 0;
        rafId = global.requestAnimationFrame(frame);
      }
    });
  }

  MedTrack.Ambient = { refresh, stop };
})(window);
