// textmode.js: the interactive pieces of the text-rendered draft.
// 1. scramble: text resolves out of random glyphs when it scrolls in, and again when you hover a link
// 2. lens: project media printed as ASCII; the cursor is a lens that shows the real footage underneath
// 3. pipeline: a job walks through the agents and stops at the human step until a visitor approves it
// 4. hello: the closing word is printed in glyphs that scatter from the cursor and settle back
// 5. coords: the cursor position in the bar
(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(pointer: fine)").matches;
  const CORE = "#%&@0O8#@", RAMP = " .,:;-~=+*xoO0%#&@$", NOISE = "!<>-_/\\[]{}=+*^?#%&@$01";
  const seen = (el, fn, margin = "0px 0px -12% 0px") => {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { fn(e.target); io.unobserve(e.target); } }), { rootMargin: margin });
    io.observe(el);
  };
  const live = (el, fn) => { let on = false; new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) fn(); }).observe(el); return () => on; };

  // ---------- 1. scramble ----------
  function scramble(el, dur = 700) {
    if (still) return;
    const final = el.dataset.text || (el.dataset.text = el.textContent);
    const t0 = performance.now(), n = final.length;
    cancelAnimationFrame(el._sc);
    const step = now => {
      const p = Math.min(1, (now - t0) / dur);
      let out = "";
      for (let i = 0; i < n; i++) {
        const c = final[i];
        out += c === " " || i / n < p * 1.15 - .15 ? c : NOISE[(Math.random() * NOISE.length) | 0];
      }
      el.textContent = out;
      if (p < 1) el._sc = requestAnimationFrame(step); else el.textContent = final;
    };
    el._sc = requestAnimationFrame(step);
  }
  $$("[data-scramble]").forEach(el => { if (!still) { el.dataset.text = el.textContent; seen(el, e => scramble(e, +e.dataset.scramble || 700)); } });
  if (fine) $$("[data-hover-scramble]").forEach(el => {
    const t = el.querySelector(".t") || el;
    el.addEventListener("pointerenter", () => scramble(t, 380));
  });

  // ---------- 2. lens ----------
  $$(".lens").forEach(box => {
    const src = box.querySelector("video, img"), C = box.querySelector("canvas"), x = C.getContext("2d");
    const off = document.createElement("canvas"), ox = off.getContext("2d", { willReadFrequently: true });
    const isVid = src.tagName === "VIDEO";
    let W, H, cols, rows, cw, chH, dpr, keys, cix;
    let px = -1e4, py = -1e4, tx = -1e4, ty = -1e4, rad = 0, want = 0, full = 0, wantFull = 0;
    let lum = new Float32Array(0), slo = isVid ? .2 : 0, shi = 1;
    function size() {
      dpr = Math.min(devicePixelRatio || 1, 2); W = box.clientWidth; H = box.clientHeight;
      cw = W < 600 ? 4 : 5; chH = Math.round(cw * 1.75); cols = Math.ceil(W / cw); rows = Math.ceil(H / chH);
      C.width = W * dpr; C.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
      off.width = cols; off.height = rows; keys = new Uint32Array(cols * rows); cix = new Uint8Array(cols * rows);
    }
    // where the media sits inside the box (contain for video, cover for image)
    function fit(sw, sh, cover) {
      const s = cover ? Math.max(W / sw, H / sh) : Math.min(W / sw, H / sh), w = sw * s, h = sh * s;
      return [(W - w) / 2, (H - h) / 2, w, h];
    }
    function draw() {
      const sw = isVid ? src.videoWidth : src.naturalWidth, sh = isVid ? src.videoHeight : src.naturalHeight;
      x.fillStyle = "#07070A"; x.fillRect(0, 0, W, H);
      if (!sw) return;
      const [fx, fy, fw, fh] = fit(sw, sh, !isVid);
      ox.fillStyle = "#000"; ox.fillRect(0, 0, cols, rows);
      ox.drawImage(src, fx / cw, fy / chH, fw / cw, fh / chH);
      const d = ox.getImageData(0, 0, cols, rows).data, NC = cols * rows;
      // auto-levels: stretch this frame's brightness so its background drops out and its content fills the ramp
      const hist = new Uint32Array(64), Ls = lum.length === NC ? lum : (lum = new Float32Array(NC));
      for (let i = 0; i < NC; i++) { const L = (d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11) / 255; Ls[i] = L; hist[Math.min(63, (L * 64) | 0)]++; }
      let acc = 0, lo = 0, hi = 1;
      for (let k = 0; k < 64; k++) { acc += hist[k]; if (acc < NC * .55) lo = (k + 1) / 64; if (acc < NC * .995) hi = (k + 1) / 64; }
      hi = Math.max(hi, lo + .12); slo += (lo - slo) * .15; shi += (hi - shi) * .15;
      let n = 0;
      for (let i = 0; i < NC; i++) {
        const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2], c = i % cols;
        // edges count as light too, so outlines and lettering survive in dark frames
        const e = c > 0 && c < cols - 1 && i >= cols && i < NC - cols ? Math.abs(Ls[i + 1] - Ls[i - 1]) + Math.abs(Ls[i + cols] - Ls[i - cols]) : 0;
        const L = Math.max(Math.min(1, Math.max(0, (Ls[i] - slo) / (shi - slo))), Math.min(1, e / Math.max(.04, shi - slo) * .9));
        const ci = Math.round(Math.pow(L, .75) * (RAMP.length - 1)); if (ci < 1) continue;
        const m = Math.max(r, g, b, 1), boost = .5 + L * .75;
        const key = (Math.min(15, Math.round(r / m * 15 * boost)) << 8) | (Math.min(15, Math.round(g / m * 15 * boost)) << 4) | Math.min(15, Math.round(b / m * 15 * boost));
        cix[i] = Math.min(RAMP.length - 1, ci); keys[n++] = ((key << 19) | i) >>> 0;
      }
      const sorted = keys.subarray(0, n).sort();
      x.font = `500 ${Math.round(chH * .95)}px "JetBrains Mono",ui-monospace,Menlo,monospace`; x.textBaseline = "top";
      let cur = -1;
      for (let j = 0; j < n; j++) {
        const key = sorted[j] >>> 19, i = sorted[j] & 0x7FFFF;
        if (key !== cur) { cur = key; x.fillStyle = `rgb(${((key >> 8) & 15) * 17},${((key >> 4) & 15) * 17},${(key & 15) * 17})`; }
        x.fillText(RAMP[cix[i]], (i % cols) * cw, ((i / cols) | 0) * chH);
      }
      // the lens: real pixels inside the circle (or everywhere, once opened)
      const R = rad + full * Math.hypot(W, H);
      if (R > 1) {
        x.save(); x.beginPath(); x.arc(px, py, R, 0, 6.2832); x.clip();
        x.fillStyle = "#07070A"; x.fillRect(0, 0, W, H); x.drawImage(src, fx, fy, fw, fh); x.restore();
        if (full < .98) { x.strokeStyle = "rgba(233,230,221,.55)"; x.lineWidth = 1; x.beginPath(); x.arc(px, py, R, 0, 6.2832); x.stroke(); }
      }
    }
    let raf = 0; const visible = live(box, () => { if (!raf) raf = requestAnimationFrame(tick); });
    let last = 0;
    function tick(now) {
      raf = 0; if (!visible() || document.hidden) return;
      const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
      rad += (want - rad) * (1 - Math.exp(-dt * 10)); full += (wantFull - full) * (1 - Math.exp(-dt * 6));
      px += (tx - px) * (1 - Math.exp(-dt * 18)); py += (ty - py) * (1 - Math.exp(-dt * 18));
      draw();
      if (!still) raf = requestAnimationFrame(tick);
    }
    box.addEventListener("pointermove", e => { const r = box.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top; if (px < -1e3) { px = tx; py = ty; } if (e.pointerType === "mouse") want = Math.min(W, H) * .26; });
    box.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") want = 0; });
    box.addEventListener("click", e => {          // a click (or tap) opens the whole frame; again closes it
      const r = box.getBoundingClientRect(); tx = px = e.clientX - r.left; ty = py = e.clientY - r.top;
      wantFull = wantFull ? 0 : 1; box.classList.toggle("open", !!wantFull);
      if (isVid) { src.muted = true; src.play().catch(() => {}); }
    });
    if (isVid) {
      src.muted = true; src.loop = true; src.playsInline = true;
      new IntersectionObserver(([e]) => { if (e.isIntersecting && !still) src.play().catch(() => {}); else src.pause(); }, { threshold: .2 }).observe(box);
      src.addEventListener("loadeddata", () => { if (still) draw(); });
    } else if (!src.complete) src.addEventListener("load", () => draw());
    size(); addEventListener("resize", () => { size(); draw(); });
    if (still) setTimeout(draw, 300);
  });

  // ---------- 3. pipeline ----------
  $$(".pipe").forEach(pipe => {
    const steps = $$(".st", pipe), gate = pipe.querySelector(".gate"), btn = pipe.querySelector(".approve"), log = pipe.querySelector(".log");
    let i = -1, waiting = false, timer = 0, runs = 0;
    const say = s => { log.dataset.text = s; log.textContent = s; scramble(log, 300); };
    const advance = () => {
      clearTimeout(timer);
      i++;
      steps.forEach((s, k) => { s.classList.toggle("on", k === i); s.classList.toggle("done", k < i); });
      if (i >= steps.length) { runs++; say(`run ${String(runs).padStart(3, "0")} complete · results feed the next round`); timer = setTimeout(() => { i = -1; steps.forEach(s => s.classList.remove("done", "on")); gate.classList.remove("ok"); timer = setTimeout(advance, 700); }, 2600); return; }
      const s = steps[i];
      if (s === gate) { waiting = true; pipe.classList.add("wait"); btn.disabled = false; say("waiting for a person · nothing spends until someone approves"); return; }
      say(s.dataset.log || "");
      timer = setTimeout(advance, 900);
    };
    btn.addEventListener("click", () => {
      if (!waiting) return;
      waiting = false; btn.disabled = true; pipe.classList.remove("wait"); gate.classList.add("ok");
      say("approved by a person"); timer = setTimeout(advance, 700);
    });
    if (still) { steps.forEach(s => s.classList.add("done")); return; }
    seen(pipe, () => advance(), "0px 0px -25% 0px");
  });

  // ---------- 4. hello ----------
  $$(".hello").forEach(box => {
    const C = box.querySelector("canvas"), x = C.getContext("2d"), word = box.dataset.word;
    let W, H, dpr, cw, chH, P = [], mx = -1e4, my = -1e4;
    function build() {
      dpr = Math.min(devicePixelRatio || 1, 2); W = box.clientWidth; H = box.clientHeight;
      cw = Math.min(6, Math.max(3, Math.round(H / 40))); chH = Math.round(cw * 1.6);
      C.width = W * dpr; C.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
      const m = document.createElement("canvas"), mx2 = m.getContext("2d");
      const cols = Math.ceil(W / cw), rows = Math.ceil(H / chH); m.width = cols; m.height = rows;
      // draw the word at full size, then read one sample per character cell
      const big = document.createElement("canvas"), bx = big.getContext("2d"); big.width = W; big.height = H;
      let fs = H * .92; bx.font = `italic 400 ${fs}px "Instrument Serif",Georgia,serif`;
      const tw = bx.measureText(word).width; if (tw > W * .98) { fs *= W * .98 / tw; bx.font = `italic 400 ${fs}px "Instrument Serif",Georgia,serif`; }
      bx.fillStyle = bx.strokeStyle = "#fff"; bx.lineWidth = fs * .022; bx.lineJoin = "round"; bx.textBaseline = "alphabetic"; bx.fillText(word, 0, H * .78); bx.strokeText(word, 0, H * .78);
      mx2.drawImage(big, 0, 0, cols, rows);
      const d = mx2.getImageData(0, 0, cols, rows).data; P = [];
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const a = d[(r * cols + c) * 4] / 255; if (a < .18) continue;
        const hx = c * cw, hy = r * chH;
        P.push({ hx, hy, x: hx + (Math.random() - .5) * W * .6, y: hy + (Math.random() - .5) * H * 2, vx: 0, vy: 0, ch: a > .8 ? CORE[(c * 7 + r * 13) % CORE.length] : RAMP[Math.min(RAMP.length - 1, 6 + Math.round(a * 8))] });
      }
    }
    let raf = 0; const visible = live(box, () => { if (!raf) raf = requestAnimationFrame(tick); });
    function tick() {
      raf = 0; if (!visible() || document.hidden) return;
      x.clearRect(0, 0, W, H);
      x.font = `500 ${Math.round(chH * .95)}px "JetBrains Mono",ui-monospace,Menlo,monospace`; x.textBaseline = "top";
      const R = W < 600 ? 60 : 110, R2 = R * R;
      let moving = 0;
      for (const p of P) {
        const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy;
        if (d2 < R2) { const d = Math.sqrt(d2) || 1, f = (1 - d / R) * 3.2; p.vx += dx / d * f; p.vy += dy / d * f; }
        p.vx += (p.hx - p.x) * .06; p.vy += (p.hy - p.y) * .06; p.vx *= .82; p.vy *= .82;
        p.x += p.vx; p.y += p.vy;
        const off = Math.abs(p.x - p.hx) + Math.abs(p.y - p.hy); moving += off;
        x.fillStyle = off > 6 ? "#FF6B2C" : "#E9E6DD";
        x.fillText(off > 14 ? NOISE[(p.hx + p.hy) % NOISE.length | 0] : p.ch, p.x, p.y);
      }
      if (!still && (moving > .5 * P.length || mx > -1e3)) raf = requestAnimationFrame(tick);
    }
    const wake = () => { if (!raf && visible()) raf = requestAnimationFrame(tick); };
    box.addEventListener("pointermove", e => { const r = box.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; wake(); });
    box.addEventListener("pointerleave", () => { mx = my = -1e4; wake(); });
    (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { build(); if (still) P.forEach(p => { p.x = p.hx; p.y = p.hy; }); wake(); if (still) tick(); });
    addEventListener("resize", () => { build(); wake(); });
  });

  // ---------- 5. coords ----------
  const xy = document.getElementById("xy");
  if (xy && fine) addEventListener("pointermove", e => { xy.textContent = `x ${String(e.clientX).padStart(4, "0")}  y ${String(Math.round(e.clientY + scrollY)).padStart(5, "0")}`; }, { passive: true });
})();
