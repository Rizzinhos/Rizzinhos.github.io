/* Rizzinhos portfolio: star field, ASCII sphere, case-file enhancer.
   No dependencies. Everything here is progressive: the page works without it. */
(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- pointer ---------- */
  const ptr = { x: -9999, y: -9999, active: false };
  window.addEventListener('pointermove', (e) => {
    ptr.x = e.clientX; ptr.y = e.clientY; ptr.active = true;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { ptr.active = false; });
  window.addEventListener('blur', () => { ptr.active = false; });

  /* ---------- star field ---------- */
  const sc = document.getElementById('stars');
  const sx = sc ? sc.getContext('2d') : null;
  let SW = 0, SH = 0, stars = [];
  const par = { x: 0, y: 0 };

  function sizeStars() {
    if (!sx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    SW = window.innerWidth; SH = window.innerHeight;
    sc.width = Math.round(SW * dpr); sc.height = Math.round(SH * dpr);
    sx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.min(230, Math.round((SW * SH) / 9000));
    stars = Array.from({ length: n }, () => ({
      x: Math.random() * SW,
      y: Math.random() * SH,
      z: 0.2 + Math.random() * 0.8,
      r: 0.4 + Math.random() * 1.3,
      ph: Math.random() * TAU,
      sp: 0.4 + Math.random() * 1.2,
      tint: Math.random() < 0.14,
    }));
  }

  function drawStars(t, dt) {
    if (!sx) return;
    sx.clearRect(0, 0, SW, SH);
    const cx = SW / 2, cy = SH / 2;
    const tx = ptr.active ? ptr.x - cx : 0;
    const ty = ptr.active ? ptr.y - cy : 0;
    par.x += (tx - par.x) * 0.04;
    par.y += (ty - par.y) * 0.04;
    const sy = window.scrollY;
    const near = [];

    for (const s of stars) {
      if (!reduce) {
        s.x -= 5 * s.z * dt;
        if (s.x < -4) s.x = SW + 4;
      }
      const px = s.x - par.x * s.z * 0.03;
      const py = (((s.y - sy * s.z * 0.08 - par.y * s.z * 0.03) % SH) + SH) % SH;
      let a = 0.32 + 0.6 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph));
      let r = s.r;
      if (ptr.active) {
        const d = Math.hypot(px - ptr.x, py - ptr.y);
        if (d < 150) {
          const k = 1 - d / 150;
          a = Math.min(1, a + k * 0.7);
          r = s.r * (1 + k * 0.9);
          if (near.length < 14) near.push([px, py, k]);
        }
      }
      sx.fillStyle = s.tint
        ? `rgba(236,122,226,${a.toFixed(3)})`
        : `rgba(222,218,255,${a.toFixed(3)})`;
      if (r > 1) { sx.beginPath(); sx.arc(px, py, r, 0, TAU); sx.fill(); }
      else sx.fillRect(px - r / 2, py - r / 2, r * 1.4, r * 1.4);
    }

    // faint constellation around the cursor
    if (near.length > 1) {
      sx.lineWidth = 1;
      for (let i = 0; i < near.length; i++) {
        for (let j = i + 1; j < near.length; j++) {
          const d = Math.hypot(near[i][0] - near[j][0], near[i][1] - near[j][1]);
          if (d < 95) {
            sx.strokeStyle = `rgba(209,79,198,${(0.22 * (1 - d / 95)).toFixed(3)})`;
            sx.beginPath();
            sx.moveTo(near[i][0], near[i][1]);
            sx.lineTo(near[j][0], near[j][1]);
            sx.stroke();
          }
        }
      }
    }
  }

  /* ---------- ASCII sphere ---------- */
  const oc = document.getElementById('orb');
  const ox = oc ? oc.getContext('2d') : null;
  const COLS = 60, ROWS = 33;          // cell ratio ~0.55, like a monospace glyph
  const RAMP = ' .:-=+*#%@';
  const TILT = -0.38;
  const cells = [];
  let OW = 0, cellW = 0, cellH = 0;
  const L = { x: -0.4, y: 0.4 };
  let prox = 0, angle = 0.8;

  // geometry: precomputed once
  (function build() {
    const r0 = 0.94;
    const ct = Math.cos(TILT), st = Math.sin(TILT);
    for (let j = 0; j < ROWS; j++) {
      for (let i = 0; i < COLS; i++) {
        const u = ((i + 0.5) / COLS * 2 - 1) / r0;
        const v = -((j + 0.5) / ROWS * 2 - 1) / r0;
        const d = u * u + v * v;
        if (d >= 1) continue;
        const w = Math.sqrt(1 - d);
        // surface coordinates on the tilted body
        const sxn = u * ct - v * st;
        const syn = u * st + v * ct;
        cells.push({ i, j, nx: u, ny: v, nz: w, lat: Math.asin(clamp(syn, -1, 1)), lon: Math.atan2(sxn, w) });
      }
    }
  })();

  // palette: 9 amber-mix steps x 10 brightness levels
  const MAG = [[58, 38, 92], [209, 79, 198], [255, 232, 250]];
  const AMB = [[96, 62, 10], [255, 176, 0], [255, 243, 208]];
  const lerp = (a, b, t) => a.map((v, k) => Math.round(v + (b[k] - v) * t));
  const along = (stops, t) => (t < 0.6 ? lerp(stops[0], stops[1], t / 0.6) : lerp(stops[1], stops[2], (t - 0.6) / 0.4));
  const PAL = Array.from({ length: 9 }, (_, m) =>
    Array.from({ length: 10 }, (_, lvl) => {
      const t = clamp((lvl - 1) / 8, 0, 1);
      const c = lerp(along(MAG, t), along(AMB, t), m / 8);
      return `rgb(${c[0]},${c[1]},${c[2]})`;
    })
  );

  function sizeOrb() {
    if (!ox) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    OW = oc.clientWidth || 480;
    oc.width = Math.round(OW * dpr); oc.height = Math.round(OW * dpr);
    ox.setTransform(dpr, 0, 0, dpr, 0, 0);
    cellW = OW / COLS; cellH = OW / ROWS;
    ox.font = `500 ${(cellH * 0.92).toFixed(1)}px "JetBrains Mono", ui-monospace, Menlo, Consolas, monospace`;
    ox.textAlign = 'center';
    ox.textBaseline = 'middle';
  }

  const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };

  function drawOrb(t, dt) {
    if (!ox) return;
    const rect = oc.getBoundingClientRect();
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    let tx, ty, p = 0;
    if (ptr.active) {
      tx = (ptr.x - cx) / (rect.width * 0.9);
      ty = -(ptr.y - cy) / (rect.height * 0.9);
      const d = Math.hypot(ptr.x - cx, ptr.y - cy);
      p = clamp(1 - (d - rect.width * 0.32) / (rect.width * 0.6), 0, 1);
    } else {
      tx = Math.cos(t * 0.4) * 0.6 - 0.25;
      ty = Math.sin(t * 0.3) * 0.4 + 0.35;
    }
    L.x += (clamp(tx, -1.5, 1.5) - L.x) * 0.1;
    L.y += (clamp(ty, -1.5, 1.5) - L.y) * 0.1;
    prox += (p - prox) * 0.07;

    const lz = 0.55;
    const ln = Math.hypot(L.x, L.y, lz);
    const lx = L.x / ln, ly = L.y / ln, lzz = lz / ln;
    if (!reduce) angle += dt * (0.2 + 0.85 * prox);
    const m = Math.round(prox * 8);
    const pal = PAL[m];

    ox.clearRect(0, 0, OW, OW);
    for (let k = 0; k < cells.length; k++) {
      const c = cells[k];
      const lam = Math.max(0, c.nx * lx + c.ny * ly + c.nz * lzz);
      const lon = c.lon + angle;
      let f = (lon / TAU * 24) % 1; if (f < 0) f += 1;
      const dLon = Math.min(f, 1 - f);
      let g = (c.lat / Math.PI + 0.5) * 12; g -= Math.floor(g);
      const dLat = Math.min(g, 1 - g);
      const grid = Math.max(1 - smooth(0.04, 0.12, dLon), 1 - smooth(0.04, 0.12, dLat));
      const b = 0.1 + lam * 0.5 + grid * (0.12 + lam * 0.55);
      const lvl = Math.min(9, Math.floor(b * 10));
      if (lvl < 1) continue;
      ox.fillStyle = pal[lvl];
      ox.fillText(RAMP[lvl], (c.i + 0.5) * cellW, (c.j + 0.5) * cellH);
    }
  }

  /* ---------- main loop ---------- */
  let last = performance.now(), frame = 0, orbAcc = 0, orbVisible = true;

  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now; frame++; orbAcc += dt;
    drawStars(now / 1000, dt);
    if (orbVisible && frame % 2 === 0) { drawOrb(now / 1000, orbAcc); orbAcc = 0; }
    requestAnimationFrame(loop);
  }

  sizeStars(); sizeOrb();
  let rz;
  window.addEventListener('resize', () => {
    clearTimeout(rz);
    rz = setTimeout(() => { sizeStars(); sizeOrb(); if (reduce) { drawStars(0, 0); drawOrb(0, 0); } }, 120);
  });

  if (oc && 'IntersectionObserver' in window) {
    new IntersectionObserver((es) => { orbVisible = es[0].isIntersecting; }, { threshold: 0 }).observe(oc);
  }

  if (reduce) { drawStars(0, 0); drawOrb(0, 0); }
  else requestAnimationFrame(loop);

  /* ---------- clock ---------- */
  const clockEl = document.getElementById('clock');
  function tick() {
    if (!clockEl) return;
    try {
      clockEl.textContent = new Intl.DateTimeFormat('en-GB', {
        hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Campo_Grande',
      }).format(new Date());
    } catch (_) {
      const d = new Date();
      clockEl.textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    }
  }
  tick(); setInterval(tick, 15000);

  /* ---------- reveal on scroll ---------- */
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach((el, i) => {
      el.style.transitionDelay = (i % 4) * 70 + 'ms';
      io.observe(el);
    });
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  /* ---------- nav highlight ---------- */
  const links = [...document.querySelectorAll('.statusbar nav a')];
  const targets = links.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  if ('IntersectionObserver' in window && targets.length) {
    const nio = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          links.forEach((a) => a.removeAttribute('aria-current'));
          const a = links.find((l) => l.getAttribute('href') === '#' + en.target.id);
          if (a) a.setAttribute('aria-current', 'true');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    targets.forEach((t) => nio.observe(t));
  }

  /* ---------- case files: pointer light ---------- */
  document.querySelectorAll('.case').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      el.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }, { passive: true });
  });

  /* ---------- case files: declassify from the GitHub API ---------- */
  const CACHE_MS = 6 * 60 * 60 * 1000;           // fetch at most every 6 hours per repo
  const REPO_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

  async function fetchRepo(repo) {
    const key = 'gh:' + repo;
    try {
      const c = JSON.parse(localStorage.getItem(key) || 'null');
      if (c && Date.now() - c.t < CACHE_MS) return c.d;
    } catch (_) { /* storage unavailable: carry on */ }
    const r = await fetch('https://api.github.com/repos/' + repo, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!r.ok) throw new Error('GitHub API ' + r.status);
    const j = await r.json();
    const d = {
      description: j.description || '',
      language: j.language || '',
      stars: j.stargazers_count || 0,
      pushed: j.pushed_at || '',
      url: j.html_url || ('https://github.com/' + repo),
    };
    try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), d })); } catch (_) { /* ignore */ }
    return d;
  }

  document.querySelectorAll('.case[data-repo]').forEach(async (el) => {
    const repo = (el.dataset.repo || '').trim();
    if (!repo || !REPO_RE.test(repo)) return;

    const link = el.querySelector('.repo-link');
    const note = el.querySelector('.foot-note');
    link.href = 'https://github.com/' + repo;
    link.hidden = false;
    if (note) note.textContent = repo;

    try {
      const d = await fetchRepo(repo);
      el.dataset.state = 'declassified';
      el.querySelector('.state b').textContent = 'Declassified';
      const red = el.querySelector('.redact'); if (red) red.hidden = true;
      if (d.description) el.querySelector('.case-desc').textContent = d.description;
      if (/^https:\/\/github\.com\//.test(d.url)) link.href = d.url;

      const meta = el.querySelector('.case-meta');
      const bits = [];
      if (d.language) bits.push(d.language);
      bits.push('★ ' + d.stars);
      if (d.pushed) {
        bits.push('updated ' + new Date(d.pushed).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }));
      }
      meta.textContent = bits.join('  ·  ');
      meta.hidden = false;
    } catch (_) {
      /* API limit or offline: keep the card as it is, the repository link still works */
    }
  });
})();
