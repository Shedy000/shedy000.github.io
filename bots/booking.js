// Бот записи: услуга → день → время → подтверждение. Логика не знает о Telegram: её вызывает и bots/run.mjs, и демо на странице.
// handle(input, ctx) → { replies: [{ text, buttons }], admin: [text] }
//   input: { text } или { tap: "данные кнопки" };  ctx: { store, user: { id, name }, now: Date }
(function (root) {
  const SHOP = {
    name: "Барбершоп «Линия»", open: 10, close: 19, step: 30, days: 7,
    services: [
      { name: "Стрижка", min: 60, price: 1500 },
      { name: "Борода", min: 30, price: 900 },
      { name: "Стрижка и борода", min: 90, price: 2200 },
    ],
  };
  const pad = (n) => String(n).padStart(2, "0");
  const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const at = (day, time) => { const [y, m, d] = day.split("-").map(Number), [h, i] = time.split(":").map(Number); return new Date(y, m - 1, d, h, i); };
  const dayName = (day) => at(day, "00:00").toLocaleDateString("ru-RU", { weekday: "short", day: "numeric", month: "short" }).toLowerCase(); // Safari пишет день недели с большой буквы
  const rub = (n) => n.toLocaleString("ru-RU") + "\u00a0₽";
  const rows = (list, n) => list.reduce((a, x, i) => (i % n ? a[a.length - 1].push(x) : a.push([x]), a), []);
  const MENU = [[{ t: "Записаться", d: "menu" }, { t: "Мои записи", d: "mine" }]];

  /** Свободные начала: услуга целиком влезает в рабочий день, не в прошлом и не пересекается с чужой записью. */
  function freeSlots(store, day, svc, now) {
    const s = SHOP.services[svc], out = [];
    for (let m = SHOP.open * 60; m + s.min <= SHOP.close * 60; m += SHOP.step) {
      const time = `${pad(Math.floor(m / 60))}:${pad(m % 60)}`, from = at(day, time).getTime(), to = from + s.min * 60000;
      if (from <= now.getTime()) continue;
      if ((store.bookings || []).some((b) => { const f = at(b.day, b.time).getTime(); return f < to && from < f + SHOP.services[b.svc].min * 60000; })) continue;
      out.push(time);
    }
    return out;
  }
  const days = (now) => Array.from({ length: SHOP.days }, (_, i) => dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)));

  function handle(input, { store, user, now }) {
    store.bookings ||= []; store.next ||= 1;
    const one = (text, buttons) => ({ replies: [{ text, buttons }], admin: [] });
    const [cmd, a, day, time] = String(input.tap || "").split("|"), svc = Number(a);
    const okSvc = a !== undefined && !!SHOP.services[svc], okDay = days(now).includes(day);

    if (cmd === "svc" && okSvc) {
      const list = days(now).filter((d) => freeSlots(store, d, svc, now).length);
      if (!list.length) return one("На ближайшую неделю всё занято. Загляните завтра.", MENU);
      return one(`${SHOP.services[svc].name}. На какой день?`, rows(list.map((d) => ({ t: dayName(d), d: `day|${svc}|${d}` })), 2));
    }
    if (cmd === "day" && okSvc && okDay) {
      const list = freeSlots(store, day, svc, now);
      if (!list.length) return one("На этот день мест уже нет.", [[{ t: "Другой день", d: `svc|${svc}` }]]);
      return one(`${dayName(day)}, свободное время:`, rows(list.map((x) => ({ t: x, d: `time|${svc}|${day}|${x}` })), 4).concat([[{ t: "Другой день", d: `svc|${svc}` }]]));
    }
    if ((cmd === "time" || cmd === "ok") && okSvc && okDay) {
      const s = SHOP.services[svc];
      if (!freeSlots(store, day, svc, now).includes(time))        // пока человек думал, место могли занять
        return one("Это время только что заняли. Выберите другое.", [[{ t: "Показать время", d: `day|${svc}|${day}` }]]);
      if (cmd === "time") return one(`Проверьте запись:\n${s.name}, ${s.min} мин\n${dayName(day)} в ${time}\n${rub(s.price)}`,
        [[{ t: "Подтвердить", d: `ok|${svc}|${day}|${time}` }], [{ t: "Другое время", d: `day|${svc}|${day}` }]]);
      store.bookings.push({ id: store.next++, userId: user.id, name: user.name, svc, day, time });
      return { replies: [{ text: `Готово, вы записаны.\n${s.name}, ${dayName(day)} в ${time}.\nНапомню за 2 часа.`, buttons: MENU }],
               admin: [`Новая запись: ${user.name}\n${s.name}, ${dayName(day)} в ${time}, ${rub(s.price)}`] };
    }
    if (cmd === "mine") {
      const list = store.bookings.filter((b) => b.userId === user.id && at(b.day, b.time) > now);
      if (!list.length) return one("Предстоящих записей нет.", MENU);
      return one("Ваши записи. Нажмите, чтобы отменить:", list.map((b) => [{ t: `${dayName(b.day)} ${b.time}, ${SHOP.services[b.svc].name}`, d: `del|${b.id}` }]).concat([[{ t: "Записаться ещё", d: "menu" }]]));
    }
    if (cmd === "del") {
      const b = store.bookings.find((x) => x.id === svc && x.userId === user.id);      // чужую запись отменить нельзя
      if (!b) return one("Такой записи уже нет.", MENU);
      store.bookings = store.bookings.filter((x) => x !== b);
      return { replies: [{ text: "Запись отменена.", buttons: MENU }], admin: [`Отмена: ${b.name}\n${SHOP.services[b.svc].name}, ${dayName(b.day)} в ${b.time}`] };
    }
    return one(`${SHOP.name}\nНа что вас записать?`, SHOP.services.map((s, i) => [{ t: `${s.name}, ${rub(s.price)}`, d: `svc|${i}` }]));
  }

  /** Напоминания за 2 часа: вызывается раз в минуту. → [{ userId, text }] */
  function due(store, now) {
    return (store.bookings || []).filter((b) => { const left = at(b.day, b.time) - now; return !b.reminded && left > 0 && left <= 2 * 3600e3; })
      .map((b) => { b.reminded = true; return { userId: b.userId, text: `Напоминаю: сегодня в ${b.time} ${SHOP.services[b.svc].name.toLowerCase()}, ${SHOP.name}.` }; });
  }

  const api = { handle, due, freeSlots, SHOP };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.BookingBot = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
