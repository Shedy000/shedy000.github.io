/* Общие штуки: утилиты, хранилище, звук, кот, небо, эффекты, окна, навигация. */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const P = window.PERSONAL || {};
  const NAME = P.name || "Настя";

  /* ---------- хранилище ---------- */
  const Store = {
    get(k, d) { try { const v = localStorage.getItem("af_" + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("af_" + k, JSON.stringify(v)); } catch (e) {} },
  };

  /* ---------- причины ---------- */
  const ALL = [];
  const CATS = (window.REASON_CATEGORIES || []).map((c, ci) => ({ title: c.t, icon: c.i, id: ci }));
  (window.REASON_CATEGORIES || []).forEach((c, ci) => c.r.forEach((t) => ALL.push({ n: ALL.length + 1, t, c: ci })));
  const personal = (P.personalReasons || []).filter((s) => s && s.trim());
  if (personal.length) {
    const ci = CATS.length;
    CATS.push({ title: "Бонус: только наше", icon: "key", id: ci });
    personal.forEach((t) => ALL.push({ n: ALL.length + 1, t: t.trim(), c: ci }));
  }
  const randomReason = () => pick(ALL.slice(0, 1000));

  /* ---------- звук (всё синтезируется, без файлов) ---------- */
  const Sound = {
    ctx: null, master: null, sfx: true, musicOn: Store.get("music", true), musicTimer: null,
    init() {
      if (this.ctx) { if (this.ctx.state === "suspended") this.ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.9; this.master.connect(this.ctx.destination);
    },
    tone(f, dur, o = {}) {
      if (!this.ctx || !this.sfx) return;
      const c = this.ctx, t = c.currentTime + (o.when || 0);
      const osc = c.createOscillator(), g = c.createGain();
      osc.type = o.type || "sine"; osc.frequency.setValueAtTime(f, t);
      if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
      const v = o.vol == null ? 0.18 : o.vol;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (o.attack || 0.01));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(g); g.connect(o.dest || this.master); osc.start(t); osc.stop(t + dur + 0.05);
    },
    pop() { this.tone(620, 0.12, { to: 320, vol: 0.14 }); },
    tick() { this.tone(1400, 0.05, { vol: 0.05, type: "triangle" }); },
    chime() { [1047, 1319, 1568].forEach((f, i) => this.tone(f, 0.9, { when: i * 0.07, vol: 0.09 })); },
    success() { [523, 659, 784, 1047, 1319].forEach((f, i) => { this.tone(f, 0.7, { when: i * 0.09, vol: 0.12 }); this.tone(f * 2, 0.5, { when: i * 0.09, vol: 0.03, type: "triangle" }); }); },
    bad() { this.tone(240, 0.18, { type: "square", vol: 0.05 }); this.tone(170, 0.3, { type: "square", vol: 0.05, when: 0.16 }); },
    error() { this.tone(880, 0.12, { type: "square", vol: 0.05 }); this.tone(660, 0.25, { type: "square", vol: 0.05, when: 0.13 }); },
    meow(pitch = 1) {
      if (!this.ctx || !this.sfx) return;
      const c = this.ctx, t = c.currentTime;
      const osc = c.createOscillator(), osc2 = c.createOscillator(), bp = c.createBiquadFilter(), g = c.createGain();
      osc.type = "sawtooth"; osc2.type = "triangle";
      [osc, osc2].forEach((o, i) => {
        const m = i ? 2 : 1;
        o.frequency.setValueAtTime(430 * pitch * m, t);
        o.frequency.linearRampToValueAtTime(760 * pitch * m, t + 0.14);
        o.frequency.linearRampToValueAtTime(620 * pitch * m, t + 0.32);
        o.frequency.linearRampToValueAtTime(380 * pitch * m, t + 0.6);
      });
      bp.type = "bandpass"; bp.Q.value = 3;
      bp.frequency.setValueAtTime(900, t); bp.frequency.linearRampToValueAtTime(1800, t + 0.15); bp.frequency.linearRampToValueAtTime(1000, t + 0.6);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.06);
      g.gain.setValueAtTime(0.2, t + 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
      osc.connect(bp); osc2.connect(bp); bp.connect(g); g.connect(this.master);
      osc.start(t); osc2.start(t); osc.stop(t + 0.7); osc2.stop(t + 0.7);
    },
    purr: null,
    purrSet(level) {
      if (!this.ctx) return;
      if (!this.purr) {
        const c = this.ctx, len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
        let last = 0; for (let i = 0; i < len; i++) { last = (last + 0.04 * (Math.random() * 2 - 1)) / 1.04; d[i] = last * 6; }
        const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
        const lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 420;
        const am = c.createGain(); am.gain.value = 0.5;
        const lfo = c.createOscillator(); lfo.frequency.value = 24; const lfoG = c.createGain(); lfoG.gain.value = 0.5;
        lfo.connect(lfoG); lfoG.connect(am.gain);
        const out = c.createGain(); out.gain.value = 0;
        src.connect(lp); lp.connect(am); am.connect(out); out.connect(this.master);
        src.start(); lfo.start();
        this.purr = out;
      }
      const v = this.sfx ? clamp(level, 0, 1) * 0.55 : 0;
      this.purr.gain.setTargetAtTime(v, this.ctx.currentTime, 0.15);
      if (level > 0.05 && navigator.vibrate) { try { navigator.vibrate(18); } catch (e) {} }
    },
    /* нежная музыкальная шкатулка — своя мелодия */
    startMusic() {
      if (!this.ctx || this.musicTimer || !this.musicOn) return;
      const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
      const chords = [[53, 57, 60, 64], [57, 60, 64, 67], [50, 53, 57, 60], [46, 50, 53, 57], [53, 57, 60, 64], [57, 60, 64, 67], [46, 50, 53, 57], [48, 52, 55, 60]];
      const pat = [0, 2, 1, 3, 2, 1, 3, 2];
      const melody = [76, null, 74, null, 72, null, 69, null, 72, null, 76, null, 74, null, null, null, 74, null, 72, null, 69, null, 72, null, 70, null, 69, null, 67, null, null, null];
      const bus = this.ctx.createGain(); bus.gain.value = 0.0001; bus.connect(this.master);
      bus.gain.exponentialRampToValueAtTime(1, this.ctx.currentTime + 3);
      this.musicBus = bus;
      const step = 60 / 76 / 2; let i = 0; let next = this.ctx.currentTime + 0.1;
      const play = (f, when, vol) => {
        const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain();
        o.type = "sine"; o2.type = "triangle"; o.frequency.value = f; o2.frequency.value = f * 2;
        const g2 = c.createGain(); g2.gain.value = 0.15;
        g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(vol, when + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, when + 1.6);
        o.connect(g); o2.connect(g2); g2.connect(g); g.connect(bus); o.start(when); o2.start(when); o.stop(when + 1.7); o2.stop(when + 1.7);
      };
      this.musicTimer = setInterval(() => {
        while (next < this.ctx.currentTime + 0.3) {
          const bar = Math.floor(i / 8) % chords.length, ch = chords[bar], s = i % 8;
          play(midi(ch[pat[s]] + 12), next, 0.035);
          if (s === 0) play(midi(ch[0] - 12), next, 0.03);
          const m = melody[i % melody.length]; if (m) play(midi(m + 12), next, 0.028);
          i++; next += step;
        }
      }, 100);
    },
    stopMusic() {
      if (!this.musicTimer) return;
      clearInterval(this.musicTimer); this.musicTimer = null;
      if (this.musicBus) { const b = this.musicBus; b.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.3); setTimeout(() => b.disconnect(), 2000); }
    },
    toggleMusic() { this.musicOn = !this.musicOn; Store.set("music", this.musicOn); this.musicOn ? this.startMusic() : this.stopMusic(); return this.musicOn; },
  };

  /* ---------- кот Барсик (SVG) ---------- */
  function catSVG(o = {}) {
    const fur = o.fur || "#f5a25d", dark = o.dark || "#dc7c3c", light = o.light || "#ffe6cc", pink = "#ffb0c0", ink = "#2b1a26";
    return `<svg class="cat-svg ${o.cls || ""}" viewBox="0 0 200 200" aria-hidden="true">
      <g class="tail"><path d="M134 172 C176 172 186 130 166 108" stroke="${fur}" stroke-width="17" fill="none" stroke-linecap="round"/><path d="M172 122 C170 114 168 111 166 108" stroke="${dark}" stroke-width="17" fill="none" stroke-linecap="round"/></g>
      <g class="body-g">
        <ellipse cx="100" cy="158" rx="52" ry="37" fill="${fur}"/>
        <path d="M66 140 q8 6 4 16 M134 140 q-8 6 -4 16" stroke="${dark}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>
        <ellipse cx="100" cy="166" rx="27" ry="23" fill="${light}"/>
        <ellipse cx="78" cy="190" rx="15" ry="9" fill="${fur}"/><ellipse cx="122" cy="190" rx="15" ry="9" fill="${fur}"/>
        <path d="M73 188 v4 M78 188 v5 M83 188 v4 M117 188 v4 M122 188 v5 M127 188 v4" stroke="${dark}" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>
      </g>
      <g class="head">
        <g class="ear-l"><path d="M56 72 L58 28 Q60 21 66 25 L98 52 Z" fill="${fur}"/><path d="M63 62 L64 37 L86 54 Z" fill="${pink}"/></g>
        <g class="ear-r"><path d="M144 72 L142 28 Q140 21 134 25 L102 52 Z" fill="${fur}"/><path d="M137 62 L136 37 L114 54 Z" fill="${pink}"/></g>
        <ellipse cx="100" cy="93" rx="55" ry="46" fill="${fur}"/>
        <path d="M100 50 v13 M87 52 l3 11 M113 52 l-3 11" stroke="${dark}" stroke-width="5" stroke-linecap="round"/>
        <path d="M46 92 h9 M47 101 h8 M154 92 h-9 M153 101 h-8" stroke="${dark}" stroke-width="4" stroke-linecap="round"/>
        <ellipse cx="100" cy="111" rx="25" ry="17" fill="${light}"/>
        <ellipse class="blush" cx="65" cy="112" rx="10" ry="5.5" fill="#ff8fa8" opacity=".5"/>
        <ellipse class="blush" cx="135" cy="112" rx="10" ry="5.5" fill="#ff8fa8" opacity=".5"/>
        <g class="eyes-open"><ellipse cx="78" cy="96" rx="8.5" ry="10.5" fill="${ink}"/><ellipse cx="122" cy="96" rx="8.5" ry="10.5" fill="${ink}"/>
          <circle cx="81.5" cy="91.5" r="3.2" fill="#fff"/><circle cx="125.5" cy="91.5" r="3.2" fill="#fff"/><circle cx="75.5" cy="100" r="1.6" fill="#fff"/><circle cx="119.5" cy="100" r="1.6" fill="#fff"/></g>
        <g class="eyes-happy" fill="none" stroke="${ink}" stroke-width="4.5" stroke-linecap="round"><path d="M69 99 q9 -11 18 0"/><path d="M113 99 q9 -11 18 0"/></g>
        <g class="eyes-shock"><circle cx="78" cy="95" r="12" fill="#fff" stroke="${ink}" stroke-width="2.5"/><circle cx="122" cy="95" r="12" fill="#fff" stroke="${ink}" stroke-width="2.5"/><circle cx="78" cy="95" r="4" fill="${ink}"/><circle cx="122" cy="95" r="4" fill="${ink}"/></g>
        <path d="M93.5 104 h13 l-6.5 7.5 z" fill="#ff8fa8" stroke="#ff8fa8" stroke-width="2" stroke-linejoin="round"/>
        <path class="mouth" d="M100 111.5 q-5 7 -11 3 M100 111.5 q5 7 11 3" stroke="${ink}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
        <ellipse class="mouth-open" cx="100" cy="118" rx="6.5" ry="6.5" fill="#8a2a4a"/>
        <g stroke="${ink}" stroke-width="1.5" stroke-linecap="round" opacity=".55"><path d="M74 110 L38 103 M74 115 L38 119 M126 110 L162 103 M126 115 L162 119"/></g>
      </g>
    </svg>`;
  }
  const pawHandSVG = (fur = "#f5a25d") => `<svg viewBox="0 0 90 120"><rect x="24" y="40" width="42" height="90" rx="19" fill="${fur}"/><ellipse cx="45" cy="38" rx="29" ry="25" fill="${fur}"/><ellipse cx="45" cy="45" rx="11" ry="9" fill="#ffb0c0"/><circle cx="28" cy="29" r="5.6" fill="#ffb0c0"/><circle cx="39.5" cy="22" r="5.6" fill="#ffb0c0"/><circle cx="50.5" cy="22" r="5.6" fill="#ffb0c0"/><circle cx="62" cy="29" r="5.6" fill="#ffb0c0"/></svg>`;
  function mountCat(el, o) { el.innerHTML = catSVG(o); return el.querySelector(".cat-svg"); }
  function catMood(svg, mood, ms) {
    if (!svg) return;
    svg.classList.remove("happy", "shock", "talk");
    if (mood) svg.classList.add(mood);
    clearTimeout(svg._t);
    if (ms) svg._t = setTimeout(() => svg.classList.remove(mood), ms);
  }

  /* ---------- небо: звёзды, сердечки, лапки ---------- */
  const Sky = (function () {
    const cv = $("#sky"), ctx = cv.getContext("2d");
    let W, H, dpr, stars = [], floaters = [], run = true;
    function heart(c, s) { c.beginPath(); c.moveTo(0, s * 0.3); c.bezierCurveTo(0, 0, -s * 0.5, 0, -s * 0.5, s * 0.3); c.bezierCurveTo(-s * 0.5, s * 0.6, 0, s * 0.8, 0, s); c.bezierCurveTo(0, s * 0.8, s * 0.5, s * 0.6, s * 0.5, s * 0.3); c.bezierCurveTo(s * 0.5, 0, 0, 0, 0, s * 0.3); c.fill(); }
    function paw(c, s) { c.beginPath(); c.ellipse(0, s * 0.25, s * 0.32, s * 0.26, 0, 0, 7); c.fill(); [[-0.36, -0.12], [-0.13, -0.32], [0.13, -0.32], [0.36, -0.12]].forEach(([x, y]) => { c.beginPath(); c.ellipse(x * s, y * s, s * 0.12, s * 0.15, 0, 0, 7); c.fill(); }); }
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round((W * H) / 5200);
      stars = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.3 + 0.2, p: Math.random() * 6.28, s: rand(0.5, 2) }));
      floaters = Array.from({ length: W < 600 ? 10 : 16 }, () => newF(true));
    }
    function newF(any) { return { x: Math.random() * W, y: any ? Math.random() * H : H + 30, s: rand(8, 20), v: rand(8, 22), a: rand(0.05, 0.16), k: Math.random() < 0.55 ? 0 : 1, w: rand(0, 6.28), rot: rand(-0.4, 0.4) }; }
    let last = performance.now();
    function frame(now) {
      const dt = Math.min((now - last) / 1000, 0.05); last = now;
      if (run) {
        ctx.clearRect(0, 0, W, H);
        const t = now / 1000;
        for (const s of stars) { const a = 0.35 + 0.65 * Math.abs(Math.sin(t * s.s * 0.6 + s.p)); ctx.fillStyle = `rgba(255,240,230,${a * 0.75})`; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill(); }
        for (const f of floaters) {
          f.y -= f.v * dt; f.w += dt; const x = f.x + Math.sin(f.w) * 14;
          if (f.y < -40) Object.assign(f, newF(false));
          ctx.save(); ctx.translate(x, f.y); ctx.rotate(f.rot + Math.sin(f.w) * 0.15); ctx.fillStyle = f.k ? `rgba(255,198,165,${f.a})` : `rgba(255,122,162,${f.a})`;
          f.k ? paw(ctx, f.s) : heart(ctx, f.s); ctx.restore();
        }
      }
      requestAnimationFrame(frame);
    }
    addEventListener("resize", resize); resize(); requestAnimationFrame(frame);
    document.addEventListener("visibilitychange", () => { run = !document.hidden; });
    return { pause() { run = false; ctx.clearRect(0, 0, W, H); }, resume() { run = true; }, heart, paw };
  })();

  /* ---------- эффекты ---------- */
  const fxRoot = $("#fx-root");
  function fxEl(html, cls, vars, t) {
    const e = document.createElement("div"); e.className = "fx " + cls; e.innerHTML = html;
    for (const k in vars) e.style.setProperty(k, vars[k]);
    fxRoot.appendChild(e); setTimeout(() => e.remove(), t + 100); return e;
  }
  const FXC = { heartFill: ["#ff7aa2", "#ff5d8f", "#ff9ebb", "#ffb38f"], heart: ["#ff9ebb"], paw: ["#ffc6a5", "#ffd98e"], sparkle: ["#ffd98e", "#fff4ec"], hearts: ["#ff7aa2"] };
  function hearts(x, y, n = 10, set = ["heartFill", "heartFill", "heartFill", "paw", "sparkle"]) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, 6.28), d = rand(50, 150), t = rand(700, 1300), nm = pick(set);
      fxEl(ico(nm, "", "color:" + pick(FXC[nm] || FXC.heartFill)), "burst-heart", { "--x0": x - 11 + "px", "--y0": y - 11 + "px", "--x1": x + Math.cos(a) * d + "px", "--y1": y + Math.sin(a) * d - 60 + "px", "--s": rand(0.7, 1.4), "--r": rand(-60, 60) + "deg", "--t": t + "ms" }, t);
    }
  }
  function heartAtEl(el, n) { const r = el.getBoundingClientRect(); hearts(r.left + r.width / 2, r.top + r.height / 2, n); }
  function confetti(n = 90) {
    const cols = ["#ff7aa2", "#ffc6a5", "#ffd98e", "#fff4ec", "#c78bff", "#7fd6c2"];
    for (let i = 0; i < n; i++) {
      const x = rand(0, innerWidth), t = rand(1800, 3200);
      const e = fxEl("", "confetti", { "--x0": x + "px", "--y0": "-20px", "--x1": x + rand(-120, 120) + "px", "--y1": innerHeight + 40 + "px", "--r": rand(-720, 720) + "deg", "--t": t + "ms" }, t);
      e.style.background = pick(cols); e.style.animationDelay = rand(0, 500) + "ms";
    }
  }

  /* ---------- уведомления и «системные» окна ---------- */
  function toast(html, ms = 3200) {
    const e = document.createElement("div"); e.className = "toast"; e.innerHTML = html;
    $("#toast-root").appendChild(e);
    setTimeout(() => { e.classList.add("out"); setTimeout(() => e.remove(), 450); }, ms);
  }
  function fakeWindow({ title = "Система", icon = "warning", color = "#f2a33a", head, text, buttons = [{ label: "ОК", pri: true }], glitch }) {
    return new Promise((resolve) => {
      const bg = document.createElement("div"); bg.className = "modal-bg";
      bg.innerHTML = `<div class="win ${glitch ? "glitch" : ""}" role="dialog"><div class="win-bar"><i></i><i></i><i></i><span>${title}</span></div>
        <div class="win-body"><div class="win-ico" style="color:${color}">${ico(icon)}</div><div><h4>${head}</h4><p>${text}</p></div></div>
        <div class="win-btns">${buttons.map((b, i) => `<button data-i="${i}" class="${b.pri ? "pri" : ""}">${b.label}</button>`).join("")}</div></div>`;
      $("#modal-root").appendChild(bg);
      Sound.error();
      bg.addEventListener("click", (e) => {
        const b = e.target.closest("button[data-i]"); if (!b) return;
        Sound.pop(); bg.remove(); resolve(+b.dataset.i);
      });
    });
  }

  /* ---------- навигация ---------- */
  const Screens = {};
  const titles = { home: "Для тебя", game: "Котоквест", reasons: "1000 причин", letter: "Письмо", finale: "", intro: "" };
  let current = null;
  function show(name) {
    if (!Screens[name]) name = "home";
    if (name === current) return;
    const prev = current; current = name;
    if (prev && Screens[prev].leave) Screens[prev].leave();
    $$(".screen").forEach((s) => s.classList.remove("active"));
    const el = $("#screen-" + name); el.classList.add("active");
    const bar = $("#topbar"); bar.classList.toggle("hidden", name === "intro" || name === "finale");
    $("#topbar-title").textContent = titles[name] || "";
    if (name !== "finale") Sky.resume();
    window.scrollTo(0, 0);
    if (Screens[name].enter) Screens[name].enter();
  }
  function go(name) { if (location.hash !== "#" + name) location.hash = name; else show(name); }
  addEventListener("hashchange", () => show(location.hash.slice(1) || "home"));
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-go]"); if (!b) return;
    Sound.pop(); go(b.dataset.go);
  });

  const E = (n) => ico(n, "ico-inline");
  window.AF = { E, ico, $, $$, rand, pick, sleep, clamp, esc, P, NAME, Store, ALL, CATS, randomReason, Sound, catSVG, pawHandSVG, mountCat, catMood, Sky, hearts, heartAtEl, confetti, toast, fakeWindow, Screens, show, go, current: () => current };
})();
