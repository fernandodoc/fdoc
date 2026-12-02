/* fernandodoc — A volta completa
   Vanilla JS, sem dependências. Cada efeito tem um porquê. */
(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const DPR = Math.min(devicePixelRatio || 1, 2);
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const C = { ink: '#211f1c', ink2: '#2a2824', paper: '#f5f2ef', sig: '#a8d5c2', jade: '#1d6b5a', mute: '#8f8a82' };

  const mouse = { x: innerWidth / 2, y: innerHeight / 2, sx: innerWidth / 2, sy: innerHeight / 2 };
  addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });

  /* ---------- canvas helper: resize + run only while visible ---------- */
  function stage(canvas, draw, opts = {}) {
    const ctx = canvas.getContext('2d');
    const s = { w: 0, h: 0, t: 0, visible: false, ctx, canvas, local: { x: -9999, y: -9999, in: false } };
    const fit = () => {
      const r = canvas.getBoundingClientRect();
      s.w = r.width; s.h = r.height;
      canvas.width = Math.round(r.width * DPR); canvas.height = Math.round(r.height * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      opts.onResize && opts.onResize(s);
    };
    new ResizeObserver(fit).observe(canvas);
    fit();
    const host = opts.host || canvas;
    host.addEventListener('pointermove', e => { const r = canvas.getBoundingClientRect(); s.local.x = e.clientX - r.left; s.local.y = e.clientY - r.top; s.local.in = true; });
    host.addEventListener('pointerleave', () => { s.local.in = false; });
    new IntersectionObserver(([en]) => { s.visible = en.isIntersecting; }, { rootMargin: '100px' }).observe(canvas);
    let last = performance.now();
    const loop = now => {
      const dt = Math.min(64, now - last) / 1000; last = now;
      if (s.visible) { s.t += RM ? 0 : dt; draw(s, dt); }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    return s;
  }

  /* ================= LOADER (0° → 360°) ================= */
  const loader = $('#loader'), num = $('#loaderNum'), ringC = $('.loader__ring circle');
  document.body.classList.add('is-loading');
  const start = performance.now(), DUR = RM ? 10 : 1500;
  (function tick(now) {
    const p = clamp((now - start) / DUR, 0, 1);
    const e = 1 - Math.pow(1 - p, 3);
    num.textContent = String(Math.round(e * 360)).padStart(3, '0');
    ringC.style.strokeDashoffset = 566 * (1 - e);
    if (p < 1) requestAnimationFrame(tick);
    else {
      const go = () => {
        loader.classList.add('is-done');
        document.body.classList.remove('is-loading');
        document.documentElement.classList.add('is-ready');
        document.body.classList.add('is-ready');
        setTimeout(() => loader.remove(), 1200);
      };
      document.fonts && document.fonts.ready ? document.fonts.ready.then(() => setTimeout(go, 150)) : go();
    }
  })(start);

  /* ================= CURSOR ================= */
  const cur = $('#cursor'), curLabel = $('#cursorLabel');
  if (FINE) {
    (function follow() {
      mouse.sx = lerp(mouse.sx, mouse.x, .22); mouse.sy = lerp(mouse.sy, mouse.y, .22);
      cur.style.transform = `translate3d(${mouse.sx}px,${mouse.sy}px,0)`;
      requestAnimationFrame(follow);
    })();
    document.addEventListener('pointerover', e => {
      const t = e.target.closest('[data-cursor]');
      if (t) { curLabel.textContent = t.dataset.cursor; cur.classList.add('is-big'); }
    });
    document.addEventListener('pointerout', e => {
      const t = e.target.closest('[data-cursor]');
      if (t && !t.contains(e.relatedTarget)) cur.classList.remove('is-big');
    });
    /* magnetic buttons */
    $$('.magnetic').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
        el.style.transform = `translate(${dx * .25}px,${dy * .35}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transition = 'transform .6s cubic-bezier(.16,1,.3,1)'; el.style.transform = ''; setTimeout(() => el.style.transition = '', 600); });
    });
  }

  /* ================= HEADER / MENU ================= */
  const hdr = $('#hdr'), burger = $('#burger'), menu = $('#menu');
  let lastY = scrollY;
  const toggleMenu = open => {
    document.body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open); menu.setAttribute('aria-hidden', !open);
  };
  burger.addEventListener('click', () => toggleMenu(!document.body.classList.contains('menu-open')));
  $$('a', menu).forEach(a => a.addEventListener('click', () => toggleMenu(false)));

  /* ================= CLOCK (horário de Brasília) ================= */
  const clock = $('#clock');
  const fmt = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const tickClock = () => { clock.textContent = 'BRT ' + fmt.format(new Date()); };
  tickClock(); setInterval(tickClock, 1000);

  /* ================= SCROLL → DEGREES ================= */
  const compass = $('#compass'), cFill = $('#compassFill'), needle = $('#compassNeedle'), cDeg = $('#compassDeg'), bigDeg = $('#bigDeg');
  const navLinks = $$('.hdr__nav a');
  const quads = $$('.quad');
  let deg = 0;
  function onScroll() {
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? clamp(y / max, 0, 1) : 0;
    deg = Math.round(p * 360);
    const d = String(deg).padStart(3, '0') + '°';
    cDeg.textContent = d;
    cFill.style.strokeDashoffset = 276.5 * (1 - p);
    needle.style.transform = `rotate(${p * 360}deg)`;
    compass.classList.toggle('is-on', y > innerHeight * .5);
    bigDeg.textContent = String(deg).padStart(3, '0');
    hdr.classList.toggle('is-hidden', y > lastY && y > 300 && !document.body.classList.contains('menu-open'));
    lastY = y;
    let active = -1;
    quads.forEach((q, i) => { const r = q.getBoundingClientRect(); if (r.top < innerHeight * .5 && r.bottom > innerHeight * .5) active = i; });
    navLinks.forEach((a, i) => a.classList.toggle('is-active', i === active));
    eqUpdate(); manifestoUpdate();
  }
  addEventListener('scroll', () => requestAnimationFrame(onScroll), { passive: true });

  /* ================= REVEALS ================= */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: .15 });
  $$('.quad, [data-reveal]').forEach(el => io.observe(el));
  $$('.quads__head, .orbita__copy, .cultura__head, .contato__inner > *, .diff__list li').forEach(el => { el.setAttribute('data-reveal', ''); io.observe(el); });

  /* ================= MANIFESTO: words light up with scroll ================= */
  const mText = $('#manifestoText');
  const HL = ['números,', 'criatividade', 'girar'];
  mText.innerHTML = mText.textContent.trim().split(/\s+/).map(w => `<span class="wd${HL.some(h => w.toLowerCase().startsWith(h)) ? ' hl' : ''}">${w}</span>`).join(' ');
  const words = $$('.wd', mText);
  function manifestoUpdate() {
    const r = mText.getBoundingClientRect();
    const p = clamp((innerHeight * .85 - r.top) / (r.height + innerHeight * .35), 0, 1);
    const n = Math.round(p * words.length);
    words.forEach((w, i) => w.classList.toggle('on', i < n));
  }

  /* ================= EQUATION: horizontal travel on vertical scroll ================= */
  const eq = $('#eq'), eqRow = $('#eqRow');
  function eqUpdate() {
    if (RM) return;
    const r = eq.getBoundingClientRect();
    const total = eq.offsetHeight - innerHeight;
    const p = clamp(-r.top / total, 0, 1);
    const travel = eqRow.scrollWidth - innerWidth * .9;
    eqRow.style.transform = `translate3d(${-p * travel}px,0,0)`;
  }

  /* ================= HERO SUN: 360 lines, one per degree ================= */
  const sunCanvas = $('#sun'), heroRing = $('.hero__ring');
  stage(sunCanvas, s => {
    const { ctx, w, h, t } = s;
    ctx.clearRect(0, 0, w, h);
    const mobile = w < 700;
    const r = sunCanvas.getBoundingClientRect();
    let cx = w * .66, cy = h * .42;
    if (mobile) { const rr = heroRing.getBoundingClientRect(); cx = rr.left + rr.width / 2 - r.left; cy = rr.top + rr.height / 2 - r.top; }
    const R = mobile ? w * .36 : Math.min(w, h) * .32;
    const mx = mouse.x - r.left, my = mouse.y - r.top;
    const ma = Math.atan2(my - cy, mx - cx);
    const md = Math.hypot(mx - cx, my - cy);
    const pull = clamp(1 - Math.abs(md - R) / (R * 1.6), 0, 1);
    ctx.lineCap = 'round';
    for (let i = 0; i < 360; i++) {
      const a = (i / 360) * Math.PI * 2 + t * .05;
      let diff = Math.atan2(Math.sin(a - ma), Math.cos(a - ma));
      const focus = Math.exp(-(diff * diff) / .08) * pull;
      const wave = Math.sin(i * .21 + t * 1.6) * .5 + Math.sin(i * .053 - t * .9) * .5;
      const len = R * (.18 + .1 * wave + focus * .9);
      const r0 = R * .72;
      const x0 = cx + Math.cos(a) * r0, y0 = cy + Math.sin(a) * r0;
      const x1 = cx + Math.cos(a) * (r0 + len), y1 = cy + Math.sin(a) * (r0 + len);
      const major = i % 90 === 0;
      ctx.strokeStyle = major ? C.paper : (focus > .25 ? C.paper : C.sig);
      ctx.globalAlpha = major ? 1 : .35 + .65 * Math.max(focus, (wave + 1) / 4);
      ctx.lineWidth = major ? 2 : 1;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // core
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * .7);
    g.addColorStop(0, 'rgba(168,213,194,.85)'); g.addColorStop(.55, 'rgba(29,107,90,.35)'); g.addColorStop(1, 'rgba(29,107,90,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * .7, 0, Math.PI * 2); ctx.fill();
    // degree readout follows pointer angle
    if (!mobile && pull > .05) {
      let ang = ((ma * 180 / Math.PI) + 450) % 360;
      ctx.fillStyle = C.paper; ctx.globalAlpha = pull;
      ctx.font = '500 11px "JetBrains Mono", monospace';
      const lx = cx + Math.cos(ma) * (R * 1.55), ly = cy + Math.sin(ma) * (R * 1.55);
      ctx.textAlign = 'center';
      ctx.fillText(String(Math.round(ang)).padStart(3, '0') + '°', lx, ly);
      ctx.globalAlpha = 1;
    }
  }, { host: $('#hero') });

  /* ================= PLATE 01 — responsive grid that reflows ================= */
  function plateGrid(cv) {
    const blocks = Array.from({ length: 9 }, (_, i) => ({ x: 0, y: 0, w: 0, h: 0, tx: 0, ty: 0, tw: 0, th: 0, i }));
    const layouts = [4, 2, 1, 3];
    stage(cv, s => {
      const { ctx, w, h, t } = s;
      const pad = w * .1, vw = w - pad * 2;
      const phase = Math.floor(t / 2.8) % layouts.length;
      const cols = layouts[phase];
      const frameW = vw * [1, .62, .36, .8][phase];
      const fx = (w - frameW) / 2, fy = h * .16, gap = 6;
      const cw = (frameW - 16 - gap * (cols - 1)) / cols;
      let row = 0, col = 0, y = fy + 34;
      blocks.forEach((b, i) => {
        const hero = i === 0;
        const bw = hero ? frameW - 16 : cw;
        const bh = hero ? (cols === 1 ? 70 : 90) * (h / 500) : 40 * (h / 500) + (i % 3) * 8;
        if (hero) { b.tx = fx + 8; b.ty = y; b.tw = bw; b.th = bh; y += bh + gap; }
        else {
          b.tx = fx + 8 + col * (cw + gap); b.ty = y; b.tw = bw; b.th = bh;
          col++; if (col >= cols) { col = 0; y += 58 * (h / 500); row++; }
        }
        const k = .09;
        b.x = lerp(b.x || b.tx, b.tx, k); b.y = lerp(b.y || b.ty, b.ty, k); b.w = lerp(b.w || b.tw, b.tw, k); b.h = lerp(b.h || b.th, b.th, k);
      });
      const frameH = Math.max(...blocks.map(b => b.y + b.h)) - fy + 12;
      ctx.fillStyle = C.ink2; ctx.fillRect(0, 0, w, h);
      // blueprint grid
      ctx.strokeStyle = 'rgba(236,229,214,.06)'; ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 24) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
      for (let gy = 0; gy < h; gy += 24) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }
      // frame
      ctx.strokeStyle = C.paper; ctx.lineWidth = 1.2;
      ctx.strokeRect(fx, fy, frameW, frameH);
      ctx.fillStyle = C.paper; ctx.fillRect(fx, fy, frameW, 22);
      [0, 1, 2].forEach(i => { ctx.fillStyle = i === 0 ? C.sig : C.ink; ctx.beginPath(); ctx.arc(fx + 12 + i * 12, fy + 11, 3.5, 0, 7); ctx.fill(); });
      blocks.forEach(b => {
        ctx.fillStyle = b.i === 0 ? C.sig : 'rgba(236,229,214,.1)';
        ctx.fillRect(b.x, b.y, b.w, b.h);
        if (b.i !== 0) { ctx.fillStyle = 'rgba(236,229,214,.45)'; ctx.fillRect(b.x + 6, b.y + 8, b.w * .5, 3); ctx.fillRect(b.x + 6, b.y + 15, b.w * .3, 3); }
        else { ctx.fillStyle = C.ink; ctx.font = `900 ${Math.max(14, b.h * .38)}px "Big Shoulders Display"`; ctx.fillText('SEU NEGÓCIO', b.x + 10, b.y + b.h - 12); }
      });
      // width ruler
      ctx.fillStyle = C.sig; ctx.font = '500 10px "JetBrains Mono"'; ctx.textAlign = 'center';
      ctx.fillText(`${[1440, 768, 375, 1024][phase]}px`, w / 2, fy - 12);
      ctx.strokeStyle = C.sig; ctx.beginPath(); ctx.moveTo(fx, fy - 6); ctx.lineTo(fx + frameW, fy - 6); ctx.stroke();
      ctx.textAlign = 'left';
    });
  }

  /* ================= PLATE 02 — chaos → signal ================= */
  function plateData(cv) {
    const N = 1440; let pts = [];
    stage(cv, s => {
      const { ctx, w, h, t } = s;
      if (pts.length !== N) pts = Array.from({ length: N }, (_, i) => ({ x: Math.random() * w, y: Math.random() * h, rx: Math.random(), ry: Math.random(), i }));
      const cyc = (t % 9) / 9; // 0..1
      const order = cyc < .15 ? 0 : cyc < .55 ? (cyc - .15) / .4 : cyc < .85 ? 1 : 1 - (cyc - .85) / .15;
      const e = order * order * (3 - 2 * order);
      ctx.fillStyle = C.ink2; ctx.fillRect(0, 0, w, h);
      const bars = 24, bw = (w * .8) / bars;
      const m = s.local;
      pts.forEach(p => {
        const b = p.i % bars;
        const growth = Math.pow((b + 1) / bars, 1.8);
        const bh = h * .7 * growth * (.85 + .15 * Math.sin(b * 1.3));
        const tx = w * .1 + b * bw + bw * .15 + p.rx * bw * .7;
        const ty = h * .88 - p.ry * bh;
        const nx = p.rx * w + Math.sin(t * .6 + p.i) * 12, ny = p.ry * h + Math.cos(t * .5 + p.i * .7) * 12;
        let x = lerp(nx, tx, e), y = lerp(ny, ty, e);
        if (m.in) { const dx = x - m.x, dy = y - m.y, d = Math.hypot(dx, dy); if (d < 80) { x += dx / d * (80 - d) * .6; y += dy / d * (80 - d) * .6; } }
        p.x = lerp(p.x, x, .2); p.y = lerp(p.y, y, .2);
        const top = p.ry > .92 && e > .6;
        ctx.fillStyle = top ? C.paper : C.sig;
        ctx.globalAlpha = .35 + .65 * e * p.ry;
        ctx.fillRect(p.x, p.y, 2, 2);
      });
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(236,229,214,.3)'; ctx.beginPath(); ctx.moveTo(w * .1, h * .88 + 4); ctx.lineTo(w * .9, h * .88 + 4); ctx.stroke();
      ctx.fillStyle = C.paper; ctx.font = '500 10px "JetBrains Mono"';
      ctx.fillText(e > .9 ? 'SINAL ▲ ROI' : e < .1 ? 'RUÍDO' : 'PROCESSANDO…', w * .1, h * .08 + 6);
      ctx.fillStyle = C.sig; ctx.textAlign = 'right';
      ctx.fillText('+' + Math.round(e * 312) + '%', w * .9, h * .08 + 6); ctx.textAlign = 'left';
    });
  }

  /* ================= PLATE 03 — camera iris ================= */
  function plateIris(cv) {
    let open = .5;
    stage(cv, s => {
      const { ctx, w, h, t } = s;
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) * .42;
      const m = s.local;
      const target = m.in ? clamp(1 - Math.hypot(m.x - cx, m.y - cy) / R, .08, .95) : .45 + .35 * Math.sin(t * .8);
      open = lerp(open, target, .08);
      ctx.fillStyle = C.ink2; ctx.fillRect(0, 0, w, h);
      // scene through the lens: sunset bands
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.clip();
      for (let i = 0; i < 14; i++) { ctx.fillStyle = i % 2 ? C.sig : C.jade; ctx.fillRect(cx - R, cy - R + i * (2 * R / 14) + Math.sin(t + i) * 3, 2 * R, R / 7 + 1); }
      ctx.fillStyle = C.paper; ctx.beginPath(); ctx.arc(cx + Math.sin(t * .4) * R * .2, cy - R * .1, R * .22, 0, 7); ctx.fill();
      // blades
      const n = 9, rot = (1 - open) * 1.4 + t * .05;
      const hr = R * (.12 + open * .85);
      for (let i = 0; i < n; i++) {
        const a = rot + (i / n) * Math.PI * 2;
        const a2 = rot + ((i + 1) / n) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * hr, cy + Math.sin(a) * hr);
        ctx.lineTo(cx + Math.cos(a2) * hr, cy + Math.sin(a2) * hr);
        ctx.lineTo(cx + Math.cos(a2 + .9) * R * 1.4, cy + Math.sin(a2 + .9) * R * 1.4);
        ctx.lineTo(cx + Math.cos(a + .9) * R * 1.4, cy + Math.sin(a + .9) * R * 1.4);
        ctx.closePath();
        ctx.fillStyle = i % 2 ? '#141210' : '#1f1c18'; ctx.fill();
        ctx.strokeStyle = 'rgba(236,229,214,.25)'; ctx.lineWidth = 1; ctx.stroke();
      }
      ctx.restore();
      ctx.strokeStyle = C.paper; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
      // ticks + f-number
      for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2; const l = i % 6 ? 6 : 14; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * (R + 8), cy + Math.sin(a) * (R + 8)); ctx.lineTo(cx + Math.cos(a) * (R + 8 + l), cy + Math.sin(a) * (R + 8 + l)); ctx.strokeStyle = 'rgba(236,229,214,.4)'; ctx.stroke(); }
      const f = (16 - open * 14.6).toFixed(1);
      ctx.fillStyle = C.paper; ctx.font = '500 11px "JetBrains Mono"'; ctx.fillText('f/' + f, 16, 24);
      ctx.fillStyle = C.sig; ctx.beginPath(); ctx.arc(w - 22, 20, 5 + Math.sin(t * 4) * 1, 0, 7); ctx.fill();
      ctx.fillStyle = C.paper; ctx.textAlign = 'right'; ctx.fillText('REC', w - 34, 24); ctx.textAlign = 'left';
    });
  }

  /* ================= PLATE 04 — the unexpected move ================= */
  function plateBoard(cv) {
    const moves = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
    let pos = { x: 1, y: 7 }, from = { ...pos }, trail = [{ ...pos }], tm = 0;
    stage(cv, (s, dt) => {
      const { ctx, w, h } = s;
      tm += dt;
      if (tm > 1.1) {
        tm = 0; from = { ...pos };
        const opts = moves.map(([dx, dy]) => ({ x: pos.x + dx, y: pos.y + dy })).filter(p => p.x >= 0 && p.x < 8 && p.y >= 0 && p.y < 8);
        pos = opts[Math.floor(Math.random() * opts.length)];
        trail.push({ ...pos }); if (trail.length > 7) trail.shift();
      }
      const k = clamp(tm / .6, 0, 1), ek = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      ctx.fillStyle = C.ink2; ctx.fillRect(0, 0, w, h);
      const tilt = .55 + (s.local.in ? (s.local.y / h - .5) * .25 : 0);
      const size = Math.min(w, h) * .13, cx = w / 2, cy = h * .5;
      const P = (gx, gy) => { const x = (gx - 4) * size, y = (gy - 4) * size; const rx = x - y, ry = (x + y) * tilt * .5; return [cx + rx * .72, cy + ry * .72]; };
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
        const a = P(x, y), b = P(x + 1, y), c = P(x + 1, y + 1), d = P(x, y + 1);
        ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.lineTo(...d); ctx.closePath();
        ctx.fillStyle = (x + y) % 2 ? '#2a2620' : C.paper; ctx.globalAlpha = (x + y) % 2 ? 1 : .85; ctx.fill();
      }
      ctx.globalAlpha = 1;
      // side thickness
      const L = [P(0, 8), P(8, 8), P(8, 0)];
      ctx.fillStyle = '#0a0908';
      ctx.beginPath(); ctx.moveTo(...L[0]); ctx.lineTo(...L[1]); ctx.lineTo(L[1][0], L[1][1] + 14); ctx.lineTo(L[0][0], L[0][1] + 14); ctx.fill();
      ctx.fillStyle = '#16130f';
      ctx.beginPath(); ctx.moveTo(...L[1]); ctx.lineTo(...L[2]); ctx.lineTo(L[2][0], L[2][1] + 14); ctx.lineTo(L[1][0], L[1][1] + 14); ctx.fill();
      // trail
      ctx.strokeStyle = C.sig; ctx.lineWidth = 2; ctx.setLineDash([4, 5]); ctx.beginPath();
      trail.forEach((p, i) => { const q = P(p.x + .5, p.y + .5); i ? ctx.lineTo(...q) : ctx.moveTo(...q); });
      ctx.stroke(); ctx.setLineDash([]);
      // pawns (the predictable ones)
      [[6, 1], [5, 5], [2, 3], [7, 6]].forEach(([x, y]) => { const q = P(x + .5, y + .5); ctx.fillStyle = '#3a342b'; ctx.beginPath(); ctx.ellipse(q[0], q[1] - 6, 6, 6, 0, 0, 7); ctx.fill(); ctx.fillRect(q[0] - 5, q[1] - 6, 10, 10); });
      // knight token (jumping)
      const pa = P(from.x + .5, from.y + .5), pb = P(pos.x + .5, pos.y + .5);
      const kx = lerp(pa[0], pb[0], ek), ky = lerp(pa[1], pb[1], ek) - Math.sin(ek * Math.PI) * size * 1.4;
      ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.ellipse(lerp(pa[0], pb[0], ek), lerp(pa[1], pb[1], ek), 10, 4, 0, 0, 7); ctx.fill();
      ctx.fillStyle = C.sig; ctx.beginPath(); ctx.moveTo(kx - 9, ky); ctx.lineTo(kx + 9, ky); ctx.lineTo(kx + 6, ky - 14); ctx.lineTo(kx + 9, ky - 26); ctx.lineTo(kx - 4, ky - 34); ctx.lineTo(kx - 10, ky - 22); ctx.lineTo(kx - 3, ky - 20); ctx.lineTo(kx - 8, ky - 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = C.paper; ctx.font = '500 10px "JetBrains Mono"';
      ctx.fillText(`${'abcdefgh'[pos.x]}${8 - pos.y} — CAVALO`, 16, 24);
    });
  }
  const plates = { grid: plateGrid, data: plateData, iris: plateIris, board: plateBoard };
  $$('canvas[data-plate]').forEach(cv => plates[cv.dataset.plate](cv));

  /* ================= COURSES: tap to flip on touch ================= */
  $$('.course').forEach(c => c.addEventListener('click', () => c.classList.toggle('is-flipped')));

  /* ================= ORBIT: seven moons ================= */
  const MOONS = [
    ['Dione', 'Lua de Saturno', 'Órbita 01 — o primeiro passo.'],
    ['Umbriel', 'Lua de Urano', 'Órbita 02 — presença que se mantém.'],
    ['Triton', 'Lua de Netuno', 'Órbita 03 — gira contra a corrente.'],
    ['Hipérion', 'Lua de Saturno', 'Órbita 04 — forma própria, sem molde.'],
    ['Callisto', 'Lua de Júpiter', 'Órbita 05 — escala de gigante.'],
    ['Óberon', 'Lua de Urano', 'Órbita 06 — alcance amplo.'],
    ['Prothéus', 'Lua de Netuno', 'Órbita 07 — a volta completa.']
  ];
  const sys = $('#orbitSystem'), moonInfo = $('#moonInfo');
  let pickedPlan = '';
  const moonEls = MOONS.map((m, i) => {
    const r = 13 + i * 5.2; // % of container (max ~44%)
    const orbit = document.createElement('div'); orbit.className = 'orbit';
    orbit.style.width = orbit.style.height = (r * 2) + '%';
    sys.appendChild(orbit);
    const b = document.createElement('button'); b.className = 'moon'; b.dataset.name = m[0];
    b.setAttribute('aria-label', `Plano ${m[0]}`);
    b.style.setProperty('--s', (10 + (i % 3) * 5) + 'px');
    sys.appendChild(b);
    const show = () => { moonInfo.innerHTML = `<b>${m[0]}</b><span>${m[1]} · ${m[2]}</span>`; };
    b.addEventListener('pointerenter', show);
    b.addEventListener('focus', show);
    b.addEventListener('click', () => {
      moonEls.forEach(o => o.el.classList.remove('is-on')); b.classList.add('is-on');
      pickedPlan = m[0]; show(); updatePreview();
      moonInfo.innerHTML += `<span> · selecionado para o briefing ↓</span>`;
    });
    return { el: b, r, a: Math.random() * Math.PI * 2, sp: (.16 - i * .016) * (i % 2 ? -1 : 1) };
  });
  let orbitVisible = false;
  new IntersectionObserver(([e]) => orbitVisible = e.isIntersecting).observe(sys);
  let hover = false; sys.addEventListener('pointerenter', () => hover = true); sys.addEventListener('pointerleave', () => hover = false);
  (function spin() {
    if (orbitVisible) {
      const W = sys.clientWidth;
      moonEls.forEach(m => {
        if (!RM) m.a += m.sp * (hover ? .15 : 1) / 60;
        const rr = m.r / 100 * W;
        m.el.style.transform = `translate(${W / 2 + Math.cos(m.a) * rr}px,${W / 2 + Math.sin(m.a) * rr}px)`;
      });
    }
    requestAnimationFrame(spin);
  })();

  /* ================= CULTURA: drag to scroll ================= */
  const track = $('#culturaTrack');
  let down = false, sx = 0, sl = 0, moved = 0;
  track.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = 0; sx = e.clientX; sl = track.scrollLeft; track.classList.add('is-drag'); });
  addEventListener('pointerup', () => { down = false; track.classList.remove('is-drag'); });
  addEventListener('pointermove', e => { if (!down) return; moved = e.clientX - sx; track.scrollLeft = sl - moved; });
  track.setAttribute('data-cursor', 'arraste');

  /* ================= BRIEF → WhatsApp ================= */
  const form = $('#brief'), preview = $('#briefPreview');
  const PHONE = '5516981180180';
  function buildMsg() {
    const sel = $$('input[name=s]:checked', form).map(i => i.value);
    const nome = $('#fNome').value.trim(), emp = $('#fEmpresa').value.trim();
    let msg = 'Olá, fernandodoc!' + (nome ? ` Aqui é ${nome}${emp ? `, da ${emp}` : ''}.` : (emp ? ` Falo pela ${emp}.` : ''));
    msg += sel.length ? `\nQuero conversar sobre: ${sel.join(', ')}.` : '\nQuero conversar sobre…';
    if (pickedPlan) msg += `\nMe interessei pelo plano ${pickedPlan}.`;
    return { msg, sel };
  }
  function updatePreview() { preview.textContent = buildMsg().msg; }
  form.addEventListener('input', updatePreview);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const { msg, sel } = buildMsg();
    if (!sel.length && !pickedPlan) { form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake'); $('#briefOpts input').focus(); return; }
    window.open(`https://wa.me/${PHONE}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
  });
  // service chips in quadrants pre-select the brief
  $$('[data-intent]').forEach(a => a.addEventListener('click', () => {
    const map = { 'Já tenho um site': 'Já tenho um site', 'Não tenho um site': 'Site novo' };
    const v = map[a.dataset.intent];
    const box = $$('input[name=s]', form).find(i => i.value === v);
    if (box) { box.checked = true; updatePreview(); }
  }));
  updatePreview();

  /* ================= smooth anchor jumps ================= */
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href'); if (id.length < 2) return;
    const t = $(id); if (!t) return;
    e.preventDefault();
    window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - (id === '#top' ? 0 : 40), behavior: RM ? 'auto' : 'smooth' });
  }));

  $('#yr').textContent = new Date().getFullYear();
  onScroll();
})();
