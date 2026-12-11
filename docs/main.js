/* ============ Generative paintings (placeholder artworks) ============ */
const PALETTES = {
  dusk:  { bg: "#e9dccb", c: ["#2d2a4a", "#a8432a", "#d98b5f", "#e8c39e", "#5b4a6b", "#1c1a17"] },
  ochre: { bg: "#efe4cf", c: ["#c08a3e", "#7a4e2d", "#3d3a2f", "#d9b77a", "#a8432a", "#ede1c8"] },
  sea:   { bg: "#e6e6df", c: ["#1f3b4d", "#3f6e7d", "#8fb3b0", "#d7cfb8", "#c4664a", "#12202a"] },
  mist:  { bg: "#eceae3", c: ["#55636b", "#8a989a", "#b9c2bd", "#d9d4c6", "#2e3a40", "#a8432a"] },
  sky:   { bg: "#fbfaf6", c: ["#1f4fd8", "#9cc7f2", "#f5c330", "#ffffff", "#ff6b4a", "#111111"] },
  pop:   { bg: "#fbfaf6", c: ["#1f4fd8", "#ff6b4a", "#f5c330", "#9cc7f2", "#111111", "#fbfaf6"] },
  ink:   { bg: "#ede7da", c: ["#151412", "#2b2925", "#55514a", "#8c867b", "#a8432a", "#c9c2b3"] },
};

function rng(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function rgba(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}

/* bristle brush: many thin parallel lines with jitter */
function brush(ctx, R, x1, y1, x2, y2, w, color, alpha) {
  const ang = Math.atan2(y2 - y1, x2 - x1) + Math.PI / 2;
  const hairs = Math.max(6, w / 1.6);
  for (let i = 0; i < hairs; i++) {
    const o = (i / hairs - 0.5) * w;
    const ox = Math.cos(ang) * o, oy = Math.sin(ang) * o;
    ctx.strokeStyle = rgba(color, alpha * (0.4 + R() * 0.6));
    ctx.lineWidth = 0.6 + R() * 1.8;
    ctx.beginPath();
    const s = R() * 0.12, e = 1 - R() * 0.12;
    ctx.moveTo(x1 + (x2 - x1) * s + ox, y1 + (y2 - y1) * s + oy);
    ctx.quadraticCurveTo(
      (x1 + x2) / 2 + ox + (R() - 0.5) * w * 0.4, (y1 + y2) / 2 + oy + (R() - 0.5) * w * 0.4,
      x1 + (x2 - x1) * e + ox, y1 + (y2 - y1) * e + oy);
    ctx.stroke();
  }
}

function softRect(ctx, R, x, y, w, h, color, density) {
  const n = Math.floor((w * h) / 900 * density);
  for (let i = 0; i < n; i++) {
    const px = x + R() * w, py = y + R() * h;
    const len = 20 + R() * w * 0.25, a = (R() - 0.5) * 0.5;
    brush(ctx, R, px, py, px + Math.cos(a) * len, py + Math.sin(a) * len, 6 + R() * 14, color, 0.06);
  }
}

function wash(ctx, R, x, y, r, color, alpha) {
  for (let i = 0; i < 26; i++) {
    const rr = r * (0.3 + R() * 0.8);
    const g = ctx.createRadialGradient(x, y, 0, x, y, rr);
    g.addColorStop(0, rgba(color, alpha));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x + (R() - 0.5) * r * 0.6, y + (R() - 0.5) * r * 0.6, rr, 0, Math.PI * 2);
    ctx.fill();
  }
}

const STYLES = {
  sky(ctx, W, H, R, P) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#7fb3ec"); g.addColorStop(0.55, "#cfe3f7"); g.addColorStop(1, "#fbfaf6");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    wash(ctx, R, W * 0.82, H * 0.2, Math.min(W, H) * 0.28, "#f5c330", 0.07);
    for (let i = 0; i < 9; i++) {
      const cx = R() * W, cy = H * (0.1 + R() * 0.55), cw = W * (0.12 + R() * 0.22);
      for (let k = 0; k < 7; k++) wash(ctx, R, cx + (R() - 0.5) * cw, cy + (R() - 0.5) * cw * 0.18, cw * 0.28, "#ffffff", 0.09);
    }
    for (let i = 0; i < 60; i++) {
      const x = R() * W, y = H * (0.05 + R() * 0.7), l = 40 + R() * 160;
      brush(ctx, R, x, y, x + l, y + (R() - 0.5) * 10, 8 + R() * 10, "#ffffff", 0.05);
    }
  },
  sun(ctx, W, H, R, P) {
    ctx.fillStyle = "#f5c330"; ctx.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2;
    for (let i = 0; i < 900; i++) {
      const a = R() * Math.PI * 2, r1 = R() * W * 0.5, r2 = r1 + 20 + R() * 70;
      brush(ctx, R, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, cx + Math.cos(a) * r2, cy + Math.sin(a) * r2, 6 + R() * 10, R() < 0.5 ? "#ff6b4a" : "#ffffff", 0.07);
    }
  },
  field(ctx, W, H, R, P) {
    const [a, b, c, d] = [P.c[1], P.c[0], P.c[2], P.c[3]];
    ctx.fillStyle = rgba(a, 0.9); ctx.fillRect(0, 0, W, H);
    softRect(ctx, R, 0, 0, W, H, b, 0.6);
    const m = W * 0.08;
    const split = H * (0.42 + R() * 0.16);
    const blocks = [
      [m, m, W - 2 * m, split - m * 1.3, c],
      [m, split + m * 0.3, W - 2 * m, H - split - m * 1.3, d],
      [m * 1.4, split - m * 0.55, W - 2.8 * m, m * 0.5, P.c[4]],
    ];
    for (const [x, y, w, h, col] of blocks) {
      ctx.save();
      ctx.filter = `blur(${Math.round(W * 0.012)}px)`;
      ctx.fillStyle = rgba(col, 0.85);
      ctx.fillRect(x, y, w, h);
      ctx.restore();
      softRect(ctx, R, x, y, w, h, col, 2.4);
      softRect(ctx, R, x, y, w, h, b, 0.25);
    }
  },
  landscape(ctx, W, H, R, P) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, P.c[3]); g.addColorStop(0.6, P.bg); g.addColorStop(1, P.c[2]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    wash(ctx, R, W * (0.25 + R() * 0.5), H * 0.28, W * 0.09, P.c[5], 0.08);
    const layers = 5;
    for (let l = 0; l < layers; l++) {
      const base = H * (0.38 + l * 0.12), amp = H * (0.16 - l * 0.02);
      const col = P.c[[2, 1, 0, 4, 4][l]];
      ctx.fillStyle = rgba(col, 0.35 + l * 0.12);
      ctx.beginPath(); ctx.moveTo(0, H);
      const f1 = 1 + R() * 2, f2 = 3 + R() * 5, ph = R() * 10;
      for (let x = 0; x <= W; x += 4) {
        const t = x / W;
        ctx.lineTo(x, base - amp * (0.6 * Math.sin(t * f1 * Math.PI + ph) + 0.3 * Math.sin(t * f2 * Math.PI + ph * 2) + 0.1 * (R() - 0.5)));
      }
      ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
      // mist band
      const mg = ctx.createLinearGradient(0, base - amp * 0.2, 0, base + H * 0.08);
      mg.addColorStop(0, rgba(P.bg, 0)); mg.addColorStop(1, rgba(P.bg, 0.55));
      ctx.fillStyle = mg; ctx.fillRect(0, base - amp * 0.2, W, H * 0.1);
    }
  },
  still(ctx, W, H, R, P) {
    ctx.fillStyle = P.c[2]; ctx.fillRect(0, 0, W, H);
    softRect(ctx, R, 0, 0, W, H * 0.62, P.c[2], 1.5);
    softRect(ctx, R, 0, 0, W, H * 0.62, P.c[5], 0.8);
    const table = H * 0.62;
    ctx.fillStyle = P.c[3]; ctx.fillRect(0, table, W, H - table);
    softRect(ctx, R, 0, table, W, H - table, P.c[0], 0.9);
    const objs = 3;
    for (let i = 0; i < objs; i++) {
      const cx = W * (0.25 + i * 0.25 + (R() - 0.5) * 0.06);
      const ow = W * (0.09 + R() * 0.07), oh = H * (0.14 + R() * 0.2);
      const col = P.c[[0, 4, 1][i]];
      const bottom = table + H * (0.04 + i % 2 * 0.06);
      // shadow
      ctx.fillStyle = rgba(P.c[5] === "#ede1c8" ? "#1c1a17" : P.c[5], 0.25);
      ctx.beginPath(); ctx.ellipse(cx + ow * 0.6, bottom, ow * 1.4, ow * 0.25, 0, 0, Math.PI * 2); ctx.fill();
      // body
      const g = ctx.createLinearGradient(cx - ow, 0, cx + ow, 0);
      g.addColorStop(0, rgba(col, 0.75)); g.addColorStop(0.35, rgba(col, 1)); g.addColorStop(1, rgba("#1c1a17", 0.9));
      ctx.fillStyle = g;
      ctx.beginPath();
      if (i === 1) { ctx.ellipse(cx, bottom - oh * 0.45, ow, oh * 0.45, 0, 0, Math.PI * 2); }
      else {
        ctx.moveTo(cx - ow * 0.4, bottom - oh);
        ctx.bezierCurveTo(cx - ow * 0.3, bottom - oh * 0.6, cx - ow * 1.1, bottom - oh * 0.5, cx - ow * 0.8, bottom);
        ctx.lineTo(cx + ow * 0.8, bottom);
        ctx.bezierCurveTo(cx + ow * 1.1, bottom - oh * 0.5, cx + ow * 0.3, bottom - oh * 0.6, cx + ow * 0.4, bottom - oh);
        ctx.closePath();
      }
      ctx.fill();
      // highlight stroke
      brush(ctx, R, cx - ow * 0.35, bottom - oh * 0.8, cx - ow * 0.45, bottom - oh * 0.2, ow * 0.15, "#ffffff", 0.25);
    }
  },
  flow(ctx, W, H, R, P) {
    ctx.fillStyle = P.c[0]; ctx.fillRect(0, 0, W, H);
    const f = 0.002 + R() * 0.003, ph = R() * 100;
    const N = Math.floor((W * H) / 260);
    for (let i = 0; i < N; i++) {
      let x = R() * W, y = R() * H;
      const col = P.c[1 + Math.floor(R() * 4)];
      const steps = 6 + R() * 10, w = 3 + R() * 9;
      for (let s = 0; s < steps; s++) {
        const a = Math.sin(x * f + ph) * 2 + Math.cos(y * f * 1.3 + ph) * 2;
        const nx = x + Math.cos(a) * 8, ny = y + Math.sin(a) * 8;
        brush(ctx, R, x, y, nx, ny, w, col, 0.12);
        x = nx; y = ny;
      }
    }
  },
  ink(ctx, W, H, R, P) {
    ctx.fillStyle = P.bg; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 5; i++) wash(ctx, R, R() * W, H * (0.3 + R() * 0.6), Math.max(W, H) * (0.12 + R() * 0.2), P.c[Math.floor(R() * 3)], 0.05);
    // calligraphic strokes
    for (let i = 0; i < 3; i++) {
      let x = W * (0.1 + R() * 0.3), y = H * (0.3 + R() * 0.5);
      for (let s = 0; s < 30; s++) {
        const nx = x + W * 0.025, ny = y + (R() - 0.55) * H * 0.04;
        brush(ctx, R, x, y, nx, ny, Math.max(2, 26 * Math.sin((s / 30) * Math.PI)), P.c[0], 0.5);
        x = nx; y = ny;
      }
    }
    // seal
    const sx = W * 0.82, sy = H * 0.78, ss = Math.min(W, H) * 0.05;
    ctx.fillStyle = rgba(P.c[4], 0.85); ctx.fillRect(sx, sy, ss, ss);
  },
};

function grain(ctx, W, H, R) {
  const img = ctx.getImageData(0, 0, W, H), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (R() - 0.5) * 18;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}

function paint(cv) {
  const rect = cv.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = Math.round(rect.width * dpr), H = Math.round(rect.height * dpr);
  if (cv.width === W && cv.height === H && cv.dataset.done) return;
  cv.width = W; cv.height = H;
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  const R = rng(+cv.dataset.seed || 1);
  const P = PALETTES[cv.dataset.palette] || PALETTES.dusk;
  ctx.lineCap = "round";
  (STYLES[cv.dataset.style] || STYLES.field)(ctx, W, H, R, P);
  grain(ctx, W, H, R);
  cv.dataset.done = "1";
}

const paintings = [...document.querySelectorAll("canvas.painting")];
const lazy = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { paint(e.target); lazy.unobserve(e.target); } }), { rootMargin: "300px" });
paintings.forEach((c) => lazy.observe(c));
let rt;
window.addEventListener("resize", () => {
  clearTimeout(rt);
  rt = setTimeout(() => paintings.forEach((c) => { if (c.dataset.done) { delete c.dataset.done; paint(c); } }), 300);
});

/* ============ UI ============ */
const nav = document.querySelector(".nav");
addEventListener("scroll", () => nav.classList.toggle("scrolled", scrollY > 40), { passive: true });
const toggle = document.querySelector(".nav-toggle");
toggle.addEventListener("click", () => {
  const open = nav.classList.toggle("open");
  toggle.setAttribute("aria-expanded", open);
});
document.querySelectorAll(".nav-links a").forEach((a) => a.addEventListener("click", () => nav.classList.remove("open")));

const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach((el, i) => { el.style.transitionDelay = `${(i % 4) * 80}ms`; io.observe(el); });

/* horizontal rail arrows */
const rail = document.querySelector(".rail");
document.querySelectorAll(".arrow").forEach((b) => b.addEventListener("click", () => {
  rail.scrollBy({ left: +b.dataset.dir * rail.clientWidth * 0.6, behavior: "smooth" });
}));
rail && rail.addEventListener("scroll", () => rail.querySelectorAll("canvas").forEach(paint), { passive: true });

/* number counters */
const cio = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  cio.unobserve(e.target);
  const el = e.target, to = +el.dataset.count, t0 = performance.now();
  const step = (t) => { const k = Math.min(1, (t - t0) / 1400); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))).toLocaleString(); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}), { threshold: 0.5 });
document.querySelectorAll("[data-count]").forEach((el) => cio.observe(el));

/* lightbox */
const lb = document.querySelector(".lightbox");
document.querySelectorAll(".work").forEach((w) => w.addEventListener("click", () => {
  const cv = w.querySelector("canvas"); paint(cv);
  lb.querySelector("img").src = cv.toDataURL("image/jpeg", 0.92);
  const cap = w.querySelector("figcaption");
  lb.querySelector(".lightbox-cap").textContent = `${cap.querySelector("b").textContent}　${cap.querySelector("span").textContent}`;
  lb.hidden = false;
}));
lb.addEventListener("click", () => (lb.hidden = true));
addEventListener("keydown", (e) => { if (e.key === "Escape") lb.hidden = true; });

/* visit form → opens email draft to the studio */
const STUDIO_EMAIL = "hello@example.com"; // ← 換成畫室的 Email
document.getElementById("visitForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const body = `姓名：${f.get("name")}\n聯絡方式：${f.get("contact")}\n想了解的課程：${f.get("course")}\n\n${f.get("note") || ""}`;
  const subject = getLang() === "en" ? "Trial class booking" : "預約體驗課";
  location.href = `mailto:${STUDIO_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  e.target.querySelector(".form-note").textContent = getLang() === "en"
    ? "Thanks! We’ll get back to you within two working days ☀"
    : "謝謝你！我們會在兩個工作天內與你聯絡。";
});

/* language switch — floating sun slider */
const pill = document.querySelector(".lang-pill");
const syncPill = () => pill.setAttribute("aria-checked", getLang() === "en");
syncPill();
pill.addEventListener("click", () => {
  const next = getLang() === "en" ? "zh" : "en";
  pill.classList.remove("burst"); void pill.offsetWidth; pill.classList.add("burst");
  document.documentElement.lang = next === "en" ? "en" : "zh-Hant"; // slide knob right away
  document.body.classList.add("lang-swap");
  setTimeout(() => {
    setLang(next); syncPill();
    document.querySelector(".form-note").textContent = "";
    setTimeout(() => document.body.classList.remove("lang-swap"), 30);
  }, 250);
});
