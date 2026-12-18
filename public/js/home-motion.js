/* Planora home: layered 2.5D world. The game controls remain in hero3d.js. */
(function () {
  'use strict';
  const G = (window.PLANORA = window.PLANORA || {});
  let current = null;

  function createWorld(scene) {
    const hero = scene.closest('.hero');
    const canvas = scene.querySelector('.home-world-atmosphere');
    const ctx = canvas && canvas.getContext('2d', { alpha: true });
    if (!hero || !ctx) return { scene, dispose() {} };
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const small = matchMedia('(max-width:759px), (max-aspect-ratio:4/5)');
    let width = 1, height = 1, ratio = 1, raf = 0, lastFrame = -Infinity;
    let x = 0, y = 0, targetX = 0, targetY = 0, stopped = false;
    const motionAllowed = () => !reduced.matches && !document.documentElement.classList.contains('reduced');

    // Prepaint a soft, irregular fog ribbon once. Frames only composite this sprite.
    const ribbon = document.createElement('canvas');
    ribbon.width = 512; ribbon.height = 112;
    const fog = ribbon.getContext('2d');
    if (fog) {
      for (let j = 0; j < 9; j++) {
        const cx = 38 + j * 56, cy = 52 + Math.sin(j * 2.1) * 13;
        const gradient = fog.createRadialGradient(cx, cy, 0, cx, cy, 76);
        gradient.addColorStop(0, 'rgba(138,174,189,.17)');
        gradient.addColorStop(.45, 'rgba(114,156,176,.08)');
        gradient.addColorStop(1, 'rgba(114,156,176,0)');
        fog.fillStyle = gradient;
        fog.fillRect(cx - 76, 0, 152, 112);
      }
    }

    function resize() {
      // Layout size, not the on-screen box: the scene may be scaled by CSS and the canvas is scaled with it.
      width = Math.max(1, scene.offsetWidth); height = Math.max(1, scene.offsetHeight);
      ratio = Math.min(window.devicePixelRatio || 1, small.matches ? 1 : 1.25);
      canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (!motionAllowed()) ctx.clearRect(0, 0, width, height);
    }

    function point(sourceX, sourceY) {
      const sourceW = small.matches ? 852 : 1672, sourceH = small.matches ? 1846 : 941;
      const scale = Math.max(width / sourceW, height / sourceH);
      return { x: (sourceX - sourceW / 2) * scale + width / 2, y: (sourceY - sourceH / 2) * scale + height / 2, scale };
    }

    function paint(time) {
      const t = time / 1000, mobile = small.matches;
      const center = point(mobile ? 440 : 856, mobile ? 862 : 539);
      const floor = point(mobile ? 440 : 856, mobile ? 952 : 599).y;
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, width, Math.min(height, floor + 55 * center.scale)); ctx.clip();
      // Bands at different speeds reveal the gaps between the terrain terraces.
      for (let j = 0; j < (mobile ? 3 : 5); j++) {
        const period = 24 + j * 7, direction = j % 2 ? -1 : 1;
        const phase = ((t / period * direction + j * .27) % 1 + 1) % 1;
        const fogWidth = width * (.9 + j * .11), fogHeight = (38 + j * 9) * center.scale;
        const fogY = floor - 15 * center.scale + j * 12 * center.scale + Math.sin(t * .19 + j) * 6 * center.scale;
        ctx.globalAlpha = .64 - j * .065;
        const offset = phase * width * 1.8 - width * .8;
        ctx.drawImage(ribbon, offset, fogY, fogWidth, fogHeight);
        ctx.drawImage(ribbon, offset - width * 1.8, fogY, fogWidth, fogHeight);
      }
      // Moving elliptical wavefronts make the tunnel's light travel into its depth.
      ctx.globalCompositeOperation = 'screen';
      for (let j = 0; j < 3; j++) {
        const progress = (t / 5.2 + j / 3) % 1, radius = (110 - progress * 77) * center.scale;
        ctx.globalAlpha = Math.sin(progress * Math.PI) * .22;
        ctx.strokeStyle = '#b4eee5'; ctx.lineWidth = Math.max(.7, center.scale * 1.5);
        ctx.beginPath(); ctx.ellipse(center.x, center.y, radius, radius * 1.12, -.06, Math.PI * 1.05, Math.PI * 1.92); ctx.stroke();
      }
      const count = mobile ? 18 : 32;
      for (let j = 0; j < count; j++) {
        const life = (t * (.09 + j % 4 * .008) + j * .618) % 1;
        const angle = j * 2.399 + t * (.12 + j % 3 * .02);
        const radius = (14 + (1 - life) * (95 + j % 5 * 18)) * center.scale;
        const px = center.x + Math.cos(angle) * radius, py = center.y + Math.sin(angle) * radius * .65;
        if (py > floor - 3) continue;
        ctx.globalAlpha = Math.sin(life * Math.PI) * .65;
        ctx.fillStyle = '#c2f6ec';
        ctx.beginPath(); ctx.arc(px, py, (.75 + j % 3 * .35) * center.scale, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }

    function tick(time) {
      raf = 0;
      if (stopped || !scene.isConnected || document.hidden || !motionAllowed()) return;
      if (time - lastFrame >= 32) {
        lastFrame = time;
        // Gentle idle camera motion continues on touch screens without touch interception.
        const idleX = Math.sin(time * .00017) * .22, idleY = Math.sin(time * .00013) * .12;
        x += (targetX + idleX - x) * .075; y += (targetY + idleY - y) * .075;
        const amount = small.matches ? 7 : 20;
        scene.style.setProperty('--world-x', (x * amount).toFixed(3) + 'px');
        scene.style.setProperty('--world-y', (y * amount).toFixed(3) + 'px');
        paint(time);
      }
      raf = requestAnimationFrame(tick);
    }

    function sync() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0; lastFrame = -Infinity;
      if (!motionAllowed()) {
        x = y = targetX = targetY = 0;
        scene.style.setProperty('--world-x', '0px'); scene.style.setProperty('--world-y', '0px');
        ctx.clearRect(0, 0, width, height);
      } else if (!document.hidden && !stopped) raf = requestAnimationFrame(tick);
    }
    function pointer(event) {
      if (event.pointerType === 'touch' || !motionAllowed()) return;
      const rect = hero.getBoundingClientRect();
      targetX = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1));
      targetY = Math.max(-1, Math.min(1, (event.clientY - rect.top) / rect.height * 2 - 1));
    }
    function leave() { targetX = targetY = 0; }
    function resizeAndSync() { resize(); sync(); }
    const observer = new ResizeObserver(resizeAndSync);
    observer.observe(scene);
    hero.addEventListener('pointermove', pointer, { passive: true });
    hero.addEventListener('pointerleave', leave, { passive: true });
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', sync); small.addEventListener('change', resizeAndSync);
    resize(); sync();
    return { scene, dispose() {
      stopped = true; if (raf) cancelAnimationFrame(raf); observer.disconnect();
      hero.removeEventListener('pointermove', pointer); hero.removeEventListener('pointerleave', leave);
      document.removeEventListener('visibilitychange', sync);
      reduced.removeEventListener('change', sync); small.removeEventListener('change', resizeAndSync);
      ctx.clearRect(0, 0, width, height);
    } };
  }

  G.homeMotion = { mount(scene) {
    if (current && current.scene === scene && scene && scene.isConnected) return;
    if (current) current.dispose();
    current = scene ? createWorld(scene) : null;
  } };
})();
