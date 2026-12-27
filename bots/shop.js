// Бот-магазин: каталог → корзина → доставка → оплата. Устроен как booking.js: логика отдельно от Telegram.
// Ответ может содержать invoice: { orderId, total, title } — run.mjs превращает его в счёт Telegram, демо — в кнопку тестовой оплаты.
(function (root) {
  const SHOP = {
    name: "Кофейня «Зерно»",
    items: [
      { id: 1, name: "Эфиопия, 250 г", price: 890, stock: 5, about: "Жасмин и лимон, светлая обжарка" },
      { id: 2, name: "Бразилия, 250 г", price: 690, stock: 8, about: "Шоколад и орех, для молока" },
      { id: 3, name: "Дрип-пакеты, 10 шт.", price: 750, stock: 3, about: "Заварить прямо в кружке" },
    ],
    delivery: [{ name: "Самовывоз", price: 0 }, { name: "Курьер", price: 300 }],
  };
  const rub = (n) => n.toLocaleString("ru-RU") + "\u00a0₽";
  const item = (id) => SHOP.items.find((x) => x.id === Number(id));
  const init = (store) => { store.stock ||= Object.fromEntries(SHOP.items.map((x) => [x.id, x.stock])); store.carts ||= {}; store.orders ||= []; store.next ||= 101; };
  const lines = (cart) => Object.entries(cart).map(([id, n]) => ({ ...item(id), n }));
  const sum = (ls) => ls.reduce((a, x) => a + x.price * x.n, 0);
  const lack = (store, ls) => ls.find((x) => x.n > (store.stock[x.id] || 0));
  const listText = (ls) => ls.map((x) => `${x.name} × ${x.n} = ${rub(x.price * x.n)}`).join("\n");

  function cartView(store, cart) {
    const ls = lines(cart);
    if (!ls.length) return { text: "Корзина пуста.", buttons: [[{ t: "В каталог", d: "menu" }]] };
    return { text: `Корзина:\n${listText(ls)}\nИтого ${rub(sum(ls))}`,
      buttons: ls.map((x) => [{ t: `− ${x.name}`, d: `sub|${x.id}` }, { t: "+", d: `add|${x.id}` }]).concat([[{ t: "В каталог", d: "menu" }, { t: "Оформить", d: "buy" }]]) };
  }

  function handle(input, { store, user }) {
    init(store);
    const one = (r) => ({ replies: [r], admin: [] }), cart = (store.carts[user.id] ||= {});
    const [cmd, a] = String(input.tap || "").split("|");
    if (cmd === "item" && item(a)) {
      const x = item(a), left = store.stock[x.id];
      return one({ text: `${x.name}\n${x.about}\n${rub(x.price)}, осталось ${left}`, buttons: [left > 0 ? [{ t: "В корзину", d: `add|${x.id}` }] : [], [{ t: "В каталог", d: "menu" }]].filter((r) => r.length) });
    }
    if (cmd === "add" && item(a)) {
      if ((cart[a] || 0) >= store.stock[a]) return one({ text: "Больше на складе нет.", buttons: [[{ t: "Корзина", d: "cart" }, { t: "В каталог", d: "menu" }]] });
      cart[a] = (cart[a] || 0) + 1;
      return one(cartView(store, cart));
    }
    if (cmd === "sub" && item(a)) { if (cart[a] > 1) cart[a]--; else delete cart[a]; return one(cartView(store, cart)); }
    if (cmd === "cart") return one(cartView(store, cart));
    if (cmd === "buy") {
      if (!lines(cart).length) return one(cartView(store, cart));
      return one({ text: "Как получить заказ?", buttons: SHOP.delivery.map((x, i) => [{ t: x.price ? `${x.name}, ${rub(x.price)}` : `${x.name}, бесплатно`, d: `dlv|${i}` }]) });
    }
    if (cmd === "dlv" && a !== undefined && SHOP.delivery[Number(a)]) {
      const ls = lines(cart), bad = lack(store, ls), d = SHOP.delivery[Number(a)];
      if (!ls.length) return one(cartView(store, cart));
      if (bad) return one({ text: `${bad.name}: осталось ${store.stock[bad.id]}. Уменьшите количество.`, buttons: [[{ t: "Корзина", d: "cart" }]] });
      const order = { id: store.next++, userId: user.id, name: user.name, items: ls.map(({ id, name, price, n }) => ({ id, name, price, n })), delivery: d.name, total: sum(ls) + d.price, status: "new" };
      store.orders.push(order);
      return one({ text: `Заказ № ${order.id}\n${listText(ls)}\n${d.name}${d.price ? ": " + rub(d.price) : ""}\nК оплате ${rub(order.total)}`, buttons: [], invoice: { orderId: order.id, total: order.total, title: `Заказ № ${order.id}` } });
    }
    return one({ text: `${SHOP.name}\nЧто будем заказывать?`, buttons: SHOP.items.map((x) => [{ t: `${x.name}, ${rub(x.price)}`, d: `item|${x.id}` }]).concat([[{ t: "Корзина", d: "cart" }]]) });
  }

  /** Можно ли принять деньги за заказ: он этого человека, ещё не оплачен, сумма совпадает и товар есть. → null или причина отказа. */
  function canPay(store, orderId, total, userId) {
    init(store);
    const o = store.orders.find((x) => x.id === Number(orderId) && x.userId === userId);
    if (!o) return "Заказ не найден";
    if (o.status !== "new") return "Заказ уже оплачен";
    if (o.total !== total) return "Сумма изменилась, оформите заказ заново";
    return lack(store, o.items) ? "Товар закончился, оформите заказ заново" : null;
  }
  /** Деньги пришли: списываем товар, чистим корзину, сообщаем владельцу. Повторный вызов ничего не меняет. */
  function paid(store, orderId) {
    init(store);
    const o = store.orders.find((x) => x.id === Number(orderId));
    if (!o || o.status === "paid") return { replies: [], admin: [] };
    o.status = "paid";
    o.items.forEach((x) => { store.stock[x.id] -= x.n; });
    store.carts[o.userId] = {};
    return { replies: [{ text: `Оплата прошла. Заказ № ${o.id} собираем, напишем, когда будет готов.`, buttons: [[{ t: "В каталог", d: "menu" }]] }],
             admin: [`Оплачен заказ № ${o.id}: ${o.name}\n${listText(o.items)}\n${o.delivery}, итого ${rub(o.total)}`] };
  }

  const api = { handle, canPay, paid, SHOP };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.ShopBot = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
