document.documentElement.classList.add('js');
document.getElementById('year').textContent = new Date().getFullYear();

/* ---------- The woven greeting ----------
   Each word is drawn small on a hidden canvas, then every dark pixel becomes
   one stitch on the cloth. The top and bottom edges carry a tibeb border. */
(() => {
  const cloth = document.getElementById('cloth');
  const canvas = document.getElementById('weave');
  const caption = document.getElementById('greeting');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const WORDS = [
    ['ሰላም', 'Amharic'], ['Hello', 'English'], ['Akkam', 'Afaan Oromoo'], ['ከመይ', 'Tigrinya'], ['Salaan', 'Somali'],
  ];
  const COLS = 72, BORDER = 11, TILE = 18, SWEEP = 620, STITCH = 180;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const dark = matchMedia('(prefers-color-scheme: dark)');
  let rows = 70, size = 6, colours = [], now = [], next = [], started = 0, frame = 0, word = 0, pointer = null, auto = 0;

  const readColours = () => {
    const s = getComputedStyle(document.documentElement);
    colours = ['--cloth-dot', '--t-green', '--t-gold', '--t-red'].map(v => s.getPropertyValue(v).trim());
  };

  // 0 cloth, 1 green, 2 gold, 3 red
  const border = (x, y) => {
    if (y === 0 || y === BORDER - 1) return x % 2 ? 1 : 0;
    const t = x % TILE, dy = Math.abs(y - 5), d = Math.abs(t - 9) + dy, e = Math.min(t, TILE - t) + dy;
    if (d <= 1) return 2;
    if (d === 3) return 3;
    if (d === 5 || d === 6) return 1;
    return e <= 1 ? 3 : 0;
  };

  const weave = text => {
    const c = document.createElement('canvas');
    c.width = COLS; c.height = rows;
    const g = c.getContext('2d', { willReadFrequently: true });
    const font = px => `800 ${px}px "Atkinson Hyperlegible Next", "Noto Sans Ethiopic", sans-serif`;
    g.font = font(40);
    const px = Math.min(40 * (COLS - 10) / g.measureText(text).width, (rows - 2 * BORDER) * .62);
    g.font = font(px);
    const m = g.measureText(text);
    g.fillText(text, (COLS - m.width) / 2, rows / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    const data = g.getImageData(0, 0, COLS, rows).data;
    return Array.from({ length: COLS * rows }, (_, i) => {
      const x = i % COLS, y = (i / COLS) | 0, top = y - 2, bottom = rows - 3 - y;
      if (top >= 0 && top < BORDER) return border(x, top);
      if (bottom >= 0 && bottom < BORDER) return border(x, bottom);
      return data[i * 4 + 3] > 115 ? 1 : 0;
    });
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
    word = i % WORDS.length;
    // If a change is still running, carry on from the word being woven.
    now = next.length ? next : new Array(COLS * rows).fill(0);
    next = weave(WORDS[word][0]);
    caption.textContent = `Hello in ${WORDS[word][1]}`;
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
    now = next = weave(WORDS[word][0]);
    started = -1e6;
    request();
  };

  cloth.addEventListener('click', () => { clearTimeout(auto); show(word + 1); });
  cloth.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    const box = cloth.getBoundingClientRect();
    pointer = { x: (e.clientX - box.left) / box.width * COLS, y: (e.clientY - box.top) / box.height * rows };
    request();
  });
  cloth.addEventListener('pointerleave', () => { pointer = null; request(); });
  dark.addEventListener('change', () => { readColours(); request(); });

  const start = () => {
    readColours();
    fit();
    next = []; show(0);
    document.documentElement.classList.add('woven');
    new ResizeObserver(() => {
      if (Math.abs(cloth.clientWidth * Math.min(devicePixelRatio || 1, 2) - canvas.width) > 2) fit();
    }).observe(cloth);
    // One change by itself shows that the cloth moves; after that it waits for a tap.
    if (!calm.matches) auto = setTimeout(() => show(1), 2600);
  };
  const fonts = Promise.all([
    document.fonts.load('800 40px "Noto Sans Ethiopic"', 'ሰላምከመይ'),
    document.fonts.load('800 40px "Atkinson Hyperlegible Next"', 'Hello'),
  ]).catch(() => {});
  Promise.race([fonts, new Promise(r => setTimeout(r, 2500))]).then(start);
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
