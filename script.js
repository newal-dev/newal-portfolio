document.documentElement.classList.add('js');
document.getElementById('year').textContent = new Date().getFullYear();

/* ---------- The woven pictures ----------
   Each project has a small picture made of stitches. Changing project
   re-weaves only the stitches that differ. */
(() => {
  const cloth = document.getElementById('cloth');
  const canvas = document.getElementById('weave');
  const link = document.getElementById('project-link');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Pictures are drawn on a 52 x 36 grid. 1 green, 2 gold, 3 soft green, 0 unpicked.
  const box = (p, x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) p(i, j, c); };
  const disc = (p, cx, cy, r, c) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + r * .6) p(cx + i, cy + j, c); };
  const house = p => {
    for (let j = 0; j < 14; j++) box(p, 23 - Math.round(j * 1.35), 2 + j, 2 + Math.round(j * 1.35) * 2, 1, 1);
    box(p, 31, 3, 4, 7, 1);
    box(p, 10, 16, 28, 18, 3);
    box(p, 20, 23, 8, 11, 1); box(p, 25, 28, 1, 2, 2);
    for (const x of [13, 31]) { box(p, x, 20, 5, 6, 2); box(p, x + 2, 20, 1, 6, 3); }
    disc(p, 46, 19, 5, 1); box(p, 46, 25, 1, 9, 2);
    box(p, 0, 34, 52, 1, 1);
  };
  const cap = p => {
    box(p, 14, 17, 24, 11, 3);
    for (let j = -8; j <= 8; j++) { const w = 23 - Math.abs(j) * 3 + (j ? 1 : 0); if (w > 0) box(p, 26 - w, 12 + j, w * 2, 1, 1); }
    box(p, 26, 12, 20, 1, 2); box(p, 45, 12, 1, 13, 2); box(p, 43, 25, 5, 7, 2);
  };
  const truck = p => {
    box(p, 1, 7, 31, 19, 1); box(p, 5, 12, 23, 1, 2); box(p, 5, 15, 15, 1, 2);
    box(p, 34, 13, 11, 13, 3); box(p, 45, 19, 6, 7, 3); box(p, 37, 15, 7, 5, 0);
    for (const x of [9, 41]) { disc(p, x, 27, 5, 0); disc(p, x, 27, 4, 1); disc(p, x, 27, 1, 2); }
    for (let x = 0; x < 52; x += 4) box(p, x, 34, 2, 1, 2);
  };
  const lock = p => {
    disc(p, 25, 11, 10, 1); disc(p, 25, 11, 7, 0); box(p, 15, 11, 21, 6, 0); box(p, 15, 11, 4, 6, 1); box(p, 32, 11, 4, 6, 1);
    box(p, 11, 16, 29, 18, 1); box(p, 13, 18, 25, 14, 3);
    disc(p, 25, 23, 2, 2); box(p, 24, 25, 3, 5, 2);
  };
  const person = p => {
    disc(p, 26, 18, 17, 1); disc(p, 26, 18, 15, 0);
    disc(p, 26, 8, 2, 2);
    box(p, 16, 13, 21, 3, 1); box(p, 23, 13, 7, 10, 1);
    for (let j = 0; j < 8; j++) { box(p, 22 - (j >> 1), 23 + j, 3, 1, 1); box(p, 28 + (j >> 1), 23 + j, 3, 1, 1); }
  };
  const PROJECTS = [
    [house, 'Property Listing Platform', '#property'], [truck, 'Reflect Logistics System', '#reflect'], [lock, 'Dimts', '#dimts'],
    [cap, 'EduTrack', '#edutrack'], [person, 'Inclusive Access', '#inclusive'],
  ];
  const COLS = 72, BORDER = 11, TILE = 18, SWEEP = 620, STITCH = 180;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const dark = matchMedia('(prefers-color-scheme: dark)');
  let rows = 70, size = 6, colours = [], now = [], next = [], started = 0, frame = 0, current = 0, pointer = null, auto = 0;

  const readColours = () => {
    const s = getComputedStyle(document.documentElement);
    colours = ['--cloth-dot', '--t-green', '--t-gold', '--t-soft'].map(v => s.getPropertyValue(v).trim());
  };

  // 0 cloth, 1 green, 2 gold, 3 soft green
  const border = (x, y) => {
    if (y === 0 || y === BORDER - 1) return x % 2 ? 1 : 0;
    const v = (y + Math.abs(x % TILE - 9)) % 9;
    return v < 2 ? 1 : v === 3 ? 2 : v === 5 || v === 6 ? 3 : 0;
  };

  const weave = picture => {
    const cells = Array.from({ length: COLS * rows }, (_, i) => {
      const x = i % COLS, y = (i / COLS) | 0, top = y - 2, bottom = rows - 3 - y;
      if (top >= 0 && top < BORDER) return border(x, top);
      if (bottom >= 0 && bottom < BORDER) return border(x, bottom);
      return 0;
    });
    const left = (COLS - 52) >> 1, up = (rows - 36) >> 1;
    picture((x, y, c) => {
      const X = x + left, Y = y + up;
      if (X >= 0 && X < COLS && Y > BORDER + 1 && Y < rows - BORDER - 2) cells[Y * COLS + X] = c;
    });
    return cells;
  };

  const draw = time => {
    frame = 0;
    const t = calm.matches ? Infinity : time - started;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < next.length; i++) {
      const x = i % COLS, y = (i / COLS) | 0;
      // Rows fill from alternating sides, like a shuttle passing back and forth.
      const along = (y % 2 ? COLS - x : x) / COLS;
      const p = Math.min(1, Math.max(0, (t - (along * .55 + y / rows * .45) * SWEEP) / STITCH));
      const changing = now[i] !== next[i];
      const c = changing && p < .5 ? now[i] : next[i];
      let s = c ? .84 : .26;
      if (changing) s *= Math.abs(p - .5) * 2;
      let colour = colours[c];
      if (pointer) {
        const near = 1 - Math.hypot(x - pointer.x, y - pointer.y) / 7;
        if (near > 0) { s = Math.min(1, s + near * (c ? .2 : .5)); if (!c) colour = colours[2]; }
      }
      const w = s * size;
      ctx.fillStyle = colour;
      ctx.fillRect((x + .5) * size - w / 2, (y + .5) * size - w / 2, w, w);
    }
    if (t < SWEEP + STITCH) request(); else now = next;
  };
  const request = () => { frame ||= requestAnimationFrame(draw); };

  const show = i => {
    current = i % PROJECTS.length;
    // If a change is still running, carry on from the picture being woven.
    now = next.length ? next : new Array(COLS * rows).fill(0);
    next = weave(PROJECTS[current][0]);
    link.textContent = PROJECTS[current][1];
    link.href = PROJECTS[current][2];
    started = performance.now();
    request();
  };

  const fit = () => {
    const box = cloth.getBoundingClientRect();
    if (!box.width) return;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(box.width * ratio);
    canvas.height = Math.round(box.height * ratio);
    size = canvas.width / COLS;
    rows = Math.round(canvas.height / size);
    now = next = weave(PROJECTS[current][0]);
    started = -1e6;
    request();
  };

  cloth.addEventListener('click', () => { clearTimeout(auto); show(current + 1); });
  cloth.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const box = cloth.getBoundingClientRect();
    pointer = { x: (e.clientX - box.left) / box.width * COLS, y: (e.clientY - box.top) / box.height * rows };
    request();
  });
  cloth.addEventListener('pointerleave', () => { pointer = null; request(); });
  dark.addEventListener('change', () => { readColours(); request(); });

  readColours();
  fit();
  next = []; show(0);
  new ResizeObserver(() => {
    if (Math.abs(cloth.clientWidth * Math.min(devicePixelRatio || 1, 2) - canvas.width) > 2) fit();
  }).observe(cloth);
  // One change by itself shows that the picture moves; after that it waits for a tap.
  if (!calm.matches) auto = setTimeout(() => show(1), 2600);
})();

/* ---------- Encryption demo ----------
   Real AES-256-GCM with a key that exists only in this tab. */
(async () => {
  const input = document.getElementById('plain');
  const out = document.getElementById('cipher');
  if (!window.crypto?.subtle) { out.textContent = 'Open this page over https to try it.'; return; }
  const key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  let turn = 0;
  const lock = async () => {
    const mine = ++turn;
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(input.value)));
    if (mine !== turn) return;
    out.textContent = [...iv, ...sealed].map(b => b.toString(16).padStart(2, '0')).join(' ');
  };
  input.addEventListener('input', lock);
  lock();
})();
