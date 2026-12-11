/* ============ Painterly placeholder artworks ============
   Each artwork = a simple reference scene (flat shapes) that is then re-painted
   in a medium: oil/acrylic strokes that follow the forms, layered watercolour
   glazes on paper, or charcoal hatching. Deterministic per seed. */
(function () {
  const TAU = Math.PI * 2;
  const hex = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const gauss = (R) => (R() + R() + R() + R() - 2) * 0.8;
  const lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];

  function makeCanvas(W, H) { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; }

  /* ---------- reference helpers ---------- */
  function lin(ctx, x0, y0, x1, y1, stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([t, c]) => g.addColorStop(t, c)); return g;
  }
  function rad(ctx, x, y, r0, r1, stops, x1 = x, y1 = y) {
    const g = ctx.createRadialGradient(x, y, r0, x1, y1, r1);
    stops.forEach(([t, c]) => g.addColorStop(t, c)); return g;
  }
  function blob(ctx, x, y, r, col) { ctx.fillStyle = rad(ctx, x, y, 0, r, [[0, col], [1, col.replace(/[\d.]+\)$/, "0)")]]); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); }
  function ridge(W, base, amp, R, f1, f2) {
    const ph = R() * 10, pts = [];
    for (let x = -10; x <= W + 10; x += W / 60) {
      const t = x / W;
      pts.push([x, base - amp * (0.65 * Math.sin(t * f1 * Math.PI + ph) + 0.25 * Math.sin(t * f2 * Math.PI + ph * 1.7) + 0.1 * Math.sin(t * 23 + ph))]);
    }
    return pts;
  }

  /* ---------- oil / acrylic: stroke-based repainting of a reference ---------- */
  function oil(ctx, W, H, R, ref, o) {
    const d = ref.getContext("2d").getImageData(0, 0, W, H).data;
    const at = (x, y) => { const i = ((clamp(y | 0, 0, H - 1)) * W + clamp(x | 0, 0, W - 1)) * 4; return [d[i], d[i + 1], d[i + 2]]; };
    // underpainting: the reference, softened
    ctx.save(); ctx.filter = `blur(${Math.max(2, W / 90)}px)`; ctx.drawImage(ref, 0, 0); ctx.restore();
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    const S = W / 600; // scale brushes to canvas size
    for (const pass of o.passes) {
      const size = pass.size * S, n = Math.floor((W * H) / (size * size) * pass.cover);
      for (let i = 0; i < n; i++) {
        let x = R() * W, y = R() * H;
        const c0 = at(x, y);
        const c = mix(c0, [c0[0] + gauss(R) * 26, c0[1] + gauss(R) * 26, c0[2] + gauss(R) * 26], o.jitter ?? 0.6);
        const pts = [[x, y]];
        let pa = null;
        const segs = pass.len * (0.5 + R());
        for (let k = 0; k < segs; k++) {
          const gx = lum(at(x + 3, y)) - lum(at(x - 3, y)), gy = lum(at(x, y + 3)) - lum(at(x, y - 3));
          let a = Math.hypot(gx, gy) > 10 ? Math.atan2(gy, gx) + Math.PI / 2 : o.flow(x / W, y / H, R);
          if (pa !== null && Math.cos(a - pa) < 0) a += Math.PI;
          a += gauss(R) * 0.12;
          x += Math.cos(a) * size * 0.55; y += Math.sin(a) * size * 0.55;
          const cc = at(x, y);
          if (Math.abs(lum(cc) - lum(c0)) > 38) break;
          pts.push([x, y]); pa = a;
        }
        if (pts.length < 2) { pts.push([x + size * 0.3, y + size * 0.1]); }
        stroke(ctx, pts, size * (0.7 + R() * 0.5), c, R, o.alpha ?? 0.9);
      }
    }
    if (o.canvas !== false) weave(ctx, W, H, R);
  }
  function stroke(ctx, pts, w, c, R, alpha) {
    const path = (ox, oy) => { ctx.beginPath(); ctx.moveTo(pts[0][0] + ox, pts[0][1] + oy); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] + ox, pts[i][1] + oy); };
    const [x0, y0] = pts[0], [x1, y1] = pts[pts.length - 1];
    const L = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
    ctx.strokeStyle = css(c, alpha); ctx.lineWidth = w; path(0, 0); ctx.stroke();
    // bristle marks: a few lighter / darker hairs inside the stroke
    const hairs = 3 + (w / 3) | 0;
    for (let h = 0; h < hairs; h++) {
      const off = (R() - 0.5) * w * 0.8;
      const tone = R() < 0.55 ? mix(c, [255, 250, 240], 0.18 + R() * 0.15) : mix(c, [20, 18, 30], 0.15 + R() * 0.15);
      ctx.strokeStyle = css(tone, 0.35 + R() * 0.3); ctx.lineWidth = 0.5 + R() * Math.max(1, w * 0.08);
      path(nx * off, ny * off); ctx.stroke();
    }
    // impasto ridge highlight on one edge
    ctx.strokeStyle = css(mix(c, [255, 255, 255], 0.35), 0.28); ctx.lineWidth = Math.max(0.6, w * 0.1);
    path(nx * w * 0.38 - 0.5, ny * w * 0.38 - 0.5); ctx.stroke();
  }
  function weave(ctx, W, H, R) {
    const img = ctx.getImageData(0, 0, W, H), d = img.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      const n = ((x % 4 < 2) ^ (y % 4 < 2) ? 7 : -7) + (R() - 0.5) * 14;
      d[i] += n; d[i + 1] += n; d[i + 2] += n;
    }
    ctx.putImageData(img, 0, 0);
  }

  /* ---------- watercolour: layered deformed glazes on paper ---------- */
  function deform(pts, R, depth, v) {
    let p = pts.map((q) => [q[0], q[1], q[2] ?? 1]);
    for (let k = 0; k < depth; k++) {
      const out = [];
      for (let i = 0; i < p.length; i++) {
        const a = p[i], b = p[(i + 1) % p.length];
        out.push(a);
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]), g = gauss(R) * len * v * a[2], an = R() * TAU;
        out.push([(a[0] + b[0]) / 2 + Math.cos(an) * g, (a[1] + b[1]) / 2 + Math.sin(an) * g, a[2] * (0.55 + R() * 0.6)]);
      }
      p = out;
    }
    return p;
  }
  function glaze(ctx, R, shape, col, o = {}) {
    const layers = o.layers ?? 34, alpha = o.alpha ?? 0.045, base = deform(shape, R, 2, o.spread ?? 0.45);
    ctx.save(); ctx.globalCompositeOperation = o.mode || "source-over";
    for (let l = 0; l < layers; l++) {
      const p = deform(base, R, 3, o.spread ?? 0.45);
      ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); for (const q of p) ctx.lineTo(q[0], q[1]); ctx.closePath();
      ctx.fillStyle = css(col, alpha); ctx.fill();
      if (l % 3 === 0) { ctx.strokeStyle = css(mix(col, [40, 30, 60], 0.35), alpha * 0.9); ctx.lineWidth = 1; ctx.stroke(); } // dried edge
    }
    ctx.restore();
  }
  const circle = (x, y, r, n = 14) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * r, y + Math.sin(i / n * TAU) * r]);
  const rect = (x, y, w, h) => [[x, y], [x + w / 2, y], [x + w, y], [x + w, y + h / 2], [x + w, y + h], [x + w / 2, y + h], [x, y + h], [x, y + h / 2]];
  function paper(ctx, W, H, R, tint = [250, 247, 239]) {
    ctx.fillStyle = css(tint); ctx.fillRect(0, 0, W, H);
    const img = ctx.getImageData(0, 0, W, H), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const n = (R() - 0.5) * 10; d[i] += n; d[i + 1] += n; d[i + 2] += n - 1; }
    ctx.putImageData(img, 0, 0);
    ctx.save(); ctx.globalCompositeOperation = "multiply";
    for (let i = 0; i < 40; i++) blob(ctx, R() * W, R() * H, W * (0.05 + R() * 0.12), "rgba(214,204,186,0.08)");
    ctx.restore();
  }
  function granulate(ctx, W, H, R, n, col) {
    ctx.save(); ctx.globalCompositeOperation = "multiply";
    for (let i = 0; i < n; i++) { ctx.fillStyle = css(col, 0.05 + R() * 0.08); ctx.fillRect(R() * W, R() * H, 1 + R() * 1.5, 1 + R() * 1.5); }
    ctx.restore();
  }

  /* ================= scenes ================= */
  const ART = {};

  /* No.01 Afternoon Window — acrylic, student 16 */
  ART.window = (ctx, W, H, R) => {
    const ref = makeCanvas(W, H), g = ref.getContext("2d");
    g.fillStyle = lin(g, 0, 0, W, H, [[0, "#d98a56"], [0.6, "#c8703f"], [1, "#9b4f2e"]]); g.fillRect(0, 0, W, H);
    const wx = W * 0.2, wy = H * 0.12, ww = W * 0.52, wh = H * 0.56;
    g.fillStyle = lin(g, 0, wy, 0, wy + wh, [[0, "#5d8fe0"], [0.7, "#a9cbf0"], [1, "#e8eef2"]]); g.fillRect(wx, wy, ww, wh);
    // tree outside
    for (let i = 0; i < 26; i++) blob(g, wx + ww * (0.45 + R() * 0.7), wy + wh * (0.35 + R() * 0.6), W * (0.05 + R() * 0.06), `rgba(${60 + R() * 40 | 0},${120 + R() * 50 | 0},${70 + R() * 30 | 0},0.8)`);
    // frame & mullions
    g.fillStyle = "#f3ead8"; const f = W * 0.022;
    g.fillRect(wx - f, wy - f, ww + 2 * f, f * 1.4); g.fillRect(wx - f, wy - f, f * 1.4, wh + 2 * f); g.fillRect(wx + ww - f * 0.4, wy - f, f * 1.4, wh + 2 * f);
    g.fillRect(wx + ww / 2 - f / 2, wy, f, wh); g.fillRect(wx, wy + wh * 0.45, ww, f);
    // sill
    g.fillStyle = "#efe3c9"; g.fillRect(wx - W * 0.06, wy + wh, ww + W * 0.12, H * 0.04);
    g.fillStyle = "#8c4a2b"; g.fillRect(wx - W * 0.06, wy + wh + H * 0.04, ww + W * 0.12, H * 0.012);
    // sunlight patch thrown on the wall
    g.fillStyle = "rgba(255,214,140,0.55)";
    g.beginPath(); g.moveTo(wx + ww + f, wy + wh * 0.2); g.lineTo(W, wy + wh * 0.35); g.lineTo(W, H * 0.98); g.lineTo(wx + ww + f, wy + wh * 0.95); g.fill();
    // curtain
    g.fillStyle = lin(g, 0, 0, W * 0.22, 0, [[0, "#f6efe2"], [0.5, "#e6d4bb"], [1, "#f6efe2"]]);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(W * 0.24, 0); g.bezierCurveTo(W * 0.18, H * 0.4, W * 0.28, H * 0.6, W * 0.16, H); g.lineTo(0, H); g.fill();
    // pot + plant on the sill
    const px = wx + ww * 0.72, py = wy + wh;
    g.fillStyle = "#b5532e"; g.beginPath(); g.moveTo(px - W * 0.05, py - H * 0.09); g.lineTo(px + W * 0.05, py - H * 0.09); g.lineTo(px + W * 0.038, py); g.lineTo(px - W * 0.038, py); g.fill();
    for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (R() - 0.5) * 2.2; g.strokeStyle = `rgb(${40 + R() * 30 | 0},${110 + R() * 40 | 0},${60 + R() * 20 | 0})`; g.lineWidth = W * 0.022; g.lineCap = "round"; g.beginPath(); g.moveTo(px, py - H * 0.09); g.quadraticCurveTo(px + Math.cos(a) * W * 0.05, py - H * 0.16, px + Math.cos(a) * W * 0.09, py - H * 0.1 + Math.sin(a) * H * 0.12); g.stroke(); }
    // floor shadow
    g.fillStyle = "rgba(80,30,20,0.35)"; g.fillRect(0, H * 0.9, W, H * 0.1);
    oil(ctx, W, H, R, ref, { passes: [{ size: 30, cover: 0.9, len: 6 }, { size: 16, cover: 1.1, len: 7 }, { size: 8, cover: 0.9, len: 5 }], flow: () => Math.PI / 2 + 0.15, jitter: 0.75 });
  };

  /* No.02 The Shape of Wind — oil, teacher (expressive abstraction) */
  ART.wind = (ctx, W, H, R) => {
    const ref = makeCanvas(W, H), g = ref.getContext("2d");
    const hz = H * 0.58;
    g.fillStyle = lin(g, 0, 0, 0, hz, [[0, "#244a9e"], [0.5, "#5f8fd8"], [1, "#cfe0f2"]]); g.fillRect(0, 0, W, hz);
    // wind-torn clouds swept to the right
    for (let i = 0; i < 26; i++) {
      const cx = W * R(), cy = H * (0.08 + R() * 0.4), r = W * (0.05 + R() * 0.12);
      for (let k = 0; k < 4; k++) blob(g, cx + k * r * 0.6, cy - k * r * 0.12, r * (1 - k * 0.15), `rgba(${R() < 0.75 ? "246,244,238" : "150,165,200"},0.55)`);
    }
    // grass field: golden-green, darker toward the bottom, with wind-combed light bands
    g.fillStyle = lin(g, 0, hz, 0, H, [[0, "#c9b45a"], [0.4, "#9aa448"], [1, "#3f5a2c"]]); g.fillRect(0, hz, W, H - hz);
    for (let i = 0; i < 9; i++) {
      g.strokeStyle = `rgba(${R() < 0.5 ? "240,222,140" : "80,100,50"},0.45)`; g.lineWidth = H * (0.02 + R() * 0.03); g.beginPath();
      const y0 = hz + (H - hz) * R();
      for (let x = -20; x <= W + 20; x += 10) { const y = y0 + Math.sin(x / W * 4 + i) * H * 0.03; x < 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
      g.stroke();
    }
    g.fillStyle = "#56628a"; g.beginPath(); mountain(W, H, hz - H * 0.01, H * 0.03, R, 0.6).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineTo(W, hz + 4); g.lineTo(0, hz + 4); g.fill();
    oil(ctx, W, H, R, ref, {
      passes: [{ size: 34, cover: 0.75, len: 7 }, { size: 17, cover: 1.0, len: 8 }, { size: 8, cover: 0.7, len: 6 }],
      flow: (u, v) => (v < 0.58 ? -0.15 + Math.sin(u * 7 + v * 5) * 0.35 : -1.15 + Math.sin(u * 9) * 0.25), jitter: 0.8,
    });
  };

  /* No.03 Lemons & Blue Bottle — oil on panel */
  ART.lemons = (ctx, W, H, R) => {
    const ref = makeCanvas(W, H), g = ref.getContext("2d");
    const table = H * 0.6;
    g.fillStyle = rad(g, W * 0.3, H * 0.2, 0, W * 0.9, [[0, "#9fa58c"], [1, "#4f5644"]]); g.fillRect(0, 0, W, table);
    g.fillStyle = lin(g, 0, table, 0, H, [[0, "#e9dcc0"], [1, "#b99f74"]]); g.fillRect(0, table, W, H - table);
    g.fillStyle = "rgba(60,50,30,0.35)"; g.fillRect(0, table, W, H * 0.015);
    // cloth fold
    g.fillStyle = "rgba(255,255,255,0.35)"; g.beginPath(); g.moveTo(W * 0.05, H); g.quadraticCurveTo(W * 0.3, table + H * 0.1, W * 0.62, table + H * 0.04); g.lineTo(W * 0.7, table + H * 0.08); g.quadraticCurveTo(W * 0.35, table + H * 0.2, W * 0.2, H); g.fill();
    // bottle
    const bx = W * 0.58, bw = W * 0.13, bb = table + H * 0.07, bt = H * 0.2;
    g.fillStyle = "rgba(30,30,40,0.35)"; g.beginPath(); g.ellipse(bx + bw * 1.1, bb, bw * 1.5, H * 0.025, 0, 0, TAU); g.fill();
    g.fillStyle = lin(g, bx - bw, 0, bx + bw, 0, [[0, "#13286b"], [0.3, "#2f5fd0"], [0.45, "#7fa6f0"], [0.6, "#2c55bf"], [1, "#0c1a4a"]]);
    g.beginPath(); g.moveTo(bx - bw * 0.25, bt); g.lineTo(bx + bw * 0.25, bt); g.lineTo(bx + bw * 0.25, bt + H * 0.1); g.quadraticCurveTo(bx + bw, bt + H * 0.14, bx + bw, bt + H * 0.2); g.lineTo(bx + bw, bb); g.lineTo(bx - bw, bb); g.lineTo(bx - bw, bt + H * 0.2); g.quadraticCurveTo(bx - bw, bt + H * 0.14, bx - bw * 0.25, bt + H * 0.1); g.closePath(); g.fill();
    g.fillStyle = "rgba(235,245,255,0.85)"; g.fillRect(bx - bw * 0.55, bt + H * 0.2, bw * 0.12, (bb - bt) * 0.55);
    // lemons
    const lem = [[W * 0.27, table + H * 0.12, 1], [W * 0.4, table + H * 0.2, 0.9], [W * 0.8, table + H * 0.17, 0.8]];
    for (const [lx, ly, s] of lem) {
      const rx = W * 0.11 * s, ry = W * 0.078 * s;
      g.fillStyle = "rgba(60,50,20,0.35)"; g.beginPath(); g.ellipse(lx + rx * 0.4, ly + ry * 0.8, rx * 1.1, ry * 0.35, 0, 0, TAU); g.fill();
      g.fillStyle = rad(g, lx - rx * 0.35, ly - ry * 0.4, 0, rx * 1.3, [[0, "#fff3a8"], [0.35, "#f7d038"], [0.8, "#d89b12"], [1, "#9c6a0e"]]);
      g.beginPath(); g.ellipse(lx, ly, rx, ry, -0.15, 0, TAU); g.fill();
      g.beginPath(); g.ellipse(lx + rx * 0.98, ly - ry * 0.12, rx * 0.12, ry * 0.18, 0, 0, TAU); g.fill();
    }
    oil(ctx, W, H, R, ref, { passes: [{ size: 26, cover: 0.9, len: 6 }, { size: 13, cover: 1.2, len: 6 }, { size: 6, cover: 0.8, len: 4 }], flow: (u, v) => (v < 0.6 ? Math.PI / 2 + 0.4 : 0.05), jitter: 0.55 });
  };

  /* No.04 Mount Qixing — watercolour on paper */
  // 1D midpoint displacement: jagged, natural ridgelines
  function mountain(W, H, base, amp, R, rough = 0.55, peak = null) {
    let pts = [[-20, base + (R() - 0.5) * amp * 0.4], [W + 20, base + (R() - 0.5) * amp * 0.4]];
    let disp = amp;
    for (let k = 0; k < 7; k++) {
      const out = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
        out.push(pts[i], [(x0 + x1) / 2, (y0 + y1) / 2 + (R() - 0.5) * disp]);
      }
      out.push(pts[pts.length - 1]); pts = out; disp *= rough;
    }
    if (peak) pts = pts.map(([x, y]) => [x, y - peak.h * Math.exp(-((x - peak.x) ** 2) / (2 * peak.w * peak.w))]);
    return pts;
  }
  // paint one range on its own layer, fade its foot into mist, then glaze it on
  function range(ctx, W, H, R, top, col, foot, o = {}) {
    const L = makeCanvas(W, H), g = L.getContext("2d");
    glaze(g, R, [...top.map(([x, y]) => [x, y, 1]), [W + 20, foot, 0.02], [-20, foot, 0.02]], col, { layers: o.layers ?? 28, alpha: o.alpha ?? 0.05, spread: 0.05 });
    const minY = Math.min(...top.map((p) => p[1]));
    g.globalCompositeOperation = "destination-in";
    g.fillStyle = lin(g, 0, minY, 0, foot, [[0, "rgba(0,0,0,1)"], [0.55, "rgba(0,0,0,0.85)"], [1, "rgba(0,0,0,0)"]]);
    g.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.drawImage(L, 0, 0); ctx.restore();
  }
  ART.qixing = (ctx, W, H, R) => {
    paper(ctx, W, H, R);
    glaze(ctx, R, rect(-W * 0.1, -H * 0.08, W * 1.2, H * 0.3), hex("#8db8ec"), { layers: 36, alpha: 0.035, spread: 0.55 });
    glaze(ctx, R, circle(W * 0.75, H * 0.05, W * 0.35, 10), hex("#5f93e0"), { layers: 26, alpha: 0.03, spread: 0.6, mode: "multiply" });
    glaze(ctx, R, rect(-W * 0.1, H * 0.22, W * 1.2, H * 0.12), hex("#f4cfa6"), { layers: 22, alpha: 0.03, spread: 0.7 });
    range(ctx, W, H, R, mountain(W, H, H * 0.40, H * 0.10, R, 0.55), hex("#b3b8d8"), H * 0.56, { alpha: 0.04 });
    range(ctx, W, H, R, mountain(W, H, H * 0.47, H * 0.10, R, 0.55, { x: W * 0.62, w: W * 0.16, h: H * 0.16 }), hex("#8796c2"), H * 0.66);
    range(ctx, W, H, R, mountain(W, H, H * 0.60, H * 0.08, R, 0.6), hex("#7c9c96"), H * 0.76);
    range(ctx, W, H, R, mountain(W, H, H * 0.72, H * 0.07, R, 0.62), hex("#6f9460"), H * 0.9);
    range(ctx, W, H, R, mountain(W, H, H * 0.84, H * 0.04, R, 0.65), hex("#55794a"), H * 1.05, { alpha: 0.06 });
    for (let i = 0; i < 30; i++) {
      const x = R() * W, y = H * (0.8 + R() * 0.16);
      glaze(ctx, R, circle(x, y, W * (0.01 + R() * 0.02), 7), hex(R() < 0.5 ? "#4d6b3a" : "#6a8a45"), { layers: 10, alpha: 0.06, spread: 0.5, mode: "multiply" });
    }
    granulate(ctx, W, H, R, (W * H) / 60, [90, 90, 120]);
  };

  /* No.05 Summer Pool — acrylic on paper, child age 9 (naive style) */
  ART.pool = (ctx, W, H, R) => {
    const ref = makeCanvas(W, H), g = ref.getContext("2d");
    g.fillStyle = "#f4ead2"; g.fillRect(0, 0, W, H);
    g.fillStyle = "#6fbf73"; g.fillRect(0, 0, W, H * 0.22);
    // tiles around the pool
    g.fillStyle = "#f3e0b5"; g.fillRect(W * 0.04, H * 0.2, W * 0.92, H * 0.76);
    g.fillStyle = "#2b8fd8"; g.fillRect(W * 0.12, H * 0.28, W * 0.76, H * 0.6);
    g.fillStyle = "#59b6ef"; for (let i = 0; i < 7; i++) g.fillRect(W * 0.14, H * (0.32 + i * 0.08), W * 0.72, H * 0.025);
    // lane rope
    g.fillStyle = "#ff6b4a"; for (let x = W * 0.12; x < W * 0.88; x += W * 0.04) { g.beginPath(); g.arc(x, H * 0.58, W * 0.012, 0, TAU); g.fill(); }
    // swimmers (heads + arms), ring, sun
    const kids = [[0.3, 0.42, "#ffcf9e", "#ff6b4a"], [0.62, 0.7, "#f2b88a", "#f5c330"], [0.72, 0.4, "#ffd9b0", "#7b55c7"]];
    for (const [u, v, skin, cap] of kids) {
      g.fillStyle = skin; g.beginPath(); g.arc(W * u, H * v, W * 0.04, 0, TAU); g.fill();
      g.fillStyle = cap; g.beginPath(); g.arc(W * u, H * v - W * 0.01, W * 0.04, Math.PI, TAU); g.fill();
      g.strokeStyle = skin; g.lineWidth = W * 0.018; g.lineCap = "round"; g.beginPath(); g.moveTo(W * u - W * 0.1, H * v - H * 0.03); g.lineTo(W * u - W * 0.035, H * v + H * 0.01); g.moveTo(W * u + W * 0.1, H * v - H * 0.03); g.lineTo(W * u + W * 0.035, H * v + H * 0.01); g.stroke();
    }
    g.strokeStyle = "#ff6b4a"; g.lineWidth = W * 0.025; g.beginPath(); g.arc(W * 0.45, H * 0.78, W * 0.06, 0, TAU); g.stroke();
    g.fillStyle = "#f5c330"; g.beginPath(); g.arc(W * 0.86, H * 0.09, W * 0.07, 0, TAU); g.fill();
    // paint it thickly but loosely, leaving the paper edge
    oil(ctx, W, H, R, ref, { passes: [{ size: 22, cover: 1.0, len: 4 }, { size: 12, cover: 0.9, len: 4 }], flow: (u, v, r) => r() * TAU, jitter: 0.5, canvas: false });
    // wobbly crayon-like outlines a child would add
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    const wob = (pts, col, w) => { for (let k = 0; k < 2; k++) { ctx.strokeStyle = css(hex(col), 0.75); ctx.lineWidth = w * (0.7 + R() * 0.5); ctx.beginPath(); pts.forEach(([x, y], i) => { const jx = x + gauss(R) * W * 0.004, jy = y + gauss(R) * W * 0.004; i ? ctx.lineTo(jx, jy) : ctx.moveTo(jx, jy); }); ctx.stroke(); } };
    const edge = (x0, y0, x1, y1) => Array.from({ length: 12 }, (_, i) => [x0 + (x1 - x0) * i / 11, y0 + (y1 - y0) * i / 11]);
    const P = [W * 0.12, H * 0.28, W * 0.88, H * 0.88];
    wob([...edge(P[0], P[1], P[2], P[1]), ...edge(P[2], P[1], P[2], P[3]), ...edge(P[2], P[3], P[0], P[3]), ...edge(P[0], P[3], P[0], P[1])], "#1d3f8f", W * 0.008);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; wob([[W * 0.86 + Math.cos(a) * W * 0.085, H * 0.09 + Math.sin(a) * W * 0.085], [W * 0.86 + Math.cos(a) * W * 0.12, H * 0.09 + Math.sin(a) * W * 0.12]], "#e0a400", W * 0.007); }
    for (let i = 0; i < 10; i++) { const x = W * (0.2 + R() * 0.6), y = H * (0.32 + R() * 0.5); wob([[x, y], [x + W * 0.03, y - H * 0.012], [x + W * 0.06, y]], "#ffffff", W * 0.006); }
    paperEdge(ctx, W, H, R);
  };
  function paperEdge(ctx, W, H, R) {
    const img = ctx.getImageData(0, 0, W, H), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const n = (R() - 0.5) * 12; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    ctx.putImageData(img, 0, 0);
  }

  /* No.06 Clearing — oil, teacher (landscape after rain) */
  ART.clearing = (ctx, W, H, R) => {
    const ref = makeCanvas(W, H), g = ref.getContext("2d");
    const hz = H * 0.52;
    g.fillStyle = lin(g, 0, 0, 0, hz, [[0, "#56688f"], [0.45, "#8fb0d8"], [0.85, "#f3dfb8"], [1, "#f7e7c4"]]); g.fillRect(0, 0, W, hz);
    for (let i = 0; i < 14; i++) blob(g, W * R(), H * (0.05 + R() * 0.25), W * (0.12 + R() * 0.18), `rgba(${R() < 0.5 ? "235,238,245" : "120,135,170"},0.55)`);
    blob(g, W * 0.7, hz - H * 0.06, W * 0.35, "rgba(255,226,160,0.7)");
    const hills = ridge(W, hz, H * 0.05, R, 1.3, 4);
    g.fillStyle = "#6f7f9a"; g.beginPath(); hills.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    g.fillStyle = lin(g, 0, hz, 0, H, [[0, "#6e8f4a"], [0.5, "#4f7136"], [1, "#2f4a26"]]); g.fillRect(0, hz + H * 0.02, W, H);
    // wet road with sky reflection
    g.fillStyle = lin(g, 0, hz, 0, H, [[0, "#d9d1bd"], [1, "#a9b6c9"]]);
    for (let i = 0; i < 40; i++) blob(g, W * R(), hz + H * (0.04 + R() * 0.45), W * (0.06 + R() * 0.1), `rgba(${R() < 0.5 ? "140,160,70" : "50,80,40"},0.35)`);
    g.fillStyle = lin(g, 0, hz, 0, H, [[0, "#d9d1bd"], [1, "#aab8cc"]]);
    g.beginPath(); g.moveTo(W * 0.56, hz + H * 0.02); g.bezierCurveTo(W * 0.4, hz + H * 0.14, W * 0.75, hz + H * 0.25, W * 0.42, H);
    g.lineTo(W * 0.92, H); g.bezierCurveTo(W * 0.95, hz + H * 0.25, W * 0.5, hz + H * 0.14, W * 0.585, hz + H * 0.02); g.fill();
    g.fillStyle = "rgba(255,232,180,0.75)"; g.beginPath(); g.ellipse(W * 0.66, H * 0.82, W * 0.1, H * 0.02, -0.1, 0, TAU); g.fill();
    // lone tree
    for (const [tx, ts] of [[0.16, 1.2], [0.27, 0.8], [0.86, 0.9]]) {
      g.fillStyle = "#2c3d24"; g.fillRect(W * tx, hz - H * 0.05 * ts, W * 0.012 * ts, H * 0.08 * ts);
      for (let i = 0; i < 14; i++) blob(g, W * (tx + gauss(R) * 0.045 * ts), hz - H * (0.07 + R() * 0.07) * ts, W * 0.045 * ts, `rgba(${30 + R() * 30 | 0},${55 + R() * 30 | 0},${30 + R() * 20 | 0},0.85)`);
    }
    oil(ctx, W, H, R, ref, { passes: [{ size: 30, cover: 0.9, len: 8 }, { size: 15, cover: 1.2, len: 8 }, { size: 7, cover: 0.8, len: 5 }], flow: (u, v) => (v < 0.52 ? 0.08 * Math.sin(u * 6) : 0.02), jitter: 0.6 });
  };

  /* No.07 Line Study — charcoal on paper (sphere, cube, cast shadow) */
  ART.charcoal = (ctx, W, H, R) => {
    paper(ctx, W, H, R, [238, 233, 222]);
    const ref = makeCanvas(W, H), g = ref.getContext("2d");
    g.fillStyle = lin(g, 0, 0, 0, H, [[0, "#d9d4c8"], [0.62, "#c4beb1"], [0.63, "#e6e1d6"], [1, "#cdc7ba"]]); g.fillRect(0, 0, W, H);
    // cube
    const cx = W * 0.62, cy = H * 0.6, s = W * 0.2;
    const top = [[cx, cy - s * 0.95], [cx + s * 0.8, cy - s * 0.65], [cx + s * 0.05, cy - s * 0.35], [cx - s * 0.75, cy - s * 0.65]];
    const poly = (p, c) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); };
    poly([[cx + s * 1.2, cy + s * 0.4], [cx + s * 2.1, cy + s * 0.15], [cx + s * 1.6, cy - s * 0.1], [cx + s * 0.8, cy + s * 0.1]], "#8f8a80");
    poly(top, "#ebe7de");
    poly([top[3], top[2], [cx + s * 0.05, cy + s * 0.45], [cx - s * 0.75, cy + s * 0.15]], "#a39d91");
    poly([top[2], top[1], [cx + s * 0.8, cy + s * 0.15], [cx + s * 0.05, cy + s * 0.45]], "#4a463f");
    // sphere
    const sx = W * 0.3, sy = H * 0.62, sr = W * 0.14;
    g.fillStyle = "rgba(60,56,50,0.75)"; g.beginPath(); g.ellipse(sx + sr * 0.9, sy + sr * 0.85, sr * 1.25, sr * 0.28, 0.1, 0, TAU); g.fill();
    g.fillStyle = rad(g, sx - sr * 0.4, sy - sr * 0.45, sr * 0.05, sr * 1.15, [[0, "#f4f1ea"], [0.45, "#a6a093"], [0.8, "#3e3a34"], [0.92, "#57524a"], [1, "#6c675e"]], sx, sy);
    g.beginPath(); g.arc(sx, sy, sr, 0, TAU); g.fill();
    const d = g.getImageData(0, 0, W, H).data;
    const dark = (x, y) => { const i = ((clamp(y | 0, 0, H - 1)) * W + clamp(x | 0, 0, W - 1)) * 4; return 1 - lum([d[i], d[i + 1], d[i + 2]]) / 255; };
    // soft smudged tone (blended charcoal)
    ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.globalAlpha = 0.55; ctx.filter = `blur(${W / 60}px)`; ctx.drawImage(ref, 0, 0); ctx.restore();
    // hatching
    ctx.lineCap = "round";
    const n = (W * H) / 9;
    for (let i = 0; i < n; i++) {
      const x = R() * W, y = R() * H, t = dark(x, y);
      if (R() > t * 1.25) continue;
      const a = -0.75 + gauss(R) * 0.08 + (t > 0.55 && R() < 0.5 ? 1.3 : 0), l = W * (0.012 + R() * 0.03);
      ctx.strokeStyle = `rgba(28,26,24,${0.06 + t * 0.22})`; ctx.lineWidth = 0.6 + R() * 1.3 * (W / 600);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
    }
    // searching contour lines, drawn several times like a real sketch
    const sketch = (pts, closed, wgt) => {
      for (let k = 0; k < 3; k++) {
        ctx.strokeStyle = `rgba(20,18,16,${0.25 + R() * 0.3})`; ctx.lineWidth = (0.8 + R() * 1.6) * wgt * (W / 600);
        ctx.beginPath(); pts.forEach(([x, y], i) => { const jx = x + gauss(R) * W * 0.003, jy = y + gauss(R) * W * 0.003; i ? ctx.lineTo(jx, jy) : ctx.moveTo(jx, jy); }); if (closed) ctx.closePath(); ctx.stroke();
      }
    };
    sketch(Array.from({ length: 40 }, (_, i) => [sx + Math.cos(i / 40 * TAU) * sr, sy + Math.sin(i / 40 * TAU) * sr]), true, 1);
    sketch(top, true, 1.1);
    sketch([top[3], [cx - s * 0.75, cy + s * 0.15], [cx + s * 0.05, cy + s * 0.45], [cx + s * 0.8, cy + s * 0.15], top[1]], false, 1.2);
    sketch([top[2], [cx + s * 0.05, cy + s * 0.45]], false, 1.2);
    sketch([[0, H * 0.625], [W, H * 0.615]], false, 0.6);
    // kneaded-eraser highlights
    ctx.save(); ctx.globalCompositeOperation = "screen";
    blob(ctx, sx - sr * 0.4, sy - sr * 0.45, sr * 0.25, "rgba(255,255,250,0.35)");
    ctx.restore();
    // artist's signature mark
    ctx.font = `italic ${W * 0.03}px Georgia, serif`; ctx.fillStyle = "rgba(30,28,26,0.55)"; ctx.fillText("Chang '26", W * 0.76, H * 0.95);
  };

  window.ART = ART;
})();
