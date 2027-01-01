// Бот-магазин: каталог → корзина → доставка → оплата. Устроен как booking.js: логика отдельно от Telegram, язык в ctx.lang.
// Ответ может содержать invoice: { orderId, total, title, currency, sum } — run.mjs превращает его в счёт Telegram, демо — в кнопку тестовой оплаты.
(function (root) {
  const STOCK = { 1: 5, 2: 8, 3: 3 };
  const LANGS = {
    hy: {
      name: "«Հատիկ» սրճարան", currency: "AMD", fee: (d, p) => `${d}՝ ${p}`, money: (n) => String(n).replace(/\B(?=(\d{3})+$)/g, "\u00a0") + "\u00a0֏",
      items: [["Եթովպիա, 250\u00a0գ", 4900, "Հասմիկ և կիտրոն, բաց բովվածք"], ["Բրազիլիա, 250\u00a0գ", 3900, "Շոկոլադ և ընկույզ, կաթով սուրճի համար"], ["Դրիպ սուրճ, 10\u00a0հատ", 3500, "Պատրաստվում է հենց բաժակի մեջ"]],
      delivery: [["Առանց առաքման", 0], ["Առաքում", 1000]],
      empty: "Զամբյուղը դատարկ է։", catalog: "Դեպի կատալոգ", cart: "Զամբյուղ", sum: (ls, s) => `Զամբյուղում՝\n${ls}\nԸնդամենը՝ ${s}`, buy: "Պատվիրել",
      about: (x, price, left) => `${x.name}\n${x.about}\n${price}, մնացել է ${left} հատ`, add: "Ավելացնել", noMore: "Պահեստում այլևս չկա։", how: "Ինչպե՞ս կստանաք պատվերը։", gratis: "անվճար",
      lack: (name, n) => `${name}՝ մնացել է ${n} հատ։ Նվազեցրեք քանակը։`, order: (id) => `Պատվեր N\u00a0${id}`, due: (s) => `Վճարման գումարը՝ ${s}`, hello: "Ի՞նչ պատվիրենք։",
      notFound: "Պատվերը չի գտնվել", already: "Պատվերն արդեն վճարված է", changed: "Գումարը փոխվել է, նորից ձևակերպեք պատվերը", over: "Ապրանքն սպառվել է, նորից ձևակերպեք պատվերը",
      paid: (id) => `Վճարումն ընդունված է։ Պատվեր N\u00a0${id}-\u2060ը հավաքում ենք, կգրենք, երբ պատրաստ լինի։`, admin: (id, name, ls, d, s) => `Վճարված պատվեր N\u00a0${id}՝ ${name}\n${ls}\n${d}\nԸնդամենը՝ ${s}`,
    },
    ru: {
      name: "Кофейня «Зерно»", currency: "RUB", fee: (d, p) => `${d}: ${p}`, money: (n) => n.toLocaleString("ru-RU") + "\u00a0₽",
      items: [["Эфиопия, 250 г", 890, "Жасмин и лимон, светлая обжарка"], ["Бразилия, 250 г", 690, "Шоколад и орех, для молока"], ["Дрип-пакеты, 10 шт.", 750, "Заварить прямо в кружке"]],
      delivery: [["Самовывоз", 0], ["Курьер", 300]],
      empty: "Корзина пуста.", catalog: "В каталог", cart: "Корзина", sum: (ls, s) => `Корзина:\n${ls}\nИтого ${s}`, buy: "Оформить",
      about: (x, price, left) => `${x.name}\n${x.about}\n${price}, осталось ${left}`, add: "В корзину", noMore: "Больше на складе нет.", how: "Как получить заказ?", gratis: "бесплатно",
      lack: (name, n) => `${name}: осталось ${n}. Уменьшите количество.`, order: (id) => `Заказ № ${id}`, due: (s) => `К оплате ${s}`, hello: "Что будем заказывать?",
      notFound: "Заказ не найден", already: "Заказ уже оплачен", changed: "Сумма изменилась, оформите заказ заново", over: "Товар закончился, оформите заказ заново",
      paid: (id) => `Оплата прошла. Заказ № ${id} собираем, напишем, когда будет готов.`, admin: (id, name, ls, d, s) => `Оплачен заказ № ${id}: ${name}\n${ls}\n${d}, итого ${s}`,
    },
    en: {
      name: "Grain Café", currency: "USD", fee: (d, p) => `${d}: ${p}`, money: (n) => "$" + n.toLocaleString("en-US"),
      items: [["Ethiopia, 250 g", 14, "Jasmine and lemon, light roast"], ["Brazil, 250 g", 11, "Chocolate and nuts, good with milk"], ["Drip bags, pack of 10", 12, "Brews right in the mug"]],
      delivery: [["Pickup", 0], ["Courier", 4]],
      empty: "Your cart is empty.", catalog: "Catalogue", cart: "Cart", sum: (ls, s) => `Your cart:\n${ls}\nTotal ${s}`, buy: "Check out",
      about: (x, price, left) => `${x.name}\n${x.about}\n${price}, ${left} left`, add: "Add to cart", noMore: "That’s all we have in stock.", how: "How would you like to get it?", gratis: "free",
      lack: (name, n) => `${name}: ${n} left. Please take fewer.`, order: (id) => `Order no.\u00a0${id}`, due: (s) => `Total to pay: ${s}`, hello: "What would you like to order?",
      notFound: "Order not found", already: "The order is already paid", changed: "The total has changed, please order again", over: "An item has run out, please order again",
      paid: (id) => `Payment received. We’re packing order no.\u00a0${id} and will message you when it’s ready.`, admin: (id, name, ls, d, s) => `Paid order no.\u00a0${id}: ${name}\n${ls}\n${d}, total ${s}`,
    },
  };
  /** Слова, товары и цены на нужном языке. */
  const shop = (lang) => { const L = LANGS[lang] || LANGS.hy; return { ...L, items: L.items.map(([name, price, about], i) => ({ id: i + 1, name, price, about })), delivery: L.delivery.map(([name, price]) => ({ name, price })) }; };
  const item = (L, id) => L.items.find((x) => x.id === Number(id));
  const init = (store) => { store.stock ||= { ...STOCK }; store.carts ||= {}; store.orders ||= []; store.next ||= 101; };
  const lines = (L, cart) => Object.entries(cart).map(([id, n]) => ({ ...item(L, id), n }));
  const sum = (ls) => ls.reduce((a, x) => a + x.price * x.n, 0);
  const lack = (store, ls) => ls.find((x) => x.n > (store.stock[x.id] || 0));
  const listText = (L, ls) => ls.map((x) => `${x.name} × ${x.n} = ${L.money(x.price * x.n)}`).join("\n");

  function cartView(L, cart) {
    const ls = lines(L, cart);
    if (!ls.length) return { text: L.empty, buttons: [[{ t: L.catalog, d: "menu" }]] };
    return { text: L.sum(listText(L, ls), L.money(sum(ls))),
      buttons: ls.map((x) => [{ t: `− ${x.name}`, d: `sub|${x.id}` }, { t: "+", d: `add|${x.id}` }]).concat([[{ t: L.catalog, d: "menu" }, { t: L.buy, d: "buy" }]]) };
  }

  function handle(input, { store, user, lang }) {
    init(store);
    const L = shop(lang), one = (r) => ({ replies: [r], admin: [] }), cart = (store.carts[user.id] ||= {});
    const [cmd, a] = String(input.tap || "").split("|");
    if (cmd === "item" && item(L, a)) {
      const x = item(L, a), left = store.stock[x.id];
      return one({ text: L.about(x, L.money(x.price), left), buttons: [left > 0 ? [{ t: L.add, d: `add|${x.id}` }] : [], [{ t: L.catalog, d: "menu" }]].filter((r) => r.length) });
    }
    if (cmd === "add" && item(L, a)) {
      if ((cart[a] || 0) >= store.stock[a]) return one({ text: L.noMore, buttons: [[{ t: L.cart, d: "cart" }, { t: L.catalog, d: "menu" }]] });
      cart[a] = (cart[a] || 0) + 1;
      return one(cartView(L, cart));
    }
    if (cmd === "sub" && item(L, a)) { if (cart[a] > 1) cart[a]--; else delete cart[a]; return one(cartView(L, cart)); }
    if (cmd === "cart") return one(cartView(L, cart));
    if (cmd === "buy") {
      if (!lines(L, cart).length) return one(cartView(L, cart));
      return one({ text: L.how, buttons: L.delivery.map((x, i) => [{ t: `${x.name}, ${x.price ? L.money(x.price) : L.gratis}`, d: `dlv|${i}` }]) });
    }
    if (cmd === "dlv" && a !== undefined && L.delivery[Number(a)]) {
      const ls = lines(L, cart), bad = lack(store, ls), d = L.delivery[Number(a)];
      if (!ls.length) return one(cartView(L, cart));
      if (bad) return one({ text: L.lack(bad.name, store.stock[bad.id]), buttons: [[{ t: L.cart, d: "cart" }]] });
      const order = { id: store.next++, userId: user.id, name: user.name, items: ls.map(({ id, name, price, n }) => ({ id, name, price, n })), delivery: d.name, total: sum(ls) + d.price, status: "new", lang };
      store.orders.push(order);
      return one({ text: `${L.order(order.id)}\n${listText(L, ls)}\n${d.price ? L.fee(d.name, L.money(d.price)) : d.name}\n${L.due(L.money(order.total))}`, buttons: [],
        invoice: { orderId: order.id, total: order.total, title: L.order(order.id), currency: L.currency, sum: L.money(order.total) } });
    }
    return one({ text: `${L.name}\n${L.hello}`, buttons: L.items.map((x) => [{ t: `${x.name}, ${L.money(x.price)}`, d: `item|${x.id}` }]).concat([[{ t: L.cart, d: "cart" }]]) });
  }

  /** Можно ли принять деньги за заказ: он этого человека, ещё не оплачен, сумма и валюта совпадают и товар есть. → null или причина отказа. */
  function canPay(store, orderId, total, userId, { currency, lang } = {}) {
    init(store);
    const o = store.orders.find((x) => x.id === Number(orderId) && x.userId === userId), L = shop(o ? o.lang : lang);
    if (!o) return L.notFound;
    if (o.status !== "new") return L.already;
    if (o.total !== total || (currency && currency !== L.currency)) return L.changed;
    return lack(store, o.items) ? L.over : null;
  }
  /** Деньги пришли: списываем товар, чистим корзину, сообщаем владельцу. Повторный вызов ничего не меняет. Язык тот, на котором заказали. */
  function paid(store, orderId) {
    init(store);
    const o = store.orders.find((x) => x.id === Number(orderId));
    if (!o || o.status === "paid") return { replies: [], admin: [] };
    const L = shop(o.lang);
    o.status = "paid";
    o.items.forEach((x) => { store.stock[x.id] -= x.n; });
    store.carts[o.userId] = {};
    return { replies: [{ text: L.paid(o.id), buttons: [[{ t: L.catalog, d: "menu" }]] }], admin: [L.admin(o.id, o.name, listText(L, o.items), o.delivery, L.money(o.total))] };
  }

  const api = { handle, canPay, paid, shop };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.ShopBot = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
