/**
 * Lightweight pre-rendered Sakura (cherry blossom) falling petals & blossoms,
 * plus the interactive Night Sky moon & constellation wishes section.
 */

function createPetalSprite(colorMain, colorEdge, size, blurred = false) {
  const pad = blurred ? 12 : 4;
  const c = document.createElement('canvas');
  c.width = size + pad * 2;
  c.height = size + pad * 2;
  const ctx = c.getContext('2d');
  if (blurred) ctx.filter = 'blur(2.2px)';

  const cx = c.width / 2;
  const cy = c.height / 2;
  const r = size * 0.45;

  ctx.save();
  ctx.translate(cx, cy);
  const grad = ctx.createRadialGradient(0, r * 0.25, 1, 0, 0, r * 1.1);
  grad.addColorStop(0, colorEdge);
  grad.addColorStop(0.65, colorMain);
  grad.addColorStop(1, colorEdge);
  ctx.fillStyle = grad;

  // Authentic Sakura petal silhouette with delicate apical notch
  ctx.beginPath();
  ctx.moveTo(0, r);
  ctx.bezierCurveTo(-r * 0.95, r * 0.45, -r * 0.85, -r * 0.65, -r * 0.22, -r * 0.96);
  ctx.lineTo(0, -r * 0.72);
  ctx.lineTo(r * 0.22, -r * 0.96);
  ctx.bezierCurveTo(r * 0.85, -r * 0.65, r * 0.95, r * 0.45, 0, r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  return c;
}

function createBlossomSprite(petalColor, innerColor, size, blurred = false) {
  const pad = blurred ? 14 : 4;
  const c = document.createElement('canvas');
  c.width = size + pad * 2;
  c.height = size + pad * 2;
  const ctx = c.getContext('2d');
  if (blurred) ctx.filter = 'blur(2.4px)';

  const cx = c.width / 2;
  const cy = c.height / 2;
  const r = size * 0.38;

  ctx.save();
  ctx.translate(cx, cy);

  // Five-petal Sakura blossom
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 5);
    const g = ctx.createLinearGradient(0, 0, 0, -r * 1.2);
    g.addColorStop(0, innerColor);
    g.addColorStop(0.55, petalColor);
    g.addColorStop(1, '#fff9fb');
    ctx.fillStyle = g;

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-r * 0.55, -r * 0.3, -r * 0.52, -r * 1.0, -r * 0.14, -r * 1.15);
    ctx.lineTo(0, -r * 0.96);
    ctx.lineTo(r * 0.14, -r * 1.15);
    ctx.bezierCurveTo(r * 0.52, -r * 1.0, r * 0.55, -r * 0.3, 0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Soft rose & gold Sakura stamen center
  ctx.fillStyle = 'rgba(224, 114, 146, 0.72)';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.17, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 224, 152, 0.9)';
  for (let s = 0; s < 8; s++) {
    const a = (s / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.22, Math.sin(a) * r * 0.22, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  return c;
}

export function initFloatingAtmosphere(canvas) {
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let rafId = null;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);

  // Pre-rendered Sakura sprites for zero-lag depth & blur
  const sprites = {
    petalPinkSharp: createPetalSprite('#f9bfd2', '#ffe9f0', 22, false),
    petalRoseSharp: createPetalSprite('#f4a5bf', '#ffd9e6', 24, false),
    petalWhiteSharp: createPetalSprite('#fff5f8', '#ffffff', 20, false),
    blossomPinkSharp: createBlossomSprite('#fbc6d8', '#f398b6', 32, false),
    blossomWhiteSharp: createBlossomSprite('#fff4f7', '#f7b9ce', 30, false),
    petalNearBlur: createPetalSprite('#f8b6cc', '#ffe4ed', 32, true),
    blossomNearBlur: createBlossomSprite('#fbc7d9', '#f29ab7', 44, true),
  };

  const isMobile = window.innerWidth < 768;
  const count = isMobile ? 28 : 44;

  const items = Array.from({ length: count }, (_, i) => {
    // Depth tiers: 0 = far sharp tiny, 1 = mid sharp petals + blossoms, 2 = near soft-blurred
    const tier = i % 7 === 0 ? 2 : i % 3 === 0 ? 0 : 1;
    let sprite;
    if (tier === 2) {
      sprite = i % 14 === 0 ? sprites.blossomNearBlur : sprites.petalNearBlur;
    } else if (tier === 0) {
      sprite = i % 2 === 0 ? sprites.petalWhiteSharp : sprites.petalPinkSharp;
    } else {
      if (i % 5 === 0) sprite = sprites.blossomPinkSharp;
      else if (i % 9 === 0) sprite = sprites.blossomWhiteSharp;
      else if (i % 2 === 0) sprite = sprites.petalPinkSharp;
      else sprite = sprites.petalRoseSharp;
    }

    const baseScale = tier === 0 ? 0.55 + Math.random() * 0.28 : tier === 1 ? 0.72 + Math.random() * 0.35 : 0.85 + Math.random() * 0.35;
    return {
      sprite,
      x: Math.random() * width,
      y: Math.random() * height,
      scale: baseScale,
      speedY: (tier === 0 ? 0.42 : tier === 1 ? 0.68 : 0.95) + Math.random() * 0.45,
      driftBase: 0.14 + Math.random() * 0.28,
      swayAmp: 0.35 + Math.random() * 0.65,
      swayFreq: 0.008 + Math.random() * 0.012,
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.018,
      flutterPhase: Math.random() * Math.PI * 2,
      flutterSpeed: 0.02 + Math.random() * 0.024,
      alpha: tier === 2 ? 0.68 : tier === 0 ? 0.72 : 0.86,
    };
  });

  let t = 0;
  const frame = () => {
    t += 1;
    ctx.clearRect(0, 0, width, height);

    const wind = Math.sin(t * 0.004) * 0.25;

    for (const p of items) {
      p.y += p.speedY;
      p.x += p.driftBase + wind + Math.sin(t * p.swayFreq + p.phase) * p.swayAmp;
      p.rot += p.rotSpeed;
      p.flutterPhase += p.flutterSpeed;

      if (p.y > height + 40) {
        p.y = -40;
        p.x = Math.random() * (width + 120) - 80;
      }
      if (p.x > width + 50) p.x = -40;
      if (p.x < -50) p.x = width + 40;

      const tiltScaleX = 0.68 + 0.32 * Math.cos(p.flutterPhase);

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(p.scale * tiltScaleX, p.scale);
      ctx.drawImage(p.sprite, -p.sprite.width / 2, -p.sprite.height / 2);
      ctx.restore();
    }

    rafId = requestAnimationFrame(frame);
  };

  frame();
  return () => {
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
  };
}

export function initNightSkyCanvas(canvas, onWishSelect) {
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;

  const wishes = [
    { rx: 0.22, ry: 0.30, label: 'Star I', text: 'Whenever you look up at the moon, remember someone out there is quietly wishing you the softest night.' },
    { rx: 0.38, ry: 0.20, label: 'Star II', text: 'For every quiet moment we spent side by side, there is a little light here that never fades.' },
    { rx: 0.56, ry: 0.36, label: 'Star III', text: 'Even when days feel tiring or cloudy, you are still the brightest part of my whole world.' },
    { rx: 0.72, ry: 0.24, label: 'Star IV', text: 'Like Powfu’s castle by the sea—my favorite dream is simply a peaceful life with you.' },
    { rx: 0.84, ry: 0.42, label: 'Star V', text: 'Take care of yourself, pretty girl. Every star up here is cheering for your happiness.' },
  ];

  const bgStars = Array.from({ length: 130 }, () => ({
    rx: Math.random(),
    ry: Math.random() * 0.72,
    r: 0.6 + Math.random() * 1.6,
    phase: Math.random() * Math.PI * 2,
    speed: 0.018 + Math.random() * 0.03,
    tint: Math.random() > 0.65 ? '255, 214, 228' : Math.random() > 0.35 ? '255, 248, 242' : '216, 232, 255',
  }));

  const shootingStars = [];
  let activeWishIdx = 0;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width || 800;
    height = rect.height || 420;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener('resize', resize);

  const spawnShootingStar = (startX, startY) => {
    shootingStars.push({
      x: startX ?? width * (0.2 + Math.random() * 0.55),
      y: startY ?? height * (0.1 + Math.random() * 0.28),
      vx: 5.2 + Math.random() * 2.5,
      vy: 2.1 + Math.random() * 1.2,
      life: 1.0,
    });
  };

  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;

    let hitIdx = -1;
    let bestDist = 28;
    wishes.forEach((w, idx) => {
      const d = Math.hypot(cx - w.rx * width, cy - w.ry * height);
      if (d < bestDist) {
        bestDist = d;
        hitIdx = idx;
      }
    });

    if (hitIdx >= 0) {
      activeWishIdx = hitIdx;
      if (onWishSelect) onWishSelect(wishes[hitIdx], hitIdx);
    } else {
      spawnShootingStar(cx, cy);
    }
  });

  if (onWishSelect) onWishSelect(wishes[0], 0);

  let t = 0;
  const frame = () => {
    t += 1;
    ctx.clearRect(0, 0, width, height);

    const seaY = height * 0.76;
    const seaGrad = ctx.createLinearGradient(0, seaY, 0, height);
    seaGrad.addColorStop(0, 'rgba(64, 42, 74, 0.52)');
    seaGrad.addColorStop(1, 'rgba(24, 18, 42, 0.92)');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, seaY, width, height - seaY);

    for (const s of bgStars) {
      const a = 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      ctx.fillStyle = `rgba(${s.tint}, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.rx * width, s.ry * height, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    const moonX = width * 0.16;
    const moonY = height * 0.25;
    const moonR = Math.min(width, height) * 0.105;

    const halo = ctx.createRadialGradient(moonX, moonY, moonR * 0.6, moonX, moonY, moonR * 3.8);
    halo.addColorStop(0, 'rgba(255, 244, 240, 0.44)');
    halo.addColorStop(0.42, 'rgba(249, 198, 218, 0.22)');
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR * 3.8, 0, Math.PI * 2);
    ctx.fill();

    const moonDisc = ctx.createRadialGradient(moonX - moonR * 0.25, moonY - moonR * 0.25, moonR * 0.1, moonX, moonY, moonR);
    moonDisc.addColorStop(0, '#fffdf9');
    moonDisc.addColorStop(0.75, '#fde8ee');
    moonDisc.addColorStop(1, '#f4c7d8');
    ctx.fillStyle = moonDisc;
    ctx.beginPath();
    ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    ctx.fill();

    for (let r = 0; r < 14; r++) {
      const wy = seaY + 8 + r * ((height - seaY - 12) / 14);
      const waveW = moonR * (1.2 + Math.sin(t * 0.04 + r) * 0.35);
      const alpha = 0.28 - r * 0.016;
      ctx.fillStyle = `rgba(255, 232, 240, ${Math.max(0.03, alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(moonX + Math.sin(t * 0.025 + r) * 6, wy, waveW, 1.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(255, 218, 232, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    wishes.forEach((w, idx) => {
      const px = w.rx * width;
      const py = w.ry * height;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();

    wishes.forEach((w, idx) => {
      const px = w.rx * width;
      const py = w.ry * height;
      const isSelected = idx === activeWishIdx;
      const pulse = 1 + 0.18 * Math.sin(t * 0.055 + idx * 1.4);

      const sg = ctx.createRadialGradient(px, py, 1, px, py, (isSelected ? 24 : 15) * pulse);
      sg.addColorStop(0, isSelected ? 'rgba(255, 214, 228, 0.96)' : 'rgba(255, 244, 248, 0.85)');
      sg.addColorStop(0.45, isSelected ? 'rgba(249, 185, 208, 0.35)' : 'rgba(255, 214, 228, 0.2)');
      sg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(px, py, (isSelected ? 24 : 15) * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isSelected ? '#ffe5ef' : '#ffffff';
      ctx.beginPath();
      ctx.arc(px, py, isSelected ? 4.2 : 2.8, 0, Math.PI * 2);
      ctx.fill();
    });

    for (let i = shootingStars.length - 1; i >= 0; i--) {
      const sh = shootingStars[i];
      sh.x += sh.vx;
      sh.y += sh.vy;
      sh.life -= 0.025;
      if (sh.life <= 0) {
        shootingStars.splice(i, 1);
        continue;
      }
      const tailGrad = ctx.createLinearGradient(sh.x, sh.y, sh.x - sh.vx * 11, sh.y - sh.vy * 11);
      tailGrad.addColorStop(0, `rgba(255, 246, 248, ${sh.life.toFixed(2)})`);
      tailGrad.addColorStop(1, 'rgba(249, 198, 218, 0)');
      ctx.strokeStyle = tailGrad;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(sh.x, sh.y);
      ctx.lineTo(sh.x - sh.vx * 11, sh.y - sh.vy * 11);
      ctx.stroke();
    }

    if (t % 260 === 120) spawnShootingStar();

    requestAnimationFrame(frame);
  };

  frame();
  return { spawnShootingStar };
}
