/* Omniglotat: headline warps and strings into a web around a half ring.
   Usage: <script src="strings.js" defer></script>  (targets #cta) */
(() => {
  const CONFIG = {
    background: '#121212',
    ink: '255,255,255',
    strings: 70,        // text -> web
    nodes: 100,         // web density
    melt: 1.1,            // letter distortion, 0 = off
    speed: 1,
    glyphAlpha: 0.11,   // background characters
    glyphs: 'ñßøþжщдψξשמعق語文한글अआあアກຂԱԲ'
  };

  const root = document.getElementById('cta');
  if (!root) return;
  const h1 = root.querySelector('h1');

  const style = document.createElement('style');
  style.textContent = `
    #cta{position:relative;overflow:hidden;isolation:isolate;background:${CONFIG.background};
         min-height:460px;display:flex;flex-direction:column;justify-content:center;
         align-items:flex-start;padding:48px;box-sizing:border-box}
    #cta>canvas{position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none}
    #cta h1{max-width:52%;color:transparent;margin:0 0 24px;text-align:left}
    #cta h2{color:#fff;margin:0;text-align:left}
    @media (max-width:700px){
      #cta{justify-content:flex-start;padding:32px 20px;min-height:600px}
      #cta h1{max-width:100%}
    }`;
  document.head.appendChild(style);

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  root.prepend(canvas);
  const ctx = canvas.getContext('2d');
  const textLayer = document.createElement('canvas');
  const tctx = textLayer.getContext('2d', { willReadFrequently: true });
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let W = 0, H = 0, dpr = 1, lines = [], strings = [], nodes = [], links = [], cells = [], ring = {};
  let visible = true, raf = 0;
  const mouse = { x: -999, y: -999 };

  // small seeded random, so the shape doesn't reshuffle on every resize
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // Draw each character exactly where the browser laid out the real <h1>
  function drawText() {
    const box = root.getBoundingClientRect();
    const cs = getComputedStyle(h1);
    tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    tctx.clearRect(0, 0, W, H);
    tctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    tctx.fillStyle = `rgb(${CONFIG.ink})`;
    tctx.textBaseline = 'middle';
    lines = [];
    const walker = document.createTreeWalker(h1, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let node; (node = walker.nextNode());) {
      for (let i = 0; i < node.length; i++) {
        const ch = node.data[i];
        if (!ch.trim()) continue;
        range.setStart(node, i);
        range.setEnd(node, i + 1);
        const r = range.getBoundingClientRect();
        const x = r.left - box.left, y = r.top - box.top;
        tctx.fillText(ch, x, y + r.height / 2);
        let line = lines.find(l => Math.abs(l.y - y) < r.height / 2);
        if (!line) lines.push(line = { x0: x, x1: x + r.width, y, h: r.height, chars: [] });
        line.x0 = Math.min(line.x0, x);
        line.x1 = Math.max(line.x1, x + r.width);
        line.chars.push({ x: x + r.width / 2, y: y + r.height / 2 });
      }
    }
  }

  // Strings start on real ink, mostly at the right end of each line
  function findAnchors() {
    const anchors = [];
    for (const l of lines) {
      const sx = Math.floor((l.x0 + (l.x1 - l.x0) * 0.6) * dpr);
      const sy = Math.floor(l.y * dpr);
      const w = Math.ceil(l.x1 * dpr) - sx, h = Math.ceil(l.h * dpr);
      if (w <= 0 || h <= 0) continue;
      const data = tctx.getImageData(sx, sy, w, h).data;
      for (let y = 0; y < h; y += 2) {
        for (let x = w - 1; x >= 0; x--) {
          if (data[(y * w + x) * 4 + 3] > 128) {
            anchors.push({ x: (sx + x) / dpr, y: (sy + y) / dpr });
            break;
          }
        }
      }
    }
    return anchors;
  }

  function build() {
    const box = root.getBoundingClientRect();
    W = box.width; H = box.height;
    dpr = Math.min(devicePixelRatio || 1, 2);
    for (const c of [canvas, textLayer]) { c.width = W * dpr; c.height = H * dpr; }

    const narrow = W <= 700;
    ring = narrow
      ? { x: W, y: H * 0.74, r: Math.min(W * 0.27, H * 0.16) }
      : { x: W, y: H * 0.5, r: Math.min(W * 0.16, H * 0.36) };

    drawText();
    prepareMelt();
    seed = 7;
    buildWeb();

    const anchors = findAnchors();
    const outer = nodes.filter(n => n.d > 0.3 && n.x < ring.x - ring.r * 0.8 && n.y > 0 && n.y < H);
    strings = [];
    if (anchors.length && outer.length) {
      for (let i = 0; i < CONFIG.strings; i++) {
        strings.push({
          a: anchors[Math.floor(rnd() * anchors.length)],
          b: outer[Math.floor(rnd() * outer.length)],
          sag: (rnd() - 0.35) * 70, p: rnd() * 6.28, o: 0.07 + rnd() * 0.25
        });
      }
    }

    cells = [];
    const glyphs = [...CONFIG.glyphs], gap = narrow ? 38 : 46;
    for (let y = gap / 2; y < H; y += gap) {
      for (let x = gap / 2; x < W; x += gap) {
        cells.push({
          x: x + (rnd() - 0.5) * gap * 0.6, y: y + (rnd() - 0.5) * gap * 0.6,
          size: 12 + rnd() * 18, rate: 0.15 + rnd() * 0.9, p: rnd() * 100,
          n: Math.floor(rnd() * glyphs.length)
        });
      }
    }
  }

  // A torn cobweb wrapped around the half ring
  function buildWeb() {
    const R = ring.r;
    const holes = Array.from({ length: 12 }, () => {
      const a = Math.PI / 2 + rnd() * Math.PI, d = R * (1.15 + rnd() * 1.1);
      return { x: ring.x + Math.cos(a) * d, y: ring.y + Math.sin(a) * d, r: R * (0.06 + rnd() * 0.14) };
    });
    const node = (ang, d) => ({
      x: ring.x + Math.cos(ang) * R * (1 + d), y: ring.y + Math.sin(ang) * R * (1 + d),
      d, p: rnd() * 6.28
    });
    nodes = [];
    const rim = 46;
    for (let i = 0; i <= rim; i++) nodes.push(node(Math.PI / 2 + Math.PI * i / rim, 0));
    for (let i = 0; i < CONFIG.nodes * 3 && nodes.length < CONFIG.nodes; i++) {
      const n = node(Math.PI / 2 + rnd() * Math.PI, rnd() ** 1.5 * 1.15);
      if (!holes.some(h => Math.hypot(n.x - h.x, n.y - h.y) < h.r)) nodes.push(n);
    }
    links = [];
    const seen = new Set();
    const link = (i, j, o) => {
      const key = i < j ? i + '-' + j : j + '-' + i;
      if (i === j || seen.has(key)) return;
      seen.add(key);
      links.push({ a: nodes[i], b: nodes[j], o, sag: (rnd() - 0.3) * 0.18 });
    };
    nodes.forEach((n, i) => {
      const near = nodes.map((m, j) => [Math.hypot(n.x - m.x, n.y - m.y), j])
        .sort((p, q) => p[0] - q[0]);
      for (let k = 1; k <= 6 && k < near.length; k++) link(i, near[k][1], 0.14 + rnd() * 0.4);
    });
    for (let k = 0; k < 320; k++) {      // long taut threads across the gaps
      const i = Math.floor(rnd() * nodes.length), j = Math.floor(rnd() * nodes.length);
      if (Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y) < R * 1.1) link(i, j, 0.05 + rnd() * 0.12);
    }
  }

  function push(x, y) {   // strings part around the pointer
    const dx = x - mouse.x, dy = y - mouse.y, d = Math.hypot(dx, dy);
    if (d > 90 || d === 0) return [x, y];
    const f = (1 - d / 90) ** 2 * 40;
    return [x + dx / d * f, y + dy / d * f];
  }

  const sway = (n, t) => push(
    n.x + Math.sin(t * 0.8 + n.p) * 3 * n.d,
    n.y + Math.cos(t * 0.6 + n.p) * 3 * n.d);

  function drawWeb(t) {
    ctx.lineWidth = 0.6;
    for (const l of links) {
      const [ax, ay] = sway(l.a, t), [bx, by] = sway(l.b, t);
      const len = Math.hypot(bx - ax, by - ay);
      ctx.strokeStyle = `rgba(${CONFIG.ink},${l.o})`;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + len * l.sag, bx, by);
      ctx.stroke();
    }
    for (const s of strings) {
      const [bx, by] = sway(s.b, t);
      const [mx, my] = push((s.a.x + bx) / 2, (s.a.y + by) / 2 + s.sag + Math.sin(t * 0.7 + s.p) * 6);
      ctx.strokeStyle = `rgba(${CONFIG.ink},${s.o})`;
      ctx.beginPath();
      ctx.moveTo(s.a.x, s.a.y);
      ctx.quadraticCurveTo(mx, my, bx, by);
      ctx.stroke();
    }
    ctx.fillStyle = CONFIG.background;
    ctx.beginPath();
    ctx.arc(ring.x, ring.y, ring.r - 1, 0, 6.2832);
    ctx.fill();
    ctx.strokeStyle = `rgba(${CONFIG.ink},.85)`;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Characters from many scripts, shifting across the whole section
  function drawGlyphs(t) {
    const glyphs = [...CONFIG.glyphs];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const c of cells) {
      const phase = t * c.rate + c.p, step = Math.floor(phase);
      const fade = Math.sin((phase - step) * Math.PI);   // out, swap, in
      ctx.font = `${c.size}px serif`;
      ctx.fillStyle = `rgba(${CONFIG.ink},${CONFIG.glyphAlpha * fade})`;
      ctx.fillText(glyphs[(c.n + step) % glyphs.length], c.x, c.y);
    }
  }

  // The letters stay put; their own shapes warp, more toward each line's end
  const TILE = 256;
  function noiseTile() {
    const out = new Float32Array(TILE * TILE);
    for (const [size, weight] of [[16, 0.85], [8, 0.35], [4, 0.08]]) {
      const n = TILE / size;
      const grid = Array.from({ length: n * n }, () => Math.random() * 2 - 1);
      const at = (i, j) => grid[(j % n) * n + (i % n)];
      for (let y = 0; y < TILE; y++) {
        for (let x = 0; x < TILE; x++) {
          const i = Math.floor(x / size), j = Math.floor(y / size);
          const u = x / size - i, v = y / size - j;
          const top = at(i, j) + (at(i + 1, j) - at(i, j)) * u;
          const bottom = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * u;
          out[y * TILE + x] += (top + (bottom - top) * v) * weight;
        }
      }
    }
    return out;
  }
  const noise = [noiseTile(), noiseTile(), noiseTile(), noiseTile()];

  let patches = [];
  const ink = CONFIG.ink.split(',').map(Number);
  function prepareMelt() {
    patches = lines.map(l => {
      const x = Math.floor((l.x0 - 12) * dpr), y = Math.floor((l.y - 12) * dpr);
      const w = Math.ceil((l.x1 - l.x0 + 24) * dpr), h = Math.ceil((l.h + 24) * dpr);
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const c = canvas.getContext('2d');
      return { x, y, w, h, canvas, c,
               src: tctx.getImageData(x, y, w, h).data, out: c.createImageData(w, h) };
    });
  }

  function drawMeltingText(t) {
    const cos = Math.cos(t * 1.1), sin = Math.sin(t * 1.1);
    for (const p of patches) {
      const out = p.out.data;
      for (let y = 0; y < p.h; y++) {
        for (let x = 0; x < p.w; x++) {
          const u = x / p.w;
          const amp = (0.6 + Math.max(0, (u - 0.3) / 0.7) ** 1.6 * 9) * CONFIG.melt * dpr;
          const i = (((p.y + y) / dpr & 255) << 8) | ((p.x + x) / dpr & 255);
          // blend noise fields in place, so shapes mutate without travelling
          const sx = x + Math.round((noise[0][i] * cos + noise[1][i] * sin) * amp);
          const sy = y + Math.round((noise[2][i] * cos + noise[3][i] * sin) * amp);
          const o = (y * p.w + x) * 4;
          out[o] = ink[0]; out[o + 1] = ink[1]; out[o + 2] = ink[2];
          out[o + 3] = sx >= 0 && sy >= 0 && sx < p.w && sy < p.h ? p.src[(sy * p.w + sx) * 4 + 3] : 0;
        }
      }
      p.c.putImageData(p.out, 0, 0);
      ctx.drawImage(p.canvas, p.x / dpr, p.y / dpr, p.w / dpr, p.h / dpr);
    }
  }

  function frame(ms) {
    const t = still ? 2 : ms / 1000 * CONFIG.speed;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawGlyphs(t);
    drawWeb(t);
    drawMeltingText(t);
    raf = (!still && visible) ? requestAnimationFrame(frame) : 0;
  }

  function restart() {
    cancelAnimationFrame(raf);
    build();
    raf = requestAnimationFrame(frame);
  }

  root.addEventListener('pointermove', e => {
    const b = root.getBoundingClientRect();
    mouse.x = e.clientX - b.left; mouse.y = e.clientY - b.top;
  });
  root.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; });

  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !raf && lines.length) raf = requestAnimationFrame(frame);
  }).observe(root);

  document.fonts.ready.then(() => {
    restart();
    new ResizeObserver(restart).observe(root);
  });
})();