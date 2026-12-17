// Генератор статичного сайту BUDOVA. Запуск: node _src/build.mjs
// Без залежностей. Сторінки пишуться в корінь репозиторію з тими ж URL, що й на budova.store.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SITE, ADVANTAGES, DELIVERY, PAYMENT, FAQ } from './site.mjs';
import { sprite, icon } from './icons.mjs';

const __dir = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dir, '..', 'docs');
const read = (f) => JSON.parse(fs.readFileSync(path.join(__dir, 'data', f), 'utf8'));
const products = read('products.json');
const tree = read('tree.json');
const brands = read('brands.json');
const catImgs = read('cat_imgs.json');
const privacy = fs.readFileSync(path.join(__dir, 'data', 'privacy.txt'), 'utf8');
const VERSION = Date.now().toString(36);

// ---------- helpers ----------
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = (n) => Number(n).toLocaleString('uk-UA').replace(/\s/g, '\u00A0');
const slugOf = (u) => u.replace(/^\/|\/$/g, '');
const pretty = (n) => n
  .replace('Ламінат | SPC та підлогові покриття', 'Ламінат, SPC та підлогові покриття')
  .replace('Плитка / Керамограніт', 'Плитка та керамограніт')
  .replace('Світильники | Люстри', 'Світильники та люстри')
  .replace('Газобетон | Цегла', 'Газобетон та цегла')
  .replace('Водонагрівачі | Бойлер', 'Водонагрівачі (бойлери)')
  .replace('Кріплення | Підвіси', 'Кріплення та підвіси');
const plural = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c; };

// ---------- categories ----------
const cats = new Map();
const tops = [];
for (const t of tree) {
  const top = { slug: slugOf(t.url), name: pretty(t.name), parent: null, level: 1, children: [], img: catImgs[t.url] || null };
  cats.set(top.slug, top); tops.push(top);
  for (const c of t.children) {
    const sub = { slug: slugOf(c.url), name: pretty(c.name), parent: top.slug, level: 2, children: [], img: catImgs[c.url] || null };
    cats.set(sub.slug, sub); top.children.push(sub.slug);
    for (const d of c.children) {
      const leaf = { slug: slugOf(d.url), name: pretty(d.name), parent: sub.slug, level: 3, children: [], img: catImgs[d.url] || null };
      if (!cats.has(leaf.slug)) { cats.set(leaf.slug, leaf); sub.children.push(leaf.slug); }
    }
  }
}
const ancestors = (slug) => { const out = []; let c = cats.get(slug); while (c) { out.unshift(c); c = c.parent ? cats.get(c.parent) : null; } return out; };
const descendants = (slug) => { const c = cats.get(slug); return [slug, ...c.children.flatMap(descendants)]; };
const productsIn = (slug) => { const set = new Set(descendants(slug)); return products.filter((p) => set.has(p.cat)); };
const topOf = (slug) => ancestors(slug)[0];
const catImg = (c) => c.img || (c.children.map((s) => cats.get(s).img).find(Boolean)) || (productsIn(c.slug)[0]?.image) || null;
const catBlurb = (c) => c.children.length ? c.children.slice(0, 5).map((s) => cats.get(s).name).join(', ') : '';
// Знижка у % і ознаки для фільтрів
for (const p of products) {
  p.discountPct = p.old && p.price ? Math.round((1 - p.price / p.old) * 100) : 0;
  p.inStock = p.avail === 'В наявності';
}
const priceFrom = (list) => list.length ? Math.min(...list.map((p) => p.price)) : null;

// ---------- page writer ----------
const pages = [];
function write(route, html) {
  const file = route.endsWith('.html') ? path.join(ROOT, route) : path.join(ROOT, route, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
  pages.push(route);
}
const depthOf = (route) => (route.endsWith('.html') ? 0 : route.split('/').filter(Boolean).length);

// ---------- layout ----------
function layout({ route, title, description, body, crumbs, jsonld = [], bodyClass = '', ogImage, noindex = false, preloadImg }) {
  const r = '../'.repeat(depthOf(route));
  const canonical = SITE.domain + '/' + (route.endsWith('.html') ? '' : route);
  const ld = [...jsonld];
  if (crumbs && crumbs.length) {
    ld.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: SITE.domain + '/' + (c.href || '') })) });
  }
  const H = (s) => s.replaceAll('{R}', r);
  return H(`<!DOCTYPE html>
<html lang="uk">
<head>
<meta charset="utf-8">
<script>document.documentElement.className+=' js'</script>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${canonical}">`}
<meta name="theme-color" content="#FFF200">
<meta property="og:type" content="website">
<meta property="og:locale" content="uk_UA">
<meta property="og:site_name" content="BUDOVA — будівельний центр">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${SITE.domain}/${ogImage || 'assets/img/og.png'}">
<link rel="icon" href="{R}assets/img/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="{R}assets/img/apple-touch-icon.png">
<link rel="preload" href="{R}assets/fonts/onest-cyrillic.woff2" as="font" type="font/woff2" crossorigin>
${preloadImg ? `<link rel="preload" as="image" href="{R}${preloadImg}">` : ''}
<link rel="stylesheet" href="{R}assets/css/main.css?v=${VERSION}">
${ld.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
</head>
<body class="${bodyClass}" data-root="{R}">
${sprite()}
<a class="skip" href="#main">Перейти до основного вмісту</a>
${header(route)}
<main id="main" tabindex="-1">
${crumbs ? breadcrumbs(crumbs) : ''}
${body}
</main>
${footer()}
${mobileBar()}
${modals()}
<div class="toast" role="status" aria-live="polite" hidden></div>
<script src="{R}assets/js/config.js?v=${VERSION}"></script>
<script src="{R}assets/js/catalog-data.js?v=${VERSION}"></script>
<script src="{R}assets/js/main.js?v=${VERSION}" defer></script>
</body>
</html>
`);
}

function breadcrumbs(crumbs) {
  return `<nav class="crumbs wrap" aria-label="Навігаційний ланцюжок"><ol>${crumbs
    .map((c, i) => (i < crumbs.length - 1 ? `<li><a href="{R}${c.href}">${esc(c.name)}</a></li>` : `<li aria-current="page">${esc(c.name)}</li>`))
    .join('')}</ol></nav>`;
}

const NAV = [
  { href: 'aktsii/', name: 'Акції', hot: true },
  { href: 'prorakhunok/', name: 'Безкоштовний прорахунок' },
  { href: 'oplata-i-dostavka/', name: 'Оплата і доставка' },
  { href: 'pro-nas/', name: 'Про нас' },
  { href: 'kontaktna-informatsiya/', name: 'Контакти' },
];

function megaMenu() {
  return `<div class="mega" id="mega" hidden>
  <div class="mega__in wrap">
    <ul class="mega__tops" role="list">
      ${tops.map((t, i) => `<li><a href="{R}${t.slug}/" class="mega__top${i === 0 ? ' is-active' : ''}" data-mega="${t.slug}">
        <span class="mega__thumb">${catImg(t) ? `<img src="{R}${catImg(t)}" alt="" width="40" height="40" loading="lazy">` : icon('plug')}</span>
        <span>${esc(t.name)}</span>${icon('chev-r', 'mega__chev')}</a></li>`).join('')}
    </ul>
    <div class="mega__panels">
      ${tops.map((t, i) => `<div class="mega__panel" data-panel="${t.slug}"${i === 0 ? '' : ' hidden'}>
        <div class="mega__head"><a href="{R}${t.slug}/" class="mega__title">${esc(t.name)} ${icon('arrow')}</a></div>
        ${t.children.length ? `<ul class="mega__subs" role="list">${t.children.map((s) => { const c = cats.get(s); return `<li class="mega__sub">
            <a href="{R}${c.slug}/" class="mega__sublink">${c.img ? `<img src="{R}${c.img}" alt="" width="48" height="48" loading="lazy">` : ''}<span>${esc(c.name)}</span></a>
            ${c.children.length ? `<ul role="list">${c.children.map((l) => `<li><a href="{R}${l}/">${esc(cats.get(l).name)}</a></li>`).join('')}</ul>` : ''}
          </li>`; }).join('')}</ul>` : `<p class="mega__empty">Асортимент розділу уточнюйте в менеджера — підберемо та повідомимо ціну й наявність.</p><a class="btn btn--dark btn--sm" href="{R}${t.slug}/">Перейти до розділу</a>`}
      </div>`).join('')}
    </div>
  </div>
</div>`;
}

function header(route) {
  const cur = (h) => (route === h ? ' aria-current="page"' : '');
  return `<div class="topbar">
  <div class="wrap topbar__in">
    <p class="topbar__info">${icon('pin')} ${SITE.address.short}<span class="topbar__sep" aria-hidden="true">│</span>${icon('clock')} ${SITE.hoursShort}</p>
    <nav class="topbar__nav" aria-label="Інформація для покупців">${NAV.map((n) => `<a href="{R}${n.href}"${cur(n.href)}${n.hot ? ' class="is-hot"' : ''}>${n.name}</a>`).join('')}</nav>
  </div>
</div>
<header class="hdr" id="hdr">
  <div class="wrap hdr__in">
    <button class="hdr__burger" type="button" aria-label="Відкрити меню" aria-controls="drawer" aria-expanded="false" data-drawer-open>${icon('menu')}</button>
    <a href="{R}" class="logo" aria-label="BUDOVA — на головну"><img src="{R}assets/img/logo.svg" alt="BUDOVA" width="150" height="25"></a>
    <button class="hdr__catalog btn btn--y" type="button" aria-controls="mega" aria-expanded="false" data-mega-toggle>${icon('grid')}<span>Каталог</span></button>
    <form class="search" action="{R}catalog/search/" method="get" role="search">
      <label class="sr" for="q">Пошук товарів</label>
      ${icon('search', 'search__ico')}
      <input id="q" name="q" type="search" placeholder="Газобетон, цемент, ламінат…" autocomplete="off" aria-autocomplete="list" aria-controls="search-sug">
      <button class="search__btn" type="submit">Знайти</button>
      <div class="search__sug" id="search-sug" role="listbox" hidden></div>
    </form>
    <div class="hdr__phone">
      <a href="${SITE.phones[0].href}" class="hdr__tel" data-track="phone">${SITE.phones[0].display}</a>
      <button type="button" class="hdr__cb" data-modal="callback">Передзвоніть мені</button>
    </div>
    <a href="${SITE.phones[0].href}" class="hdr__icon hdr__icon--tel" aria-label="Подзвонити ${SITE.phones[0].display}">${icon('phone')}</a>
    <a href="{R}checkout/" class="hdr__icon hdr__cart" aria-label="Кошик">${icon('cart')}<span class="cart-count" data-cart-count hidden>0</span><span class="hdr__cart-t">Кошик</span></a>
  </div>
  ${megaMenu()}
</header>
<div class="drawer" id="drawer" hidden>
  <div class="drawer__scrim" data-drawer-close></div>
  <nav class="drawer__panel" aria-label="Мобільне меню">
    <div class="drawer__top"><img src="{R}assets/img/logo.svg" alt="BUDOVA" width="120" height="20"><button type="button" class="drawer__x" aria-label="Закрити меню" data-drawer-close>${icon('close')}</button></div>
    <p class="drawer__label">Каталог</p>
    <ul class="drawer__cats" role="list">
      ${tops.map((t) => `<li>${t.children.length ? `<details><summary><span>${esc(t.name)}</span>${icon('chev')}</summary><ul role="list"><li><a href="{R}${t.slug}/"><b>Усі товари розділу</b></a></li>${t.children.map((s) => `<li><a href="{R}${s}/">${esc(cats.get(s).name)}</a></li>`).join('')}</ul></details>` : `<a href="{R}${t.slug}/">${esc(t.name)}</a>`}</li>`).join('')}
    </ul>
    <p class="drawer__label">Покупцям</p>
    <ul class="drawer__links" role="list">${NAV.map((n) => `<li><a href="{R}${n.href}">${n.name}</a></li>`).join('')}<li><a href="{R}checkout/">Кошик</a></li></ul>
    <div class="drawer__contact">
      ${SITE.phones.map((p) => `<a href="${p.href}" class="drawer__tel">${icon('phone')} ${p.display}</a>`).join('')}
      <p>${SITE.hours.map((h) => `${h.d}: ${h.t}`).join('<br>')}</p>
      <button type="button" class="btn btn--y btn--block" data-modal="callback">Замовити дзвінок</button>
    </div>
  </nav>
</div>`;
}

function footer() {
  return `<footer class="ftr">
  <div class="wrap">
    <div class="ftr__cta">
      <div>
        <p class="eyebrow eyebrow--y">Консультація безкоштовна</p>
        <p class="ftr__cta-t">Підберемо матеріали та порахуємо кількість під ваш об’єкт</p>
      </div>
      <div class="ftr__cta-a">
        <a href="${SITE.phones[0].href}" class="btn btn--y btn--lg" data-track="phone">${icon('phone')} ${SITE.phones[0].display}</a>
        <button type="button" class="btn btn--ghost-w btn--lg" data-modal="calc">Отримати прорахунок</button>
      </div>
    </div>
    <div class="ftr__grid">
      <div class="ftr__brand">
        <img src="{R}assets/img/logo-white.svg" alt="BUDOVA" width="168" height="28" class="ftr__logo">
        <p>Будівельний центр у Заболотові. Матеріали для будівництва, ремонту та облаштування будинку — гуртом і в роздріб.</p>
        <div class="ftr__soc">${SITE.socials.map((s) => `<a href="${s.href}" target="_blank" rel="noopener" aria-label="${s.name}">${icon(s.icon)}</a>`).join('')}</div>
      </div>
      <nav class="ftr__col" aria-label="Каталог">
        <p class="ftr__h">Каталог</p>
        <ul role="list">${tops.map((t) => `<li><a href="{R}${t.slug}/">${esc(t.name)}</a></li>`).join('')}</ul>
      </nav>
      <nav class="ftr__col" aria-label="Покупцям">
        <p class="ftr__h">Покупцям</p>
        <ul role="list">${NAV.map((n) => `<li><a href="{R}${n.href}">${n.name}</a></li>`).join('')}<li><a href="{R}privacypolicy/">Угода користувача</a></li></ul>
      </nav>
      <div class="ftr__col">
        <p class="ftr__h">Контакти</p>
        <ul role="list" class="ftr__contacts">
          ${SITE.phones.map((p) => `<li><a href="${p.href}" class="ftr__tel">${p.display}</a></li>`).join('')}
          <li>${icon('pin')} <a href="${SITE.address.mapsUrl}" target="_blank" rel="noopener">${SITE.address.locality}, ${SITE.address.street}</a></li>
          <li>${icon('clock')} <span>${SITE.hours.map((h) => `${h.d}: ${h.t}`).join('<br>')}</span></li>
        </ul>
        <div class="ftr__pay" aria-label="Приймаємо до оплати"><span>VISA</span><span>Mastercard</span><span>Готівка</span></div>
      </div>
    </div>
    <div class="ftr__bottom"><p>© ${new Date().getFullYear()} Budova. Усі права захищені.</p><a href="{R}privacypolicy/">Угода користувача</a></div>
  </div>
</footer>`;
}

function mobileBar() {
  return `<nav class="mbar" aria-label="Швидкі дії">
  <button type="button" class="mbar__i" data-drawer-open aria-controls="drawer">${icon('grid')}<span>Каталог</span></button>
  <a class="mbar__i" href="${SITE.phones[0].href}" data-track="phone">${icon('phone')}<span>Дзвінок</span></a>
  <button type="button" class="mbar__i mbar__i--y" data-modal="calc">${icon('calc')}<span>Прорахунок</span></button>
  <a class="mbar__i" href="{R}checkout/">${icon('cart')}<span>Кошик</span><span class="cart-count" data-cart-count hidden>0</span></a>
</nav>`;
}

const phoneField = (id, req = true) => `<div class="fld"><label for="${id}">Телефон${req ? ' <span aria-hidden="true">*</span>' : ''}</label><input id="${id}" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+380 (__) ___ __ __" ${req ? 'required' : ''} data-phone><p class="fld__err" hidden>Вкажіть номер у форматі +380 XX XXX XX XX</p></div>`;
const nameField = (id) => `<div class="fld"><label for="${id}">Ім’я</label><input id="${id}" name="name" type="text" autocomplete="given-name" placeholder="Як до вас звертатися?"></div>`;
const consent = () => `<p class="form__note">Натискаючи кнопку, ви погоджуєтеся з <a href="{R}privacypolicy/">угодою користувача</a>. Передзвонимо в робочий час: ${SITE.hoursShort}.</p>`;

function modals() {
  return `<div class="modal" id="modal-callback" role="dialog" aria-modal="true" aria-labelledby="mcb-t" hidden>
  <div class="modal__box">
    <button type="button" class="modal__x" aria-label="Закрити" data-close>${icon('close')}</button>
    <p class="eyebrow">Зворотний дзвінок</p>
    <h2 class="modal__t" id="mcb-t">Передзвонимо та проконсультуємо</h2>
    <p class="modal__d">Залиште номер — менеджер зв’яжеться з вами, відповість на питання щодо товарів, цін, наявності та доставки.</p>
    <form class="form" data-lead="callback" novalidate>
      ${nameField('cb-name')}${phoneField('cb-phone')}
      <button class="btn btn--y btn--lg btn--block" type="submit">Чекаю на дзвінок</button>
      ${consent()}
    </form>
  </div>
</div>
<div class="modal" id="modal-quick" role="dialog" aria-modal="true" aria-labelledby="mq-t" hidden>
  <div class="modal__box">
    <button type="button" class="modal__x" aria-label="Закрити" data-close>${icon('close')}</button>
    <p class="eyebrow">Купити в 1 клік</p>
    <h2 class="modal__t" id="mq-t">Швидке замовлення</h2>
    <div class="quick-prod" data-quick-prod></div>
    <form class="form" data-lead="quick" novalidate>
      <input type="hidden" name="product">
      ${nameField('q-name')}${phoneField('q-phone')}
      <button class="btn btn--y btn--lg btn--block" type="submit">Замовити</button>
      <p class="form__note">Менеджер передзвонить, уточнить кількість, ціну, наявність і спосіб доставки. <a href="{R}privacypolicy/">Угода користувача</a>.</p>
    </form>
  </div>
</div>
<div class="modal" id="modal-calc" role="dialog" aria-modal="true" aria-labelledby="mc-t" hidden>
  <div class="modal__box">
    <button type="button" class="modal__x" aria-label="Закрити" data-close>${icon('close')}</button>
    <p class="eyebrow">Безкоштовно</p>
    <h2 class="modal__t" id="mc-t">Прорахунок матеріалів</h2>
    <p class="modal__d">Опишіть об’єкт або перелік матеріалів — визначимо кількість, підберемо комплектуючі та порахуємо орієнтовну вартість з доставкою.</p>
    <form class="form" data-lead="calc" novalidate>
      ${nameField('mc-name')}${phoneField('mc-phone')}
      <div class="fld"><label for="mc-msg">Що потрібно порахувати?</label><textarea id="mc-msg" name="message" rows="3" placeholder="Напр.: газоблок на будинок 10×12 м, утеплення фасаду 150 м²"></textarea></div>
      <button class="btn btn--y btn--lg btn--block" type="submit">Отримати прорахунок</button>
      ${consent()}
    </form>
  </div>
</div>`;
}

// ---------- components ----------
function badges(p) {
  const b = [];
  if (p.discountPct) b.push(`<span class="bdg bdg--sale">−${p.discountPct}%</span>`);
  if (p.hit) b.push('<span class="bdg bdg--hit">Хіт</span>');
  if (p.sale) b.push('<span class="bdg bdg--dark">Розпродаж</span>');
  return b.length ? `<div class="pc__badges">${b.join('')}</div>` : '';
}
const unitStr = (p) => (p.unit ? `грн/${p.unit}` : 'грн');
const stock = (p) => p.avail === 'В наявності'
  ? '<span class="stock stock--ok">В наявності</span>'
  : p.avail ? `<span class="stock stock--order">${esc(p.avail)}</span>` : '<span class="stock stock--ask">Наявність уточнюйте</span>';

function card(p, i = 0) {
  return `<article class="pc reveal" data-p="${p.slug}" data-price="${p.price}" data-title="${esc(p.title)}" data-disc="${p.discountPct}" data-stock="${p.inStock ? 1 : 0}" data-pop="${i}">
  <a href="{R}${p.slug}/" class="pc__media" tabindex="-1" aria-hidden="true">
    <img src="{R}${p.image}" alt="" width="${p.w}" height="${p.h}" loading="lazy" decoding="async">
  </a>
  ${badges(p)}
  <div class="pc__body">
    <h3 class="pc__t"><a href="{R}${p.slug}/">${esc(p.title)}</a></h3>
    ${stock(p)}
    <div class="pc__foot">
      <p class="price">${p.old ? `<s>${fmt(p.old)}</s>` : ''}<b>${fmt(p.price)}</b> <span>${unitStr(p)}</span></p>
      <button type="button" class="pc__add" data-add="${p.slug}" aria-label="Додати в кошик: ${esc(p.title)}">${icon('cart')}</button>
    </div>
    <button type="button" class="pc__quick" data-quick="${p.slug}">Купити в 1 клік</button>
  </div>
</article>`;
}

const sectionHead = (num, eyebrow, title, extra = '', id = '') =>
  `<div class="sh">
    <div><p class="eyebrow"><span class="eyebrow__n">${num}</span>${eyebrow}</p><h2 class="h2"${id ? ` id="${id}"` : ''}>${title}</h2></div>
    ${extra}
  </div>`;

function leadForm(kind, { title, sub, btn, message = false, dark = false, idp = kind, ph = 'Напр.: газоблок D500 на будинок 10×12 м, клей, армування' }) {
  return `<form class="form lead-form${dark ? ' lead-form--dark' : ''}" data-lead="${kind}" novalidate>
    ${title ? `<p class="lead-form__t">${title}</p>` : ''}
    ${sub ? `<p class="lead-form__d">${sub}</p>` : ''}
    <div class="form__row">${nameField(`${idp}-name`)}${phoneField(`${idp}-phone`)}</div>
    ${message ? `<div class="fld"><label for="${idp}-msg">${message}</label><textarea id="${idp}-msg" name="message" rows="3" placeholder="${esc(ph)}"></textarea></div>` : ''}
    <button class="btn ${dark ? 'btn--y' : 'btn--dark'} btn--lg btn--block" type="submit">${btn} ${icon('arrow')}</button>
    ${consent()}
  </form>`;
}

function faqBlock(items) {
  return `<div class="faq">${items.map((f, i) => `<details class="faq__i"${i === 0 ? ' open' : ''}><summary><span>${esc(f.q)}</span><span class="faq__pm" aria-hidden="true"></span></summary><div class="faq__a"><p>${esc(f.a)}</p></div></details>`).join('')}</div>`;
}

const ticker = (items, dark = true) => {
  const row = items.map((t) => `<span>${t}</span><i aria-hidden="true">│</i>`).join('');
  return `<div class="ticker${dark ? '' : ' ticker--y'}" aria-label="${items.join(', ')}"><div class="ticker__track" aria-hidden="true"><div>${row}</div><div>${row}</div></div></div>`;
};

const TICKER = ['Гурт і роздріб', 'Доставка краном-маніпулятором', 'Безкоштовний прорахунок матеріалів', 'Самовивіз у Заболотові', 'Нова пошта по всій Україні', 'Спецпропозиції для учасників бойових дій'];

function contactCard() {
  return `<div class="ccard">
    <p class="eyebrow">Будівельний центр BUDOVA</p>
    <p class="ccard__addr">${SITE.address.locality},<br>${SITE.address.street}</p>
    <ul class="ccard__list" role="list">
      ${SITE.phones.map((p) => `<li>${icon('phone')}<a href="${p.href}" data-track="phone">${p.display}</a></li>`).join('')}
      <li>${icon('clock')}<span>${SITE.hours.map((h) => `${h.d}: ${h.t}`).join('<br>')}</span></li>
    </ul>
    <div class="ccard__a">
      <a class="btn btn--dark" href="${SITE.address.mapsUrl}" target="_blank" rel="noopener">${icon('pin')} Прокласти маршрут</a>
      <button type="button" class="btn btn--line" data-modal="callback">Замовити дзвінок</button>
    </div>
  </div>`;
}

const orgLd = {
  '@context': 'https://schema.org', '@type': 'HardwareStore', name: 'BUDOVA — будівельний центр', url: SITE.domain, logo: SITE.domain + '/assets/img/logo.svg',
  telephone: '+380677909969', image: SITE.domain + '/assets/img/og.png',
  address: { '@type': 'PostalAddress', streetAddress: 'вул. Відродження, 41Б', addressLocality: 'Заболотів', addressRegion: 'Івано-Франківська область', addressCountry: 'UA' },
  openingHoursSpecification: [
    { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '08:00', closes: '18:00' },
    { '@type': 'OpeningHoursSpecification', dayOfWeek: 'Saturday', opens: '08:00', closes: '15:00' },
  ],
  sameAs: SITE.socials.map((s) => s.href),
};

// ---------- pages ----------
function home() {
  const hits = products.filter((p) => p.featured);
  const deals = products.filter((p) => p.discountPct || p.sale);
  const shelf = [
    ['gazobeton', 'gazobeton-stounlight-d500-25-300200600', 'Газобетон і цегла'],
    ['cement-kupyty', 'tsement-m500-ivano-frankivsktsement-pts-ii-a-v-500r-n-25-kh', 'Цемент'],
    ['utepliuvach', 'minvata-rockwool-rockmin-100mm-6m2', 'Утеплювач'],
    ['saiding', 'saiding-alta-profil-flex-miata-3660-230', 'Сайдинг'],
    ['hipsokartonni-systemy', 'hipsokarton-2500120012.5-mm', 'Гіпсокартон'],
    ['plitka-keramogranit', 'keramohranit-space-stone-siryi-matovyi-rektyfikat-600x600', 'Керамограніт'],
  ].map(([c, s, n]) => { const list = productsIn(c); const min = list.reduce((a, b) => (b.price < a.price ? b : a)); return { c, p: products.find((x) => x.slug === s), n, from: min.price, unit: min.unit }; });

  const body = `
<section class="hero">
  <div class="wrap hero__grid">
    <div class="hero__main">
      <p class="eyebrow hero__eyebrow"><span class="dot"></span>Будівельний центр · Заболотів</p>
      <h1 class="hero__h1">Усе для будівництва та ремонту — <mark>в одному місці</mark></h1>
      <p class="hero__lead">Газобетон, утеплювач, сайдинг, ламінат, плитка, сантехніка та освітлення. Гуртом і в роздріб — з доставкою маніпулятором по Івано-Франківській та Чернівецькій областях.</p>
      <div class="hero__cta">
        <a href="catalog/" class="btn btn--dark btn--lg">${icon('grid')} Перейти до каталогу</a>
        <a href="${SITE.phones[0].href}" class="btn btn--line btn--lg" data-track="phone">${icon('phone')} ${SITE.phones[0].display}</a>
      </div>
      <ul class="hero__facts" role="list">
        <li>${icon('store')}<span><b>Самовивіз</b> у день замовлення</span></li>
        <li>${icon('crane')}<span><b>Маніпулятор</b> для палет і габариту</span></li>
        <li>${icon('percent')}<span><b>Знижки</b> від обсягу замовлення</span></li>
      </ul>
    </div>
    <aside class="hero__form" aria-labelledby="hf-t">
      <div class="hero__form-tag">${icon('calc')} Безкоштовно</div>
      <h2 class="hero__form-t" id="hf-t">Порахуємо матеріали під ваш об’єкт</h2>
      <p class="hero__form-d">Надішліть перелік або опишіть, що будуєте. Визначимо кількість, підберемо комплектуючі й назвемо вартість з доставкою.</p>
      ${leadForm('calc', { btn: 'Отримати прорахунок', message: 'Що будуєте або ремонтуєте?', idp: 'hero' })}
    </aside>
  </div>
  <div class="wrap">
    <ul class="shelf" role="list" aria-label="Популярні матеріали">
      ${shelf.map((s) => `<li><a href="${s.c}/" class="shelf__i">
        <span class="shelf__img"><img src="${s.p.image}" alt="" width="${s.p.w}" height="${s.p.h}" ${s.c === 'gazobeton' ? 'fetchpriority="high"' : 'loading="lazy"'}></span>
        <span class="shelf__n">${s.n}</span>
        <span class="shelf__p">від <b>${fmt(s.from)}</b> грн${s.unit ? '/' + s.unit : ''}</span>
      </a></li>`).join('')}
    </ul>
  </div>
</section>
${ticker(TICKER)}

<section class="sec" aria-labelledby="cat-t">
  <div class="wrap">
    ${sectionHead('01', 'Каталог', 'Матеріали для кожного етапу — від стін до освітлення', `<a href="catalog/" class="link-arrow">Увесь каталог ${icon('arrow')}</a>`, 'cat-t')}
    <ul class="bento" role="list">
      ${tops.map((t, i) => { const n = productsIn(t.slug).length; const img = catImg(t); return `<li class="bento__i${i === 0 ? ' bento__i--xl' : ''} reveal">
        <a href="${t.slug}/" class="bento__a">
          <span class="bento__n">${String(i + 1).padStart(2, '0')}</span>
          <span class="bento__t">${esc(t.name)}</span>
          ${t.children.length ? `<span class="bento__d">${esc(catBlurb(t))}${t.children.length > 5 ? ' та ін.' : ''}</span>` : ''}
          ${i === 0 ? `<span class="bento__chips">${t.children.map((s) => `<span>${esc(cats.get(s).name)}</span>`).join('')}</span>` : ''}
          <span class="bento__img">${img ? `<img src="${img}" alt="" width="240" height="240" loading="lazy">` : icon('plug', 'bento__ico')}</span>
          <span class="bento__go" aria-hidden="true">${icon('arrow')}</span>
          <span class="sr">${n ? `${n} ${plural(n, 'товар', 'товари', 'товарів')} на сайті` : ''}</span>
        </a></li>`; }).join('')}
    </ul>
  </div>
</section>

<section class="sec sec--tint" aria-labelledby="hits-t">
  <div class="wrap">
    ${sectionHead('02', 'Популярне', 'Хіти продажу', `<div class="tabs" role="tablist" aria-label="Добірки товарів">
        <button role="tab" class="tab is-on" aria-selected="true" aria-controls="tab-hits" id="t-hits">Хіти</button>
        <button role="tab" class="tab" aria-selected="false" aria-controls="tab-deals" id="t-deals" tabindex="-1">Зі знижкою</button>
      </div>`, 'hits-t')}
    <div id="tab-hits" role="tabpanel" aria-labelledby="t-hits" class="grid-p grid-p--scroll">${hits.slice(0, 8).map(card).join('')}</div>
    <div id="tab-deals" role="tabpanel" aria-labelledby="t-deals" class="grid-p grid-p--scroll" hidden>${deals.map(card).join('')}</div>
    <div class="center"><a href="aktsii/" class="btn btn--line">Усі акції та знижки ${icon('arrow')}</a></div>
  </div>
</section>

<section class="calc-sec" aria-labelledby="calc-t">
  <div class="wrap calc-sec__grid">
    <div>
      <p class="eyebrow eyebrow--y"><span class="eyebrow__n">03</span>Безкоштовний прорахунок</p>
      <h2 class="h2 h2--w" id="calc-t">Не знаєте, скільки матеріалів потрібно? Порахуємо за вас</h2>
      <p class="calc-sec__lead">Звертайтеся до консультантів BUDOVA: визначимо необхідну кількість, підберемо комплектуючі та розрахуємо орієнтовну вартість з урахуванням актуальних спеціальних пропозицій.</p>
      <ol class="steps" role="list">
        <li><span class="steps__n">1</span><div><b>Заявка</b><p>Залиште номер або надішліть перелік матеріалів чи розміри об’єкта.</p></div></li>
        <li><span class="steps__n">2</span><div><b>Прорахунок</b><p>Менеджер рахує кількість, підбирає комплектуючі та називає вартість.</p></div></li>
        <li><span class="steps__n">3</span><div><b>Погодження</b><p>Уточнюємо ціни, наявність, спосіб оплати та доставки.</p></div></li>
        <li><span class="steps__n">4</span><div><b>Доставка</b><p>Відвантажуємо зі складу й привозимо на об’єкт — або чекаємо на самовивіз.</p></div></li>
      </ol>
    </div>
    <div class="calc-sec__form">${leadForm('calc', { title: 'Отримати прорахунок', sub: 'Відповімо в робочий час — зазвичай того ж дня.', btn: 'Надіслати заявку', message: 'Що потрібно порахувати?', dark: true, idp: 'calc' })}</div>
  </div>
</section>

<section class="sec" aria-labelledby="promo-t">
  <div class="wrap">
    ${sectionHead('04', 'Напрями', 'Оздоблення: підлога, стіни, світло', '', 'promo-t')}
    <div class="promo">
      <a href="laminat/" class="promo__i promo__i--big reveal">
        <img src="assets/img/banners/laminate.webp" alt="Ламінат у магазині BUDOVA" width="980" height="620" loading="lazy">
        <span class="promo__body"><span class="promo__k">Ламінат і вінілова підлога</span><span class="promo__t">Ламінат <span class="promo__from">від <b>388</b> грн/м²</span></span><span class="promo__d">Ламінат, вінілова підлога та паркетна дошка для сучасної та довговічної підлоги у вашому домі.</span><span class="btn btn--y btn--sm">Обрати ${icon('arrow')}</span></span>
      </a>
      <a href="dekoratyvna-shtukaturka/" class="promo__i promo__i--dark reveal">
        <img src="assets/img/banners/plaster.webp" alt="Декоративні штукатурки Ircom Decor та Feidal" width="1200" height="592" loading="lazy">
        <span class="promo__body"><span class="promo__k">Ircom Decor · AURA · Feidal</span><span class="promo__t">Декоративні штукатурки</span><span class="promo__d">Великий вибір декоративних штукатурок для створення сучасного дизайну стін.</span></span>
      </a>
      <a href="svitylnyky/" class="promo__i reveal">
        <img src="assets/img/banners/lighting.webp" alt="Сучасні світильники" width="1200" height="584" loading="lazy">
        <span class="promo__body"><span class="promo__k">Люстри · підвіси · бра · трекові системи</span><span class="promo__t">Світильники для сучасного інтер’єру</span></span>
      </a>
    </div>
  </div>
</section>

<section class="sec sec--tint" aria-labelledby="who-t">
  <div class="wrap">
    ${sectionHead('05', 'З ким працюємо', 'Умови під ваш масштаб', '', 'who-t')}
    <div class="who">
      <article class="who__i reveal">
        ${icon('home', 'who__ico')}
        <h3>Приватним покупцям</h3>
        <p>Все необхідне для будівництва, ремонту та облаштування будинку. Консультація та допомога у підборі матеріалів.</p>
        <ul class="ticks" role="list"><li>Прорахунок кількості — безкоштовно</li><li>Самовивіз у день замовлення</li><li>Оплата готівкою, карткою або при отриманні</li></ul>
        <a href="catalog/" class="link-arrow">Обрати матеріали ${icon('arrow')}</a>
      </article>
      <article class="who__i who__i--y reveal">
        ${icon('users', 'who__ico')}
        <h3>Будівельним бригадам і гурту</h3>
        <p>Працюємо з будівельними бригадами та гуртовими клієнтами. Комплексна закупівля матеріалів в одному місці.</p>
        <ul class="ticks" role="list"><li>Індивідуальні знижки від обсягу</li><li>Безготівковий розрахунок</li><li>Доставка маніпулятором на об’єкт</li></ul>
        <button type="button" class="link-arrow" data-modal="calc">Запросити гуртову ціну ${icon('arrow')}</button>
      </article>
      <article class="who__i reveal">
        ${icon('medal', 'who__ico')}
        <h3>Учасникам бойових дій</h3>
        <p>Діють спеціальні пропозиції для учасників бойових дій. Умови уточнюйте в менеджера під час замовлення.</p>
        <ul class="ticks" role="list"><li>Спеціальні умови на покупку</li><li>Консультація з підбору</li><li>Доставка по області</li></ul>
        <button type="button" class="link-arrow" data-modal="callback">Дізнатися умови ${icon('arrow')}</button>
      </article>
    </div>
  </div>
</section>

<section class="sec" aria-labelledby="dlv-t">
  <div class="wrap">
    ${sectionHead('06', 'Доставка та оплата', 'Привеземо на об’єкт — навіть палети', `<a href="oplata-i-dostavka/" class="link-arrow">Детальніше ${icon('arrow')}</a>`, 'dlv-t')}
    <div class="dlv">
      ${DELIVERY.map((d) => `<article class="dlv__i reveal">${icon(d.icon, 'dlv__ico')}<span class="dlv__b">${d.badge}</span><h3>${d.t}</h3><p>${d.d}</p></article>`).join('')}
    </div>
    <div class="towns reveal">
      <p class="towns__t">${icon('pin')} Доставляємо в:</p>
      <ul role="list">${SITE.towns.map((t) => `<li>${t}</li>`).join('')}<li class="towns__more">та інші населені пункти регіону</li></ul>
    </div>
    <div class="pay">
      <p class="pay__t">Способи оплати</p>
      <ul role="list">${PAYMENT.map((p) => `<li>${icon(p.icon)}${p.t}</li>`).join('')}</ul>
    </div>
  </div>
</section>

<section class="sec sec--brands" aria-labelledby="br-t">
  <div class="wrap">
    ${sectionHead('07', 'Бренди', 'Перевірені виробники', '', 'br-t')}
    <ul class="brands" role="list">${brands.map((b) => `<li><img src="${b.img}" alt="${esc(b.name)}" width="${b.w}" height="${b.h}" loading="lazy"></li>`).join('')}</ul>
  </div>
</section>

<section class="sec sec--tint" aria-labelledby="faq-t">
  <div class="wrap faq-grid">
    <div>
      ${sectionHead('08', 'Питання та відповіді', 'Часті запитання', '', 'faq-t')}
      ${faqBlock(FAQ)}
    </div>
    ${contactCard()}
  </div>
</section>`;
  write('', layout({
    route: '', title: 'BUDOVA — магазин будівельних матеріалів у Заболотові | Доставка по області',
    description: 'Будова — магазин будівельних матеріалів: газобетон, утеплювач, гіпсокартон, ламінат, плитка, фарби, сайдинг та інші товари для будівництва і ремонту. Доставка по Івано-Франківській області та Україні.',
    body, jsonld: [orgLd, { '@context': 'https://schema.org', '@type': 'WebSite', url: SITE.domain + '/', potentialAction: { '@type': 'SearchAction', target: SITE.domain + '/catalog/search/?q={search_term_string}', 'query-input': 'required name=search_term_string' } }],
    bodyClass: 'is-home', preloadImg: 'assets/img/products/gazobeton-stounlight-d500-25-300200600.webp',
  }));
}

function catalogIndex() {
  const body = `
<section class="phead">
  <div class="wrap">
    <h1 class="h1">Каталог будівельних матеріалів</h1>
    <p class="phead__lead">Матеріали для ремонту, будівництва та оздоблення будинку: газобетон, OSB-плити, утеплювач, гіпсокартон, профілі, ламінат, керамограніт, фасадні матеріали, будівельні суміші та інші товари — гуртом і в роздріб.</p>
  </div>
</section>
<section class="sec sec--top0">
  <div class="wrap">
    <div class="catlist">
      ${tops.map((t) => { const img = catImg(t); const n = productsIn(t.slug).length; return `<article class="catlist__i reveal">
        <a href="../${t.slug}/" class="catlist__head">
          <span class="catlist__img">${img ? `<img src="../${img}" alt="" width="120" height="120" loading="lazy">` : icon('plug')}</span>
          <span><span class="catlist__t">${esc(t.name)}</span>${n ? `<span class="catlist__n">${n} ${plural(n, 'товар', 'товари', 'товарів')} на сайті</span>` : '<span class="catlist__n">Асортимент — під запит</span>'}</span>
          ${icon('arrow', 'catlist__go')}
        </a>
        ${t.children.length ? `<ul class="catlist__subs" role="list">${t.children.map((s) => `<li><a href="../${s}/">${esc(cats.get(s).name)}</a></li>`).join('')}</ul>` : ''}
      </article>`; }).join('')}
    </div>
  </div>
</section>
${requestBand()}
<section class="sec sec--tint">
  <div class="wrap seo">
    <h2 class="h3">Будматеріали з доставкою</h2>
    <p>У каталозі BUDOVA зручно переглядати категорії, порівнювати товари та підбирати необхідні матеріали під ваш об’єкт. Ми пропонуємо широкий вибір матеріалів для приватного та комерційного будівництва.</p>
    <p>У магазині BUDOVA ви можете купити будівельні матеріали гуртом та в роздріб. Допоможемо підібрати товар, прорахувати кількість матеріалів та організувати доставку по Івано-Франківській області.</p>
  </div>
</section>`;
  write('catalog/', layout({
    route: 'catalog/', title: 'Каталог будівельних матеріалів — ціни та товари | BUDOVA',
    description: 'Каталог будівельних матеріалів BUDOVA — газобетон, OSB-плити, утеплювач, гіпсокартон, ламінат, керамограніт, фасадні матеріали та інші товари для будівництва і ремонту.',
    body, crumbs: [{ name: 'Головна', href: '' }, { name: 'Каталог', href: 'catalog/' }],
  }));
}

function requestBand(cName) {
  return `<section class="req" aria-label="Запит на підбір">
  <div class="wrap req__in">
    <div class="req__txt">
      <p class="eyebrow">${icon('chat')} Не знайшли потрібне?</p>
      <p class="req__t">${cName ? `Сайт наповнюється товарами — частину асортименту «${esc(cName)}» ще не додано.` : 'Сайт наповнюється товарами — не весь асортимент складу є онлайн.'} Напишіть, що шукаєте — менеджер повідомить актуальну ціну та наявність.</p>
    </div>
    ${leadForm('request', { btn: 'Надіслати запит', idp: 'req' + (cName ? '-c' : '') })}
  </div>
</section>`;
}

const SEO_TEXT = {
  'budivelni-materialy': {
    h1: 'Будівельні матеріали для ремонту та будівництва',
    lead: 'Газобетон, OSB-плити, утеплювач, будівельні суміші, фарби, сайдинг та інші товари для будівельних робіт. Працюємо з роздрібними покупцями, будівельними бригадами та гуртовими замовленнями.',
    seo: `<h2 class="h3">Чому обирають BUDOVA</h2><ul class="ticks" role="list"><li>Вигідні ціни на будматеріали</li><li>Широкий асортимент товарів</li><li>Швидка доставка</li><li>Допомога у прорахунку матеріалів</li><li>Гуртові та роздрібні продажі</li></ul><h2 class="h3">Доставка будматеріалів</h2><p>Організовуємо доставку будівельних матеріалів по Івано-Франківській області. Допоможемо підібрати необхідні товари та прорахувати кількість матеріалів для вашого об’єкта. У магазині BUDOVA ви можете купити будівельні матеріали гуртом і в роздріб за вигідними цінами.</p>`,
    title: 'Будівельні матеріали купити — газобетон, OSB, утеплювач | BUDOVA',
    description: 'Купити будівельні матеріали за вигідними цінами — газобетон, OSB-плити, утеплювач, ламінат, керамограніт та інші товари для будівництва. Доставка по Івано-Франківській області. BUDOVA.',
  },
};

function categoryPage(c) {
  const chain = ancestors(c.slug);
  const top = chain[0];
  const list = productsIn(c.slug).sort((a, b) => (b.hit - a.hit) || (b.featured - a.featured));
  const siblings = c.parent ? cats.get(c.parent).children : [];
  const kids = c.children.length ? c.children : (c.level === 3 ? siblings : []);
  const seo = SEO_TEXT[c.slug];
  const r = '../';
  const nameLower = c.name.charAt(0).toLowerCase() + c.name.slice(1);
  const lead = seo?.lead || (c.children.length
    ? `${c.children.map((s) => cats.get(s).name).join(', ')}. Допоможемо підібрати, прорахуємо кількість і доставимо по Івано-Франківській області.`
    : `Підберемо ${nameLower} під ваш об’єкт, прорахуємо кількість і доставимо по Івано-Франківській області. Гуртом і в роздріб.`);
  const from = priceFrom(list);
  const sideTree = `<nav class="side" aria-label="Розділи каталогу «${esc(top.name)}»">
    <p class="side__h"><a href="${r}${top.slug}/">${esc(top.name)}</a></p>
    ${top.children.length ? `<ul role="list">${top.children.map((s) => { const sc = cats.get(s); const on = chain.some((x) => x.slug === s); return `<li><a href="${r}${s}/"${s === c.slug ? ' aria-current="page"' : ''} class="${on ? 'is-on' : ''}">${esc(sc.name)}<span>${productsIn(s).length || ''}</span></a>${on && sc.children.length ? `<ul role="list">${sc.children.map((l) => `<li><a href="${r}${l}/"${l === c.slug ? ' aria-current="page"' : ''}>${esc(cats.get(l).name)}<span>${productsIn(l).length || ''}</span></a></li>`).join('')}</ul>` : ''}</li>`; }).join('')}</ul>` : ''}
    <p class="side__h side__h--sm">Інші розділи</p>
    <ul role="list" class="side__tops">${tops.filter((t) => t.slug !== top.slug).map((t) => `<li><a href="${r}${t.slug}/">${esc(t.name)}</a></li>`).join('')}</ul>
  </nav>`;
  const body = `
<section class="phead phead--cat">
  <div class="wrap phead__grid">
    <div>
      <h1 class="h1">${esc(seo?.h1 || c.name)}</h1>
      <p class="phead__lead">${esc(lead)}</p>
      <ul class="phead__meta" role="list">
        ${list.length ? `<li><b>${list.length}</b> ${plural(list.length, 'товар', 'товари', 'товарів')} на сайті</li>` : ''}
        ${from ? `<li>Ціни від <b>${fmt(from)} грн</b></li>` : ''}
        <li>${icon('truck')} Доставка маніпулятором</li>
      </ul>
    </div>
    ${catImg(c) ? `<div class="phead__img"><img src="${r}${catImg(c)}" alt="" width="240" height="240"></div>` : ''}
  </div>
</section>
${kids.length ? `<div class="wrap"><ul class="chips" role="list" aria-label="Підрозділи">${kids.map((s) => { const k = cats.get(s); const n = productsIn(s).length; return `<li><a href="${r}${s}/" class="chip${s === c.slug ? ' is-on' : ''}"${s === c.slug ? ' aria-current="page"' : ''}>${k.img ? `<img src="${r}${k.img}" alt="" width="28" height="28" loading="lazy">` : ''}${esc(k.name)}${n ? `<span>${n}</span>` : ''}</a></li>`; }).join('')}</ul></div>` : ''}
<section class="sec sec--top0">
  <div class="wrap cat-layout">
    ${sideTree}
    <div class="cat-main">
      ${list.length ? `<div class="toolbar" data-toolbar>
        <p class="toolbar__count" aria-live="polite"><span data-count>${list.length}</span> ${plural(list.length, 'товар', 'товари', 'товарів')}</p>
        <div class="toolbar__f">
          <label class="tgl"><input type="checkbox" data-f="stock"><span>В наявності</span></label>
          <label class="tgl"><input type="checkbox" data-f="disc"><span>Зі знижкою</span></label>
          <label class="sel"><span class="sr">Сортування</span><select data-sort aria-label="Сортування">
            <option value="pop">За популярністю</option><option value="asc">Спочатку дешевші</option><option value="desc">Спочатку дорожчі</option><option value="name">За назвою</option>
          </select>${icon('chev')}</label>
        </div>
      </div>
      <div class="grid-p" data-grid>${list.map(card).join('')}</div>
      <p class="empty-f" data-empty hidden>За обраними фільтрами товарів немає. <button type="button" class="link" data-reset>Скинути фільтри</button></p>
      <p class="note">${icon('info')} Актуальні ціни та наявність уточнюйте в менеджера: <a href="${SITE.phones[0].href}">${SITE.phones[0].display}</a></p>`
      : `<div class="empty-cat">
        <div class="empty-cat__ico">${icon('layers')}</div>
        <h2 class="h3">Товари цього розділу додаємо на сайт</h2>
        <p>Асортимент «${esc(c.name)}» є в будівельному центрі, але ще наповнюється онлайн. Залиште запит — менеджер надішле актуальні ціни, наявність і допоможе з вибором.</p>
        ${leadForm('request', { btn: 'Дізнатися ціни та наявність', message: 'Що шукаєте?', idp: 'ec', ph: 'Напр.: модель, розмір, колір, потрібна кількість' })}
        <p class="empty-cat__or">або зателефонуйте: <a href="${SITE.phones[0].href}" data-track="phone">${SITE.phones[0].display}</a></p>
      </div>`}
    </div>
  </div>
</section>
${list.length ? requestBand(c.name) : `<section class="sec sec--tint"><div class="wrap">${sectionHead('', 'Поки обираєте', 'Хіти продажу BUDOVA', `<a href="${r}catalog/" class="link-arrow">Увесь каталог ${icon('arrow')}</a>`)}<div class="grid-p grid-p--scroll">${products.filter((x) => x.featured).slice(0, 4).map(card).join('')}</div></div></section>`}
${seo?.seo ? `<section class="sec sec--tint"><div class="wrap seo">${seo.seo}</div></section>` : ''}`;
  const crumbs = [{ name: 'Головна', href: '' }, { name: 'Каталог', href: 'catalog/' }, ...chain.map((x) => ({ name: x.name, href: x.slug + '/' }))];
  write(c.slug + '/', layout({
    route: c.slug + '/',
    title: seo?.title || `${c.name} — купити в Заболотові, ціни | BUDOVA`,
    description: seo?.description || `${c.name} у будівельному центрі BUDOVA. ${lead}`.slice(0, 300),
    body, crumbs,
    jsonld: list.length ? [{ '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: list.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE.domain + '/' + p.slug + '/', name: p.title })) }] : [],
  }));
}

function productPage(p) {
  const c = cats.get(p.cat);
  const chain = ancestors(p.cat);
  const r = '../';
  const pool = [p.cat, ...chain.slice(0, -1).reverse().map((x) => x.slug)];
  const related = []; for (const cs of pool) for (const x of productsIn(cs)) if (x.slug !== p.slug && !related.includes(x)) related.push(x);
  related.splice(8);
  const isArea = p.unit === 'м²';
  const block = /^(gazobeton|gazoblok)/.test(p.slug) && /(\d{2,3})[×x](\d{3})[×x](\d{3})/.exec(p.title);
  let calc = '';
  if (isArea) calc = `<div class="pcalc" data-calc="area">
      <p class="pcalc__t">${icon('ruler')} Скільки потрібно?</p>
      <div class="pcalc__row"><label for="pc-a">Площа приміщення, м²</label><input id="pc-a" type="number" min="1" step="0.1" inputmode="decimal" placeholder="напр. 18"></div>
      <label class="tgl tgl--sm"><input type="checkbox" checked data-reserve><span>Додати запас 10% на підрізку</span></label>
      <p class="pcalc__res" data-res aria-live="polite">Вкажіть площу — порахуємо кількість і вартість.</p>
      <p class="pcalc__note">Запас 5–10% або більше залежить від схеми розкладки. Точний прорахунок з урахуванням упаковок — у менеджера.</p>
    </div>`;
  if (block) {
    const [, , hh, ll] = block; // товщина × висота × довжина, мм
    calc = `<div class="pcalc" data-calc="block" data-h="${hh}" data-l="${ll}">
      <p class="pcalc__t">${icon('wall')} Скільки блоків на стіну?</p>
      <div class="pcalc__row pcalc__row--2"><div><label for="pc-l">Довжина стін, м</label><input id="pc-l" type="number" min="1" step="0.1" inputmode="decimal" placeholder="напр. 44"></div><div><label for="pc-h">Висота, м</label><input id="pc-h" type="number" min="0.5" step="0.1" inputmode="decimal" placeholder="напр. 2.8"></div></div>
      <div class="pcalc__row"><label for="pc-o">Площа вікон і дверей, м²</label><input id="pc-o" type="number" min="0" step="0.1" inputmode="decimal" placeholder="0"></div>
      <p class="pcalc__res" data-res aria-live="polite">Вкажіть розміри — порахуємо орієнтовну кількість блоків.</p>
      <p class="pcalc__note">Розрахунок за розміром блока ${hh}×${ll} мм, без запасу. Точний прорахунок разом із клеєм і армуванням — безкоштовно в менеджера.</p>
    </div>`;
  }
  const tabs = [];
  if (p.description) tabs.push(['desc', 'Опис', `<p class="lead-p">${esc(p.description.lead)}</p><p>${esc(p.description.text)}</p><h3 class="h4">Переваги</h3><ul class="ticks ticks--2" role="list">${p.description.benefits.map((b) => `<li>${esc(b)}</li>`).join('')}</ul><p>${esc(p.description.outro)}</p>`]);
  if (p.specs) tabs.push(['specs', 'Характеристики', `<table class="specs"><tbody>${p.specs.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>`]);
  tabs.push(['dlv', 'Доставка', `<ul class="dl-list" role="list">${DELIVERY.map((d) => `<li>${icon(d.icon)}<div><b>${d.t}</b> <span class="dl-list__b">${d.badge}</span><p>${d.d}</p></div></li>`).join('')}</ul><a href="${r}oplata-i-dostavka/" class="link-arrow">Більше про доставку ${icon('arrow')}</a>`]);
  tabs.push(['pay', 'Оплата', `<ul class="dl-list" role="list">${PAYMENT.map((d) => `<li>${icon(d.icon)}<div><b>${d.t}</b></div></li>`).join('')}</ul><p>Після оформлення замовлення ми зв’яжемося з вами для уточнення деталей доставки та оплати.</p>`]);
  const body = `
<section class="prod wrap">
  <div class="prod__gal">
    ${badges(p)}
    <div class="prod__img"><img src="${r}${p.image}" alt="${esc(p.title)}" width="${p.w}" height="${p.h}" fetchpriority="high"></div>
  </div>
  <div class="prod__info">
    ${p.brand ? `<p class="prod__brand">${esc(p.brand)}</p>` : ''}
    <h1 class="prod__t">${esc(p.title)}</h1>
    <div class="prod__meta">${stock(p)}${p.sku ? `<span>Артикул: ${esc(p.sku)}</span>` : ''}<a href="${r}${c.slug}/">${esc(c.name)}</a></div>
    <div class="buy" data-buy="${p.slug}">
      <p class="buy__price">${p.old ? `<s>${fmt(p.old)} грн</s>` : ''}<b>${fmt(p.price)}</b> <span>${unitStr(p)}</span>${p.old ? `<em class="bdg bdg--sale">Економія ${fmt(p.old - p.price)} грн</em>` : ''}</p>
      <div class="buy__row">
        <div class="qty" data-qty><button type="button" aria-label="Зменшити кількість" data-q="-1">${icon('minus')}</button><input type="number" min="1" value="1" inputmode="numeric" aria-label="Кількість, ${p.unit || 'шт.'}"><button type="button" aria-label="Збільшити кількість" data-q="1">${icon('plus')}</button>${p.unit ? `<span class="qty__u">${p.unit}</span>` : ''}</div>
        <button type="button" class="btn btn--y btn--lg buy__add" data-add="${p.slug}" data-with-qty>${icon('cart')} В кошик</button>
      </div>
      <button type="button" class="btn btn--line btn--block" data-quick="${p.slug}">Купити в 1 клік — без реєстрації</button>
      <p class="buy__note">${icon('info')} Ціни та наявність можуть змінюватися — менеджер підтвердить їх після замовлення.</p>
    </div>
    ${calc}
    <ul class="prod__perks" role="list">
      <li>${icon('store')}<span><b>Самовивіз — безкоштовно</b>Заболотів, вул. Відродження 41Б, у день замовлення</span></li>
      <li>${icon('crane')}<span><b>Доставка по області</b>Власним транспортом і маніпулятором</span></li>
      <li>${icon('box')}<span><b>По Україні</b>Новою поштою з урахуванням габаритів</span></li>
    </ul>
    <div class="prod__help">
      <p><b>Потрібна консультація?</b> Допоможемо з вибором і прорахуємо кількість.</p>
      <a href="${SITE.phones[0].href}" class="prod__help-tel" data-track="phone">${icon('phone')} ${SITE.phones[0].display}</a>
    </div>
  </div>
</section>
<section class="sec sec--tint sec--pt">
  <div class="wrap">
    <div class="ptabs" data-ptabs>
      <div class="tabs" role="tablist" aria-label="Інформація про товар">${tabs.map(([id, n], i) => `<button role="tab" class="tab${i === 0 ? ' is-on' : ''}" aria-selected="${i === 0}" aria-controls="pt-${id}" id="ptt-${id}"${i ? ' tabindex="-1"' : ''}>${n}</button>`).join('')}</div>
      ${tabs.map(([id, , html], i) => `<div class="ptabs__panel" role="tabpanel" id="pt-${id}" aria-labelledby="ptt-${id}"${i ? ' hidden' : ''}>${html}</div>`).join('')}
    </div>
  </div>
</section>
${related.length ? `<section class="sec"><div class="wrap">${sectionHead('', 'Дивіться також', 'Схожі товари')}<div class="grid-p grid-p--scroll">${related.map(card).join('')}</div></div></section>` : ''}
<div class="sticky-buy" data-sticky-buy hidden>
  <div class="wrap sticky-buy__in"><p class="sticky-buy__t">${esc(p.title)}</p><p class="sticky-buy__p"><b>${fmt(p.price)}</b> ${unitStr(p)}</p><button type="button" class="btn btn--y" data-add="${p.slug}">${icon('cart')} В кошик</button></div>
</div>`;
  const crumbs = [{ name: 'Головна', href: '' }, { name: 'Каталог', href: 'catalog/' }, ...chain.map((x) => ({ name: x.name, href: x.slug + '/' })), { name: p.title, href: p.slug + '/' }];
  write(p.slug + '/', layout({
    route: p.slug + '/',
    title: p.seo?.title || `${p.title} — купити, ціна ${fmt(p.price)} грн | BUDOVA`,
    description: p.seo?.description || `${p.title} за ціною ${fmt(p.price)} ${unitStr(p)} у будівельному центрі BUDOVA. Самовивіз у Заболотові, доставка маніпулятором по Івано-Франківській області, Нова пошта по Україні.`,
    body, crumbs, ogImage: p.image, preloadImg: p.image, bodyClass: 'is-product',
    jsonld: [{ '@context': 'https://schema.org', '@type': 'Product', name: p.title, image: SITE.domain + '/' + p.image, sku: p.sku, brand: p.brand ? { '@type': 'Brand', name: p.brand } : undefined, category: c.name,
      offers: { '@type': 'Offer', priceCurrency: 'UAH', price: p.price, availability: p.inStock ? 'https://schema.org/InStock' : p.avail ? 'https://schema.org/PreOrder' : 'https://schema.org/LimitedAvailability', url: SITE.domain + '/' + p.slug + '/' } }],
  }));
}

function aktsii() {
  const deals = products.filter((p) => p.discountPct || p.sale).sort((a, b) => b.discountPct - a.discountPct);
  const types = ['Сезонні акції на будівельні матеріали', 'Знижки на окремі колекції ламінату та плитки', 'Спеціальні пропозиції від виробників', 'Розпродаж складських залишків', 'Акції на окремі декори та моделі товарів', 'Індивідуальні знижки залежно від обсягу замовлення', 'Спеціальні умови комплексної закупівлі матеріалів', 'Акційні пропозиції з доставкою на окремі товари'];
  const body = `
<section class="phead phead--y">
  <div class="wrap phead__grid">
    <div>
      <p class="eyebrow">${icon('percent')} Акції та розпродаж</p>
      <h1 class="h1">Акції та знижки на будівельні матеріали</h1>
      <p class="phead__lead">Актуальні спеціальні пропозиції, сезонні знижки та товари за вигідними цінами — для будівництва, ремонту й оновлення інтер’єру.</p>
    </div>
    <div class="phead__badge" aria-hidden="true"><span>до</span><b>−${Math.max(...deals.map((d) => d.discountPct))}%</b></div>
  </div>
</section>
<section class="sec sec--top0">
  <div class="wrap">
    <div class="grid-p">${deals.map(card).join('')}</div>
    <p class="note">${icon('info')} Акційні пропозиції можуть бути обмежені терміном дії або кількістю товару на складі. Ціни вказані на момент публікації та можуть змінюватися.</p>
  </div>
</section>
${ticker(['Ламінат зі знижкою', 'SPC та вінілова підлога', 'Акційна плитка та керамограніт', 'Сайдинг і софіти', 'Сантехніка', 'Світильники та люстри'], false)}
<section class="sec">
  <div class="wrap split">
    <div>
      ${sectionHead('01', 'Які бувають пропозиції', 'Як заощадити на закупівлі')}
      <p class="muted">Будівництво будинку або ремонт квартири потребують значних витрат. Тому важливо правильно планувати закупівлю та використовувати можливість придбати товари за спеціальними цінами.</p>
    </div>
    <ul class="numlist" role="list">${types.map((t, i) => `<li><span>${String(i + 1).padStart(2, '0')}</span>${t}</li>`).join('')}</ul>
  </div>
</section>
<section class="sec sec--tint">
  <div class="wrap">
    ${sectionHead('02', 'Поради', 'На що зважати, купуючи за акцією')}
    <div class="tips">
      <article class="tips__i reveal"><h3>${icon('layers')} Ламінат і підлога</h3><p>Звертайте увагу не лише на акційну ціну, а й на клас зносостійкості, тип замкової системи, вологостійкість та призначення моделі. Консультанти розрахують кількість упаковок і підберуть підкладку.</p><a class="link-arrow" href="../laminat/">До ламінату ${icon('arrow')}</a></article>
      <article class="tips__i reveal"><h3>${icon('grid')} Плитка та керамограніт</h3><p>Перевірте наявність потрібної кількості, виробничу партію, калібр, тон і сорт. Передбачте запас 5–10% або більше — залежно від схеми розкладки.</p><a class="link-arrow" href="../plitka-keramogranit/">До плитки ${icon('arrow')}</a></article>
      <article class="tips__i reveal"><h3>${icon('wall')} Фасад і загальнобуд</h3><p>Слідкуйте за пропозиціями на газобетон, цемент, утеплювачі, сайдинг і металопрокат. Для великих замовлень — індивідуальна ціна залежно від обсягу.</p><a class="link-arrow" href="../budivelni-materialy/">До будматеріалів ${icon('arrow')}</a></article>
    </div>
  </div>
</section>
<section class="sec">
  <div class="wrap faq-grid">
    <div>${sectionHead('03', 'Питання', 'Про акції та знижки')}${faqBlock(FAQ.filter((_, i) => [0, 4, 6, 3].includes(i)))}</div>
    <div class="side-cta">
      <p class="eyebrow">${icon('percent')} Велике замовлення?</p>
      <p class="side-cta__t">Запросіть індивідуальну ціну</p>
      <p>Для комплексних і гуртових закупівель рахуємо пропозицію залежно від обсягу.</p>
      ${leadForm('wholesale', { btn: 'Отримати пропозицію', message: 'Перелік або обсяг матеріалів', idp: 'ws', ph: 'Напр.: ламінат 32 клас — 120 м², керамограніт 60×60 — 45 м²' })}
    </div>
  </div>
</section>`;
  write('aktsii/', layout({ route: 'aktsii/', title: 'Акції та знижки на будівельні матеріали | BUDOVA',
    description: 'Акції та знижки в будівельному центрі «Будова». Ламінат, плитка, сантехніка, освітлення та будматеріали за вигідними цінами. Замовляйте з доставкою!',
    body, crumbs: [{ name: 'Головна', href: '' }, { name: 'Акції', href: 'aktsii/' }] }));
}

function proNas() {
  const range = [['gazobeton', 'Газобетон та газоблок'], ['plitka-keramogranit', 'Плитка та керамограніт'], ['pidlohovi-pokryttia', 'Ламінат і вінілова підлога'], ['santekhnika', 'Сантехніка'], ['utepliuvach', 'Утеплювач та мінвата'], ['osb-plita', 'OSB-плити'], ['saiding', 'Сайдинг та фасадні матеріали'], ['metaloprokat-armatura-sitka', 'Металопрокат та огорожі'], ['budivelni-sumishi', 'Будівельні суміші та супутні товари']];
  const body = `
<section class="phead">
  <div class="wrap about-hero">
    <div>
      <p class="eyebrow">Про нас</p>
      <h1 class="h1">BUDOVA — магазин будматеріалів в Івано-Франківській області</h1>
    </div>
    <p class="phead__lead">Будівельний центр у Заболотові, де можна придбати все необхідне для будівництва, ремонту та облаштування будинку. Постійно оновлюємо асортимент і пропонуємо актуальні товари для будівництва й ремонту.</p>
  </div>
</section>
<section class="sec sec--top0">
  <div class="wrap">
    <div class="about-offer">
      ${ADVANTAGES.map((a, i) => `<article class="about-offer__i reveal"><span class="about-offer__n">${String(i + 1).padStart(2, '0')}</span>${icon(a.icon, 'about-offer__ico')}<h2 class="h4">${a.t}</h2><p>${a.d}</p></article>`).join('')}
    </div>
  </div>
</section>
<section class="sec sec--tint">
  <div class="wrap">
    ${sectionHead('01', 'Асортимент', 'Що можна купити в BUDOVA')}
    <ul class="range" role="list">${range.map(([s, n]) => { const c = cats.get(s); return `<li><a href="../${s}/" class="range__i reveal">${catImg(c) ? `<img src="../${catImg(c)}" alt="" width="72" height="72" loading="lazy">` : ''}<span>${n}</span>${icon('arrow')}</a></li>`; }).join('')}</ul>
  </div>
</section>
<section class="sec">
  <div class="wrap split">
    <div>
      ${sectionHead('02', 'Клієнти', 'Працюємо з усіма, хто будує')}
      <p class="muted">Ми працюємо як з роздрібними покупцями, так і з будівельними бригадами та гуртовими клієнтами. Для учасників бойових дій діють спеціальні пропозиції.</p>
      <ul class="ticks" role="list"><li>вигідні ціни</li><li>швидке відвантаження</li><li>консультація та допомога у підборі матеріалів</li><li>доставка будматеріалів по Івано-Франківській області</li></ul>
    </div>
    ${contactCard()}
  </div>
</section>
<section class="sec sec--dark">
  <div class="wrap">
    <p class="eyebrow eyebrow--y">${icon('truck')} Географія доставки</p>
    <p class="big-quote">Доставляємо замовлення у Заболотів, Коломию, Снятин, Городенку, Косів, Івано-Франківськ та інші населені пункти області.</p>
    <a href="../oplata-i-dostavka/" class="btn btn--y">Умови доставки ${icon('arrow')}</a>
  </div>
</section>`;
  write('pro-nas/', layout({ route: 'pro-nas/', title: 'BUDOVA — магазин будматеріалів | Заболотів, Коломия, Снятин, Івано-Франківськ',
    description: 'BUDOVA — магазин будматеріалів у Заболотові. Газобетон, плитка, ламінат, сантехніка, утеплення та сайдинг. Доставка у Коломию, Снятин, Івано-Франківськ та по області.',
    body, crumbs: [{ name: 'Головна', href: '' }, { name: 'Про нас', href: 'pro-nas/' }], jsonld: [orgLd] }));
}

function delivery() {
  const body = `
<section class="phead">
  <div class="wrap">
    <p class="eyebrow">Покупцям</p>
    <h1 class="h1">Оплата та доставка</h1>
    <p class="phead__lead">Зручні способи оплати та швидка доставка будматеріалів по Івано-Франківській області та Україні. Швидке відвантаження товару зі складу.</p>
  </div>
</section>
<section class="sec sec--top0">
  <div class="wrap">
    <h2 class="h2 h2--sm">Способи доставки</h2>
    <div class="dlv dlv--page">${DELIVERY.map((d) => `<article class="dlv__i reveal">${icon(d.icon, 'dlv__ico')}<span class="dlv__b">${d.badge}</span><h3>${d.t}</h3><p>${d.d}</p></article>`).join('')}</div>
    <div class="towns reveal"><p class="towns__t">${icon('pin')} Доставляємо по Івано-Франківській та Чернівецькій областях:</p><ul role="list">${SITE.towns.map((t) => `<li>${t}</li>`).join('')}<li class="towns__more">та інші населені пункти</li></ul></div>
    <p class="note">${icon('info')} Вартість і терміни доставки залежать від категорії товару, обсягу замовлення та адреси отримання. Для окремих акційних пропозицій можуть діяти спеціальні умови.</p>
  </div>
</section>
<section class="sec sec--tint">
  <div class="wrap">
    <h2 class="h2 h2--sm">Способи оплати</h2>
    <ul class="paycards" role="list">${PAYMENT.map((p) => `<li class="reveal">${icon(p.icon)}<span>${p.t}</span></li>`).join('')}</ul>
  </div>
</section>
<section class="sec">
  <div class="wrap">
    ${sectionHead('', 'Як це працює', 'Від замовлення до об’єкта')}
    <ol class="steps steps--row" role="list">
      <li><span class="steps__n">1</span><div><b>Замовлення</b><p>Оформіть на сайті, у 1 клік або телефоном.</p></div></li>
      <li><span class="steps__n">2</span><div><b>Дзвінок менеджера</b><p>Уточнюємо деталі доставки та оплати.</p></div></li>
      <li><span class="steps__n">3</span><div><b>Відвантаження</b><p>Швидко збираємо замовлення на складі.</p></div></li>
      <li><span class="steps__n">4</span><div><b>Отримання</b><p>Самовивіз, наш транспорт, маніпулятор або Нова пошта.</p></div></li>
    </ol>
  </div>
</section>
<section class="sec sec--tint">
  <div class="wrap faq-grid">
    <div>${sectionHead('', 'Питання', 'Про доставку')}${faqBlock(FAQ.filter((_, i) => [2, 3, 0].includes(i)))}</div>
    <div class="side-cta">
      <p class="eyebrow">${icon('truck')} Розрахунок доставки</p>
      <p class="side-cta__t">Дізнайтеся вартість доставки до вашого об’єкта</p>
      ${leadForm('delivery', { btn: 'Розрахувати доставку', message: 'Населений пункт і що потрібно привезти', idp: 'dl', ph: 'Напр.: Коломия, 2 палети газоблоку та 20 мішків цементу' })}
    </div>
  </div>
</section>`;
  write('oplata-i-dostavka/', layout({ route: 'oplata-i-dostavka/', title: 'Оплата і доставка будматеріалів | BUDOVA',
    description: 'BUDOVA — доставка будматеріалів по Івано-Франківській області. Газобетон, плитка, ламінат, OSB, утеплювач та інші товари. Оплата готівкою, карткою або при отриманні.',
    body, crumbs: [{ name: 'Головна', href: '' }, { name: 'Оплата і доставка', href: 'oplata-i-dostavka/' }] }));
}

function contacts() {
  const body = `
<section class="phead">
  <div class="wrap">
    <p class="eyebrow">Контакти</p>
    <h1 class="h1">Контакти магазину BUDOVA</h1>
    <p class="phead__lead">Працюємо для клієнтів із Заболотова, Коломиї, Снятина, Косова та всієї Івано-Франківської області.</p>
  </div>
</section>
<section class="sec sec--top0">
  <div class="wrap contacts">
    <div class="contacts__cards">
      <article class="cbox cbox--y"><p class="cbox__k">${icon('phone')} Телефони</p>${SITE.phones.map((p) => `<a href="${p.href}" class="cbox__big" data-track="phone">${p.display}</a>`).join('')}<button type="button" class="btn btn--dark btn--sm" data-modal="callback">Замовити дзвінок</button></article>
      <article class="cbox"><p class="cbox__k">${icon('pin')} Адреса</p><p class="cbox__v">Будівельний центр BUDOVA<br>${SITE.address.full}</p><a href="${SITE.address.mapsUrl}" target="_blank" rel="noopener" class="link-arrow">Прокласти маршрут ${icon('arrow')}</a></article>
      <article class="cbox"><p class="cbox__k">${icon('clock')} Графік роботи</p><dl class="hours">${SITE.hours.map((h) => `<div><dt>${h.d}</dt><dd>${h.t}</dd></div>`).join('')}</dl></article>
      <article class="cbox"><p class="cbox__k">${icon('chat')} Соцмережі</p><div class="cbox__soc">${SITE.socials.map((s) => `<a href="${s.href}" target="_blank" rel="noopener">${icon(s.icon)} ${s.name}</a>`).join('')}</div></article>
    </div>
    <div class="map" data-map="${esc(SITE.address.embedUrl)}">
      <div class="map__ph">
        ${icon('pin', 'map__pin')}
        <p><b>${SITE.address.locality}, ${SITE.address.street}</b></p>
        <button type="button" class="btn btn--dark" data-map-load>Показати карту</button>
        <a href="${SITE.address.mapsUrl}" target="_blank" rel="noopener" class="link">Відкрити в Google Maps</a>
      </div>
    </div>
  </div>
</section>
<section class="sec sec--tint">
  <div class="wrap split">
    <div>
      ${sectionHead('', 'У нас ви можете придбати', 'Асортимент складу')}
      <ul class="ticks ticks--2" role="list"><li>газобетонні блоки</li><li>ОСБ плити</li><li>утеплення (мінвата, пінопласт)</li><li>ламінат та вінілову підлогу</li><li>керамограніт та плитку</li><li>сантехніку</li><li>освітлення</li><li>фасадні матеріали</li></ul>
    </div>
    <div class="side-cta">
      <p class="eyebrow">${icon('chat')} Напишіть нам</p>
      <p class="side-cta__t">Задайте питання менеджеру</p>
      ${leadForm('question', { btn: 'Надіслати', message: 'Ваше питання', idp: 'ct', ph: 'Що вас цікавить?' })}
    </div>
  </div>
</section>`;
  write('kontaktna-informatsiya/', layout({ route: 'kontaktna-informatsiya/', title: 'Контакти BUDOVA – магазин будівельних матеріалів у Заболотові',
    description: 'Контактна інформація магазину будівельних матеріалів BUDOVA. Адреса складу в Заболотові, телефон, графік роботи. Газобетон, ОСБ плити, утеплення, ламінат, плитка та інші будматеріали.',
    body, crumbs: [{ name: 'Головна', href: '' }, { name: 'Контакти', href: 'kontaktna-informatsiya/' }], jsonld: [orgLd] }));
}

function prorakhunok() {
  const what = [['gazobeton', 'Стіни та перегородки', 'Газобетон, цегла, керамоблок, клей для кладки'], ['utepliuvach', 'Утеплення', 'Мінвата, пінопласт, XPS, сітка, паробар’єр'], ['saiding', 'Фасад', 'Сайдинг, фасадні матеріали та комплектуючі'], ['laminat', 'Підлога', 'Ламінат, SPC, підкладка'], ['plitka-keramogranit', 'Плитка', 'Керамограніт різних форматів із запасом на розкладку'], ['hipsokartonni-systemy', 'Гіпсокартон', 'Листи, профіль, кріплення та підвіси']];
  const body = `
<section class="hero hero--calc">
  <div class="wrap hero__grid">
    <div class="hero__main">
      <p class="eyebrow hero__eyebrow"><span class="dot"></span>Безкоштовна послуга</p>
      <h1 class="hero__h1">Прорахуємо <mark>кількість і вартість</mark> матеріалів</h1>
      <p class="hero__lead">Не знаєте, скільки матеріалів потрібно для будинку чи ремонту? Консультанти BUDOVA визначать кількість, підберуть комплектуючі та розрахують орієнтовну вартість з урахуванням актуальних спеціальних пропозицій.</p>
      <ul class="hero__facts" role="list">
        <li>${icon('check')}<span><b>Безкоштовно</b> і без зобов’язань</span></li>
        <li>${icon('percent')}<span><b>Знижки</b> від обсягу замовлення</span></li>
        <li>${icon('truck')}<span><b>Доставка</b> на об’єкт маніпулятором</span></li>
      </ul>
    </div>
    <aside class="hero__form" aria-labelledby="pf-t">
      <div class="hero__form-tag">${icon('calc')} Заявка на прорахунок</div>
      <h2 class="hero__form-t" id="pf-t">Опишіть ваш об’єкт</h2>
      <p class="hero__form-d">Розміри, проєкт або перелік матеріалів — менеджер передзвонить і уточнить деталі.</p>
      ${leadForm('calc', { btn: 'Отримати прорахунок', message: 'Що будуєте або ремонтуєте?', idp: 'pr' })}
    </aside>
  </div>
</section>
<section class="sec">
  <div class="wrap">
    ${sectionHead('01', 'Що рахуємо', 'Комплексно — на всі етапи робіт')}
    <ul class="what" role="list">${what.map(([s, t, d]) => { const c = cats.get(s); return `<li class="what__i reveal">${catImg(c) ? `<img src="../${catImg(c)}" alt="" width="88" height="88" loading="lazy">` : ''}<div><h3>${t}</h3><p>${d}</p><a href="../${s}/" class="link-arrow">Переглянути товари ${icon('arrow')}</a></div></li>`; }).join('')}</ul>
  </div>
</section>
<section class="calc-sec">
  <div class="wrap">
    <p class="eyebrow eyebrow--y"><span class="eyebrow__n">02</span>Як це працює</p>
    <h2 class="h2 h2--w">Чотири кроки — і матеріали на об’єкті</h2>
    <ol class="steps steps--row steps--dark" role="list">
      <li><span class="steps__n">1</span><div><b>Заявка</b><p>Залиште номер, розміри або перелік.</p></div></li>
      <li><span class="steps__n">2</span><div><b>Прорахунок</b><p>Рахуємо кількість і підбираємо комплектуючі.</p></div></li>
      <li><span class="steps__n">3</span><div><b>Пропозиція</b><p>Називаємо вартість і умови доставки.</p></div></li>
      <li><span class="steps__n">4</span><div><b>Доставка</b><p>Відвантажуємо та привозимо на об’єкт.</p></div></li>
    </ol>
  </div>
</section>
<section class="sec sec--tint">
  <div class="wrap faq-grid">
    <div>${sectionHead('03', 'Питання', 'Про прорахунок')}${faqBlock(FAQ.filter((_, i) => [1, 4, 3, 5].includes(i)))}</div>
    ${contactCard()}
  </div>
</section>`;
  write('prorakhunok/', layout({ route: 'prorakhunok/', title: 'Безкоштовний прорахунок будівельних матеріалів | BUDOVA',
    description: 'Безкоштовно прорахуємо кількість і вартість будматеріалів для будинку чи ремонту: газобетон, утеплення, фасад, підлога, плитка. Доставка маніпулятором по Івано-Франківській області.',
    body, crumbs: [{ name: 'Головна', href: '' }, { name: 'Безкоштовний прорахунок', href: 'prorakhunok/' }] }));
}

function checkout() {
  const body = `
<section class="phead phead--sm"><div class="wrap"><h1 class="h1">Кошик</h1></div></section>
<section class="sec sec--top0">
  <div class="wrap co" data-checkout>
    <div class="co__main">
      <div class="co__items" data-cart-items aria-live="polite"></div>
      <div class="co__empty" data-cart-empty hidden>
        ${icon('cart', 'co__empty-ico')}
        <h2 class="h3">Кошик порожній</h2>
        <p>Додайте товари з каталогу — або надішліть нам перелік матеріалів, і ми порахуємо все за вас.</p>
        <div class="co__empty-a"><a href="../catalog/" class="btn btn--y">Перейти до каталогу</a><button type="button" class="btn btn--line" data-modal="calc">Надіслати перелік</button></div>
      </div>
      <form class="form co__form" data-lead="order" novalidate data-cart-form hidden>
        <h2 class="h3">Оформлення замовлення</h2>
        <fieldset><legend>Контактні дані</legend>
          <div class="form__row">${nameField('co-name')}${phoneField('co-phone')}</div>
        </fieldset>
        <fieldset><legend>Спосіб отримання</legend>
          <div class="radios">
            ${DELIVERY.map((d, i) => `<label class="radio"><input type="radio" name="delivery" value="${d.t}"${i === 0 ? ' checked' : ''}><span class="radio__b">${icon(d.icon)}<b>${d.t}</b><small>${d.badge}</small></span></label>`).join('')}
          </div>
          <div class="fld" data-addr hidden><label for="co-addr">Населений пункт та адреса</label><input id="co-addr" name="address" type="text" autocomplete="street-address" placeholder="Напр.: Коломия, вул. ..."></div>
        </fieldset>
        <fieldset><legend>Оплата</legend>
          <div class="radios radios--sm">${PAYMENT.map((p, i) => `<label class="radio"><input type="radio" name="payment" value="${p.t}"${i === 0 ? ' checked' : ''}><span class="radio__b">${icon(p.icon)}<b>${p.t}</b></span></label>`).join('')}</div>
        </fieldset>
        <div class="fld"><label for="co-msg">Коментар до замовлення</label><textarea id="co-msg" name="message" rows="3" placeholder="Зручний час дзвінка, потреба в маніпуляторі тощо"></textarea></div>
        <input type="hidden" name="items">
      </form>
    </div>
    <aside class="co__sum" data-cart-sum hidden>
      <p class="co__sum-t">Ваше замовлення</p>
      <dl><div><dt>Товарів</dt><dd data-sum-count>0</dd></div><div><dt>Доставка</dt><dd>за тарифом / безкоштовно при самовивозі</dd></div></dl>
      <p class="co__total"><span>Разом</span><b data-sum-total>0 грн</b></p>
      <button type="button" class="btn btn--y btn--lg btn--block" data-co-submit>Оформити замовлення</button>
      <p class="form__note">Після оформлення ми зв’яжемося з вами для уточнення деталей доставки та оплати. Ціни підтверджує менеджер. <a href="../privacypolicy/">Угода користувача</a>.</p>
    </aside>
  </div>
</section>`;
  write('checkout/', layout({ route: 'checkout/', title: 'Кошик — оформлення замовлення | BUDOVA', description: 'Оформлення замовлення будівельних матеріалів у BUDOVA.', body, noindex: true,
    crumbs: [{ name: 'Головна', href: '' }, { name: 'Кошик', href: 'checkout/' }], bodyClass: 'is-checkout' }));
}

function thanks() {
  const body = `
<section class="thanks">
  <div class="wrap thanks__in">
    <div class="thanks__ico">${icon('check')}</div>
    <h1 class="h1">Дякуємо! Заявку отримано</h1>
    <p class="phead__lead" data-thanks-text>Менеджер BUDOVA зв’яжеться з вами найближчим часом у робочий час: ${SITE.hours.map((h) => `${h.d} ${h.t}`).join(', ')}.</p>
    <p>Якщо питання термінове — телефонуйте: <a href="${SITE.phones[0].href}" class="thanks__tel">${SITE.phones[0].display}</a></p>
    <div class="thanks__a"><a href="../catalog/" class="btn btn--y btn--lg">Продовжити покупки</a><a href="../" class="btn btn--line btn--lg">На головну</a></div>
  </div>
</section>`;
  write('dyakuyemo/', layout({ route: 'dyakuyemo/', title: 'Дякуємо за заявку | BUDOVA', description: 'Заявку отримано. Менеджер BUDOVA зв’яжеться з вами.', body, noindex: true }));
}

function search() {
  const body = `
<section class="phead phead--sm"><div class="wrap"><h1 class="h1" data-search-title>Пошук по каталогу</h1>
  <form class="search search--page" action="./" method="get" role="search"><label class="sr" for="q2">Пошук товарів</label>${icon('search', 'search__ico')}<input id="q2" name="q" type="search" placeholder="Що шукаєте?" autocomplete="off"><button class="search__btn" type="submit">Знайти</button></form>
</div></section>
<section class="sec sec--top0"><div class="wrap">
  <div class="chips-wrap" data-search-cats></div>
  <div class="grid-p" data-search-grid></div>
  <div class="empty-cat" data-search-empty hidden>
    <div class="empty-cat__ico">${icon('search')}</div>
    <h2 class="h3">Нічого не знайдено на сайті</h2>
    <p>Сайт наповнюється товарами, тож потрібна позиція може бути на складі. Залиште запит — менеджер повідомить ціну та наявність.</p>
    ${leadForm('request', { btn: 'Дізнатися ціну та наявність', message: 'Що шукаєте?', idp: 'srch', ph: 'Назва товару, розмір, кількість' })}
  </div>
</div></section>`;
  write('catalog/search/', layout({ route: 'catalog/search/', title: 'Пошук по каталогу | BUDOVA', description: 'Пошук будівельних матеріалів у каталозі BUDOVA.', body, noindex: true,
    crumbs: [{ name: 'Головна', href: '' }, { name: 'Каталог', href: 'catalog/' }, { name: 'Пошук', href: 'catalog/search/' }] }));
}

function privacyPage() {
  const lines = privacy.split('\n').map((l) => l.trim()).filter((l) => l && l !== '\u00a0');
  let html = ''; let inToc = false; let tocItems = [];
  for (const l of lines) {
    if (l === 'Зміст') { inToc = true; continue; }
    if (inToc) { if (/^1\. /.test(l)) { inToc = false; html += `<nav class="toc" aria-label="Зміст"><p class="toc__t">Зміст</p><ol>${tocItems.map((t, i) => `<li><a href="#s${i + 1}">${esc(t)}</a></li>`).join('')}</ol></nav>`; } else { tocItems.push(l); continue; } }
    const m = /^(\d+)\. (.+)$/.exec(l);
    if (m) html += `<h2 class="h3" id="s${m[1]}">${esc(l)}</h2>`;
    else if (l.startsWith('Положення')) html += `<p class="lead-p">${esc(l)}</p>`;
    else html += `<p>${esc(l)}</p>`;
  }
  const body = `<section class="phead phead--sm"><div class="wrap"><h1 class="h1">Угода користувача</h1></div></section><section class="sec sec--top0"><div class="wrap prose">${html}</div></section>`;
  write('privacypolicy/', layout({ route: 'privacypolicy/', title: 'Угода користувача | BUDOVA', description: 'Положення про обробку і захист персональних даних у базах персональних даних, володільцем яких є продавець — BUDOVA.', body,
    crumbs: [{ name: 'Головна', href: '' }, { name: 'Угода користувача', href: 'privacypolicy/' }] }));
}

function notFound() {
  const body = `<section class="thanks"><div class="wrap thanks__in"><p class="nf">404</p><h1 class="h1">Сторінку не знайдено</h1><p class="phead__lead">Можливо, її перенесли. Скористайтеся пошуком або перейдіть до каталогу.</p>
  <form class="search search--page" action="catalog/search/" method="get" role="search"><label class="sr" for="q3">Пошук товарів</label>${icon('search', 'search__ico')}<input id="q3" name="q" type="search" placeholder="Що шукаєте?"><button class="search__btn" type="submit">Знайти</button></form>
  <div class="thanks__a"><a href="catalog/" class="btn btn--y btn--lg">До каталогу</a><a href="./" class="btn btn--line btn--lg">На головну</a></div></div></section>`;
  let html = layout({ route: '404.html', title: 'Сторінку не знайдено | BUDOVA', description: 'Сторінку не знайдено.', body, noindex: true });
  // 404 віддається з будь-якого шляху — виставляємо <base> на корінь сайту
  html = html.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n<script>(function(){var p=location.pathname.split('/');var b=/github\\.io$/.test(location.hostname)&&p.length>2?'/'+p[1]+'/':'/';document.write('<base href="'+b+'">');})();</script>`);
  write('404.html', html);
}

function dataJs() {
  const data = {
    products: products.map((p) => ({ s: p.slug, t: p.title, p: p.price, o: p.old, u: p.unit, i: p.image, a: p.avail, c: p.cat, d: p.discountPct, h: p.hit })),
    cats: [...cats.values()].map((c) => ({ s: c.slug, n: c.name, p: c.parent })),
  };
  fs.mkdirSync(path.join(ROOT, 'assets/js'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'assets/js/catalog-data.js'), `/* Згенеровано _src/build.mjs */\nwindow.BUDOVA_DATA=${JSON.stringify(data)};\n`);
}

function sitemap() {
  const urls = pages.filter((p) => !['checkout/', 'dyakuyemo/', 'catalog/search/', '404.html'].includes(p));
  fs.writeFileSync(path.join(ROOT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${SITE.domain}/${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  fs.writeFileSync(path.join(ROOT, 'robots.txt'), `User-agent: *\nDisallow: /checkout/\nDisallow: /dyakuyemo/\nDisallow: /catalog/search/\nSitemap: ${SITE.domain}/sitemap.xml\n`);
}

// ---------- run ----------
home(); catalogIndex();
for (const c of cats.values()) categoryPage(c);
for (const p of products) productPage(p);
aktsii(); proNas(); delivery(); contacts(); prorakhunok(); checkout(); thanks(); search(); privacyPage(); notFound();
dataJs(); sitemap();
console.log(`Built ${pages.length} pages`);
