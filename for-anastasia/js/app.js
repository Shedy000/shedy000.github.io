/* Заставка, главная, письмо и запуск. */
(function () {
  "use strict";
  const { E, ico, $, $$, rand, pick, sleep, esc, NAME, P, ALL, Store, Sound, mountCat, catMood, hearts, heartAtEl, toast, Screens, show, go, randomReason } = AF;

  $$("[data-name]").forEach((e) => (e.textContent = NAME));
  $$("[data-name-full]").forEach((e) => (e.textContent = P.fullName || "Анастасия"));

  /* звук включается после первого касания (так требуют браузеры) */
  const unlock = () => { Sound.init(); if (AF.current() !== "intro") Sound.startMusic(); };
  addEventListener("pointerdown", unlock, { once: false, passive: true });

  const musicBtn = $("#btn-music");
  musicBtn.classList.toggle("off", !Sound.musicOn);
  musicBtn.addEventListener("click", () => { Sound.init(); musicBtn.classList.toggle("off", !Sound.toggleMusic()); });
  $("#btn-home").addEventListener("click", () => { Sound.pop(); go("home"); });

  /* ---------- заставка ---------- */
  Screens.intro = {
    async enter() {
      const fill = $("#load-fill"), pct = $("#load-pct"), label = $("#load-label"), note = $("#load-note"), lcat = $("#load-cat");
      const csvg = mountCat(lcat); lcat.style.left = "130%"; lcat.style.opacity = 0;
      const labels = [[0, "Загружаю любовь…"], [25, "Считаю причины…"], [55, "Бужу кота…"], [80, "Расставляю звёзды…"]];
      for (let p = 0; p <= 99; p++) {
        fill.style.width = p + "%"; pct.textContent = p + "%";
        const l = labels.filter((x) => x[0] <= p).pop(); if (label.textContent !== l[1]) label.textContent = l[1];
        await sleep(p < 60 ? 18 : p < 90 ? 30 : 60);
      }
      await sleep(700); note.innerHTML = "Застряло на 99%… " + E("cat");
      await sleep(1300);
      lcat.style.opacity = 1; lcat.style.left = "calc(99% - 4px)"; note.textContent = "Ой, кто это?";
      await sleep(1700); catMood(csvg, "happy", 1500);
      lcat.style.transition = "left .3s ease"; lcat.style.left = "calc(100% - 20px)";
      fill.style.width = "100%"; pct.textContent = "100%"; note.innerHTML = "Кот помог " + E("paw"); label.textContent = "Готово!";
      await sleep(1300);
      const ld = $("#intro-load"); ld.style.transition = "opacity .6s, transform .6s"; ld.style.opacity = 0; ld.style.transform = "scale(.95)";
      await sleep(600); ld.classList.add("hidden");
      $("#intro-hello").classList.remove("hidden");
      mountCat($("#intro-cat"));
    },
  };
  $("#btn-open").addEventListener("click", (e) => {
    Sound.init(); Store.set("intro", true); Sound.chime(); heartAtEl(e.currentTarget, 16);
    setTimeout(() => { Sound.startMusic(); go("home"); }, 450);
  });

  /* ---------- главная ---------- */
  let homeCat, whisperT = 0, taps = 0;
  const tapJokes = [[7, "Хватит тыкать, я не кнопка. Ладно, тыкай."], [15, "Ты тыкнула меня 15 раз. Я считаю это предложением дружбы."], [30, "30 тыков. Я официально твой кот."], [50, "50! Тебе правда нравится. Мне тоже " + E("catHeart")]];
  function greet() {
    const h = new Date().getHours();
    return h < 5 ? "Доброй ночи" : h < 12 ? "Доброе утро" : h < 18 ? "Добрый день" : "Добрый вечер";
  }
  function dayIndex() { const d = new Date(); return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5)) % 1000; }
  Screens.home = {
    enter() {
      $("#greet").innerHTML = greet() + " " + E("moon");
      if (!homeCat) {
        homeCat = mountCat($("#home-cat"));
        $("#home-cat").addEventListener("click", (e) => {
          taps++; Sound.init(); catMood(homeCat, "happy", 900);
          const el = $("#home-cat"); el.classList.remove("bounce"); void el.offsetWidth; el.classList.add("bounce");
          hearts(e.clientX, e.clientY, 5);
          const j = tapJokes.find((x) => x[0] === taps);
          const b = $("#home-bubble");
          if (j) { b.innerHTML = j[1]; Sound.meow(1.1); }
          else { const r = randomReason(); b.innerHTML = `<b>№ ${r.n}.</b> ${esc(r.t)}`; if (taps % 3 === 1) Sound.meow(rand(0.95, 1.25)); else { Sound.purrSet(0.7); setTimeout(() => Sound.purrSet(0), 700); } }
          b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop");
        });
      }
      const done = Store.get("done", false), lvl = Store.get("lvl", 0);
      $("#tile-game-s").innerHTML = done ? "Пройдено " + E("trophy") + " Можно ещё раз" : lvl > 0 ? `Уровень ${lvl + 1} из 6 — продолжим?` : "6 уровней. Кот будет мешать.";
      $("#tile-game-bar").style.width = (done ? 100 : (lvl / 6) * 100) + "%";
      const rc = window.Reasons ? Reasons.readCount() : 0;
      $("#tile-reasons-s").textContent = rc ? `прочитано ${Math.min(rc, ALL.length)} из ${ALL.length}` : "почему я тебя люблю";
      $("#tile-reasons-bar").style.width = (Math.min(rc, ALL.length) / ALL.length) * 100 + "%";
      const tl = $("#tile-letter");
      tl.classList.toggle("locked", !done); tl.classList.toggle("unlocked", done);
      $("#tile-letter-ico").innerHTML = ico(done ? "letter" : "lock");
      $("#tile-letter-s").textContent = done ? "от него — только тебе" : "откроется после Котоквеста";
      const di = dayIndex(), R = ALL[di];
      $("#daily-num").textContent = "№ " + R.n; $("#daily-text").textContent = R.t;
      if (P.together) {
        const d = Math.floor((Date.now() - new Date(P.together + "T00:00:00").getTime()) / 864e5);
        if (d >= 0) { const t = $("#together"); t.classList.remove("hidden"); t.innerHTML = `Мы вместе уже <b>${d}</b> ${plural(d, "день", "дня", "дней")}`; }
      }
      const wh = $("#whisper");
      const cycle = () => { wh.style.opacity = 0; setTimeout(() => { wh.textContent = "«" + randomReason().t + "»"; wh.style.opacity = 1; }, 800); };
      clearInterval(whisperT); cycle(); whisperT = setInterval(cycle, 6500);
    },
    leave() { clearInterval(whisperT); },
  };
  function plural(n, a, b, c) { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c; }

  /* письмо закрыто до конца игры */
  $("#tile-letter").addEventListener("click", (e) => {
    if (Store.get("done", false)) return;
    e.stopPropagation(); Sound.bad();
    const tl = $("#tile-letter"); tl.style.animation = "shk .4s"; setTimeout(() => (tl.style.animation = ""), 450);
    toast(E("lock") + " Барсик охраняет письмо. Сначала пройди Котоквест " + E("cat"));
  }, true);

  /* ---------- письмо ---------- */
  Screens.letter = {
    enter() {
      if (!Store.get("done", false)) { toast(E("lock") + " Сначала пройди Котоквест " + E("cat")); setTimeout(() => go("home"), 50); return; }
      const env = $("#envelope"), letter = $("#letter");
      env.classList.remove("open"); env.style.display = ""; letter.classList.add("hidden"); $("#env-hint").classList.remove("hidden");
      env.onclick = async () => {
        if (env.classList.contains("open")) return;
        env.classList.add("open"); Sound.chime(); $("#env-hint").classList.add("hidden");
        await sleep(1500);
        heartAtEl(env, 14);
        env.style.display = "none";
        const paras = (P.letter || []).map((t, i) => `<p style="animation-delay:${0.3 + i * 0.45}s">${esc(t)}</p>`).join("");
        const pr = (P.personalReasons || []).filter((s) => s && s.trim());
        const extra = pr.length ? `<h3>Ещё несколько причин — только наших</h3><ul>${pr.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : "";
        letter.innerHTML = paras + extra + `<p class="sign" style="animation-delay:${0.4 + (P.letter || []).length * 0.45}s">${esc(P.from || "Твой")} ${E("heartFill")}</p>`;
        letter.classList.remove("hidden");
        letter.scrollIntoView({ behavior: "smooth", block: "start" });
      };
    },
  };

  /* ---------- запуск ---------- */
  const want = location.hash.slice(1);
  if (!Store.get("intro", false)) { history.replaceState(null, "", location.pathname + location.search); show("intro"); }
  else if (want === "finale" && !Store.get("done", false)) go("home");
  else show(want && Screens[want] ? want : "home");
})();
