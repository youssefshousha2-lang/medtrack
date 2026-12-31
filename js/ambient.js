/* ==========================================================================
   MEDTRACK – Live Theme Ambient Effects Engine (60fps GPU Canvas Overlay)
   Works identically on PC Desktop App (MEDTRACK.exe), iPhone, Android & Web.
   Never blocks clicks (pointer-events: none) and auto-pauses when tab hidden.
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
  let activeDark = true;
  let activeEnabled = true;
  let particles = [];
  let scanPhase = 0;
  let lastFrameAt = 0;

  const THEMED_FX = new Set([
    'winter_frost',
    'harry_potter',
    'assassins_creed',
    'cyberpunk',
    'crimson_desert',
    'avatar_airbender',
    'gta',
    'liquid_glass',
  ]);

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
    dpr = Math.min(1.5, global.devicePixelRatio || 1);
    width = global.innerWidth || 1280;
    height = global.innerHeight || 800;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function getLiquidTintRgb() {
    const raw = getComputedStyle(document.documentElement).getPropertyValue('--lg-tint-rgb').trim();
    return raw || '56, 189, 248';
  }

  function seedParticles(palette) {
    particles = [];
    const scale = Math.max(0.5, Math.min(1.25, (width * height) / (1280 * 800)));

    if (palette === 'winter_frost') {
      const count = Math.round(78 * scale);
      for (let i = 0; i < count; i++) {
        particles.push({
          x: rand(0, width),
          y: rand(0, height),
          r: rand(1.3, 4.2),
          vy: rand(24, 68),
          vx: rand(-12, 18),
          wobbleAmp: rand(10, 32),
          wobbleFreq: rand(0.6, 1.8),
          phase: rand(0, Math.PI * 2),
          alpha: rand(0.38, 0.92),
          sparkle: Math.random() > 0.72,
        });
      }
    } else if (palette === 'harry_potter') {
      const count = Math.round(52 * scale);
      for (let i = 0; i < count; i++) {
        const isStar = Math.random() > 0.78;
        particles.push({
          x: rand(0, width),
          y: rand(0, height),
          r: isStar ? rand(2.2, 4.0) : rand(1.6, 3.6),
          vy: rand(-14, -36),
          vx: rand(-10, 10),
          phase: rand(0, Math.PI * 2),
          twinkleSpeed: rand(1.6, 4.0),
          alpha: rand(0.35, 0.88),
          isStar,
          hue: Math.random() > 0.22 ? 'gold' : 'amber',
        });
      }
    } else if (palette === 'assassins_creed') {
      const count = Math.round(32 * scale);
      for (let i = 0; i < count; i++) {
        particles.push({
          x: rand(0, width),
          y: rand(0, height),
          size: rand(7, 22),
          vy: rand(-16, -6),
          vx: rand(-8, 12),
          rot: rand(0, Math.PI * 2),
          vrot: rand(-0.4, 0.4),
          alpha: rand(0.14, 0.42),
          phase: rand(0, Math.PI * 2),
          isCrimson: Math.random() > 0.78,
        });
      }
      scanPhase = 0;
    } else if (palette === 'cyberpunk') {
      const count = Math.round(62 * scale);
      const colors = ['#00F0FF', '#FF1E7A', '#FCEE09', '#38BDF8'];
      for (let i = 0; i < count; i++) {
        particles.push({
          x: rand(-60, width + 60),
          y: rand(0, height),
          len: rand(18, 46),
          vy: rand(260, 480),
          vx: rand(-55, -28),
          alpha: rand(0.16, 0.44),
          color: colors[Math.floor(Math.random() * colors.length)],
        });
      }
      scanPhase = 0;
    } else if (palette === 'crimson_desert') {
      const count = Math.round(54 * scale);
      for (let i = 0; i < count; i++) {
        particles.push({
          x: rand(0, width),
          y: rand(0, height),
          r: rand(1.4, 3.4),
          vy: rand(-26, -64),
          vx: rand(8, 34),
          phase: rand(0, Math.PI * 2),
          alpha: rand(0.40, 0.90),
          warm: Math.random() > 0.35,
        });
      }
    } else if (palette === 'avatar_airbender') {
      const count = Math.round(36 * scale);
      for (let i = 0; i < count; i++) {
        const isRibbon = i < Math.round(7 * scale);
        particles.push({
          x: rand(0, width),
          y: rand(0, height),
          r: isRibbon ? rand(44, 96) : rand(1.8, 3.8),
          vx: isRibbon ? rand(38, 82) : rand(16, 44),
          vy: rand(-14, 10),
          phase: rand(0, Math.PI * 2),
          alpha: isRibbon ? rand(0.12, 0.24) : rand(0.32, 0.78),
          isRibbon,
          isGold: Math.random() > 0.65,
        });
      }
    } else if (palette === 'gta') {
      const count = Math.round(28 * scale);
      const colors = ['236, 72, 153', '249, 115, 22', '168, 85, 247', '56, 189, 248'];
      for (let i = 0; i < count; i++) {
        particles.push({
          x: rand(0, width),
          y: rand(0, height),
          r: rand(3, 11),
          vy: rand(-18, -6),
          vx: rand(-10, 12),
          phase: rand(0, Math.PI * 2),
          alpha: rand(0.14, 0.36),
          rgb: colors[Math.floor(Math.random() * colors.length)],
        });
      }
    } else if (palette === 'liquid_glass') {
      const count = Math.round(20 * scale);
      for (let i = 0; i < count; i++) {
        particles.push({
          x: rand(0, width),
          y: rand(0, height),
          r: rand(6, 18),
          vy: rand(-14, -5),
          vx: rand(-8, 10),
          phase: rand(0, Math.PI * 2),
          alpha: rand(0.10, 0.26),
        });
      }
    }
  }

  function drawStar(x, y, r, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(0, -r * 2.1);
    ctx.quadraticCurveTo(0, 0, r * 2.1, 0);
    ctx.quadraticCurveTo(0, 0, 0, r * 2.1);
    ctx.quadraticCurveTo(0, 0, -r * 2.1, 0);
    ctx.quadraticCurveTo(0, 0, 0, -r * 2.1);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function frame(ts) {
    if (!activeEnabled || !THEMED_FX.has(activePalette) || document.hidden) {
      rafId = null;
      return;
    }
    const dt = lastFrameAt ? Math.min(0.05, (ts - lastFrameAt) / 1000) : 0.016;
    lastFrameAt = ts;
    const t = ts / 1000;

    ctx.clearRect(0, 0, width, height);

    if (activePalette === 'winter_frost') {
      const snowColor = activeDark ? '240, 249, 255' : '14, 116, 144';
      const glowColor = activeDark ? '186, 230, 253' : '56, 189, 248';
      for (const p of particles) {
        p.y += p.vy * dt;
        p.x += (p.vx + Math.sin(t * p.wobbleFreq + p.phase) * p.wobbleAmp) * dt;
        if (p.y > height + 12) { p.y = -12; p.x = rand(0, width); }
        if (p.x > width + 20) p.x = -20;
        if (p.x < -20) p.x = width + 20;

        const a = p.alpha * (activeDark ? 0.85 : 0.55);
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.2);
        grad.addColorStop(0, `rgba(${snowColor}, ${a})`);
        grad.addColorStop(0.55, `rgba(${glowColor}, ${(a * 0.45).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${glowColor}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 2.2, 0, Math.PI * 2);
        ctx.fill();
        if (p.sparkle) {
          drawStar(p.x, p.y, p.r * 0.8, `rgba(${snowColor}, 1)`, a * 0.75);
        }
      }
    } else if (activePalette === 'harry_potter') {
      for (const p of particles) {
        p.y += p.vy * dt;
        p.x += (p.vx + Math.sin(t * 1.1 + p.phase) * 14) * dt;
        if (p.y < -16) { p.y = height + 16; p.x = rand(0, width); }
        if (p.x > width + 20) p.x = -20;
        if (p.x < -20) p.x = width + 20;

        const pulse = 0.52 + 0.48 * Math.sin(t * p.twinkleSpeed + p.phase);
        const a = p.alpha * pulse * (activeDark ? 0.92 : 0.58);
        const rgb = p.hue === 'gold' ? '253, 224, 71' : '245, 158, 11';

        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4.2);
        grad.addColorStop(0, `rgba(255, 251, 235, ${a})`);
        grad.addColorStop(0.32, `rgba(${rgb}, ${(a * 0.65).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 4.2, 0, Math.PI * 2);
        ctx.fill();

        if (p.isStar) {
          drawStar(p.x, p.y, p.r * 1.25, '#FEF08A', a);
        }
      }
    } else if (activePalette === 'assassins_creed') {
      // Sweeping Animus Synchronization Scanline across the viewport
      scanPhase = (scanPhase + dt * 0.14) % 1.45;
      if (scanPhase <= 1.0) {
        const sy = scanPhase * (height + 120) - 60;
        const scanGrad = ctx.createLinearGradient(0, sy - 42, 0, sy + 18);
        scanGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
        scanGrad.addColorStop(0.72, activeDark ? 'rgba(56, 189, 248, 0.10)' : 'rgba(2, 132, 199, 0.08)');
        scanGrad.addColorStop(0.95, activeDark ? 'rgba(125, 211, 252, 0.34)' : 'rgba(2, 132, 199, 0.24)');
        scanGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = scanGrad;
        ctx.fillRect(0, sy - 42, width, 60);
      }

      // Drifting Animus Triangular Glass Shards
      for (const p of particles) {
        p.y += p.vy * dt;
        p.x += p.vx * dt;
        p.rot += p.vrot * dt;
        if (p.y < -30) { p.y = height + 30; p.x = rand(0, width); }
        if (p.x > width + 30) p.x = -30;
        if (p.x < -30) p.x = width + 30;

        const shimmer = 0.55 + 0.45 * Math.sin(t * 2.2 + p.phase);
        const a = p.alpha * shimmer * (activeDark ? 0.95 : 0.7);
        const rgb = p.isCrimson ? '220, 38, 38' : '56, 189, 248';
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.86, p.size * 0.6);
        ctx.lineTo(-p.size * 0.86, p.size * 0.6);
        ctx.closePath();
        ctx.fillStyle = `rgba(${rgb}, ${(a * 0.22).toFixed(3)})`;
        ctx.strokeStyle = `rgba(${rgb}, ${(a * 0.85).toFixed(3)})`;
        ctx.lineWidth = 1.1;
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    } else if (activePalette === 'cyberpunk') {
      // Subtle cyber HUD horizontal scanner
      scanPhase = (scanPhase + dt * 0.22) % 1.35;
      if (scanPhase <= 1.0) {
        const sy = scanPhase * height;
        const sg = ctx.createLinearGradient(0, sy - 26, 0, sy + 6);
        sg.addColorStop(0, 'rgba(0, 240, 255, 0)');
        sg.addColorStop(0.85, 'rgba(0, 240, 255, 0.14)');
        sg.addColorStop(1, 'rgba(252, 238, 9, 0.22)');
        ctx.fillStyle = sg;
        ctx.fillRect(0, sy - 26, width, 32);
      }

      // Diagonal Night City Neon Rain Streaks
      ctx.lineWidth = 1.35;
      ctx.lineCap = 'round';
      for (const p of particles) {
        p.y += p.vy * dt;
        p.x += p.vx * dt;
        if (p.y > height + 50 || p.x < -80) {
          p.y = rand(-80, -10);
          p.x = rand(0, width + 140);
        }
        ctx.strokeStyle = p.color;
        ctx.globalAlpha = p.alpha * (activeDark ? 0.88 : 0.48);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.08, p.y - p.len);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (activePalette === 'crimson_desert') {
      // Rising Medieval Castle Torch Embers
      for (const p of particles) {
        p.y += p.vy * dt;
        p.x += (p.vx + Math.sin(t * 2.4 + p.phase) * 18) * dt;
        if (p.y < -14) { p.y = height + 14; p.x = rand(0, width); }
        if (p.x > width + 18) p.x = -18;

        const flicker = 0.55 + 0.45 * Math.sin(t * 6.5 + p.phase);
        const a = p.alpha * flicker * (activeDark ? 0.92 : 0.52);
        const rgb = p.warm ? '251, 146, 60' : '239, 68, 68';
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3.4);
        grad.addColorStop(0, `rgba(255, 247, 237, ${a})`);
        grad.addColorStop(0.38, `rgba(${rgb}, ${(a * 0.72).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (activePalette === 'avatar_airbender') {
      // Flowing Airbending Wind Ribbons & Spirit Light Motes
      for (const p of particles) {
        p.x += p.vx * dt;
        p.y += (p.vy + Math.sin(t * 1.4 + p.phase) * 16) * dt;
        if (p.x > width + 120) { p.x = -120; p.y = rand(0, height); }
        if (p.y < -40) p.y = height + 40;
        if (p.y > height + 40) p.y = -40;

        if (p.isRibbon) {
          ctx.save();
          ctx.strokeStyle = activeDark ? `rgba(125, 211, 252, ${p.alpha})` : `rgba(2, 132, 199, ${p.alpha * 0.75})`;
          ctx.lineWidth = 1.8;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p.x - p.r, p.y);
          ctx.bezierCurveTo(
            p.x - p.r * 0.4, p.y - 18 * Math.sin(t + p.phase),
            p.x + p.r * 0.3, p.y + 18 * Math.cos(t + p.phase),
            p.x + p.r, p.y - 4
          );
          ctx.stroke();
          ctx.restore();
        } else {
          const rgb = p.isGold ? '251, 191, 36' : '56, 189, 248';
          const a = p.alpha * (0.6 + 0.4 * Math.sin(t * 2.5 + p.phase)) * (activeDark ? 0.85 : 0.55);
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 3.5);
          grad.addColorStop(0, `rgba(255,255,255,${a})`);
          grad.addColorStop(0.45, `rgba(${rgb},${(a * 0.65).toFixed(3)})`);
          grad.addColorStop(1, `rgba(${rgb},0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (activePalette === 'gta') {
      // Vice City Sunset Bokeh Orbs
      for (const p of particles) {
        p.y += p.vy * dt;
        p.x += (p.vx + Math.sin(t * 0.9 + p.phase) * 10) * dt;
        if (p.y < -25) { p.y = height + 25; p.x = rand(0, width); }
        const a = p.alpha * (0.65 + 0.35 * Math.sin(t * 1.8 + p.phase));
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.4);
        grad.addColorStop(0, `rgba(${p.rgb}, ${a})`);
        grad.addColorStop(1, `rgba(${p.rgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (activePalette === 'liquid_glass') {
      // Soft Refractive Specular Liquid Glass Bubbles
      const rgb = getLiquidTintRgb();
      for (const p of particles) {
        p.y += p.vy * dt;
        p.x += (p.vx + Math.sin(t * 0.7 + p.phase) * 9) * dt;
        if (p.y < -30) { p.y = height + 30; p.x = rand(0, width); }
        const a = p.alpha * (0.7 + 0.3 * Math.sin(t * 1.5 + p.phase));
        const grad = ctx.createRadialGradient(p.x - p.r * 0.3, p.y - p.r * 0.3, 1, p.x, p.y, p.r);
        grad.addColorStop(0, `rgba(255, 255, 255, ${(a * 1.3).toFixed(3)})`);
        grad.addColorStop(0.5, `rgba(${rgb}, ${(a * 0.45).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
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
    const isDark = root.getAttribute('data-theme') === 'dark';
    const settings = (MedTrack.State && MedTrack.State.data && MedTrack.State.data.settings) || {};
    const enabled = settings.ambientFx !== false;

    activeDark = isDark;
    activeEnabled = enabled;

    if (!enabled || !THEMED_FX.has(palette)) {
      activePalette = palette;
      stop();
      return;
    }

    ensureCanvas();
    canvas.style.display = 'block';
    if (activePalette !== palette || particles.length === 0) {
      activePalette = palette;
      seedParticles(palette);
    }
    if (!rafId && !document.hidden) {
      lastFrameAt = 0;
      rafId = global.requestAnimationFrame(frame);
    }
  }

  global.addEventListener('resize', () => {
    if (canvas && activeEnabled && THEMED_FX.has(activePalette)) {
      resize();
      seedParticles(activePalette);
    }
  });

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (rafId) { global.cancelAnimationFrame(rafId); rafId = null; }
      } else if (activeEnabled && THEMED_FX.has(activePalette)) {
        lastFrameAt = 0;
        rafId = global.requestAnimationFrame(frame);
      }
    });
  }

  MedTrack.Ambient = { refresh, stop };
})(window);
