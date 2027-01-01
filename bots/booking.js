// Бот записи: услуга → день → время → подтверждение. Логика не знает о Telegram: её вызывает и bots/run.mjs, и демо на странице.
// handle(input, ctx) → { replies: [{ text, buttons }], admin: [text] }
//   input: { text } или { tap: "данные кнопки" };  ctx: { store, user: { id, name }, now: Date, lang: "hy" | "ru" | "en" }, без lang армянский
(function (root) {
  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const at = (day, time) => { const [y, m, d] = day.split("-").map(Number), [h, i] = time.split(":").map(Number); return new Date(y, m - 1, d, h, i); };
  const intl = (loc) => (day) => at(day, "00:00").toLocaleDateString(loc, { weekday: "short", day: "numeric", month: "short" });
  const rows = (list, n) => list.reduce((a, x, i) => (i % n ? a[a.length - 1].push(x) : a.push([x]), a), []);

  // Длительности общие, остальное у каждого языка своё. Армянские дни и месяцы написаны здесь: в браузере на телефоне армянского календаря может не быть
  const SHOP = { open: 10, close: 19, step: 30, days: 7, min: [60, 30, 90] };
  const HY = { days: ["կիր", "երկ", "երք", "չրք", "հնգ", "ուրբ", "շբթ"], short: ["հնվ", "փտվ", "մրտ", "ապր", "մյս", "հնս", "հլս", "օգս", "սեպ", "հոկ", "նոյ", "դեկ"],
    full: ["հունվարի", "փետրվարի", "մարտի", "ապրիլի", "մայիսի", "հունիսի", "հուլիսի", "օգոստոսի", "սեպտեմբերի", "հոկտեմբերի", "նոյեմբերի", "դեկտեմբերի"] };
  const LANGS = {
    hy: {
      name: "«Մկրատ» բարբերշոփ", services: [["Կտրվածք", 5000], ["Մորուք", 3000], ["Կտրվածք և մորուք", 7000]],
      money: (n) => String(n).replace(/\B(?=(\d{3})+$)/g, "\u00a0") + "\u00a0֏",
      day: (k) => { const d = at(k, "00:00"); return `${HY.days[d.getDay()]}, ${d.getDate()} ${HY.short[d.getMonth()]}`; },
      when: (k, time) => { const d = at(k, "00:00"); return `${HY.full[d.getMonth()]} ${d.getDate()}-\u2060ին, ժամը ${time}-\u2060ին`; },
      book: "Ամրագրել", mine: "Իմ ժամերը", full: "Առաջիկա շաբաթն ամբողջությամբ զբաղված է։ Վաղը նորից նայեք։", which: (s) => `${s}։ Ո՞ր օրը։`,
      dayFull: "Այդ օրն ազատ ժամ այլևս չկա։", otherDay: "Ուրիշ օր", free: (d) => `${d}, ազատ ժամեր՝`,
      taken: "Այդ ժամը հենց նոր զբաղեցրին։ Ընտրեք ուրիշը։", showTime: "Ցույց տալ ժամերը",
      check: (s, min, w, p) => `Ստուգեք ամրագրումը՝\n${s}, ${min} րոպե\n${w}\n${p}`, ok: "Հաստատել", otherTime: "Ուրիշ ժամ",
      done: (s, w) => `Պատրաստ է, ժամն ամրագրված է։\n${s}, ${w}։\nԱյցից 2 ժամ առաջ կհիշեցնեմ։`, fresh: (n, s, w, p) => `Նոր ամրագրում՝ ${n}\n${s}, ${w}, ${p}`,
      none: "Առաջիկա ամրագրումներ չկան։", list: "Ձեր ամրագրումները։ Չեղարկելու համար սեղմեք՝", more: "Ամրագրել ևս մեկը",
      gone: "Այդպիսի ամրագրում այլևս չկա։", off: "Ամրագրումը չեղարկված է։", cancelled: (n, s, w) => `Չեղարկում՝ ${n}\n${s}, ${w}`,
      hello: (name) => `${name}\nԻ՞նչ ամրագրենք ձեզ համար։`, remind: (time, s, name) => `Հիշեցնում եմ՝ այսօր ժամը ${time}-\u2060ին, ${s}, ${name}։`,
    },
    ru: {
      name: "Барбершоп «Линия»", services: [["Стрижка", 1500], ["Борода", 900], ["Стрижка и борода", 2200]],
      money: (n) => n.toLocaleString("ru-RU") + "\u00a0₽",
      day: (k) => intl("ru-RU")(k).toLowerCase(), // Safari пишет день недели с большой буквы
      when: (k, time) => `${LANGS.ru.day(k)} в ${time}`,
      book: "Записаться", mine: "Мои записи", full: "На ближайшую неделю всё занято. Загляните завтра.", which: (s) => `${s}. На какой день?`,
      dayFull: "На этот день мест уже нет.", otherDay: "Другой день", free: (d) => `${d}, свободное время:`,
      taken: "Это время только что заняли. Выберите другое.", showTime: "Показать время",
      check: (s, min, w, p) => `Проверьте запись:\n${s}, ${min} мин\n${w}\n${p}`, ok: "Подтвердить", otherTime: "Другое время",
      done: (s, w) => `Готово, вы записаны.\n${s}, ${w}.\nНапомню за 2 часа.`, fresh: (n, s, w, p) => `Новая запись: ${n}\n${s}, ${w}, ${p}`,
      none: "Предстоящих записей нет.", list: "Ваши записи. Нажмите, чтобы отменить:", more: "Записаться ещё",
      gone: "Такой записи уже нет.", off: "Запись отменена.", cancelled: (n, s, w) => `Отмена: ${n}\n${s}, ${w}`,
      hello: (name) => `${name}\nНа что вас записать?`, remind: (time, s, name) => `Напоминаю: сегодня в ${time} ${s}, ${name}.`,
    },
    en: {
      name: "Line Barbershop", services: [["Haircut", 25], ["Beard trim", 15], ["Haircut and beard", 35]],
      money: (n) => "$" + n.toLocaleString("en-US"),
      day: intl("en-GB"), when: (k, time) => `${LANGS.en.day(k)} at ${time}`,
      book: "Book a time", mine: "My bookings", full: "The coming week is fully booked. Check back tomorrow.", which: (s) => `${s}. Which day?`,
      dayFull: "That day is full now.", otherDay: "Another day", free: (d) => `${d}, free times:`,
      taken: "That time has just been taken. Please pick another.", showTime: "Show times",
      check: (s, min, w, p) => `Check your booking:\n${s}, ${min} min\n${w}\n${p}`, ok: "Confirm", otherTime: "Another time",
      done: (s, w) => `Done, you are booked.\n${s}, ${w}.\nI’ll remind you 2 hours before.`, fresh: (n, s, w, p) => `New booking: ${n}\n${s}, ${w}, ${p}`,
      none: "You have no upcoming bookings.", list: "Your bookings. Tap one to cancel it:", more: "Book another",
      gone: "That booking no longer exists.", off: "The booking is cancelled.", cancelled: (n, s, w) => `Cancelled: ${n}\n${s}, ${w}`,
      hello: (name) => `${name}\nWhat shall we book for you?`, remind: (time, s, name) => `Reminder: ${s} today at ${time}, ${name}.`,
    },
  };
  /** Слова и услуги на нужном языке. → { name, services: [{ name, min, price }], ... } */
  const shop = (lang) => { const L = LANGS[lang] || LANGS.hy; return { ...L, services: L.services.map(([name, price], i) => ({ name, min: SHOP.min[i], price })) }; };

  /** Свободные начала: услуга целиком влезает в рабочий день, не в прошлом и не пересекается с чужой записью. */
  function freeSlots(store, day, svc, now) {
    const min = SHOP.min[svc], out = [];
    for (let m = SHOP.open * 60; m + min <= SHOP.close * 60; m += SHOP.step) {
      const time = `${pad(Math.floor(m / 60))}:${pad(m % 60)}`, from = at(day, time).getTime(), to = from + min * 60000;
      if (from <= now.getTime()) continue;
      if ((store.bookings || []).some((b) => { const f = at(b.day, b.time).getTime(); return f < to && from < f + SHOP.min[b.svc] * 60000; })) continue;
      out.push(time);
    }
    return out;
  }
  const days = (now) => Array.from({ length: SHOP.days }, (_, i) => dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)));

  function handle(input, { store, user, now, lang }) {
    store.bookings ||= []; store.next ||= 1;
    const L = shop(lang), MENU = [[{ t: L.book, d: "menu" }, { t: L.mine, d: "mine" }]];
    const one = (text, buttons) => ({ replies: [{ text, buttons }], admin: [] });
    const [cmd, a, day, time] = String(input.tap || "").split("|"), svc = Number(a);
    const okSvc = a !== undefined && !!L.services[svc], okDay = days(now).includes(day);

    if (cmd === "svc" && okSvc) {
      const list = days(now).filter((d) => freeSlots(store, d, svc, now).length);
      if (!list.length) return one(L.full, MENU);
      return one(L.which(L.services[svc].name), rows(list.map((d) => ({ t: L.day(d), d: `day|${svc}|${d}` })), 2));
    }
    if (cmd === "day" && okSvc && okDay) {
      const list = freeSlots(store, day, svc, now);
      if (!list.length) return one(L.dayFull, [[{ t: L.otherDay, d: `svc|${svc}` }]]);
      return one(L.free(L.day(day)), rows(list.map((x) => ({ t: x, d: `time|${svc}|${day}|${x}` })), 4).concat([[{ t: L.otherDay, d: `svc|${svc}` }]]));
    }
    if ((cmd === "time" || cmd === "ok") && okSvc && okDay) {
      const s = L.services[svc], when = L.when(day, time);
      if (!freeSlots(store, day, svc, now).includes(time))        // пока человек думал, место могли занять
        return one(L.taken, [[{ t: L.showTime, d: `day|${svc}|${day}` }]]);
      if (cmd === "time") return one(L.check(s.name, s.min, when, L.money(s.price)),
        [[{ t: L.ok, d: `ok|${svc}|${day}|${time}` }], [{ t: L.otherTime, d: `day|${svc}|${day}` }]]);
      store.bookings.push({ id: store.next++, userId: user.id, name: user.name, svc, day, time, lang });
      return { replies: [{ text: L.done(s.name, when), buttons: MENU }], admin: [L.fresh(user.name, s.name, when, L.money(s.price))] };
    }
    if (cmd === "mine") {
      const list = store.bookings.filter((b) => b.userId === user.id && at(b.day, b.time) > now);
      if (!list.length) return one(L.none, MENU);
      return one(L.list, list.map((b) => [{ t: `${L.day(b.day)} ${b.time}, ${L.services[b.svc].name}`, d: `del|${b.id}` }]).concat([[{ t: L.more, d: "menu" }]]));
    }
    if (cmd === "del") {
      const b = store.bookings.find((x) => x.id === svc && x.userId === user.id);      // чужую запись отменить нельзя
      if (!b) return one(L.gone, MENU);
      store.bookings = store.bookings.filter((x) => x !== b);
      return { replies: [{ text: L.off, buttons: MENU }], admin: [L.cancelled(b.name, L.services[b.svc].name, L.when(b.day, b.time))] };
    }
    return one(L.hello(L.name), L.services.map((s, i) => [{ t: `${s.name}, ${L.money(s.price)}`, d: `svc|${i}` }]));
  }

  /** Напоминания за 2 часа: вызывается раз в минуту, язык тот, на котором записались. → [{ userId, text }] */
  function due(store, now) {
    return (store.bookings || []).filter((b) => { const left = at(b.day, b.time) - now; return !b.reminded && left > 0 && left <= 2 * 3600e3; })
      .map((b) => { const L = shop(b.lang); b.reminded = true; return { userId: b.userId, text: L.remind(b.time, L.services[b.svc].name.toLowerCase(), L.name) }; });
  }

  const api = { handle, due, freeSlots, shop };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.BookingBot = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
