/*  Settings  */
const CIPHER_FPS = 15; // how often the scrambled characters change
const DRAG = 160; // ms: higher means a heavier, slower follow
const SHIFT = 16; // px of parallax, identical for both layers
const ABERRATION = 0.0225; // how far red and blue drift apart at the rim
const BLUR = 1.9; // px of softness on the colour fringes

const $ = (id) => document.getElementById(id);
const stage = $("stage"),
    layer = $("layerA"),
    text = $("text");
const cipher = $("cipher"),
    ctx = cipher.getContext("2d");
const lens = $("lens"),
    glass = $("glass"),
    focus = $("focus");
const gx = glass.getContext("2d", { alpha: false }),
    fx = focus.getContext("2d");
const backCipher = $("backCipher"),
    backHidden = $("backHidden");
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

const makeCanvas = () => document.createElement("canvas");
/* The hidden text, painted once per layout: sharp white, and one canvas per colour */
const sharp = makeCanvas(),
    red = makeCanvas(),
    green = makeCanvas(),
    blue = makeCanvas(),
    mask = makeCanvas(); // the words painted once, then blurred into each colour

let W = 0,
    H = 0,
    R = 0,
    dpr = 1,
    glyphs = [],
    photo = false,
    base = "#2a2a2a";

/* ---------- Painting the text ---------- */
const segmenters = window.Intl &&
    Intl.Segmenter && { word: new Intl.Segmenter(undefined, { granularity: "word" }), char: new Intl.Segmenter() };
function segments(str, kind) {
    if (segmenters) return Array.from(segmenters[kind].segment(str), (s) => s.segment);
    return kind === "word" ? str.split(/(\s+)/).filter(Boolean) : [...str];
}

const SCRIPTS = [
    "Cyrillic",
    "Greek",
    "Arabic",
    "Hebrew",
    "Devanagari",
    "Bengali",
    "Thai",
    "Hangul",
    "Han",
    "Hiragana",
    "Katakana",
    "Tamil",
    "Telugu",
    "Kannada",
    "Malayalam",
    "Gujarati",
    "Gurmukhi",
    "Oriya",
    "Sinhala",
    "Myanmar",
    "Khmer",
    "Lao",
    "Tibetan",
    "Ethiopic",
    "Armenian",
    "Georgian",
    "Ol_Chiki",
    "Meetei_Mayek",
].map((n) => new RegExp("\\p{Script=" + n + "}", "u"));
const LOWER = "abcdefghijklmnopqrstuvwxyz",
    SYMBOLS = "#%&@*+=?<>/~^";
const widths = new Map(); // measuring is slow, so every width is measured only once
function widthOf(font, c) {
    const key = font + c;
    let w = widths.get(key);
    if (w === undefined) {
        ctx.font = font;
        widths.set(key, (w = ctx.measureText(c).width));
    }
    return w;
}
const NARROW = ".,:;!|'ijlI"; // so dots and thin letters have thin stand-ins
function lookalikes(ch, font, w, pools) {
    const script = SCRIPTS.findIndex((r) => r.test(ch));
    const source = /\p{N}/u.test(ch)
        ? "0123456789"
        : script >= 0
          ? pools[script] || SYMBOLS
          : /\p{L}/u.test(ch)
            ? (ch !== ch.toLowerCase() ? LOWER.toUpperCase() : LOWER) + NARROW
            : SYMBOLS + NARROW;
    const near = [...new Set(source)]
        .filter((c) => c !== ch)
        .map((c) => [Math.abs(widthOf(font, c) - w), c])
        .sort((a, b) => a[0] - b[0]);
    /* only characters that fit the space as they are, so nothing has to be squeezed */
    const pool = near.filter((n, i) => i < 4 || n[0] < Math.max(1, w * 0.14)).map((n) => n[1]);
    return pool.length ? pool : [ch];
}

/* Find where every word and character of the real text sits */
function measure() {
    const box = stage.getBoundingClientRect(),
        range = document.createRange();
    const nodes = [],
        walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) nodes.push(walker.currentNode);
    const letters = [...new Set(nodes.map((n) => n.data).join(""))].filter((c) => /\p{L}/u.test(c));
    const pools = SCRIPTS.map((r) => letters.filter((c) => r.test(c)).join(""));
    const words = [];
    const cache = new Map(); // repeated letters share one list of lookalikes
    glyphs = [];

    const rects = (node, from, to) => {
        range.setStart(node, from);
        range.setEnd(node, to);
        return range.getClientRects();
    };
    for (const node of nodes) {
        const cs = getComputedStyle(node.parentElement);
        const font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const dir = cs.direction;
        const item = (str, r) => ({
            str,
            font,
            dir,
            w: r.width,
            x: r.left - box.left + r.width / 2,
            y: r.top - box.top + r.height / 2,
        });
        let at = 0;
        for (const word of segments(node.data, "word")) {
            const start = at;
            at += word.length;
            if (!word.trim()) continue;
            /* whole words keep Arabic, Hindi etc. joined; a word split over two lines goes letter by letter */
            const found = rects(node, start, at),
                whole = found.length === 1;
            if (whole) words.push(item(word, found[0]));
            let i = start;
            for (const ch of segments(word, "char")) {
                const r = rects(node, i, (i += ch.length))[0];
                if (!r || !r.width || !ch.trim()) continue;
                if (!whole) words.push(item(ch, r));
                const g = item(ch, r);
                const key = font + ch + Math.round(r.width);
                if (!cache.has(key)) cache.set(key, lookalikes(ch, font, r.width, pools));
                g.pool = cache.get(key);
                glyphs.push(g);
            }
        }
    }
    return words;
}

function paint(canvas, scale, words, color, background) {
    canvas.width = W * scale;
    canvas.height = H * scale;
    const c = canvas.getContext("2d");
    if (background) {
        c.fillStyle = background;
        c.fillRect(0, 0, canvas.width, canvas.height);
    }
    c.scale(scale, scale);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = color;
    for (const w of words) {
        c.font = w.font;
        c.direction = w.dir;
        c.fillText(w.str, w.x, w.y, w.w * 1.05);
    }
}

/* Blur the whole mask in one go, by drawing it off canvas and keeping only its soft coloured shadow */
function tint(canvas, color, blur) {
    canvas.width = mask.width;
    canvas.height = mask.height;
    const c = canvas.getContext("2d");
    const away = mask.width * 2;
    c.shadowColor = color;
    c.shadowBlur = blur * 2;
    c.shadowOffsetX = away;
    c.drawImage(mask, -away, 0);
}

/* ---------- The cipher: a new random character in every spot ---------- */
let ink = "#6e6e6e";
function scramble() {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    let font = "";
    for (const g of glyphs) {
        if (g.font !== font) ctx.font = font = g.font;
        ctx.fillText(g.pool[(Math.random() * g.pool.length) | 0], g.x, g.y); // never squeezed
    }
}

/* ---------- The lens ---------- */
const target = { x: 0, y: 0, px: 0, py: 0 },
    now = { x: 0, y: 0, px: 0, py: 0 };

/*  the piece of a painted canvas that lies under the lens, enlarged by "scale" */
function stamp(c, image, res, cx, cy, scale) {
    const half = R / scale;
    c.drawImage(
        image,
        (cx - half) * res,
        (cy - half) * res,
        half * 2 * res,
        half * 2 * res,
        0,
        0,
        c.canvas.width,
        c.canvas.height
    );
}

function drawLens() {
    const sx = now.px * SHIFT,
        sy = now.py * SHIFT;
    const left = now.x - R,
        top = now.y - R;
    lens.style.transform = `translate3d(${left}px,${top}px,0)`;
    if (photo) backHidden.style.transform = `translate3d(${sx - left}px,${sy - top}px,0)`;
    cipher.style.transform = backCipher.style.transform = `translate3d(${sx}px,${sy}px,0)`;

    const cx = now.x - sx,
        cy = now.y - sy;
    /* rim: three soft colour channels added together (half resolution is enough for a blur) */
    gx.globalCompositeOperation = "source-over";
    gx.fillStyle = base;
    gx.fillRect(0, 0, glass.width, glass.height);
    gx.globalCompositeOperation = "lighter";
    stamp(gx, red, 1, cx, cy, 1 + ABERRATION);
    stamp(gx, green, 1, cx, cy, 1);
    stamp(gx, blue, 1, cx, cy, 1 - ABERRATION);
    /* middle: sharp white; a CSS mask fades it out toward the rim */
    if (photo) fx.clearRect(0, 0, focus.width, focus.height);
    stamp(fx, sharp, dpr, cx, cy, 1);
}

/* Animate only while something is still moving */
let frame = 0,
    last = 0;
function wake() {
    if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(glide);
    }
}
function glide(t) {
    const k = calm ? 1 : 1 - Math.exp(-Math.max(0, Math.min(64, t - last)) / DRAG);
    last = t;
    let moving = false;
    for (const key in now) {
        const gap = target[key] - now[key];
        if (Math.abs(gap) > (key.length > 1 ? 0.002 : 0.1)) {
            now[key] += gap * k;
            moving = true;
        } else now[key] = target[key];
    }
    drawLens();
    frame = moving ? requestAnimationFrame(glide) : 0;
}

const clamp = (v, max) => Math.max(0, Math.min(max, v));
function move(x, y) {
    target.x = clamp(x, W);
    target.y = clamp(y, H);
    wake();
}
function fromPointer(e) {
    const b = stage.getBoundingClientRect();
    move(e.clientX - b.left, e.clientY - b.top);
}
stage.addEventListener("pointermove", fromPointer, { passive: true });
stage.addEventListener("pointerdown", fromPointer, { passive: true });
stage.addEventListener("keydown", (e) => {
    const d = { ArrowLeft: [-30, 0], ArrowRight: [30, 0], ArrowUp: [0, -30], ArrowDown: [0, 30] }[e.key];
    if (d) {
        e.preventDefault();
        move(target.x + d[0], target.y + d[1]);
    }
});
/* Parallax only for a real mouse */
addEventListener(
    "pointermove",
    (e) => {
        if (e.pointerType !== "mouse" || calm) return;
        target.px = (e.clientX / innerWidth) * 2 - 1;
        target.py = clamp(e.clientY / innerHeight, 1) * 2 - 1;
        wake();
    },
    { passive: true }
);
document.documentElement.addEventListener("pointerleave", () => {
    target.px = target.py = 0;
    wake();
});

/* ---------- Fit the text to the screen, then repaint everything ---------- */
function overflows() {
    const cs = getComputedStyle(layer);
    return text.offsetHeight + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) > layer.clientHeight;
}
function layout() {
    const oldW = W,
        oldH = H;
    W = stage.clientWidth;
    H = stage.clientHeight;
    dpr = Math.min(devicePixelRatio || 1, 2);
    R = Math.round(Math.max(55, Math.min(150, W * 0.17)));
    document.documentElement.style.setProperty("--r", R + "px");

    let lo = 6,
        hi = 24;
    for (let i = 0; i < 8; i++) {
        const mid = (lo + hi) / 2;
        layer.style.fontSize = mid + "px";
        overflows() ? (hi = mid) : (lo = mid);
    }
    layer.style.fontSize = lo + "px";

    widths.clear();
    cipher.width = W * dpr;
    cipher.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const words = measure();
    /* --back-hidden can be a plain colour (painted straight in) or an image (kept behind the text) */
    const styles = getComputedStyle(stage),
        back = styles.getPropertyValue("--back-hidden").trim();
    photo = !CSS.supports("color", back);
    base = photo ? "#000" : back;
    lens.classList.toggle("photo", photo);
    paint(sharp, dpr, words, "#fff", photo ? null : base);
    paint(mask, 1, words, "#fff", null);
    tint(red, "#f00", BLUR);
    tint(green, "#0f0", BLUR / 2);
    tint(blue, "#00f", BLUR);

    glass.width = glass.height = R * 2;
    focus.width = focus.height = R * 2 * dpr;
    backHidden.style.width = W + 48 + "px";
    backHidden.style.height = H + 48 + "px";
    ink = getComputedStyle(stage).getPropertyValue("--ink") || ink;

    if (W !== oldW || H !== oldH) {
        target.x = now.x = W / 2;
        target.y = now.y = H / 2;
    }
    scramble();
    drawLens();
}

let timer;
const relayout = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
        layout();
        fitList();
    }, 120);
};
/* A resize that leaves the stage as it was (mobile address bar) needs no repaint */
addEventListener("resize", () => {
    if (stage.clientWidth === W && stage.clientHeight === H) fitList();
    else relayout();
});
new MutationObserver(relayout).observe(text, { subtree: true, childList: true, characterData: true });

/* The cipher ticks only while it can be seen */
let visible = true,
    ticker = 0;
function run() {
    clearInterval(ticker);
    if (visible && !document.hidden) ticker = setInterval(scramble, calm ? 600 : 1000 / CIPHER_FPS);
}
new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    run();
}).observe(stage);
document.addEventListener("visibilitychange", run);

/* ---------- tsParticles bubbles ---------- */

let particlesContainer;

async function startParticles() {
    particlesContainer?.destroy();
    await loadBubblesPreset(tsParticles); // still loads the basic movement and shapes
    await loadMonochromeNoirPalette(tsParticles);
    particlesContainer = await tsParticles.load({
        id: "tsparticles",
        options: {
            palette: "monochrome-noir", // no preset line, so no emitter
            fullScreen: { enable: false },
            background: { color: "transparent" },
            fpsLimit: 30,
            particles: {
                number: { value: 80 },
                shape: { type: "circle" },
                opacity: { value: { min: 0.2, max: 0.5 } },
                size: { value: { min: 0.5, max: 3 } },
                move: {
                    enable: true,
                    direction: 120,
                    speed: { min: 0.2, max: 1 },
                    outModes: { default: "out" }, // comes back in from the other side
                },
            },
        },
    });
}

function stopParticles() {
    particlesContainer?.pause();
}

function resumeParticles() {
    particlesContainer?.play();
}

/* ---------- Start ---------- */
const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

async function start() {
    // wait for the font, but never more than 1s
    await Promise.race([document.fonts.load("20px 'Onest'").catch(() => {}), wait(1000)]);
    // let the page paint before the heavy work
    await new Promise((done) => requestAnimationFrame(() => setTimeout(done)));

    layout(); // only once
    await new Promise((done) => setTimeout(done)); // split the work into two shorter tasks
    fitList();
    // a font that arrives later (after a translation) triggers one repaint
    document.fonts.addEventListener("loadingdone", relayout);

    // the bubbles are decoration, so they go last
    idle(startParticles, { timeout: 2000 });
}
start();