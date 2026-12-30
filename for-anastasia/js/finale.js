/* Финал: признание и сердце из 1000 звёзд — каждая звезда это причина. */
(function () {
  "use strict";
  const { E, $, rand, sleep, esc, NAME, ALL, Sound, Sky, Screens, hearts, confetti } = AF;
  const cv = $("#heart-canvas"), ctx = cv.getContext("2d");
  const textBox = $("#finale-text"), reasonBox = $("#finale-reason"), endBox = $("#finale-end"), skipBtn = $("#finale-skip");
  let W, H, dpr, parts = [], raf = 0, phase = 0, formT = 0, active = false, fast = false, wake = null, sel = -1, lastBeat = 0, run = 0, beats = 0;

  const N = 1000;
  function inside(x, y) { const a = x * x + y * y - 1; return a * a * a - x * x * y * y * y <= 0; }
  function heartTargets() {
    const pts = [];
    // контур
    for (let i = 0; i < 260; i++) {
      const t = (i / 260) * Math.PI * 2;
      pts.push([16 * Math.pow(Math.sin(t), 3) / 17, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17]);
    }
    // заливка
    while (pts.length < N) {
      const x = rand(-1.2, 1.2), y = rand(-1.1, 1.3);
      if (inside(x, -y + 0.15)) pts.push([x * 0.86, y * 0.86 - 0.06]);
    }
    return pts;
  }
  const HT = heartTargets();
  const COLS = ["255,122,162", "255,198,165", "255,244,236", "255,217,142", "255,158,187"];

  function layout() {
    dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const s = Math.min(W * 0.42, H * 0.3), cx = W / 2, cy = H * (W < 600 ? 0.4 : 0.42);
    parts.forEach((p, i) => { p.tx = cx + HT[i][0] * s; p.ty = cy + HT[i][1] * s; });
  }
  function makeParts() {
    parts = Array.from({ length: N }, (_, i) => ({ i, x: rand(0, innerWidth), y: rand(0, innerHeight), ox: 0, oy: 0, tx: 0, ty: 0, r: rand(0.6, 1.9) * (i < 260 ? 1.25 : 1), c: COLS[i % COLS.length], tw: rand(0, 6.28), d: rand(0, 0.9) }));
    parts.forEach((p) => { p.ox = p.x; p.oy = p.y; });
  }
  const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  function beat(t) { const m = t % 1.1; return Math.exp(-Math.pow((m - 0.08) * 22, 2)) + 0.6 * Math.exp(-Math.pow((m - 0.3) * 22, 2)); }

  function frame(now) {
    if (!active) return;
    const t = now / 1000;
    ctx.clearRect(0, 0, W, H);
    let pulse = 1;
    if (phase >= 2) {
      const b = beat(t);
      pulse = 1 + 0.035 * b;
      const m = t % 1.1; if (m < lastBeat && beats++ < 14) { Sound.tone(78, 0.22, { vol: 0.22 }); setTimeout(() => Sound.tone(70, 0.2, { vol: 0.14 }), 240); }
      lastBeat = m;
    }
    const cx = W / 2, cy = H * (W < 600 ? 0.4 : 0.42);
    ctx.globalCompositeOperation = "lighter";
    for (const p of parts) {
      let x, y;
      if (phase === 0) { x = p.ox; y = p.oy; }
      else {
        const k = Math.min(1, Math.max(0, (t - formT - p.d) / 2.6)), e = ease(k);
        const tx = cx + (p.tx - cx) * pulse, ty = cy + (p.ty - cy) * pulse;
        const sw = Math.sin(k * Math.PI) * 40;
        x = p.ox + (tx - p.ox) * e + Math.cos(p.tw) * sw; y = p.oy + (ty - p.oy) * e + Math.sin(p.tw) * sw;
        if (k >= 1) { x += Math.sin(t * 1.3 + p.tw) * 0.8; y += Math.cos(t * 1.1 + p.tw) * 0.8; }
      }
      p.x = x; p.y = y;
      const a = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.5 + p.tw));
      const r = p.i === sel ? 5 : p.r;
      ctx.fillStyle = `rgba(${p.c},${(phase ? a : a * 0.6).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
      if (p.r > 1.6 || p.i === sel) { ctx.fillStyle = `rgba(${p.c},${p.i === sel ? 0.25 : 0.08})`; ctx.beginPath(); ctx.arc(x, y, r * (p.i === sel ? 5 : 3.2), 0, 7); ctx.fill(); }
    }
    ctx.globalCompositeOperation = "source-over";
    raf = requestAnimationFrame(frame);
  }

  const wait = (ms) => new Promise((res) => { const to = setTimeout(res, fast ? Math.min(ms, 250) : ms); wake = () => { clearTimeout(to); res(); }; });
  async function line(txt, hold, my) {
    if (my !== run) return;
    textBox.innerHTML = ""; const el = document.createElement("span"); el.className = "ln"; textBox.appendChild(el);
    const caret = document.createElement("span"); caret.className = "caret";
    el.style.animation = "none"; el.style.opacity = 1;
    for (const ch of txt) {
      if (my !== run) return;
      el.textContent += ch; el.appendChild(caret);
      if (!fast) { if (ch !== " " && Math.random() < 0.5) Sound.tone(rand(1700, 2100), 0.03, { vol: 0.012, type: "triangle" }); await sleep(ch === "," || ch === "." || ch === "…" ? 260 : 48); }
    }
    await wait(hold);
    caret.remove(); el.classList.add("out"); el.style.animation = ""; await wait(900);
  }

  async function sequence(my) {
    await wait(1500);
    await line("Знаешь…", 1400, my);
    await line("Я долго думал, как сказать тебе то, что чувствую.", 1900, my);
    await line("Слов всё время было мало.", 1600, my);
    await line("Поэтому я начал считать.", 1600, my);
    if (my !== run) return;
    textBox.innerHTML = `<span class="ln">Получилась <b style="color:#ffc6a5">тысяча</b>.</span>`;
    Sound.chime();
    phase = 1; formT = performance.now() / 1000;
    await wait(3400); if (my !== run) return;
    phase = 2; Sound.success();
    textBox.querySelector(".ln").classList.add("out");
    await wait(900); if (my !== run) return;
    textBox.innerHTML = "";
    if (sel < 0) { reasonBox.classList.remove("hidden"); reasonBox.classList.add("is-hint"); reasonBox.innerHTML = "<small>1000 звёзд</small>Каждая звезда — одна причина. Нажми на любую " + E("sparkle"); }
    await wait(2600); if (my !== run) return;
    endBox.classList.remove("hidden"); skipBtn.classList.add("hidden");
    confetti(70);
    const r = endBox.getBoundingClientRect(); hearts(W / 2, r.top + 30, 20);
  }

  function pickStar(e) {
    if (phase < 1) { fast = true; wake && wake(); return; }
    const x = e.clientX, y = e.clientY; let best = -1, bd = 900;
    for (const p of parts) { const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < bd) { bd = d; best = p.i; } }
    if (best < 0) { fast = true; wake && wake(); return; }
    sel = best; const R = ALL[best];
    reasonBox.classList.remove("hidden", "is-hint");
    reasonBox.innerHTML = `<small>Звезда № ${R.n}</small>${esc(R.t)}`;
    reasonBox.style.animation = "none"; void reasonBox.offsetWidth; reasonBox.style.animation = "";
    Sound.tone(rand(900, 1500), 0.6, { vol: 0.08 });
  }
  cv.addEventListener("pointerdown", pickStar);
  skipBtn.addEventListener("click", () => { fast = true; wake && wake(); });
  addEventListener("resize", () => { if (active) layout(); });

  Screens.finale = {
    enter() {
      run++; active = true; fast = false; phase = 0; sel = -1; lastBeat = 0; beats = 0;
      Sky.pause(); textBox.innerHTML = ""; reasonBox.classList.add("hidden"); reasonBox.classList.remove("is-hint"); endBox.classList.add("hidden"); skipBtn.classList.remove("hidden");
      makeParts(); layout(); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
      sequence(run);
    },
    leave() { active = false; run++; cancelAnimationFrame(raf); wake && wake(); Sky.resume(); },
  };
})();
