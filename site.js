// Всё, что меняется под себя, лежит здесь: контакт, сроки, о себе. Остальные тексты страницы в i18n/hy.js, ru.js, en.js.
const SITE = {
  telegram: "shedy000",
  // Блок «кто делает» (person). Только правда. Можно добавить photo: "img/me.jpg"
  texts: {
    hy: {
      person: {
        name: "Ես Նարեկն եմ",
        about: "Գործում եմ Telegram բոտեր, կայքեր և կառավարման վահանակներ։ Ամեն ինչ քննարկում եք անմիջապես ինձ հետ։",
        facts: [
          ["Ինչն արդեն աշխատում է", "Ennica MC կայքը, որի ծրագրավորումն ու դիզայնն իմն են, և իմ սեփական բոտը՝ կառավարման վահանակով։"],
          ["Ինչպես վճարել", "Երկու փուլով՝ կեսն առաջին տարբերակից առաջ, մյուս կեսը գործարկման ժամանակ։"],
          ["Ինչ է մնում ձեզ", "Ձեր հաշվով գրանցված բոտը, կոդը և մուտքի տվյալները։ Գործարկումից հետո մեկ ամիս սխալներն անվճար եմ ուղղում։"],
        ],
      },
      services: [
        { name: "Հայտերի բոտ", text: "Մենյու, հաճախ տրվող հարցերի պատասխաններ և հայտերի ընդունում։ Ամեն հայտ անմիջապես ստանում եք Telegram-⁠ում։", time: "մոտ մեկ շաբաթ" },
        { name: "Ամրագրման կամ խանութի բոտ", text: "Ամրագրումների օրացույց կամ կատալոգ՝ զամբյուղով, քարտով վճարում, հիշեցումներ հաճախորդներին, տվյալների ներբեռնում աղյուսակով։", time: "2–3 շաբաթ" },
        { name: "Բոտ, կայք և կառավարման վահանակ", text: "Բոտը, կայքն ու կառավարման վահանակը միասին՝ պատվերներ, հաճախորդներ, թվեր, կարգավորումներ և մուտք աշխատակիցների համար։", time: "սկսած 5 շաբաթից" },
      ],
    },
    ru: {
      person: {
        name: "Меня зовут Нарек",
        about: "Делаю Telegram-ботов, сайты и панели управления. Задачу обсуждаете напрямую со мной.",
        facts: [
          ["Что уже работает", "Сайт Ennica MC, где на мне разработка и дизайн, и собственный бот с панелью управления."],
          ["Как платить", "В два этапа: половина перед первой версией, вторая половина при запуске."],
          ["Что остаётся у вас", "Бот на вашем аккаунте, код и доступы. Месяц после запуска исправляю ошибки бесплатно."],
        ],
      },
      services: [
        { name: "Бот для заявок", text: "Меню, ответы на частые вопросы и приём заявок. Каждая заявка сразу приходит вам в Telegram.", time: "около недели" },
        { name: "Бот с записью или магазином", text: "Календарь записи или каталог с корзиной, оплата картой, напоминания клиентам, выгрузка в таблицу.", time: "2–3 недели" },
        { name: "Бот, сайт и кабинет", text: "Бот вместе с сайтом и кабинетом: заказы, клиенты, цифры, настройки и доступ для сотрудников.", time: "от 5 недель" },
      ],
    },
    en: {
      person: {
        name: "I’m Narek",
        about: "I build Telegram bots, websites and control panels. You discuss everything directly with me.",
        facts: [
          ["Already running", "The Ennica MC website, where development and design are mine, and my own bot with a control panel."],
          ["How to pay", "In two parts: half before the first version, the other half at launch."],
          ["What stays with you", "The bot on your account, the code and all the logins. For a month after launch I fix bugs for free."],
        ],
      },
      services: [
        { name: "Enquiry bot", text: "A menu, answers to common questions and a form for enquiries. Every enquiry comes straight to your Telegram.", time: "about a week" },
        { name: "Booking or shop bot", text: "A booking calendar or a catalogue with a cart, card payments, reminders for customers, export to a spreadsheet.", time: "2–3 weeks" },
        { name: "Bot, website and dashboard", text: "A bot plus a website and a dashboard: orders, customers, figures, settings and logins for your staff.", time: "from 5 weeks" },
      ],
    },
  },
  // на языке страницы; в прежних версиях сайта переключателя нет, там русский
  get own() { return this.texts[globalThis.LANG?.now || "ru"]; },
  get person() { return this.own.person; },
  get services() { return this.own.services; },
  get priced() { return this.own.priced; },
};
