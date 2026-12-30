/* Котоквест: 6 уровней, финальный вопрос, потом — признание. */
(function () {
  "use strict";
  const { E, ico, $, rand, pick, sleep, clamp, esc, NAME, P, Store, Sound, mountCat, catMood, pawHandSVG, catSVG, hearts, heartAtEl, confetti, toast, fakeWindow, randomReason, Screens, go } = AF;
  const stage = $("#stage");
  let cleanups = [];
  let runId = 0; // защита от «висящих» уровней после ухода со страницы
  const onClean = (fn) => cleanups.push(fn);
  const clean = () => { cleanups.forEach((f) => { try { f(); } catch (e) {} }); cleanups = []; };

  const FURS = [
    { fur: "#f5a25d", dark: "#dc7c3c", light: "#ffe6cc", bg: "#ffe9d6" },
    { fur: "#a3abbd", dark: "#757e95", light: "#eef0f5", bg: "#e4e9f6" },
    { fur: "#3d3442", dark: "#251f2a", light: "#6e6275", bg: "#ddd5e6" },
    { fur: "#f7f1ea", dark: "#ddd0c2", light: "#ffffff", bg: "#ffe3ea" },
    { fur: "#e8c9a0", dark: "#8a6a50", light: "#fff3e2", bg: "#f6ecd9" },
    { fur: "#c08457", dark: "#7f5236", light: "#f2dcc6", bg: "#f8e2d5" },
    { fur: "#f0b36e", dark: "#3d3442", light: "#ffffff", bg: "#e1f3ea" },
    { fur: "#d9d2c5", dark: "#6d5a4b", light: "#f8f3ea", bg: "#e6e1f7" },
    { fur: "#ffcf8a", dark: "#e79a4a", light: "#fff2dc", bg: "#fbe0f0" },
  ];

  /* разговорный кот уровня */
  function sayBlock(text) {
    return `<div class="say"><div class="mini-cat"></div><div class="bubble">${text}</div></div>`;
  }
  function wireSay(root) {
    const svg = mountCat(root.querySelector(".mini-cat"));
    const b = root.querySelector(".say .bubble");
    return {
      svg,
      say(text, mood = "talk", meow) {
        b.innerHTML = text; b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop");
        catMood(svg, mood, 1400); if (meow) Sound.meow(rand(0.9, 1.2));
      },
    };
  }
  function dots(cur) {
    $("#lvl-dots").innerHTML = LEVELS.map((_, i) => `<i class="${i < cur ? "done" : i === cur ? "cur" : ""}"></i>`).join("");
  }

  /* ---------- УРОВЕНЬ 1: капча ---------- */
  function lvlCaptcha(root, id) {
    return new Promise((resolve) => {
      root.innerHTML = `<div class="lvl">
        <div class="lvl-num">Уровень 1 из 6</div><h2 class="lvl-title">Докажи, что ты — это ты</h2>
        ${sayBlock("Сайт секретный. Пускаю только Настю. Проверим.")}
        <div class="captcha" id="cap"><div class="captcha-row"><button class="cbox" id="cbox" aria-label="Я не робот"></button><span class="captcha-label">Я не робот</span>
        <span class="captcha-brand"><b>${E("paw")}</b>reCATcha<br>Мур · Мяу</span></div><div class="paw-hand" id="paw">${pawHandSVG()}</div></div></div>`;
      const cat = wireSay(root);
      const box = $("#cbox", root), paw = $("#paw", root);
      let clicks = 0, busy = false;
      const lines = ["Подозрительно быстро. Ещё раз " + E("cat"), "Мяу. Не верю. Ещё разок.", ""];
      box.addEventListener("click", async () => {
        if (busy) return; busy = true; clicks++;
        Sound.tick(); box.className = "cbox spin"; await sleep(800); if (id !== runId) return;
        box.className = "cbox ok"; Sound.chime();
        if (clicks < 3) {
          await sleep(450); paw.classList.add("in"); await sleep(380);
          box.className = "cbox"; Sound.meow(1.1); cat.say(lines[clicks - 1], "happy");
          await sleep(500); paw.classList.remove("in"); busy = false;
        } else {
          cat.say("Ладно, ладно. Но есть ещё одна проверка.", "talk");
          await sleep(1300); if (id !== runId) return;
          grid();
        }
      });
      function grid() {
        const cap = $("#cap", root);
        const wrap = document.createElement("div"); wrap.className = "cgrid-wrap"; wrap.style.animation = "screenIn .5s var(--ease) both";
        wrap.innerHTML = `<div class="cgrid-head">Выберите все изображения, где есть<b>котики</b>Если котиков нет, нажмите «Пропустить»</div>
          <div class="cgrid">${FURS.map((f, i) => `<button class="ctile" data-i="${i}" style="background:${f.bg}">${catSVG(f)}</button>`).join("")}</div>
          <div class="cgrid-foot"><small>${E("paw")} reCATcha</small><span><button class="skipb" id="cap-skip">Пропустить</button> <button class="btn" id="cap-ok">Подтвердить</button></span></div>`;
        cap.replaceWith(wrap);
        cat.say("Тут нужно внимательно. Не пропусти ни одного.", "talk");
        let nag = 0;
        wrap.addEventListener("click", (e) => {
          const t = e.target.closest(".ctile");
          if (t) { t.classList.toggle("sel"); Sound.tick(); return; }
          if (e.target.id === "cap-skip") { Sound.bad(); cat.say("Пропустить?! Тут ДЕВЯТЬ котиков. Я считал " + E("cat"), "shock", true); return; }
          if (e.target.id === "cap-ok") {
            const n = wrap.querySelectorAll(".ctile.sel").length;
            if (n < 9) {
              Sound.bad(); wrap.classList.remove("shake"); void wrap.offsetWidth; wrap.style.animation = "shk .4s";
              setTimeout(() => (wrap.style.animation = ""), 450);
              cat.say(pick(["Ты пропустила котика. Он обиделся " + E("catHeart"), "Это тоже котик! Посмотри внимательнее.", "Осталось найти котиков: " + (9 - n) + ". Я считал.", "Как можно не заметить котика?!"]) , "shock", nag++ % 2 === 0);
            } else {
              Sound.success(); cat.say("Проверка пройдена. Роботы не любят котиков так сильно. Ты — " + esc(NAME) + " " + E("heartFill"), "happy");
              setTimeout(resolve, 1400);
            }
          }
        });
      }
    });
  }

  /* ---------- УРОВЕНЬ 2: накорми кота ---------- */
  const fishSVG = `<svg viewBox="0 0 40 40"><path d="M5 20 Q15 7 27 15 L36 9 L33 20 L36 31 L27 25 Q15 33 5 20Z" fill="#7cc6ff"/><path d="M18 13 q3 7 0 14" stroke="#5aa6e0" stroke-width="2" fill="none"/><circle cx="11.5" cy="18" r="2.2" fill="#123"/></svg>`;
  const heartSVG = `<svg viewBox="0 0 40 40"><path d="M20 35 C6 25 3 17 7 11 C11 5 18 7 20 13 C22 7 29 5 33 11 C37 17 34 25 20 35Z" fill="#ff7aa2"/><ellipse cx="13" cy="14" rx="3" ry="2" fill="#fff" opacity=".6"/></svg>`;
  const cucSVG = `<svg viewBox="0 0 40 40"><g transform="rotate(-30 20 20)"><rect x="3" y="13" width="34" height="14" rx="7" fill="#4f9e3d"/><rect x="3" y="13" width="34" height="5" rx="2.5" fill="#6cc054" opacity=".7"/><circle cx="12" cy="22" r="1.2" fill="#2f6b23"/><circle cx="20" cy="18" r="1.2" fill="#2f6b23"/><circle cx="27" cy="23" r="1.2" fill="#2f6b23"/></g></svg>`;
  function lvlCatch(root, id) {
    return new Promise((resolve) => {
      const GOAL = 12;
      root.innerHTML = `<div class="lvl">
        <div class="lvl-num">Уровень 2 из 6</div><h2 class="lvl-title">Накорми Барсика</h2>
        ${sayBlock("Лови рыбку и сердечки. <b>Огурцы — НЕ НАДО.</b> Я их боюсь.")}
        <div class="score">поймано <b id="sc">0</b> из ${GOAL}</div>
        <div class="arena" id="arena"><div class="arena-tip" id="tip">Води пальцем по полю — кот побежит ${E("tap")}</div><div class="catcher" id="catcher"></div></div></div>`;
      const cat = wireSay(root);
      const arena = $("#arena", root), catcher = $("#catcher", root), sc = $("#sc", root), tip = $("#tip", root);
      const csvg = mountCat(catcher);
      let W = arena.clientWidth, H = arena.clientHeight, cx = W / 2, tx = W / 2, score = 0, drops = [], spawnT = 0, last = performance.now(), alive = true, said6 = false;
      const ro = () => { W = arena.clientWidth; H = arena.clientHeight; };
      addEventListener("resize", ro); onClean(() => removeEventListener("resize", ro));
      const setX = (e) => { const r = arena.getBoundingClientRect(); tx = clamp(e.clientX - r.left, 40, W - 40); tip.style.opacity = 0; };
      arena.addEventListener("pointerdown", (e) => { setX(e); arena.setPointerCapture && arena.setPointerCapture(e.pointerId); });
      arena.addEventListener("pointermove", setX);
      const key = (e) => { if (e.key === "ArrowLeft") tx = clamp(tx - 50, 40, W - 40); if (e.key === "ArrowRight") tx = clamp(tx + 50, 40, W - 40); };
      addEventListener("keydown", key); onClean(() => removeEventListener("keydown", key));
      function spawn() {
        const r = Math.random(); const kind = r < 0.22 + Math.min(score, 8) * 0.01 ? "cuc" : r < 0.62 ? "fish" : "heart";
        const el = document.createElement("div"); el.className = "drop"; el.innerHTML = kind === "cuc" ? cucSVG : kind === "fish" ? fishSVG : heartSVG;
        arena.appendChild(el);
        drops.push({ el, kind, x: rand(24, W - 24), y: -40, v: rand(150, 200) + score * 9, rot: rand(-1, 1) });
      }
      function pts(x, y, txt, col) { const e = document.createElement("div"); e.className = "float-pts"; e.innerHTML = txt; e.style.left = x + "px"; e.style.top = y + "px"; e.style.color = col; arena.appendChild(e); setTimeout(() => e.remove(), 900); }
      function loop(now) {
        if (!alive || id !== runId) return;
        const dt = Math.min((now - last) / 1000, 0.05); last = now;
        cx += (tx - cx) * Math.min(1, dt * 12);
        catcher.style.transform = `translateX(${cx - 48}px) scaleX(${tx < cx - 2 ? -1 : 1})`;
        spawnT -= dt; if (spawnT <= 0) { spawn(); spawnT = Math.max(0.5, 1.0 - score * 0.035); }
        for (let i = drops.length - 1; i >= 0; i--) {
          const d = drops[i]; d.y += d.v * dt; d.el.style.transform = `translate(${d.x - 21}px,${d.y}px) rotate(${d.y * d.rot}deg)`;
          if (d.y > H - 92 && d.y < H - 40 && Math.abs(d.x - cx) < 50) {
            d.el.remove(); drops.splice(i, 1);
            if (d.kind === "cuc") {
              score = Math.max(0, score - 2); Sound.bad(); catMood(csvg, "shock", 900);
              catcher.firstChild.classList.remove("jump-scare"); void catcher.offsetWidth; catcher.firstChild.classList.add("jump-scare");
              cat.say(pick(["ОГУРЕЦ!!! " + E("cat"), "Я же просил без огурцов!!", "Аааа! Зелёный монстр!", "Минус два. За моральный ущерб."]), "shock");
              pts(cx - 10, H - 120, "−2", "#9be27f");
            } else {
              score++; Sound.tone(700 + score * 40, 0.15, { vol: 0.12 }); catMood(csvg, "happy", 500);
              pts(cx - 10, H - 120, d.kind === "fish" ? "+1 " + E("fish") : "+1 " + E("heartFill"), "#ffd98e");
            }
            sc.textContent = score;
            if (score === 6 && !said6) { said6 = true; cat.say("Я на диете… Шучу. Давай ещё!", "happy"); }
            if (score >= GOAL) { alive = false; win(); return; }
          } else if (d.y > H + 10) { d.el.remove(); drops.splice(i, 1); }
        }
        requestAnimationFrame(loop);
      }
      requestAnimationFrame(loop);
      onClean(() => (alive = false));
      function win() {
        drops.forEach((d) => d.el.remove()); catMood(csvg, "happy");
        const r = catcher.getBoundingClientRect(); hearts(r.left + 48, r.top + 30, 14);
        Sound.success(); cat.say("Сыт и счастлив. Ты прирождённая кошачья мама " + E("catHeart"), "happy");
        setTimeout(resolve, 1500);
      }
    });
  }

  /* ---------- УРОВЕНЬ 3: погладь кота ---------- */
  function lvlPet(root, id) {
    return new Promise((resolve) => {
      root.innerHTML = `<div class="lvl">
        <div class="lvl-num">Уровень 3 из 6</div><h2 class="lvl-title">Погладь Барсика</h2>
        ${sayBlock("Гладь меня пальцем или мышкой. Хочу мурчать на 100%.")}
        <div class="meter"><i id="pm"></i></div><div class="score" style="margin-top:6px">уровень мурчания: <b id="pv">0%</b></div>
        <div class="pet-zone" id="pz"><div class="cat-wrap"></div></div>
        <button class="btn btn-ghost belly-btn hidden" id="belly">Погладить пузико ${E("catHeart")}</button></div>`;
      const cat = wireSay(root);
      const pz = $("#pz", root), pm = $("#pm", root), pv = $("#pv", root), belly = $("#belly", root);
      const svg = mountCat(pz.querySelector(".cat-wrap"));
      let prog = 0, speed = 0, lx = null, ly = null, acc = 0, paused = false, rolled = false, done = false;
      const lines = [[0.15, "Мрр… продолжай."], [0.3, "За ушком! Да, вот тут. Идеально."], [0.75, "Мррррр… я таю."], [0.9, "Ещё чуть-чуть… мрррр…"]];
      let li = 0;
      const iv = setInterval(() => { speed *= 0.82; Sound.purrSet(done ? 0 : Math.min(1, speed / 25)); if (speed < 2 && !paused && !done) catMood(svg, null); }, 100);
      onClean(() => { clearInterval(iv); Sound.purrSet(0); });
      function move(e) {
        if (paused || done || id !== runId) return;
        const r = pz.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        if (lx != null) {
          const d = Math.hypot(x - lx, y - ly);
          if (d < 80) {
            speed += d * 0.35; prog = Math.min(1, prog + d / 2600); acc += d;
            if (acc > 90) { acc = 0; hearts(e.clientX, e.clientY, 2, ["heartFill", "heart", "sparkle"]); }
            svg.classList.add("happy");
            pm.style.width = prog * 100 + "%"; pv.textContent = Math.round(prog * 100) + "%";
            if (li < lines.length && prog >= lines[li][0]) { cat.say(lines[li][1], "happy"); li++; }
            if (!rolled && prog >= 0.5) roll();
            if (prog >= 1) finish();
          }
        }
        lx = x; ly = y;
      }
      pz.addEventListener("pointermove", move);
      pz.addEventListener("pointerdown", (e) => { lx = null; pz.setPointerCapture && pz.setPointerCapture(e.pointerId); });
      pz.addEventListener("pointerleave", () => (lx = null));
      function roll() {
        rolled = true; paused = true; pz.classList.add("rolled"); Sound.meow(1.15);
        cat.say("Ой… я перевернулся. Пузико открыто. Можно погладить " + E("catHeart"), "talk");
        belly.classList.remove("hidden");
      }
      belly.addEventListener("click", async () => {
        belly.classList.add("hidden"); pz.classList.remove("rolled"); pz.classList.add("kus");
        catMood(svg, "shock", 1300); Sound.meow(1.35);
        cat.say("ЛОВУШКА! Кусь " + E("cat") + " Пузико — частная территория.", "shock");
        prog = Math.max(0, prog - 0.12); pm.style.width = prog * 100 + "%"; pv.textContent = Math.round(prog * 100) + "%";
        await sleep(600); pz.classList.remove("kus");
        await sleep(1300); if (id !== runId) return;
        cat.say("Ладно, прощаю. Гладь дальше, только по спинке.", "happy"); paused = false;
      });
      function finish() {
        done = true; Sound.purrSet(0); catMood(svg, "happy"); heartAtEl(pz, 18); Sound.success();
        cat.say("Мурчание 100%. Ты лучше всех гладишь котиков. Только никому не говори.", "happy");
        setTimeout(resolve, 1800);
      }
    });
  }

  /* ---------- УРОВЕНЬ 4: котопамять ---------- */
  function lvlMemory(root, id) {
    return new Promise((resolve) => {
      const syms = ["paw", "heartFill", "fish", "yarn", "moon", "crown"];
      const symC = { paw: "#f08a4b", heartFill: "#ff5d8f", fish: "#3f9be0", yarn: "#a46ad8", moon: "#d99a1e", crown: "#d4a017" };
      const deck = syms.concat(syms).map((s, i) => ({ s, k: i })).sort(() => Math.random() - 0.5);
      root.innerHTML = `<div class="lvl">
        <div class="lvl-num">Уровень 4 из 6</div><h2 class="lvl-title">Котопамять</h2>
        ${sayBlock("Я перемешал карточки лапой. Найди все пары. Удачи " + E("cat"))}
        <div class="score">пар найдено <b id="mp">0</b> из 6</div>
        <div class="mem" id="mem">${deck.map((c, i) => `<button class="mcard" data-i="${i}" aria-label="Карточка"><span class="mf">${ico("paw")}</span><span class="mb" style="color:${symC[c.s]}">${ico(c.s)}</span></button>`).join("")}</div></div>`;
      const cat = wireSay(root);
      const mem = $("#mem", root), mp = $("#mp", root);
      let open = [], lock = false, pairs = 0, miss = 0;
      const missLines = ["Я тоже не помню, куда положил свою миску.", "Почти! Ну, не совсем почти.", "Это я их перепутал, честно.", "Мяу. Ещё попытка.", "Ты отлично справляешься. Котики верят в тебя."];
      mem.addEventListener("click", async (e) => {
        const c = e.target.closest(".mcard"); if (!c || lock || c.classList.contains("flip")) return;
        c.classList.add("flip"); Sound.tick(); open.push(c);
        if (open.length < 2) return;
        lock = true;
        const [a, b] = open; open = [];
        if (deck[a.dataset.i].s === deck[b.dataset.i].s) {
          await sleep(350); a.classList.add("gone"); b.classList.add("gone"); Sound.chime(); pairs++; mp.textContent = pairs;
          heartAtEl(b, 5);
          if (pairs === 3) cat.say("Половина! Ты умная и красивая. Опасное сочетание.", "happy");
          lock = false;
          if (pairs === 6) { await sleep(500); Sound.success(); cat.say("Все пары найдены! Как мы с тобой — идеальная пара " + E("heartFill"), "happy"); setTimeout(resolve, 1600); }
        } else {
          await sleep(750); if (id !== runId) return;
          a.classList.add("shake"); b.classList.add("shake"); Sound.bad();
          await sleep(300); a.classList.remove("flip", "shake"); b.classList.remove("flip", "shake");
          if (miss++ % 2 === 0) cat.say(missLines[Math.floor(miss / 2) % missLines.length], "talk");
          lock = false;
        }
      });
    });
  }

  /* ---------- УРОВЕНЬ 5: тест ---------- */
  function lvlQuiz(root, id) {
    const Q = [
      { q: "Кто самая красивая девушка на свете?", a: [["Анастасия"], ["Настя"], ["Родюк Анастасия"], ["Та, кто сейчас это читает"]], v: "Правильно! Тут все ответы правильные — я проверял три раза." },
      { q: "Кто главный в ваших отношениях?", a: [["Я", "right", "Верно. Он просто делает вид, что спорит " + E("catHeart")], ["Он", "meh", "Хаха. Хорошая шутка. Засчитано из жалости " + E("cat")], ["Кот", "right", "Честно. Кот одобряет этот ответ " + E("cat")]] },
      { slider: true, q: "Насколько сильно он тебя любит?" },
      { q: "Что делать, если он тебя бесит?", a: [["Обнять"], ["Поцеловать"], ["Накормить"], ["Всё сразу"]], v: "Инструкция принята и сохранена у него в голове навсегда." },
      { dogs: true, q: "Кто лучше: коты или собаки?", a: [["Коты", "right", "Барсик мурчит в знак согласия. Мррр."], ["Собаки"]] },
    ];
    return new Promise((resolve) => {
      let qi = 0;
      root.innerHTML = `<div class="lvl">
        <div class="lvl-num">Уровень 5 из 6</div><h2 class="lvl-title">Очень серьёзный тест</h2>
        ${sayBlock("Пять вопросов. Отвечай честно. Я всё вижу.")}
        <div class="score">вопрос <b id="qn">1</b> из ${Q.length}</div>
        <div id="qbox" style="width:100%;display:flex;flex-direction:column;align-items:center"></div></div>`;
      const cat = wireSay(root);
      const box = $("#qbox", root);
      function next() {
        if (id !== runId) return;
        if (qi >= Q.length) { Sound.success(); cat.say("Тест пройден на 1000 из 1000. Подозрительно идеально.", "happy"); setTimeout(resolve, 1400); return; }
        $("#qn", root).textContent = qi + 1;
        const q = Q[qi++];
        box.style.animation = "none"; void box.offsetWidth; box.style.animation = "screenIn .5s var(--ease) both";
        if (q.slider) return slider(q);
        box.innerHTML = `<h3 class="quiz-q">${q.q}</h3><div class="answers">${q.a.map((a, i) => `<button class="ans" data-i="${i}">${a[0]}</button>`).join("")}</div><div class="verdict" id="vd"></div><div id="nx"></div>`;
        const vd = $("#vd", box);
        box.querySelector(".answers").addEventListener("click", function h(e) {
          const b = e.target.closest(".ans"); if (!b) return;
          const a = q.a[+b.dataset.i];
          if (q.dogs && a[0] === "Собаки") {
            Sound.bad(); b.textContent = "Коты"; b.classList.add("meh");
            cat.say("Опечатка. Я исправил " + E("cat"), "shock", true); return;
          }
          this.removeEventListener("click", h);
          box.querySelectorAll(".ans").forEach((x) => (x.disabled = true));
          b.classList.add(a[1] || "right"); Sound.chime(); heartAtEl(b, 6);
          vd.innerHTML = a[2] || q.v || "Правильно!";
          showNext();
        });
      }
      function showNext() {
        const nx = $("#nx", box);
        nx.innerHTML = `<button class="btn btn-primary">${qi >= Q.length ? "Готово" : "Дальше " + E("right")}</button>`;
        nx.firstChild.addEventListener("click", () => { Sound.pop(); next(); });
      }
      function slider(q) {
        box.innerHTML = `<h3 class="quiz-q">${q.q}</h3><div class="slider-val" id="sv">50%</div>
          <input class="love-slider" id="sl" type="range" min="0" max="100" value="50"><div class="verdict" id="vd">Двигай ползунок.</div><div id="nx"></div>`;
        const sl = $("#sl", box), sv = $("#sv", box), vd = $("#vd", box);
        let snapping = false, done = false;
        const label = (v) => (sv.textContent = v + "%");
        sl.addEventListener("input", () => { if (done) { sl.value = 100; return; } label(sl.value); vd.innerHTML = sl.value < 60 ? "Хм… что-то маловато " + E("cat") : sl.value < 100 ? "Теплее…" : "Вот!"; });
        const release = () => {
          if (snapping || done) return;
          if (+sl.value < 100) {
            snapping = true; Sound.error(); vd.textContent = "Ошибка: ползунок не умеет показывать меньше 100%.";
            const from = +sl.value, t0 = performance.now();
            (function anim(t) { const k = Math.min(1, (t - t0) / 700), v = Math.round(from + (100 - from) * (1 - Math.pow(1 - k, 3))); sl.value = v; label(v); if (k < 1) requestAnimationFrame(anim); else { snapping = false; finish(); } })(t0);
          } else finish();
        };
        sl.addEventListener("change", release); sl.addEventListener("pointerup", release); sl.addEventListener("touchend", release);
        function finish() {
          if (done) return; done = true;
          sv.textContent = "100%"; Sound.chime();
          setTimeout(() => { sv.textContent = "∞"; sv.style.animation = "medal .8s var(--spring)"; vd.textContent = "100% — это мало. Шкала сломалась от его любви."; heartAtEl(sv, 10); showNext(); }, 700);
        }
      }
      next();
    });
  }

  /* ---------- УРОВЕНЬ 6: главный вопрос ---------- */
  function lvlQuestion(root, id) {
    return new Promise((resolve) => {
      root.innerHTML = `<div class="lvl">
        <div class="lvl-num">Уровень 6 из 6 · финальный</div>
        <div class="lvl-cat" id="qcat"></div>
        <h2 class="big-q">${esc(P.fullName || "Анастасия")}, ты будешь со мной — сегодня, завтра и всегда?</h2>
        <div class="yn" id="yn"><button class="btn btn-primary btn-big" id="yes">Да ${E("heartFill")}</button><button class="btn btn-no" id="no">Нет</button></div>
        <p class="verdict" id="qv"></p></div>`;
      const yn = $("#yn", root), yes = $("#yes", root), no = $("#no", root), qv = $("#qv", root);
      const qsvg = mountCat($("#qcat", root));
      const noTexts = ["Нет", "Точно?", "Подумай ещё", "Ты уверена?", "Не-а " + E("cat"), "Кнопка устала", "Ну пожалуйста " + E("catHeart"), "Ладно, тут тоже «Да»"];
      const quips = ["", "Кнопка «нет» стесняется.", "Она убегает. Это знак.", "Кот держит её лапой.", "Ты правда хочешь нажать «нет»? " + E("cat"), "Даже кнопка против.", "«Да» становится всё больше…", "Всё. Выбора нет " + E("catHeart")];
      let n = 0, finished = false;
      function place() {
        const W = yn.clientWidth, H = yn.clientHeight;
        yes.style.left = W / 2 - yes.offsetWidth - 10 + "px"; yes.style.top = H / 2 - yes.offsetHeight / 2 + "px";
        no.style.left = W / 2 + 10 + "px"; no.style.top = H / 2 - no.offsetHeight / 2 + "px";
      }
      place();
      function escape(e) {
        if (finished) return;
        if (n >= noTexts.length - 1) return; // превратилась в «Да»
        if (e) { e.preventDefault(); e.stopPropagation(); }
        n++; Sound.tone(500 + n * 60, 0.12, { vol: 0.08, type: "triangle" });
        no.innerHTML = noTexts[n]; qv.innerHTML = quips[n];
        const W = yn.clientWidth, H = yn.clientHeight, bw = no.offsetWidth, bh = no.offsetHeight;
        yes.style.transform = `scale(${1 + n * 0.1})`;
        yes.style.left = W / 2 - yes.offsetWidth / 2 + "px"; yes.style.top = H / 2 - yes.offsetHeight / 2 + "px";
        const sc = 1 + n * 0.1, yw = yes.offsetWidth * sc, yh = yes.offsetHeight * sc;
        const yr = { l: W / 2 - yw / 2, t: H / 2 - yh / 2, r: W / 2 + yw / 2, b: H / 2 + yh / 2 };
        let x, y, tries = 0;
        do { x = rand(0, W - bw); y = rand(0, H - bh); tries++; } while (tries < 60 && x < yr.r + 12 && x + bw > yr.l - 12 && y < yr.b + 12 && y + bh > yr.t - 12);
        if (tries >= 60) { x = rand(0, W - bw); y = Math.random() < 0.5 ? 0 : H - bh; }
        no.style.left = x + "px"; no.style.top = y + "px";
        catMood(qsvg, n % 2 ? "happy" : "talk", 800);
        if (n === noTexts.length - 1) { no.className = "btn btn-primary"; no.innerHTML = "Да " + E("heartFill"); }
      }
      no.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") escape(e); });
      no.addEventListener("pointerdown", escape);
      no.addEventListener("touchstart", escape, { passive: false });
      no.addEventListener("click", async (e) => {
        if (n >= noTexts.length - 1) return yesClick(e);
        e.preventDefault();
        await fakeWindow({ title: "Ошибка", icon: "cat", color: "#f08a4b", head: "Ошибка 404", text: "Вариант «нет» не найден. Попробуйте «да».", buttons: [{ label: "Попробовать «да»", pri: true }] });
      });
      yes.addEventListener("click", yesClick);
      function yesClick(e) {
        if (finished) return; finished = true;
        catMood(qsvg, "happy"); Sound.success(); confetti(120);
        const r = (e && e.currentTarget ? e.currentTarget : yes).getBoundingClientRect(); AF.hearts(r.left + r.width / 2, r.top + r.height / 2, 24);
        qv.innerHTML = "Я так и знал. Барсик тоже знал " + E("heartFill");
        no.style.opacity = 0;
        setTimeout(resolve, 2200);
      }
    });
  }

  /* ---------- шуточные «системные ошибки» между уровнями ---------- */
  async function interlude(i) {
    if (i === 2) {
      const c = await fakeWindow({ title: "barsik.exe", icon: "cat", color: "#f08a4b", head: "Кот сел на клавиатуру", text: "Введено: «ыввввапррролдж мяу ззззз». Дальнейшая работа невозможна.", buttons: [{ label: "Согнать кота" }, { label: "Погладить кота", pri: true }] });
      if (c === 0) await fakeWindow({ title: "barsik.exe", icon: "cat", color: "#f08a4b", head: "Кот не сгоняется", text: "Кот гладится. Это следующий уровень.", buttons: [{ label: "Ну ладно", pri: true }] });
    }
    if (i === 5) {
      await fakeWindow({ title: "Система", icon: "warning", glitch: true, head: "Критическая ошибка", text: "Обнаружено слишком много любви. Сайт может не выдержать.", buttons: [{ label: "Игнорировать" }, { label: "Исправить", pri: true }] });
      await fakeWindow({ title: "Система", icon: "heartFill", color: "#ff5d8f", head: "Исправить невозможно", text: "Любовь неисправима. Продолжаем без исправлений.", buttons: [{ label: "Продолжить", pri: true }] });
    }
  }

  const LEVELS = [
    { play: lvlCaptcha, medal: "shield", win: "Личность подтверждена" },
    { play: lvlCatch, medal: "fish", win: "Кот накормлен" },
    { play: lvlPet, medal: "catHeart", win: "Кот поглажен" },
    { play: lvlMemory, medal: "cards", win: "Память — огонь" },
    { play: lvlQuiz, medal: "cap", win: "Тест сдан на отлично" },
    { play: lvlQuestion, medal: "ring", win: "" },
  ];

  function complete(i) {
    const id = runId;
    const r = randomReason();
    stage.innerHTML = `<div class="lvl complete"><div class="medal medal-badge">${ico(LEVELS[i].medal)}</div>
      <div class="lvl-num" style="margin-top:10px">Уровень ${i + 1} пройден</div><h2 class="lvl-title">${LEVELS[i].win}!</h2>
      <div class="reward card"><small>Награда · причина № ${r.n}</small><p>${esc(r.t)}</p></div>
      <button class="btn btn-primary btn-big" id="nextlvl">Дальше ${E("right")}</button></div>`;
    confetti(50);
    $("#nextlvl").addEventListener("click", async () => {
      Sound.pop(); if (id !== runId) return;
      await interlude(i + 1); if (id !== runId) return;
      start(i + 1);
    });
  }

  async function start(i) {
    clean(); const id = ++runId;
    Store.set("lvl", i); dots(i);
    window.scrollTo({ top: 0, behavior: "smooth" });
    const box = document.createElement("div"); stage.innerHTML = ""; stage.appendChild(box);
    await LEVELS[i].play(box, id);
    if (id !== runId) return;
    clean();
    if (i === LEVELS.length - 1) { Store.set("done", true); Store.set("lvl", 0); dots(LEVELS.length); go("finale"); return; }
    Store.set("lvl", i + 1); dots(i + 1);
    complete(i);
  }

  function doneScreen() {
    dots(LEVELS.length);
    stage.innerHTML = `<div class="lvl"><div class="medal medal-badge">${ico("trophy")}</div>
      <h2 class="lvl-title" style="margin-top:10px">Котоквест пройден!</h2>
      <p class="lvl-desc">Барсик гордится тобой. Он даже разрешил погладить пузико. Нет, не разрешил.</p>
      <div class="lvl-cat" id="dcat"></div>
      <div style="display:flex;flex-direction:column;gap:10px;margin-top:18px">
        <button class="btn btn-primary" data-go="finale">Посмотреть признание ещё раз ${E("sparkle")}</button>
        <button class="btn btn-ghost" id="replay">Пройти заново</button></div></div>`;
    mountCat($("#dcat"), { cls: "happy" });
    $("#replay").addEventListener("click", () => { Sound.pop(); start(0); });
  }

  function intro() {
    const id = ++runId; clean(); dots(0);
    stage.innerHTML = `<div class="lvl"><div class="lvl-cat" id="icat" style="width:150px;height:150px"></div>
      <div class="lvl-num">Котоквест</div><h2 class="lvl-title">Привет, ${esc(NAME)}! Я Барсик.</h2>
      <p class="lvl-desc">Меня назначили охранять одно очень важное признание. Пройди 6 уровней — и я его отдам.<br><br>Я буду помогать. Иногда. Чаще — мешать.</p>
      <button class="btn btn-primary btn-big" id="go1">Поехали ${E("paw")}</button></div>`;
    const svg = mountCat($("#icat")); setTimeout(() => { if (id === runId) { catMood(svg, "talk", 1200); Sound.meow(); } }, 500);
    $("#go1").addEventListener("click", () => { Sound.pop(); start(0); });
  }

  Screens.game = {
    enter() {
      const lvl = Store.get("lvl", 0);
      if (Store.get("done", false) && lvl === 0) doneScreen();
      else if (lvl > 0) start(lvl);
      else intro();
    },
    leave() { clean(); runId++; Sound.purrSet(0); },
  };
  window.Game = { levels: LEVELS.length };
})();
