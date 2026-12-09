/* CREEVE · chrome, carrello, cassetti e logica delle pagine.
   Chrome (header con striscia, cassetti, iscrizione, footer) iniettato qui:
   si modifica qui, non nelle pagine HTML. Su Shopify ogni parte corrisponde a
   una sezione Horizon (vedi GUIDA-SHOPIFY.md). */
(function () {
  'use strict';
  document.documentElement.classList.add('js');

  var M = window.CR_MODEL;
  var P = window.CR_PRODUCTS;
  var page = document.body.dataset.page;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';

  /* ---------- helper ---------- */
  function img(file, w) { return 'assets/img/' + file + '-' + (w || 800) + '.webp'; }
  function srcset(file) { return img(file, 800) + ' 800w, ' + img(file, 1600) + ' 1600w'; }
  var fmt = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' });
  function eur(n) { return fmt.format(n); }
  function byHandle(h) { return P.find(function (p) { return p.handle === h; }) || P[0]; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  /* parametro da query (?c=notte) o da hash (#notte): l'hash regge anche dentro frame e anteprime */
  function param(name) { var q = new URLSearchParams(location.search).get(name); return q || decodeURIComponent(location.hash.replace(/^#/, '')) || null; }
  function picture(file, alt, sizes, cls, eager) {
    return '<img class="' + (cls || '') + '" src="' + img(file) + '" srcset="' + srcset(file) + '" sizes="' + (sizes || '50vw') +
      '" alt="' + esc(alt) + '" width="800" height="1200"' + (eager ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async">';
  }
  function fullName(p) { return M.name + ' ' + p.name; }
  function anim(el, frames, opts) { return (!reduce && el && el.animate) ? el.animate(frames, opts) : null; }

  /* Horizon: _product-card (seconda immagine al passaggio + quick add) */
  function card(p) {
    var href = 'prodotto.html#' + p.handle;
    return '<article class="card" data-card data-handle="' + p.handle + '">' +
      '<div class="card__media"><a href="' + href + '" tabindex="-1" aria-hidden="true">' +
      picture(p.images.side, '', '(min-width:1100px) 25vw, (min-width:768px) 33vw, 50vw', 'main') +
      picture(p.images.back34, '', '(min-width:1100px) 25vw, (min-width:768px) 33vw, 50vw', 'alt') + '</a>' +
      (p.tag ? '<span class="card__tag">' + esc(p.tag) + '</span>' : '') +
      '<button class="card__add" type="button" data-quick="' + p.handle + '" aria-label="Aggiungi ' + esc(fullName(p)) + ' al carrello"><i class="ph ph-plus" aria-hidden="true"></i></button></div>' +
      '<a class="card__title" href="' + href + '">' + esc(fullName(p)) + '</a>' +
      '<span class="price">' + eur(M.price) + '</span>' +
      '<span class="dots" aria-hidden="true"><i style="--a:' + p.swatch[0] + ';--b:' + p.swatch[1] + '"></i></span>' +
      '</article>';
  }

  /* miniature dei colori (menu e carrello vuoto) */
  function miniColors(active) {
    return '<ul class="mini-colors" role="list">' + P.map(function (p) {
      return '<li><a href="prodotto.html#' + p.handle + '"' + (p.handle === active ? ' aria-current="true"' : '') + '>' +
        '<img src="' + img(p.images.side) + '" alt="" width="800" height="1200" loading="lazy" decoding="async">' + esc(p.name) + '</a></li>';
    }).join('') + '</ul>';
  }

  /* ---------- carrello (sessionStorage: sopravvive al cambio pagina) ---------- */
  var cart = {
    key: 'cr-cart',
    items: function () { try { return JSON.parse(sessionStorage.getItem(this.key)) || this.mem || []; } catch (e) { return this.mem || []; } },
    save: function (list) { try { sessionStorage.setItem(this.key, JSON.stringify(list)); } catch (e) { this.mem = list; } renderCart(); },
    add: function (handle, size) {
      var list = this.items();
      var hit = list.find(function (l) { return l.handle === handle && l.size === size; });
      if (hit) hit.qty += 1; else list.push({ handle: handle, size: size, qty: 1 });
      this.save(list);
      document.dispatchEvent(new CustomEvent('cr:added', { detail: { handle: handle, size: size } }));
    },
    set: function (i, qty) { var list = this.items(); if (qty <= 0) list.splice(i, 1); else list[i].qty = qty; this.save(list); },
    count: function () { return this.items().reduce(function (n, l) { return n + l.qty; }, 0); },
    total: function () { return this.count() * M.price; }
  };

  /* ---------- chrome ---------- */
  var NAV = [
    { href: 'shop.html', label: 'Shop', key: 'shop' },
    { href: 'shop.html#chiari', label: 'Chiari', key: 'chiari' },
    { href: 'shop.html#scuri', label: 'Scuri', key: 'scuri' },
    { href: 'shop.html#denim', label: 'Denim', key: 'denim' },
    { href: 'marchio.html', label: 'Il marchio', key: 'marchio' }
  ];
  var tone = param('t');
  function current(n) {
    if (page === 'marchio') return n.key === 'marchio';
    if (page === 'shop') return tone ? n.key === tone : n.key === 'shop';
    return false;
  }
  var TICKER = [M.name + ' in otto colori', 'Spedizione gratuita da ' + eur(M.freeShippingFrom).replace(',00', ''), 'Reso entro ' + M.returnDays + ' giorni', 'Paghi anche in 3 rate'];

  function renderChrome() {
    var top = $('#chrome-top');
    var bottom = $('#chrome-bottom');
    if (top) {
      var run = TICKER.map(function (t) { return '<span>' + esc(t) + '<i class="ph ph-diamond" aria-hidden="true"></i></span>'; }).join('');
      run = run + run;
      top.innerHTML =
        '<a class="skip" href="#main">Vai al contenuto</a>' +
        /* Horizon: header (striscia annunci a scorrimento + barra flottante) */
        '<header class="header" data-header>' +
        '<div class="ticker" aria-hidden="true"><div class="ticker__track">' + run + run + '</div></div>' +
        '<p class="sr-only">' + esc(TICKER.slice(1, 3).join('. ')) + '.</p>' +
        '<div class="header__bar">' +
        '<div class="header__left"><button class="icon-btn menu-toggle" type="button" data-open="menu" aria-label="Apri il menu"><i class="ph ph-list" aria-hidden="true"></i></button>' +
        '<nav class="header__nav" aria-label="Principale">' + NAV.map(function (n) {
          return '<a href="' + n.href + '"' + (current(n) ? ' aria-current="page"' : '') + '>' + n.label + '</a>';
        }).join('') + '</nav></div>' +
        '<a class="logo" href="index.html" aria-label="CREEVE, vai alla home">CREEVE.</a>' +
        '<div class="header__right"><a class="icon-btn" href="shop.html" aria-label="Cerca nel negozio"><i class="ph ph-magnifying-glass" aria-hidden="true"></i></a>' +
        '<button class="icon-btn" type="button" data-open="cart" aria-label="Apri il carrello"><i class="ph ph-handbag" aria-hidden="true"></i><span class="cart-count" data-cart-count>0</span></button></div>' +
        '</div></header><div data-header-sentinel aria-hidden="true" style="position:absolute;top:90px;height:1px;width:1px"></div>';
    }
    if (bottom) {
      bottom.innerHTML =
        /* Horizon: email-signup */
        '<section class="signup wrap" aria-labelledby="signup-title"><form data-newsletter novalidate>' +
        '<h2 id="signup-title">Iscriviti: i nuovi colori li vedi prima</h2>' +
        '<label class="lbl" for="nl-email">Indirizzo email</label>' +
        '<div class="signup__field"><input id="nl-email" name="email" type="email" autocomplete="email" placeholder="nome@esempio.it" required>' +
        '<button type="submit" aria-label="Iscriviti"><i class="ph ph-arrow-right" aria-hidden="true"></i></button></div>' +
        '<label class="check"><input type="checkbox" name="privacy" required>Ho letto e accetto l’informativa sulla privacy</label>' +
        '<p class="form-msg" data-nl-msg role="status"></p></form></section>' +
        /* Horizon: footer (blocchi menu + testo) */
        '<footer class="footer"><div class="wrap"><div class="footer__cols">' +
        footCol('CREEVE', NAV.map(function (n) { return '<li><a href="' + n.href + '">' + n.label + '</a></li>'; }).join('')) +
        footCol('Aiuto', '<li><a href="index.html#faq">Domande frequenti</a></li><li><button class="link-plain" type="button" data-open="guide">Guida alle taglie</button></li><li><a href="index.html#faq">Spedizioni e resi</a></li><li><a href="mailto:ciao@creeve.example">Contatti</a></li>') +
        footCol('Social', '<li><a href="#">Instagram</a></li><li><a href="#">TikTok</a></li>') +
        '</div>' +
        '<p class="footer__word" aria-hidden="true">CREEVE.</p>' +
        '<div class="footer__base"><span>&copy; 2026 CREEVE</span><span>Template di presentazione: testi, prezzi e dati legali di esempio.</span></div>' +
        '</div></footer>' +
        drawers() +
        '<div class="toast" data-toast role="status" aria-live="polite"></div>';
    }
  }
  function footCol(title, items) {
    return '<details data-foot><summary>' + title + '<i class="ph ph-plus" aria-hidden="true"></i></summary><ul>' + items + '</ul></details>';
  }

  function drawers() {
    return '<div class="scrim" data-scrim></div>' +
      /* Horizon: header drawer menu */
      '<aside class="drawer drawer--left" id="drawer-menu" aria-label="Menu" aria-hidden="true">' +
      '<div class="drawer__head"><a class="logo" href="index.html">CREEVE.</a><button class="icon-btn" type="button" data-close aria-label="Chiudi il menu"><i class="ph ph-x" aria-hidden="true"></i></button></div>' +
      '<div class="drawer__body"><ul class="menu-links">' + NAV.map(function (n) {
        return '<li><a href="' + n.href + '">' + n.label + '<i class="ph ph-arrow-right" aria-hidden="true"></i></a></li>';
      }).join('') + '</ul>' + miniColors(null) + '</div></aside>' +
      /* Horizon: cart-drawer */
      '<aside class="drawer" id="drawer-cart" aria-label="Carrello" aria-hidden="true">' +
      '<div class="drawer__head"><h2>Carrello</h2><button class="icon-btn" type="button" data-close aria-label="Chiudi il carrello"><i class="ph ph-x" aria-hidden="true"></i></button></div>' +
      '<div class="drawer__body" data-cart-body></div><div class="drawer__foot" data-cart-foot></div></aside>' +
      /* Horizon: quick-add modal (selettore taglia) */
      '<aside class="drawer drawer--sheet" id="drawer-sizes" aria-label="Scegli la taglia" aria-hidden="true">' +
      '<div class="drawer__head"><h2 data-sheet-title>Scegli la taglia</h2><button class="icon-btn" type="button" data-close aria-label="Chiudi"><i class="ph ph-x" aria-hidden="true"></i></button></div>' +
      '<div class="drawer__body" data-sheet-body></div></aside>' +
      /* Horizon: pagina "Guida alle taglie" (o metafield) in un cassetto */
      '<aside class="drawer" id="drawer-guide" aria-label="Guida alle taglie" aria-hidden="true">' +
      '<div class="drawer__head"><h2>Guida alle taglie</h2><button class="icon-btn" type="button" data-close aria-label="Chiudi la guida"><i class="ph ph-x" aria-hidden="true"></i></button></div>' +
      '<div class="drawer__body"><p style="margin:0">Calza regolare. Se sei a metà tra due taglie, prendi quella più grande: la suola alta tiene il piede ben fermo.</p>' +
      '<table class="size-table"><thead><tr><th>EU</th><th>UK</th><th>US</th><th>Piede (cm)</th></tr></thead><tbody>' +
      [[36, 3.5, 5, 23.0], [37, 4, 6, 23.7], [38, 5, 7, 24.3], [39, 6, 7.5, 25.0], [40, 6.5, 8, 25.7], [41, 7.5, 8.5, 26.3], [42, 8, 9, 27.0], [43, 9, 10, 27.7], [44, 9.5, 10.5, 28.3], [45, 10.5, 11.5, 29.0]].map(function (r) {
        return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td><td>' + r[3].toFixed(1).replace('.', ',') + '</td></tr>';
      }).join('') + '</tbody></table><p class="sample-note" style="margin:0">Tabella di esempio: da sostituire con le misure reali del cliente.</p></div></aside>';
  }

  function renderCart() {
    var n = cart.count();
    $$('[data-cart-count]').forEach(function (el) { el.textContent = n; el.dataset.empty = n === 0; });
    var body = $('[data-cart-body]');
    var foot = $('[data-cart-foot]');
    if (!body) return;
    var list = cart.items();
    if (!list.length) {
      body.innerHTML = '<div class="cart-empty"><p style="font-size:1.25rem;font-weight:620;margin:0">Il carrello è vuoto</p>' +
        '<p class="muted" style="margin:0">Otto colori, una sola scarpa. Inizia dal colore.</p>' + miniColors(null) + '</div>';
      foot.innerHTML = '<a class="btn btn--block" href="shop.html">Vai allo shop</a>';
      return;
    }
    var total = cart.total();
    var missing = Math.max(0, M.freeShippingFrom - total);
    var pct = Math.min(100, Math.round(total / M.freeShippingFrom * 100));
    body.innerHTML = '<div class="ship-meter"><span>' + (missing ? 'Ti mancano <b>' + eur(missing) + '</b> per la spedizione gratuita.' : 'La spedizione è gratuita.') + '</span>' +
      '<span class="ship-meter__bar" style="--p:' + pct + '%"></span></div>' +
      list.map(function (l, i) {
        var p = byHandle(l.handle);
        return '<div class="line"><a class="line__img" href="prodotto.html#' + p.handle + '">' + picture(p.images.side, p.name, '76px') + '</a>' +
          '<div><div class="line__name">' + esc(fullName(p)) + '</div><div class="line__meta">Taglia EU ' + l.size + '</div>' +
          '<div class="qty"><button type="button" data-qty="' + i + '" data-d="-1" aria-label="Togli un paio"><i class="ph ph-minus" aria-hidden="true"></i></button><span>' + l.qty + '</span>' +
          '<button type="button" data-qty="' + i + '" data-d="1" aria-label="Aggiungi un paio"><i class="ph ph-plus" aria-hidden="true"></i></button></div></div>' +
          '<div style="text-align:right"><div class="price">' + eur(M.price * l.qty) + '</div><button class="line__remove" type="button" data-remove="' + i + '">Rimuovi</button></div></div>';
      }).join('');
    foot.innerHTML = '<div class="totals"><span>Totale</span><span class="price">' + eur(total) + '</span></div>' +
      '<p class="muted" style="margin:0;font-size:.8125rem">Tasse incluse. Paghi anche in 3 rate (fornitore da scegliere).</p>' +
      '<button class="btn btn--block" type="button" data-checkout>Vai al pagamento</button>';
  }

  /* ---------- cassetti ---------- */
  var lastFocus = null;
  function openDrawer(id) {
    closeDrawers(true);
    var d = $('#drawer-' + id);
    if (!d) return;
    lastFocus = document.activeElement;
    d.classList.add('is-open');
    d.setAttribute('aria-hidden', 'false');
    $('[data-scrim]').classList.add('is-open');
    document.body.style.overflow = 'hidden';
    var f = d.querySelector('button, a, input');
    if (f) setTimeout(function () { f.focus({ preventScroll: true }); }, 60);
  }
  function closeDrawers(silent) {
    var had = $$('.drawer.is-open').length > 0;
    $$('.drawer.is-open').forEach(function (d) { d.classList.remove('is-open'); d.setAttribute('aria-hidden', 'true'); });
    var s = $('[data-scrim]');
    if (s) s.classList.remove('is-open');
    document.body.style.overflow = '';
    if (!silent && had && lastFocus) lastFocus.focus({ preventScroll: true });
    return had;
  }

  function toast(msg) {
    var t = $('[data-toast]');
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(toast.t);
    toast.t = setTimeout(function () { t.classList.remove('is-on'); }, 2600);
  }

  /* selettore taglie riusabile (scheda prodotto e quick add) */
  function sizesHTML(p) {
    return '<fieldset class="sizes" data-sizes="' + p.handle + '"><legend><span>Taglia EU</span><button type="button" data-open="guide">Guida alle taglie</button></legend>' +
      M.sizes.map(function (s) {
        var out = p.soldOut.indexOf(s) > -1;
        return '<button class="size" type="button" data-size="' + s + '" aria-pressed="false"' + (out ? ' disabled aria-label="' + s + ', esaurita"' : '') + '>' + s + '</button>';
      }).join('') + '</fieldset>' +
      '<p class="size-error" data-size-error hidden><i class="ph ph-warning-circle" aria-hidden="true"></i>Scegli la taglia prima di aggiungere.</p>';
  }
  function bindSizes(root, onPick) {
    root.addEventListener('click', function (e) {
      var b = e.target.closest('.size');
      if (!b || b.disabled) return;
      $$('.size', b.parentNode).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
      b.setAttribute('aria-pressed', 'true');
      var err = $('[data-size-error]', root);
      if (err) err.hidden = true;
      if (onPick) onPick(Number(b.dataset.size));
    });
  }
  function pickedSize(root) {
    var b = $('.size[aria-pressed="true"]', root);
    return b ? Number(b.dataset.size) : null;
  }
  function tryAdd(root, handle, btn) {
    var s = pickedSize(root);
    if (!s) {
      $('[data-size-error]', root).hidden = false;
      document.dispatchEvent(new CustomEvent('cr:size-missing', { detail: { el: $('.sizes', root) } }));
      return false;
    }
    cart.add(handle, s);
    if (btn) {
      var txt = btn.innerHTML;
      btn.innerHTML = '<i class="ph ph-check" aria-hidden="true"></i>Aggiunto';
      btn.setAttribute('aria-busy', 'true');
      setTimeout(function () { btn.innerHTML = txt; btn.removeAttribute('aria-busy'); }, 1400);
    }
    return true;
  }

  function quickAdd(handle) {
    var p = byHandle(handle);
    $('[data-sheet-title]').textContent = fullName(p);
    $('[data-sheet-body]').innerHTML = '<div style="display:flex;gap:12px;align-items:center">' +
      '<div class="line__img" style="width:76px;flex:none">' + picture(p.images.side, p.name, '76px') + '</div>' +
      '<div><div class="line__name">' + esc(p.name) + '</div><div class="price">' + eur(M.price) + '</div></div></div>' +
      sizesHTML(p) + '<button class="btn btn--block" type="button" data-sheet-add>Aggiungi al carrello</button>';
    openDrawer('sizes');
  }

  /* ---------- eventi globali ---------- */
  function bindGlobal() {
    document.addEventListener('click', function (e) {
      var t;
      if ((t = e.target.closest('[data-open]'))) { e.preventDefault(); openDrawer(t.dataset.open); return; }
      if (e.target.closest('[data-close]') || e.target.matches('[data-scrim]')) { closeDrawers(); return; }
      if ((t = e.target.closest('[data-quick]'))) { quickAdd(t.dataset.quick); return; }
      if ((t = e.target.closest('[data-qty]'))) { var i = Number(t.dataset.qty); cart.set(i, cart.items()[i].qty + Number(t.dataset.d)); return; }
      if ((t = e.target.closest('[data-remove]'))) { cart.set(Number(t.dataset.remove), 0); return; }
      if (e.target.closest('[data-checkout]')) { toast('Demo: il pagamento arriverà con il checkout Shopify.'); return; }
      if ((t = e.target.closest('[data-sheet-add]'))) {
        var body = $('[data-sheet-body]');
        if (tryAdd(body, $('.sizes', body).dataset.sizes, t)) setTimeout(function () { openDrawer('cart'); }, 350);
        return;
      }
      /* transizione di pagina: la foto della card "vola" nella scheda prodotto */
      if ((t = e.target.closest('.card a, .color-row a, .mini-colors a'))) {
        var c = t.closest('.card');
        var im = c ? $('.card__media .main', c) : t.querySelector('img');
        if (im) im.style.viewTransitionName = 'shoe';
      }
    });
    var sheetBody = $('[data-sheet-body]');
    if (sheetBody) bindSizes(sheetBody);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && closeDrawers()) e.crHandled = true; });

    var form = $('[data-newsletter]');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = form.email;
      var msg = $('[data-nl-msg]', form);
      function fail(text, el) { msg.style.color = 'var(--cr-error)'; msg.textContent = text; el.setAttribute('aria-invalid', 'true'); el.focus(); }
      if (!input.value || !input.checkValidity()) return fail('Controlla l’indirizzo: sembra incompleto.', input);
      input.removeAttribute('aria-invalid');
      if (!form.privacy.checked) return fail('Spunta la casella della privacy per iscriverti.', form.privacy);
      form.privacy.removeAttribute('aria-invalid');
      msg.style.color = 'var(--cr-ok)';
      msg.textContent = 'Fatto. Ti scriviamo al prossimo colore.';
      form.reset();
    });

    /* footer: a fisarmonica su mobile, colonne aperte da tablet in su */
    var wide = window.matchMedia('(min-width: 768px)');
    function syncFoot() { $$('[data-foot]').forEach(function (d) { d.open = wide.matches; }); }
    syncFoot();
    if (wide.addEventListener) wide.addEventListener('change', syncFoot);
    $$('[data-foot] summary').forEach(function (s) { s.addEventListener('click', function (e) { if (wide.matches) e.preventDefault(); }); });

    var header = $('[data-header]');
    var sentinel = $('[data-header-sentinel]');
    if (header && sentinel && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { header.classList.toggle('is-scrolled', !en[0].isIntersecting); }).observe(sentinel);
    }
    /* come EME: scendendo l'header si toglie di mezzo, risalendo torna */
    if (header && !reduce) {
      var lastY = window.scrollY, ticking = false;
      window.addEventListener('scroll', function () {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(function () {
          ticking = false;
          var y = window.scrollY;
          var locked = document.documentElement.classList.contains('is-locked') || $('.drawer.is-open');
          if (!locked) {
            if (y > 160 && y > lastY + 6) header.classList.add('is-hidden');
            else if (y < lastY - 6 || y <= 160) header.classList.remove('is-hidden');
          }
          lastY = y;
        });
      }, { passive: true });
      header.addEventListener('focusin', function () { header.classList.remove('is-hidden'); });
    }
    document.addEventListener('cr:added', function (e) {
      var p = byHandle(e.detail.handle);
      toast(p.name + ', taglia ' + e.detail.size + ': nel carrello.');
    });
  }

  /* ---------- griglia filtrabile per tono ---------- */
  var TONES = { chiari: 'Chiari', scuri: 'Scuri', denim: 'Denim' };
  function filterList(t) { return t ? P.filter(function (p) { return p.tone === t; }) : P; }

  /* ---------- pagine ---------- */
  var pages = {};

  pages.home = function () {
    var hero = $('[data-hero]');
    if (hero) wall(hero);

    var grid = $('[data-grid="all"]');
    if (grid) {
      grid.innerHTML = P.map(card).join('');
      var tabs = $$('[data-tab]');
      tabs.forEach(function (b) {
        b.addEventListener('click', function () {
          if (b.getAttribute('aria-pressed') === 'true') return;
          tabs.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
          var list = filterList(b.dataset.tab || null);
          var swap = function () { grid.innerHTML = list.map(card).join(''); grid.classList.remove('is-swapping'); };
          if (reduce) return swap();
          grid.classList.add('is-swapping');
          setTimeout(swap, 230);
        });
      });
    }
  };

  /* La parete: otto scarpe scontornate su mensole di vetro. Una luce
     segue la scarpa che guardi; tocchi e la "camera" si avvicina a quella
     mensola (la parete si ingrandisce, con un filo di mosso), le frecce
     scorrono lungo la parete fino alla scarpa accanto. Web Animations,
     niente librerie: funziona anche senza GSAP. */
  function wall(hero) {
    var box = $('[data-wall]', hero);
    var shelves = $('[data-shelves]', hero);
    var focus = $('[data-focus]', hero);
    var order = P.map(function (p) { return p.handle; });
    var wide = window.matchMedia('(min-width: 768px)');
    var cur = null, cam = null, busy = null, touched = false;

    shelves.innerHTML = P.map(function (p, i) {
      var c = p.images.cut;
      return '<li><button class="spot" type="button" data-spot="' + p.handle + '" aria-label="Guarda da vicino: ' + esc(fullName(p)) + '">' +
        '<span class="spot__light" aria-hidden="true"></span>' +
        '<span class="spot__img"><img src="' + img(c, 600) + '" srcset="' + img(c, 600) + ' 600w, ' + img(c, 1200) + ' 1200w" sizes="(min-width:768px) 220px, 44vw" alt="" width="1200" height="560" decoding="async"' + (i < 4 ? ' fetchpriority="high"' : '') + '></span>' +
        '<span class="spot__shelf" aria-hidden="true"></span>' +
        '<span class="spot__name" aria-hidden="true">' + esc(p.name) + '</span></button></li>';
    }).join('');

    function spot(h) { return $('[data-spot="' + h + '"]', shelves); }
    function T(c) { return 'translate(' + c.x.toFixed(1) + 'px,' + c.y.toFixed(1) + 'px) scale(' + c.s.toFixed(4) + ')'; }
    var ID = { x: 0, y: 0, s: 1 };
    /* centro della scarpa nelle coordinate della parete (senza trasformazioni) */
    function centre(h) {
      var im = $('.spot__img', spot(h)), li = spot(h).parentNode;
      return { x: li.offsetLeft + im.offsetLeft + im.offsetWidth / 2, y: li.offsetTop + im.offsetTop + im.offsetHeight / 2, w: im.offsetWidth };
    }
    /* inquadratura: la scarpa al centro, larga quasi quanto lo schermo */
    function frame(c, s) {
      var r = box.getBoundingClientRect();
      var X = window.innerWidth / 2, Y = window.innerHeight * (wide.matches ? 0.4 : 0.36);
      return { x: X - r.left - shelves.offsetLeft - c.x * s, y: Y - r.top - shelves.offsetTop - c.y * s, s: s };
    }
    function zoomFor(c) { return Math.min(window.innerWidth * 0.86, 620, window.innerHeight * 0.95) / c.w; }
    function camFor(h) { var c = centre(h); return frame(c, zoomFor(c)); }
    /* solo transform, sul compositore: niente filtri sulla parete (costano un
       ridisegno a ogni fotogramma). will-change solo durante il movimento, poi
       il browser ridisegna una volta, nitido, alla scala finale. */
    function move(from, to, opts) {
      if (busy) { busy.onfinish = null; busy.cancel(); }
      shelves.style.willChange = 'transform';
      shelves.style.transform = T(to);
      var frames = [{ transform: T(from) }, { transform: T(to) }];
      if (opts.via) frames.splice(1, 0, { transform: T(opts.via), offset: 0.5 });
      var end = function () { busy = null; shelves.style.willChange = ''; if (opts.done) opts.done(); };
      busy = anim(shelves, frames, { duration: opts.duration, easing: opts.easing });
      if (busy) busy.onfinish = end;
      else end();
    }
    function light(h) {
      $$('.spot', shelves).forEach(function (b) {
        var on = b.dataset.spot === h;
        b.classList.toggle('is-current', on);
        b.classList.toggle('is-dim', !!h && !on);
      });
    }
    /* da vicino serve la versione 1200: la carico prima (al passaggio del
       mouse o al tocco) e la metto solo quando è già decodificata, così non
       arriva a metà animazione */
    var ready = {};
    function preload(h) {
      if (ready[h]) return ready[h];
      var im = new Image();
      im.src = img(byHandle(h).images.cut, 1200);
      ready[h] = im.decode ? im.decode().catch(function () {}) : Promise.resolve();
      return ready[h];
    }
    function big(h) {
      preload(h).then(function () {
        var im = $('.spot__img img', spot(h));
        if (im.dataset.big) return;
        im.dataset.big = '1';
        im.src = img(byHandle(h).images.cut, 1200);
        im.removeAttribute('srcset');
      });
    }
    shelves.addEventListener('pointerover', function (e) { var b = e.target.closest('[data-spot]'); if (b) { preload(b.dataset.spot); if (!busy && !cur) shelves.style.willChange = 'transform'; } });
    shelves.addEventListener('pointerdown', function (e) { var b = e.target.closest('[data-spot]'); if (b) preload(b.dataset.spot); });
    function fill(p) {
      $('[data-focus-name]', focus).textContent = fullName(p);
      $('[data-focus-mat]', focus).textContent = p.materials;
      $('[data-focus-price]', focus).textContent = eur(M.price);
      $('[data-focus-link]', focus).href = 'prodotto.html#' + p.handle;
      big(p.handle);
    }
    /* la parete deve coprire tutto lo schermo mentre la camera è vicina */
    function settleScroll() {
      var r = hero.getBoundingClientRect();
      var y = window.scrollY, top = r.top + y, max = r.bottom + y - window.innerHeight;
      var to = Math.max(top, Math.min(y, max));
      if (to !== y) window.scrollTo({ top: to, behavior: 'instant' });
      return to - y;
    }
    /* shift = di quanto è stata spostata la pagina per far coprire lo schermo
       alla parete; la parete e il titolo lo compensano, così non si vede il salto */
    var shift = 0, headAnim = null;
    var head = $('.hero__head', hero);
    function open(h) {
      touched = true;
      stopIdle();
      shift = settleScroll();
      cur = h;
      fill(byHandle(h));
      cam = camFor(h);
      document.documentElement.classList.add('is-locked');
      hero.classList.add('is-focus');
      light(h);
      focus.hidden = false;
      var t = 'translateY(' + shift + 'px)';
      headAnim = anim(head, [{ transform: t, opacity: 1 }, { transform: t, opacity: 0 }], { duration: 320, fill: 'forwards' });
      move({ x: 0, y: shift, s: 1 }, cam, { duration: 1050, easing: 'cubic-bezier(0.7, 0, 0.18, 1)' });
      anim(focus, [{ opacity: 0, transform: 'translateY(22px)' }, { opacity: 1, transform: 'none' }], { duration: 560, delay: 620, easing: EASE, fill: 'backwards' });
      $('[data-focus-link]', focus).focus({ preventScroll: true });
    }
    function close() {
      if (!cur) return;
      var h = cur;
      cur = null;
      anim(focus, [{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' });
      light(null);
      /* la camera torna indietro fino al punto esatto in cui eri prima di toccare */
      move(cam, { x: 0, y: shift, s: 1 }, {
        duration: 760, easing: 'cubic-bezier(0.6, 0, 0.2, 1)',
        done: function () {
          if (shift) window.scrollTo({ top: window.scrollY - shift, behavior: 'instant' });
          shelves.style.transform = '';
          shift = 0;
          if (headAnim) { headAnim.cancel(); headAnim = null; }
          focus.hidden = true;
          focus.getAnimations().forEach(function (x) { x.cancel(); });
          document.documentElement.classList.remove('is-locked');
          hero.classList.remove('is-focus'); /* nomi e titolo riappaiono solo a camera ferma */
          spot(h).focus({ preventScroll: true });
        }
      });
      cam = null;
    }
    function step(d) {
      if (!cur) return;
      var next = order[(order.indexOf(cur) + d + order.length) % order.length];
      var a = centre(cur), b = centre(next);
      var to = camFor(next);
      /* a metà strada la camera si allontana un po', come chi fa un passo indietro */
      var via = frame({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, Math.min(to.s, cam.s) * 0.62);
      cur = next;
      fill(byHandle(next));
      light(next);
      move(cam, to, { via: via, duration: 980, easing: 'cubic-bezier(0.65, 0, 0.35, 1)' });
      cam = to;
      anim($('.focus__info', focus), [{ opacity: 0.2, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: EASE });
    }

    shelves.addEventListener('click', function (e) {
      var b = e.target.closest('[data-spot]');
      if (b && !cur) open(b.dataset.spot);
    });
    $('[data-focus-close]', focus).addEventListener('click', close);
    $('[data-focus-prev]', focus).addEventListener('click', function () { step(-1); });
    $('[data-focus-next]', focus).addEventListener('click', function () { step(1); });
    $('[data-focus-link]', focus).addEventListener('click', function () {
      if (cur) $('.spot__img img', spot(cur)).style.viewTransitionName = 'shoe';
    });
    document.addEventListener('keydown', function (e) {
      if (!cur) return;
      if (e.key === 'Escape' && !e.crHandled) close();
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    });
    /* scorri col dito sulla parete per passare alla scarpa accanto */
    var x0 = null;
    hero.addEventListener('pointerdown', function (e) { x0 = cur && !e.target.closest('.focus') ? e.clientX : null; });
    hero.addEventListener('pointerup', function (e) {
      if (x0 === null) return;
      var dx = e.clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
    });
    hero.addEventListener('touchmove', function (e) { if (cur) e.preventDefault(); }, { passive: false });
    window.addEventListener('resize', function () {
      if (!cur) return;
      shift += settleScroll();
      cam = camFor(cur);
      shelves.style.transform = T(cam);
    });

    /* sul telefono non c'è il passaggio del mouse: la luce gira da sola da
       una scarpa all'altra finché non ne tocchi una (solo con la parete in vista) */
    var idle = null, lit = -1;
    function tick() {
      lit = (lit + 1) % order.length;
      $$('.spot', shelves).forEach(function (b, i) { b.classList.toggle('is-lit', i === lit); });
    }
    function stopIdle() {
      if (idle) clearInterval(idle);
      idle = null;
      $$('.spot.is-lit', shelves).forEach(function (b) { b.classList.remove('is-lit'); });
    }
    if (!reduce && window.matchMedia('(hover: none)').matches && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        if (en[0].isIntersecting && !touched && !cur && !idle) { tick(); idle = setInterval(tick, 2400); }
        else if (!en[0].isIntersecting && idle) { clearInterval(idle); idle = null; }
      }, { threshold: 0.25 }).observe(shelves);
    }
  }

  pages.shop = function () {
    var t = TONES[tone] ? tone : null;
    var list = filterList(t);
    $('[data-grid="shop"]').innerHTML = list.map(card).join('');
    $('[data-count]').textContent = list.length + (list.length === 1 ? ' colorazione' : ' colorazioni');
    $('[data-shop-title]').textContent = t ? TONES[t] : 'Tutti i colori';
    $$('[data-pill]').forEach(function (a) {
      if ((a.dataset.pill || null) === t) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  };

  pages.product = function () {
    var p = byHandle(param('c'));
    document.title = fullName(p) + ' · CREEVE';
    var shots = [p.images.side, p.images.pair, p.images.back34, p.images.back].concat(p.images.extra);
    var alts = ['di lato', 'il paio di tre quarti', 'di tre quarti da dietro', 'da dietro, con i tre rombi', 'il paio', 'il paio'];
    $('[data-gallery]').innerHTML = '<div class="gallery__track" data-track>' + shots.map(function (s, i) {
      return '<figure class="gallery__item">' + picture(s, fullName(p) + ' ' + (alts[i] || ''), '(min-width:1100px) 32vw, 100vw', '', i === 0) + '</figure>';
    }).join('') + '</div><div class="thumbs" aria-label="Scegli la foto">' + shots.map(function (s, i) {
      return '<button type="button" data-thumb="' + i + '" aria-label="Foto ' + (i + 1) + '"' + (i === 0 ? ' aria-current="true"' : '') + '><img src="' + img(s) + '" alt="" width="800" height="1200" loading="lazy"></button>';
    }).join('') + '</div>';
    $('.gallery__item img').style.viewTransitionName = 'shoe';

    $('[data-pdp-title]').textContent = fullName(p);
    $('[data-pdp-price]').textContent = eur(M.price);
    $('[data-pdp-note]').textContent = p.note;
    $('[data-pdp-colorname]').textContent = p.name;
    $('[data-pdp-colors]').innerHTML = P.map(function (q) {
      return '<li><a href="prodotto.html#' + q.handle + '"' + (q.handle === p.handle ? ' aria-current="true"' : '') + ' aria-label="' + esc(q.name) + '">' +
        '<img src="' + img(q.images.side) + '" alt="" width="800" height="1200" loading="lazy"></a></li>';
    }).join('');
    $('[data-pdp-sizes]').innerHTML = sizesHTML(p);
    $('[data-pdp-materials]').textContent = p.materials + '. Suola alta con battistrada dentellato, lacci piatti oversize, tre rombi sul tallone. Composizione esatta da confermare.';
    var buy = $('[data-buy]');
    bindSizes(buy);
    $$('[data-add]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!tryAdd(buy, p.handle, btn) && btn.closest('.sticky-buy')) {
          $('.sizes', buy).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
        }
      });
    });
    $('[data-sticky-name]').textContent = p.name + ', ' + eur(M.price);
    $('[data-others]').innerHTML = P.filter(function (q) { return q.handle !== p.handle; }).slice(0, 4).map(card).join('');

    var track = $('[data-track]');
    var thumbs = $$('[data-thumb]');
    thumbs.forEach(function (b) {
      b.addEventListener('click', function () { track.children[Number(b.dataset.thumb)].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest', inline: 'center' }); });
    });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) {
        en.forEach(function (x) {
          if (x.isIntersecting && x.intersectionRatio > 0.6) {
            var i = Array.prototype.indexOf.call(track.children, x.target);
            thumbs.forEach(function (d, j) { d.setAttribute('aria-current', String(i === j)); });
          }
        });
      }, { root: track, threshold: [0.6] });
      $$('.gallery__item', track).forEach(function (f) { io.observe(f); });
      /* barra d'acquisto fissa: compare quando il pulsante principale esce di vista */
      var main = $('[data-add-main]');
      var sticky = $('.sticky-buy');
      var sentinel = document.createElement('div');
      sentinel.setAttribute('aria-hidden', 'true');
      sentinel.style.cssText = 'position:absolute;left:0;top:0;width:1px;pointer-events:none';
      document.body.appendChild(sentinel);
      var size = function () { var r = main.getBoundingClientRect(); sentinel.style.height = (r.bottom + window.scrollY) + 'px'; };
      size();
      window.addEventListener('resize', size);
      window.addEventListener('load', size);
      new IntersectionObserver(function (en) { sticky.classList.toggle('is-on', !en[0].isIntersecting); }).observe(sentinel);
    }
  };

  pages.marchio = function () {};

  /* ---------- avvio ---------- */
  renderChrome();
  bindGlobal();
  renderCart();
  if (pages[page]) pages[page]();
  /* stesso file, hash diverso (es. prodotto.html#cielo -> #notte): ricarica la vista */
  if (page === 'product' || page === 'shop') window.addEventListener('hashchange', function () { location.reload(); });

  window.CR = { img: img, srcset: srcset, eur: eur, byHandle: byHandle, card: card, cart: cart, openDrawer: openDrawer, reduce: reduce };
  document.dispatchEvent(new CustomEvent('cr:ready'));
})();
