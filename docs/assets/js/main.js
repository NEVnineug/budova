/* BUDOVA — інтерактив сайту. Без залежностей. */
(function () {
  'use strict';
  var doc = document, body = doc.body;
  var ROOT = body.getAttribute('data-root') || '';
  var CFG = window.BUDOVA_CONFIG || {};
  var DATA = window.BUDOVA_DATA || { products: [], cats: [] };
  var BY = {}; DATA.products.forEach(function (p) { BY[p.s] = p; });
  var CATS = {}; DATA.cats.forEach(function (c) { CATS[c.s] = c; });
  var $ = function (s, c) { return (c || doc).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); };
  window.dataLayer = window.dataLayer || [];
  var track = function (ev, extra) { var o = { event: ev }; for (var k in extra) o[k] = extra[k]; window.dataLayer.push(o); };
  var fmt = function (n) { return Math.round(n).toLocaleString('uk-UA').replace(/\s/g, '\u00a0'); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var icon = function (n) { return '<svg class="ico" aria-hidden="true" focusable="false"><use href="#i-' + n + '"/></svg>'; };
  var unitStr = function (p) { return p.u ? 'грн/' + p.u : 'грн'; };

  /* ---------- GTM (опційно) ---------- */
  if (CFG.gtmId) {
    track('gtm.js', { 'gtm.start': Date.now() });
    var g = doc.createElement('script'); g.async = true; g.src = 'https://www.googletagmanager.com/gtm.js?id=' + encodeURIComponent(CFG.gtmId); doc.head.appendChild(g);
  }
  doc.addEventListener('click', function (e) { var t = e.target.closest('[data-track="phone"], a[href^="tel:"]'); if (t) track('phone_click', { phone: t.getAttribute('href') }); });

  /* ---------- sticky header ---------- */
  var hdr = $('#hdr');
  var onScroll = function () { if (hdr) hdr.classList.toggle('is-stuck', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- scroll lock & focus helpers ---------- */
  var lockCount = 0;
  var lock = function (on) { lockCount += on ? 1 : -1; if (lockCount < 0) lockCount = 0; doc.documentElement.style.overflow = lockCount ? 'hidden' : ''; };
  var focusables = function (el) { return $$('a[href], button:not([disabled]), input:not([type=hidden]), select, textarea, [tabindex]:not([tabindex="-1"])', el).filter(function (x) { return x.offsetParent !== null; }); };
  var trap = function (el, e) {
    if (e.key !== 'Tab') return; var f = focusables(el); if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  /* ---------- mega menu ---------- */
  var mega = $('#mega'), megaBtn = $('[data-mega-toggle]');
  var setMega = function (open) {
    if (!mega || !megaBtn) return;
    mega.hidden = !open; megaBtn.setAttribute('aria-expanded', String(open));
  };
  if (megaBtn) megaBtn.addEventListener('click', function () { setMega(mega.hidden); });
  var showPanel = function (slug) {
    $$('.mega__top', mega).forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('data-mega') === slug); });
    $$('.mega__panel', mega).forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== slug; });
  };
  $$('.mega__top').forEach(function (a) {
    var t; var go = function () { showPanel(a.getAttribute('data-mega')); };
    a.addEventListener('mouseenter', function () { t = setTimeout(go, 70); });
    a.addEventListener('mouseleave', function () { clearTimeout(t); });
    a.addEventListener('focus', go);
  });
  doc.addEventListener('click', function (e) { if (mega && !mega.hidden && !e.target.closest('#mega, [data-mega-toggle]')) setMega(false); });

  /* ---------- drawer ---------- */
  var drawer = $('#drawer'), drawerReturn;
  var setDrawer = function (open, from) {
    if (!drawer) return;
    if (open) { drawerReturn = from; drawer.hidden = false; lock(true); var x = $('.drawer__x', drawer); x && x.focus(); }
    else if (!drawer.hidden) { drawer.hidden = true; lock(false); drawerReturn && drawerReturn.focus && drawerReturn.focus(); }
    $$('[data-drawer-open]').forEach(function (b) { b.setAttribute('aria-expanded', String(open)); });
  };
  doc.addEventListener('click', function (e) {
    var o = e.target.closest('[data-drawer-open]'); if (o) { setDrawer(true, o); return; }
    if (e.target.closest('[data-drawer-close]')) setDrawer(false);
  });
  if (drawer) drawer.addEventListener('keydown', function (e) { trap($('.drawer__panel', drawer), e); });

  /* ---------- modals ---------- */
  var openModal = null, modalReturn = null;
  var showModal = function (id, from) {
    var m = $('#modal-' + id); if (!m) return;
    if (openModal) closeModal();
    setDrawer(false);
    resetModal(m);
    m.hidden = false; openModal = m; modalReturn = from || doc.activeElement; lock(true);
    var f = $('input:not([type=hidden]), textarea', m) || $('.modal__x', m);
    setTimeout(function () { f && f.focus(); }, 30);
    track('modal_open', { modal: id });
  };
  var closeModal = function () {
    if (!openModal) return; openModal.hidden = true; openModal = null; lock(false);
    modalReturn && modalReturn.focus && modalReturn.focus();
  };
  var resetModal = function (m) {
    var ok = $('.modal-ok', m); if (ok) ok.remove();
    $$('form', m).forEach(function (f) { f.hidden = false; f.classList.remove('is-sent'); });
    $$('.modal__d, .quick-prod', m).forEach(function (x) { x.hidden = false; });
  };
  doc.addEventListener('click', function (e) {
    var b = e.target.closest('[data-modal]'); if (b) { e.preventDefault(); showModal(b.getAttribute('data-modal'), b); return; }
    if (e.target.closest('[data-close]') || e.target.classList.contains('modal')) closeModal();
  });
  doc.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (openModal) closeModal(); else if (drawer && !drawer.hidden) setDrawer(false); else if (mega && !mega.hidden) { setMega(false); megaBtn.focus(); } else closeSug(); }
    if (openModal) trap($('.modal__box', openModal), e);
  });

  /* ---------- toast ---------- */
  var toastEl = $('.toast'), toastT;
  var toast = function (html) {
    if (!toastEl) return; toastEl.innerHTML = html; toastEl.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.hidden = true; }, 4200);
  };

  /* ---------- cart ---------- */
  var KEY = 'budova_cart_v1';
  var cart = {};
  try { cart = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { cart = {}; }
  Object.keys(cart).forEach(function (s) { if (!BY[s] || !(cart[s] > 0)) delete cart[s]; });
  var save = function () { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {} renderCount(); renderCheckout(); };
  var count = function () { return Object.keys(cart).reduce(function (a, s) { return a + cart[s]; }, 0); };
  var lines = function () { return Object.keys(cart).length; };
  var renderCount = function (bump) {
    var n = lines();
    $$('[data-cart-count]').forEach(function (el) { el.textContent = n > 99 ? '99+' : n; el.hidden = !n; if (bump) { el.classList.remove('is-bump'); void el.offsetWidth; el.classList.add('is-bump'); } });
  };
  var addToCart = function (slug, qty, btn) {
    var p = BY[slug]; if (!p) return;
    cart[slug] = (cart[slug] || 0) + (qty || 1); save(); renderCount(true);
    if (btn && btn.classList.contains('pc__add')) { btn.classList.add('is-added'); btn.innerHTML = icon('check'); setTimeout(function () { btn.classList.remove('is-added'); btn.innerHTML = icon('cart'); }, 1600); }
    toast(icon('check') + '<span>Додано в кошик</span><a href="' + ROOT + 'checkout/">Оформити</a>');
    track('add_to_cart', { item: slug, qty: qty || 1, value: p.p * (qty || 1) });
  };
  doc.addEventListener('click', function (e) {
    var b = e.target.closest('[data-add]'); if (!b) return;
    e.preventDefault();
    var q = 1;
    if (b.hasAttribute('data-with-qty')) { var inp = $('[data-qty] input', b.closest('.buy')); q = Math.max(1, parseInt(inp && inp.value, 10) || 1); }
    else { var main = $('.buy [data-qty] input'); if (main && b.closest('.sticky-buy')) q = Math.max(1, parseInt(main.value, 10) || 1); }
    addToCart(b.getAttribute('data-add'), q, b);
  });

  /* qty steppers */
  doc.addEventListener('click', function (e) {
    var b = e.target.closest('[data-qty] [data-q]'); if (!b) return;
    var inp = $('input', b.closest('[data-qty]')); var v = Math.max(1, (parseInt(inp.value, 10) || 1) + parseInt(b.getAttribute('data-q'), 10));
    inp.value = v; inp.dispatchEvent(new Event('change', { bubbles: true }));
  });

  /* checkout */
  var co = $('[data-checkout]');
  function renderCheckout() {
    if (!co) return;
    var list = $('[data-cart-items]', co), empty = $('[data-cart-empty]', co), form = $('[data-cart-form]', co), sum = $('[data-cart-sum]', co);
    var keys = Object.keys(cart);
    empty.hidden = !!keys.length; form.hidden = !keys.length; sum.hidden = !keys.length;
    var total = 0;
    list.innerHTML = keys.map(function (s) {
      var p = BY[s], q = cart[s], line = p.p * q; total += line;
      return '<div class="ci" data-ci="' + s + '"><img src="' + ROOT + p.i + '" alt="" width="88" height="88" loading="lazy">' +
        '<div><a class="ci__t" href="' + ROOT + s + '/">' + esc(p.t) + '</a><span class="ci__u">' + fmt(p.p) + ' ' + unitStr(p) + '</span></div>' +
        '<div class="qty" data-qty><button type="button" aria-label="Зменшити кількість" data-q="-1">' + icon('minus') + '</button><input type="number" min="1" value="' + q + '" inputmode="numeric" aria-label="Кількість"><button type="button" aria-label="Збільшити кількість" data-q="1">' + icon('plus') + '</button></div>' +
        '<p class="ci__sum">' + fmt(line) + ' грн</p><button type="button" class="ci__rm" data-rm="' + s + '" aria-label="Видалити ' + esc(p.t) + '">' + icon('trash') + '</button></div>';
    }).join('');
    $('[data-sum-count]', co).textContent = count();
    $('[data-sum-total]', co).textContent = fmt(total) + ' грн';
    var items = $('input[name=items]', co); if (items) items.value = keys.map(function (s) { return BY[s].t + ' × ' + cart[s] + ' ' + (BY[s].u || 'шт.') + ' = ' + fmt(BY[s].p * cart[s]) + ' грн'; }).join('\n') + '\nРазом: ' + fmt(total) + ' грн';
  }
  if (co) {
    co.addEventListener('change', function (e) {
      var ci = e.target.closest('[data-ci]');
      if (ci && e.target.matches('input')) { var v = Math.max(1, parseInt(e.target.value, 10) || 1); cart[ci.getAttribute('data-ci')] = v; save(); var ni = $('[data-ci="' + ci.getAttribute('data-ci') + '"] input', co); if (ni) ni.focus(); }
      if (e.target.name === 'delivery') { $('[data-addr]', co).hidden = e.target.value === 'Самовивіз'; }
    });
    co.addEventListener('click', function (e) {
      var rm = e.target.closest('[data-rm]'); if (rm) { delete cart[rm.getAttribute('data-rm')]; save(); toast('<span>Товар видалено з кошика</span>'); }
      if (e.target.closest('[data-co-submit]')) { var f = $('[data-cart-form]', co); if (f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit', { cancelable: true })); }
    });
  }
  renderCount(); renderCheckout();

  /* ---------- quick order ---------- */
  doc.addEventListener('click', function (e) {
    var b = e.target.closest('[data-quick]'); if (!b) return;
    var p = BY[b.getAttribute('data-quick')]; if (!p) return;
    showModal('quick', b);
    var m = $('#modal-quick');
    $('[data-quick-prod]', m).innerHTML = '<img src="' + ROOT + p.i + '" alt="" width="64" height="64"><p>' + esc(p.t) + '<b>' + fmt(p.p) + ' ' + unitStr(p) + '</b></p>';
    $('input[name=product]', m).value = p.t + ' — ' + fmt(p.p) + ' ' + unitStr(p) + ' (' + new URL(ROOT + p.s + '/', location.href).href + ')';
  });

  /* ---------- phone mask & forms ---------- */
  var digits = function (v) { var d = String(v).replace(/^\s*\+?380\s*\(?/, '').replace(/\D/g, ''); if (d.indexOf('380') === 0) d = d.slice(3); else if (d.indexOf('80') === 0 && d.length > 9) d = d.slice(2); else if (d.charAt(0) === '0') d = d.slice(1); return d.slice(0, 9); };
  var maskPhone = function (d) {
    var out = '+380'; if (!d.length) return out + ' ';
    out += ' (' + d.slice(0, 2); if (d.length >= 2) out += ')';
    if (d.length > 2) out += ' ' + d.slice(2, 5);
    if (d.length > 5) out += ' ' + d.slice(5, 7);
    if (d.length > 7) out += ' ' + d.slice(7, 9);
    return out;
  };
  doc.addEventListener('focusin', function (e) { var el = e.target; if (el.matches('[data-phone]') && !el.value) { el.value = '+380 '; setTimeout(function () { try { el.setSelectionRange(el.value.length, el.value.length); } catch (_) {} }, 0); } });
  doc.addEventListener('focusout', function (e) { if (e.target.matches('[data-phone]') && digits(e.target.value).length === 0) e.target.value = ''; });
  doc.addEventListener('input', function (e) {
    if (!e.target.matches('[data-phone]')) return;
    var el = e.target; el.value = maskPhone(digits(el.value));
    var fld = el.closest('.fld'); if (fld && fld.classList.contains('is-err') && digits(el.value).length === 9) { fld.classList.remove('is-err'); $('.fld__err', fld).hidden = true; el.removeAttribute('aria-invalid'); }
  });

  var LABELS = { callback: 'Зворотний дзвінок', quick: 'Купити в 1 клік', calc: 'Безкоштовний прорахунок', request: 'Запит ціни/наявності', order: 'Замовлення з кошика', wholesale: 'Гуртовий запит', delivery: 'Розрахунок доставки', question: 'Питання з контактів' };
  var send = function (payload) {
    try { var all = JSON.parse(localStorage.getItem('budova_leads') || '[]'); all.push(payload); localStorage.setItem('budova_leads', JSON.stringify(all.slice(-50))); } catch (e) {}
    if (!CFG.formEndpoint) {
      if (window.console) console.warn('[BUDOVA] formEndpoint не налаштовано в assets/js/config.js — заявку збережено лише локально:', payload);
      return new Promise(function (r) { setTimeout(r, 450); });
    }
    return fetch(CFG.formEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(payload) })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r; });
  };
  doc.addEventListener('submit', function (e) {
    var f = e.target; if (!f.hasAttribute('data-lead')) return;
    e.preventDefault();
    var phone = $('[data-phone]', f), ok = true;
    if (phone) {
      var fld = phone.closest('.fld'), valid = digits(phone.value).length === 9;
      fld.classList.toggle('is-err', !valid); $('.fld__err', fld).hidden = valid;
      if (!valid) { phone.setAttribute('aria-invalid', 'true'); phone.focus(); ok = false; } else phone.removeAttribute('aria-invalid');
    }
    if (!ok) return;
    var kind = f.getAttribute('data-lead');
    var data = { type: kind, type_label: LABELS[kind] || kind, page: location.href, page_title: doc.title, created_at: new Date().toISOString() };
    $$('input, textarea, select', f).forEach(function (el) { if (!el.name || (el.type === 'radio' && !el.checked)) return; data[el.name] = el.value.trim(); });
    if (data.phone) data.phone = '+380' + digits(data.phone);
    var btn = $('[type=submit]', f) || $('[data-co-submit]'); if (btn) btn.classList.add('is-loading');
    f.classList.add('is-sent');
    send(data).then(function () {
      track('lead', { lead_type: kind });
      if (kind === 'order') { cart = {}; save(); }
      var modal = f.closest('.modal');
      if (modal) {
        f.hidden = true; $$('.modal__d, .quick-prod', modal).forEach(function (x) { x.hidden = true; });
        var okEl = doc.createElement('div'); okEl.className = 'modal-ok';
        okEl.innerHTML = icon('check') + '<p class="h3">Дякуємо! Заявку прийнято</p><p class="muted" style="margin:8px 0 20px">Менеджер зателефонує найближчим часом у робочий час.</p><button type="button" class="btn btn--dark" data-close>Добре</button>';
        $('.modal__box', modal).appendChild(okEl); $('button', okEl).focus();
        if (btn) btn.classList.remove('is-loading');
      } else {
        try { sessionStorage.setItem('budova_last_lead', kind); } catch (er) {}
        location.href = ROOT + 'dyakuyemo/';
      }
    }).catch(function () {
      f.classList.remove('is-sent'); if (btn) btn.classList.remove('is-loading');
      toast('<span>Не вдалося надіслати. Зателефонуйте нам: +380 (67) 790 99 69</span><a href="tel:+380677909969">Подзвонити</a>');
    });
  });
  var tt = $('[data-thanks-text]');
  if (tt) { try { var lk = sessionStorage.getItem('budova_last_lead'); if (lk === 'order') tt.insertAdjacentHTML('beforebegin', '<p class="eyebrow">Замовлення оформлено</p>'); } catch (e) {} }

  /* ---------- tabs ---------- */
  $$('[role=tablist]').forEach(function (list) {
    var tabs = $$('[role=tab]', list);
    var activate = function (t, focus) {
      tabs.forEach(function (x) { var on = x === t; x.classList.toggle('is-on', on); x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; var p = doc.getElementById(x.getAttribute('aria-controls')); if (p) p.hidden = !on; });
      if (focus) t.focus();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { activate(t); });
      t.addEventListener('keydown', function (e) {
        var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
        e.preventDefault(); activate(tabs[(i + d + tabs.length) % tabs.length], true);
      });
    });
  });

  /* ---------- catalog filters ---------- */
  var tb = $('[data-toolbar]');
  if (tb) {
    var grid = $('[data-grid]'), cards = $$('.pc', grid), cnt = $('[data-count]'), emptyF = $('[data-empty]');
    var apply = function () {
      var st = $('[data-f=stock]', tb).checked, di = $('[data-f=disc]', tb).checked, so = $('[data-sort]', tb).value, n = 0;
      cards.sort(function (a, b) {
        if (so === 'asc') return a.dataset.price - b.dataset.price;
        if (so === 'desc') return b.dataset.price - a.dataset.price;
        if (so === 'name') return a.dataset.title.localeCompare(b.dataset.title, 'uk');
        return a.dataset.pop - b.dataset.pop;
      }).forEach(function (c) {
        var show = (!st || c.dataset.stock === '1') && (!di || +c.dataset.disc > 0);
        c.hidden = !show; if (show) n++; grid.appendChild(c);
      });
      cnt.textContent = n; emptyF.hidden = !!n;
    };
    tb.addEventListener('change', apply);
    var rs = $('[data-reset]'); rs && rs.addEventListener('click', function () { $$('input', tb).forEach(function (i) { i.checked = false; }); $('[data-sort]', tb).value = 'pop'; apply(); });
  }

  /* ---------- search ---------- */
  var norm = function (s) { return String(s).toLowerCase().replace(/[’'ʼ`]/g, '').replace(/ё/g, 'е').replace(/[×x]/g, 'x').replace(/\s+/g, ' ').trim(); };
  var IDX = DATA.products.map(function (p) { var c = CATS[p.c]; var path = []; while (c) { path.push(c.n); c = c.p ? CATS[c.p] : null; } return { p: p, k: norm(p.t + ' ' + path.join(' ')) }; });
  var findP = function (q) { var toks = norm(q).split(' ').filter(Boolean); if (!toks.length) return []; return IDX.filter(function (x) { return toks.every(function (t) { return x.k.indexOf(t) > -1 || (t.length > 4 && x.k.indexOf(t.slice(0, -1)) > -1) || (t.length > 5 && x.k.indexOf(t.slice(0, -2)) > -1); }); }).map(function (x) { return x.p; }); };
  var findC = function (q) { var t = norm(q); if (t.length < 2) return []; return DATA.cats.filter(function (c) { var n = norm(c.n); return n.indexOf(t) > -1 || t.split(' ').every(function (w) { return w.length > 2 && n.indexOf(w.length > 4 ? w.slice(0, -1) : w) > -1; }); }); };
  var hl = function (t, q) { var w = norm(q).split(' ').filter(function (x) { return x.length > 1; }); var s = esc(t); w.forEach(function (x) { try { s = s.replace(new RegExp('(' + x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<mark>$1</mark>'); } catch (e) {} }); return s; };
  var sugBox = $('#search-sug'), qIn = $('#q'), sugIdx = -1;
  function closeSug() { if (sugBox) { sugBox.hidden = true; qIn && qIn.setAttribute('aria-expanded', 'false'); sugIdx = -1; } }
  if (qIn && sugBox) {
    qIn.setAttribute('role', 'combobox'); qIn.setAttribute('aria-expanded', 'false');
    var renderSug = function () {
      var q = qIn.value.trim(); if (q.length < 2) { closeSug(); return; }
      var ps = findP(q).slice(0, 6), cs = findC(q).slice(0, 4), html = '';
      if (cs.length) html += '<p class="sug__h">Розділи</p>' + cs.map(function (c) { return '<a role="option" class="sug__i" href="' + ROOT + c.s + '/">' + icon('grid') + '<span>' + hl(c.n, q) + '</span></a>'; }).join('');
      if (ps.length) html += '<p class="sug__h">Товари</p>' + ps.map(function (p) { return '<a role="option" class="sug__i" href="' + ROOT + p.s + '/"><img src="' + ROOT + p.i + '" alt="" width="44" height="44" loading="lazy"><span>' + hl(p.t, q) + '</span><b>' + fmt(p.p) + ' грн</b></a>'; }).join('');
      if (!html) html = '<p class="sug__none">На сайті не знайдено. Натисніть «Знайти», щоб залишити запит — менеджер перевірить наявність на складі.</p>';
      html += '<a class="sug__all" href="' + ROOT + 'catalog/search/?q=' + encodeURIComponent(q) + '">Усі результати для «' + esc(q) + '» →</a>';
      sugBox.innerHTML = html; sugBox.hidden = false; qIn.setAttribute('aria-expanded', 'true'); sugIdx = -1;
    };
    var deb; qIn.addEventListener('input', function () { clearTimeout(deb); deb = setTimeout(renderSug, 90); });
    qIn.addEventListener('focus', function () { if (qIn.value.trim().length > 1) renderSug(); });
    qIn.addEventListener('keydown', function (e) {
      var items = $$('a', sugBox); if (sugBox.hidden || !items.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); sugIdx = (sugIdx + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        items.forEach(function (a, i) { a.classList.toggle('is-on', i === sugIdx); if (i === sugIdx) a.scrollIntoView({ block: 'nearest' }); });
      } else if (e.key === 'Enter' && sugIdx > -1) { e.preventDefault(); location.href = items[sugIdx].href; }
    });
    doc.addEventListener('click', function (e) { if (!e.target.closest('.search')) closeSug(); });
  }
  var sGrid = $('[data-search-grid]');
  if (sGrid) {
    var q = new URLSearchParams(location.search).get('q') || '';
    var q2 = $('#q2'); if (q2) q2.value = q; if (qIn) qIn.value = q;
    var res = q ? findP(q) : [], cres = q ? findC(q) : [];
    var title = $('[data-search-title]');
    if (q) { title.textContent = 'Результати пошуку: «' + q + '»'; doc.title = 'Пошук: ' + q + ' | BUDOVA'; }
    if (cres.length) $('[data-search-cats]').innerHTML = '<ul class="chips" role="list">' + cres.map(function (c) { return '<li><a class="chip" href="' + ROOT + c.s + '/">' + esc(c.n) + '</a></li>'; }).join('') + '</ul>';
    sGrid.innerHTML = res.map(cardHTML).join('');
    $('[data-search-empty]').hidden = !!res.length || !q;
    if (!q) sGrid.innerHTML = DATA.products.filter(function (p) { return p.h; }).slice(0, 8).map(cardHTML).join('');
    var msg = $('[data-search-empty] textarea'); if (msg && q) msg.value = q;
    track('search', { search_term: q, results: res.length });
  }
  function cardHTML(p) {
    var b = []; if (p.d) b.push('<span class="bdg bdg--sale">−' + p.d + '%</span>'); if (p.h) b.push('<span class="bdg bdg--hit">Хіт</span>');
    var st = p.a === 'В наявності' ? '<span class="stock stock--ok">В наявності</span>' : p.a ? '<span class="stock stock--order">' + esc(p.a) + '</span>' : '<span class="stock stock--ask">Наявність уточнюйте</span>';
    return '<article class="pc"><a href="' + ROOT + p.s + '/" class="pc__media" tabindex="-1" aria-hidden="true"><img src="' + ROOT + p.i + '" alt="" loading="lazy" width="300" height="300"></a>' +
      (b.length ? '<div class="pc__badges">' + b.join('') + '</div>' : '') +
      '<div class="pc__body"><h3 class="pc__t"><a href="' + ROOT + p.s + '/">' + esc(p.t) + '</a></h3>' + st +
      '<div class="pc__foot"><p class="price">' + (p.o ? '<s>' + fmt(p.o) + '</s>' : '') + '<b>' + fmt(p.p) + '</b> <span>' + unitStr(p) + '</span></p>' +
      '<button type="button" class="pc__add" data-add="' + p.s + '" aria-label="Додати в кошик: ' + esc(p.t) + '">' + icon('cart') + '</button></div>' +
      '<button type="button" class="pc__quick" data-quick="' + p.s + '">Купити в 1 клік</button></div></article>';
  }

  /* ---------- product page ---------- */
  var pimg = $('.prod__img');
  if (pimg) pimg.addEventListener('click', function (e) {
    var on = pimg.classList.toggle('is-zoom');
    var img = $('img', pimg);
    if (on) { var r = pimg.getBoundingClientRect(); img.style.transformOrigin = ((e.clientX - r.left) / r.width * 100) + '% ' + ((e.clientY - r.top) / r.height * 100) + '%'; }
  });
  if (pimg) pimg.addEventListener('mousemove', function (e) { if (!pimg.classList.contains('is-zoom')) return; var r = pimg.getBoundingClientRect(); $('img', pimg).style.transformOrigin = ((e.clientX - r.left) / r.width * 100) + '% ' + ((e.clientY - r.top) / r.height * 100) + '%'; });
  var buy = $('[data-buy]'), sticky = $('[data-sticky-buy]');
  if (buy && sticky && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (en) { sticky.hidden = en[0].isIntersecting || en[0].boundingClientRect.top > 0; }).observe(buy);
  }
  var calc = $('[data-calc]');
  if (calc && buy) {
    var prod = BY[buy.getAttribute('data-buy')];
    var res2 = $('[data-res]', calc);
    var num = function (id) { var v = parseFloat(String(($('#' + id) || {}).value || '').replace(',', '.')); return isFinite(v) && v > 0 ? v : 0; };
    var setQty = function (n) { var inp = $('[data-qty] input', buy); if (inp) inp.value = n; };
    var run = function () {
      var html = '', n = 0;
      if (calc.getAttribute('data-calc') === 'area') {
        var a = num('pc-a'); if (!a) { res2.innerHTML = 'Вкажіть площу — порахуємо кількість і вартість.'; return; }
        var withR = $('[data-reserve]', calc).checked; var need = a * (withR ? 1.1 : 1); n = Math.ceil(need * 100) / 100;
        html = 'Потрібно орієнтовно <b>' + n.toLocaleString('uk-UA') + ' м²</b> ≈ <b>' + fmt(n * prod.p) + ' грн</b>';
        n = Math.ceil(n);
      } else {
        var l = num('pc-l'), h = num('pc-h'), o = num('pc-o');
        if (!l || !h) { res2.innerHTML = 'Вкажіть розміри — порахуємо орієнтовну кількість блоків.'; return; }
        var area = Math.max(0, l * h - o), face = (+calc.dataset.h / 1000) * (+calc.dataset.l / 1000);
        n = Math.ceil(area / face);
        html = 'Площа кладки <b>' + (Math.round(area * 10) / 10).toLocaleString('uk-UA') + ' м²</b> — орієнтовно <b>' + fmt(n) + ' шт.</b> ≈ <b>' + fmt(n * prod.p) + ' грн</b>';
      }
      res2.innerHTML = html + '<br><button type="button" class="btn btn--dark btn--sm" data-calc-apply="' + n + '">Підставити ' + n + ' у замовлення</button>';
    };
    calc.addEventListener('input', function (e) { if (!e.target.closest('[data-res]')) run(); });
    calc.addEventListener('click', function (e) { var b = e.target.closest('[data-calc-apply]'); if (b) { setQty(b.getAttribute('data-calc-apply')); var add = $('.buy__add', buy); add && add.focus(); toast('<span>Кількість підставлено: ' + b.getAttribute('data-calc-apply') + '</span>'); } });
  }

  /* ---------- map ---------- */
  var map = $('[data-map]');
  if (map) $('[data-map-load]', map).addEventListener('click', function () {
    var f = doc.createElement('iframe'); f.src = map.getAttribute('data-map'); f.title = 'Карта: будівельний центр BUDOVA, Заболотів'; f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
    map.innerHTML = ''; map.appendChild(f);
  });

  /* ---------- reveal on scroll ---------- */
  var rv = $$('.reveal');
  if ('IntersectionObserver' in window && rv.length) {
    var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('is-in'); io.unobserve(x.target); } }); }, { rootMargin: '0px 0px -6% 0px' });
    rv.forEach(function (el, i) { el.style.transitionDelay = (i % 4) * 60 + 'ms'; io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('is-in'); });
})();
