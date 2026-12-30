/* 1000 причин: случайная карточка, поиск, категории, избранное, прогресс чтения. */
(function () {
  "use strict";
  const { E, ico, $, pick, esc, ALL, CATS, Store, Sound, hearts, heartAtEl, Screens, mountCat } = AF;
  const list = $("#r-list"), chips = $("#chips"), search = $("#r-search"), sentinel = $("#r-sentinel"), empty = $("#r-empty");
  const favs = new Set(Store.get("favs", []));
  const read = new Set(Store.get("read", []));
  let filter = "all", query = "", items = [], shown = 0, counted = false, cur = null;
  const norm = (s) => s.toLowerCase().replace(/ё/g, "е");
  const saveFav = () => Store.set("favs", Array.from(favs));
  let readSaveT = 0;
  const saveRead = () => { clearTimeout(readSaveT); readSaveT = setTimeout(() => Store.set("read", Array.from(read)), 400); };

  /* ---------- случайная карточка ---------- */
  const rInner = $("#rcard-inner"), rNum = $("#rcard-num"), rCat = $("#rcard-cat"), rText = $("#rcard-text"), rFav = $("#btn-rfav");
  function setCard(R) {
    cur = R; rNum.textContent = "№ " + R.n; rCat.innerHTML = ico(CATS[R.c].icon) + " " + esc(CATS[R.c].title); rText.textContent = R.t;
    rFav.classList.toggle("on", favs.has(R.n)); rFav.innerHTML = ico(favs.has(R.n) ? "heartFill" : "heart");
    markRead(R.n);
  }
  function nextRandom() {
    const unread = ALL.filter((r) => !read.has(r.n));
    const R = pick(unread.length ? unread : ALL);
    rInner.classList.remove("spin"); void rInner.offsetWidth; rInner.classList.add("spin");
    Sound.tone(880, 0.25, { vol: 0.07 }); setTimeout(() => setCard(R), 370);
  }
  $("#btn-random").addEventListener("click", nextRandom);
  $("#rcard").addEventListener("click", nextRandom);
  rFav.addEventListener("click", () => { if (cur) toggleFav(cur.n, rFav); });

  /* ---------- избранное и прочитанное ---------- */
  function toggleFav(n, el) {
    if (favs.has(n)) favs.delete(n); else { favs.add(n); heartAtEl(el, 8); Sound.chime(); }
    saveFav();
    if (cur && cur.n === n) { rFav.classList.toggle("on", favs.has(n)); rFav.innerHTML = ico(favs.has(n) ? "heartFill" : "heart"); }
    const li = list.querySelector(`.r-item[data-n="${n}"]`);
    if (li) { li.classList.toggle("fav", favs.has(n)); const b = li.querySelector(".r-fav"); b.classList.toggle("on", favs.has(n)); b.innerHTML = ico(favs.has(n) ? "heartFill" : "heart"); }
    renderChips();
    if (filter === "fav" && !favs.has(n) && li) li.remove();
  }
  function markRead(n) {
    if (read.has(n)) return; read.add(n); saveRead(); progress();
    const li = list.querySelector(`.r-item[data-n="${n}"]`); if (li) li.classList.add("read");
  }
  function progress() {
    const k = Math.min(read.size, ALL.length);
    $("#r-read-bar").style.width = (k / ALL.length) * 100 + "%";
    $("#r-read-label").textContent = `Прочитано ${k} из ${ALL.length}`;
    if (k === ALL.length && !Store.get("allread", false)) { Store.set("allread", true); AF.toast("Ты прочитала все причины " + E("catHeart") + " Но я найду ещё."); AF.confetti(80); }
  }

  /* ---------- фильтры ---------- */
  function renderChips() {
    const base = [{ k: "all", label: `Все <small>${ALL.length}</small>` }, { k: "fav", label: `${ico("heartFill")} Избранное <small>${favs.size}</small>` }];
    const cats = CATS.map((c) => ({ k: String(c.id), label: `${ico(c.icon)} ${esc(c.title)} <small>${ALL.filter((r) => r.c === c.id).length}</small>` }));
    chips.innerHTML = base.concat(cats).map((c) => `<button class="chip ${filter === c.k ? "on" : ""}" data-k="${c.k}">${c.label}</button>`).join("");
  }
  chips.addEventListener("click", (e) => {
    const b = e.target.closest(".chip"); if (!b) return;
    filter = b.dataset.k; Sound.tick(); renderChips(); build();
    b.scrollIntoView && chips.querySelector(".chip.on").scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
    const top = $("#r-tools").offsetTop - 60; if (scrollY > top) scrollTo({ top, behavior: "smooth" });
  });
  let st = 0;
  search.addEventListener("input", () => { clearTimeout(st); st = setTimeout(() => { query = search.value.trim(); build(); }, 140); });

  function hl(t) {
    if (!query) return esc(t);
    const q = norm(query), nt = norm(t); let out = "", i = 0, j;
    while ((j = nt.indexOf(q, i)) !== -1) { out += esc(t.slice(i, j)) + "<mark>" + esc(t.slice(j, j + q.length)) + "</mark>"; i = j + q.length; }
    return out + esc(t.slice(i));
  }

  /* ---------- список ---------- */
  const io = new IntersectionObserver((ents) => {
    ents.forEach((en) => {
      const el = en.target;
      if (en.isIntersecting) {
        el.classList.add("in");
        el._rt = setTimeout(() => markRead(+el.dataset.n), 900);
      } else clearTimeout(el._rt);
    });
  }, { threshold: 0.6 });
  function build() {
    const q = norm(query);
    items = ALL.filter((r) => (filter === "all" || (filter === "fav" ? favs.has(r.n) : r.c === +filter)) && (!q || norm(r.t).includes(q)));
    list.innerHTML = ""; shown = 0;
    empty.classList.toggle("hidden", items.length > 0);
    if (!items.length && filter === "fav" && !q) empty.querySelector("p").innerHTML = "Тут пока пусто.<br>Нажимай " + E("heart") + " у причин, которые нравятся больше всего.";
    else empty.querySelector("p").innerHTML = "Кот искал везде, но такой причины нет.<br>Значит, придётся придумать новую " + E("cat");
    more();
  }
  function more() {
    const end = Math.min(items.length, shown + 60);
    const frag = document.createDocumentFragment();
    const sections = filter === "all" && !query;
    for (let i = shown; i < end; i++) {
      const r = items[i];
      if (sections && (i === 0 || items[i - 1].c !== r.c)) {
        const h = document.createElement("div"); h.className = "r-sec";
        h.innerHTML = `${ico(CATS[r.c].icon)}${esc(CATS[r.c].title)}<small>${ALL.filter((x) => x.c === r.c).length}</small>`;
        frag.appendChild(h);
      }
      const el = document.createElement("div");
      el.className = "r-item" + (read.has(r.n) ? " read" : "") + (favs.has(r.n) ? " fav" : "");
      el.dataset.n = r.n;
      el.innerHTML = `<span class="r-n">${r.n}</span><span class="r-t">${hl(r.t)}</span><button class="r-fav ${favs.has(r.n) ? "on" : ""}" aria-label="В избранное">${ico(favs.has(r.n) ? "heartFill" : "heart")}</button>`;
      frag.appendChild(el); io.observe(el);
    }
    list.appendChild(frag); shown = end;
  }
  new IntersectionObserver((e) => { if (e[0].isIntersecting && shown < items.length && AF.current() === "reasons") more(); }, { rootMargin: "800px" }).observe(sentinel);
  list.addEventListener("click", (e) => {
    const b = e.target.closest(".r-fav"); if (b) { toggleFav(+b.closest(".r-item").dataset.n, b); return; }
    const it = e.target.closest(".r-item"); if (it) { const r = it.getBoundingClientRect(); hearts(e.clientX || r.left + r.width / 2, e.clientY || r.top, 3, ["heartFill", "sparkle"]); Sound.tick(); }
  });

  const toTop = $("#to-top");
  addEventListener("scroll", () => toTop.classList.toggle("show", AF.current() === "reasons" && scrollY > 900), { passive: true });
  toTop.addEventListener("click", () => scrollTo({ top: 0, behavior: "smooth" }));

  function countUp() {
    const el = $("#r-count"), t0 = performance.now(), D = 1800, total = ALL.length;
    (function f(t) { const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 4); el.textContent = Math.round(total * e); if (k < 1) requestAnimationFrame(f); })(t0);
  }

  let built = false;
  mountCat($("#r-empty-cat"), { cls: "shock" });
  Screens.reasons = {
    enter() {
      if (!built) { built = true; renderChips(); build(); setCard(pick(ALL)); }
      progress();
      if (!counted) { counted = true; countUp(); } else $("#r-count").textContent = ALL.length;
    },
    leave() { toTop.classList.remove("show"); },
  };
  window.Reasons = { readCount: () => read.size, favCount: () => favs.size };
})();
