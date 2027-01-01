// The language of the page: window.LANG = { now, list, t(key, vars), set(code) }.
// index.html itself holds the Armenian text, build.py makes ru.html and en.html out of it. The dictionaries are hy.js, ru.js, en.js.
// In the html: data-t="key" the text of an element, data-t-attr="alt:key;placeholder:key" attributes, data-l="src srcset" pictures with a -hy / -en copy,
// data-lang="ru" a link that changes the language. Whoever keeps words outside the html listens to the "lang" event on document: detail {lang, from}.
{
const root = document.documentElement, all = (q) => document.querySelectorAll(q), list = ["hy", "ru", "en"], KEY = "lang";
const ADDRESS = { hy: "./", ru: "ru", en: "en" };
let now = list.includes(root.lang) ? root.lang : "hy";

const t = (key, vars) => {
  const s = TEXTS[now][key];
  if (s === undefined) { console.warn("no text:", now, key); return key; }
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m) : s;
};
/** robot/img/god-home.webp → god-home-hy.webp; the Russian pictures have no suffix. */
const picture = (src) => { const bare = src.replace(/-(hy|en)(?=\.\w+$)/, ""); return now === "ru" ? bare : bare.replace(/(?=\.\w+$)/, "-" + now); };
const put = (e, name, value) => { if (e.getAttribute(name) !== value) e.setAttribute(name, value); };

function write() {
  root.lang = now;
  document.title = t("title");
  for (const e of all("body [data-t]")) e.innerHTML = t(e.dataset.t);
  for (const e of all("[data-t-attr]")) for (const pair of e.dataset.tAttr.split(";")) { const [name, key] = pair.split(":"); put(e, name, t(key)); }
  for (const e of all("[data-l]")) for (const name of e.dataset.l.split(" ")) put(e, name, picture(e.getAttribute(name)));
  for (const e of all("[data-lang]")) e.dataset.lang === now ? e.setAttribute("aria-current", "true") : e.removeAttribute("aria-current");
}
// "./?l=hy" is the address of the Armenian tag: it says that Armenian was asked for, the script in the head reads it, then it goes away
const query = () => location.search.replace(/([?&])l=[^&]*(&|$)/, (m, a, b) => (b ? a : ""));
// only where build.py has made the three pages; in the plain folder the address stays as it is
const address = () => { if (root.hasAttribute("data-pages")) try { history.replaceState(history.state, "", ADDRESS[now] + query() + location.hash); } catch {} };

function set(code) {
  if (!list.includes(code)) return;
  try { localStorage.setItem(KEY, code); } catch {}
  if (code === now) return;
  const from = now; now = code;
  write(); address();
  document.dispatchEvent(new CustomEvent("lang", { detail: { lang: now, from } }));
}
window.LANG = { get now() { return now; }, list, t, set };

// Back to an entry made before the change (after a jump to #works, say): the address follows the language that is on the page
addEventListener("popstate", address);

// the small script in the head has already chosen the language; "relang": the html came in another one
if (root.classList.contains("relang")) { write(); address(); root.classList.remove("relang"); }
else if (query() !== location.search) address();

document.addEventListener("click", (e) => {
  const a = e.target.closest?.("[data-lang]");
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault(); set(a.dataset.lang);
});
}
