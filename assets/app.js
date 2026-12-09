/* CREEVE · chrome, carrello, cassetti e logica delle pagine.
   Chrome (annuncio, header, cassetti, footer) iniettato qui: si modifica qui,
   non nelle pagine HTML. Su Shopify ogni parte corrisponde a una sezione
   Horizon (vedi GUIDA-SHOPIFY.md). */
(function () {
  'use strict';
  document.documentElement.classList.add('js');

  var M = window.CR_MODEL;
  var P = window.CR_PRODUCTS;
  var page = document.body.dataset.page;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- helper ---------- */
  function img(file, w) { return 'assets/img/' + file + '-' + (w || 800) + '.webp'; }
  function srcset(file) { return img(file, 800) + ' 800w, ' + img(file, 1600) + ' 1600w'; }
  var fmt = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' });
  function eur(n) { return fmt.format(n); }
  function byHandle(h) { return P.find(function (p) { return p.handle === h; }) || P[0]; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function boxVar(p) { return 'var(--box-' + p.box + ')'; }
  function dia() { return '<span class="dia" aria-hidden="true"><i></i><i></i><i></i></span>'; }
  function $(s, r) { return (r || document).querySelector(s); }
  /* parametro da query (?c=notte) o da hash (#notte): l'hash regge anche dentro frame e anteprime */
  function param(name) { var q = new URLSearchParams(location.search).get(name); return q || decodeURIComponent(location.hash.replace(/^#/, '')) || null; }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function picture(file, alt, sizes, cls, eager) {
    return '<img class="' + (cls || '') + '" src="' + img(file) + '" srcset="' + srcset(file) + '" sizes="' + (sizes || '50vw') +
      '" alt="' + esc(alt) + '" width="800" height="1200"' + (eager ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async">';
  }

  function label(p, size) {
    return '<div class="label" data-label>' +
      '<div class="label__top"><span>CREEVE</span>' + dia() + '</div>' +
      '<dl><dt>Art.</dt><dd>CR01</dd>' +
      '<dt>Col.</dt><dd data-label-col>' + esc(p.name) + '</dd>' +
      '<dt>Tg. EU</dt><dd data-label-size>' + (size || 'scegli') + '</dd></dl>' +
      '<div class="label__bars" aria-hidden="true"></div></div>';
  }

  function swatchLinks(current) {
    return '<div class="swatches" aria-label="Altri colori">' + P.map(function (q) {
      return '<a class="swatch" href="prodotto.html#' + q.handle + '" style="--a:' + q.swatch[0] + ';--b:' + q.swatch[1] + '"' +
        (q.handle === current ? ' aria-current="true"' : '') + ' title="' + esc(q.name) + '"><span class="sr-only">' + esc(q.name) + '</span></a>';
    }).join('') + '</div>';
  }

  /* Horizon: _product-card (seconda immagine al passaggio + quick add) */
  function card(p) {
    return '<article class="card" data-card data-handle="' + p.handle + '" style="--box:' + boxVar(p) + '">' +
      '<a class="card__media" href="prodotto.html#' + p.handle + '" tabindex="-1" aria-hidden="true">' +
      picture(p.images.side, '', '(min-width:1100px) 25vw, 50vw', 'main') +
      picture(p.images.back34, '', '(min-width:1100px) 25vw, 50vw', 'alt') +
      '<span class="card__box">' + esc(p.name) + '</span></a>' +
      '<div class="card__info"><a class="card__title" href="prodotto.html#' + p.handle + '">' + esc(M.name) + '<br>' + esc(p.name) + '</a>' +
      '<span class="price">' + eur(M.price) + '</span>' +
      '<span class="card__mat">' + esc(p.materials) + '</span></div>' +
      '<div class="card__foot">' + swatchDots(p) +
      '<button class="quick" type="button" data-quick="' + p.handle + '" aria-label="Aggiungi ' + esc(p.name) + ' al carrello"><i class="ph ph-plus" aria-hidden="true"></i></button></div>' +
      '</article>';
  }
  function swatchDots(p) {
    return '<span class="swatches" aria-hidden="true"><i class="swatch" style="--a:' + p.swatch[0] + ';--b:' + p.swatch[1] + '"></i></span>';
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

  function renderChrome() {
    var top = $('#chrome-top');
    var bottom = $('#chrome-bottom');
    if (top) {
      top.innerHTML =
        '<a class="skip" href="#main">Vai al contenuto</a>' +
        /* Horizon: header-announcements */
        '<div class="announce">Spedizione gratuita da ' + eur(M.freeShippingFrom).replace(',00', '') + '. Reso entro ' + M.returnDays + ' giorni. <span class="sample-tag">esempio</span></div>' +
        /* Horizon: header (logo al centro, menu a sinistra, icone a destra) */
        '<header class="header" data-header><div class="wrap header__bar">' +
        '<div class="header__left"><button class="icon-btn menu-toggle" type="button" data-open="menu" aria-label="Apri il menu"><i class="ph ph-list" aria-hidden="true"></i></button>' +
        '<nav class="header__nav" aria-label="Principale">' + NAV.map(function (n) {
          return '<a href="' + n.href + '"' + (current(n) ? ' aria-current="page"' : '') + '>' + n.label + '</a>';
        }).join('') + '</nav></div>' +
        '<a class="logo" href="index.html" aria-label="CREEVE, vai alla home">CREEVE' + dia() + '</a>' +
        '<div class="header__right"><a class="icon-btn" href="shop.html" aria-label="Cerca nel negozio"><i class="ph ph-magnifying-glass" aria-hidden="true"></i></a>' +
        '<button class="icon-btn" type="button" data-open="cart" aria-label="Apri il carrello"><i class="ph ph-handbag" aria-hidden="true"></i><span class="cart-count" data-cart-count>0</span></button></div>' +
        '</div></header><div data-header-sentinel style="position:absolute;top:120px;height:1px;width:1px"></div>';
    }
    if (bottom) {
      bottom.innerHTML =
        /* Horizon: footer + email-signup */
        '<footer class="footer"><div class="wrap">' +
        '<div class="footer__grid">' +
        '<form class="newsletter" data-newsletter novalidate><h3>Nuovi colori, prima degli altri</h3>' +
        '<p class="muted" style="margin:0">Una mail quando esce una colorazione. Niente altro.</p>' +
        '<div class="field"><label for="nl-email">Email</label><input id="nl-email" name="email" type="email" autocomplete="email" placeholder="nome@esempio.it" required></div>' +
        '<button class="btn" type="submit">Iscriviti</button><p class="form-msg" data-nl-msg role="status"></p></form>' +
        '<div><h3>Negozio</h3><ul>' + NAV.slice(0, 4).map(function (n) { return '<li><a href="' + n.href + '">' + n.label + '</a></li>'; }).join('') + '</ul></div>' +
        '<div><h3>Aiuto</h3><ul><li><a href="index.html#faq">Domande frequenti</a></li><li><button class="link-plain" type="button" data-open="guide" style="border:0;background:none;padding:0;cursor:pointer;text-align:left">Guida alle taglie</button></li><li><a href="index.html#faq">Spedizioni e resi</a></li><li><a href="marchio.html">Il marchio</a></li><li><a href="mailto:ciao@creeve.example">Contatti</a></li></ul></div>' +
        '</div>' +
        '<div class="footer__base"><span>&copy; 2026 CREEVE. Template di presentazione: testi, prezzi e dati legali di esempio.</span>' +
        '<span><a href="#" aria-label="Instagram"><i class="ph ph-instagram-logo" aria-hidden="true"></i> Instagram</a> &nbsp; <a href="#" aria-label="TikTok"><i class="ph ph-tiktok-logo" aria-hidden="true"></i> TikTok</a></span></div>' +
        '<p class="footer__word" aria-hidden="true">CREEVE</p>' +
        '</div></footer>' +
        drawers() +
        '<div class="toast" data-toast role="status" aria-live="polite"></div>';
    }
  }

  function drawers() {
    return '<div class="scrim" data-scrim></div>' +
      /* Horizon: header drawer menu */
      '<aside class="drawer drawer--left" id="drawer-menu" aria-label="Menu" aria-hidden="true">' +
      '<div class="drawer__head"><a class="logo" href="index.html">CREEVE' + dia() + '</a><button class="icon-btn" type="button" data-close aria-label="Chiudi il menu"><i class="ph ph-x" aria-hidden="true"></i></button></div>' +
      '<div class="drawer__body"><ul class="menu-links">' + NAV.map(function (n) {
        return '<li><a href="' + n.href + '">' + n.label + '<i class="ph ph-arrow-right" aria-hidden="true"></i></a></li>';
      }).join('') + '</ul>' +
      '<p class="muted" style="margin:8px 0 0">Scegli il colore</p>' + wallHTML(null, true) + '</div></aside>' +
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

  /* Selettore colore: una tessera pastello per colorazione, con la foto della scarpa */
  function wallHTML(active, asLinks) {
    return '<ul class="wall" role="list">' + P.map(function (p) {
      var inner = '<img class="box__img" src="' + img(p.images.side) + '" alt="" width="800" height="1200" loading="lazy" decoding="async"><span class="box__name">' + esc(p.name) + '</span>';
      var style = ' style="--box:' + boxVar(p) + '"';
      if (asLinks) return '<li><a class="box" href="prodotto.html#' + p.handle + '"' + style + (p.handle === active ? ' aria-current="true"' : '') + '>' + inner + '</a></li>';
      return '<li><button class="box" type="button" data-box="' + p.handle + '" aria-pressed="' + (p.handle === active) + '"' + style + '>' + inner + '</button></li>';
    }).join('') + '</ul>';
  }

  function renderCart() {
    var n = cart.count();
    $$('[data-cart-count]').forEach(function (el) { el.textContent = n; el.dataset.empty = n === 0; });
    var body = $('[data-cart-body]');
    var foot = $('[data-cart-foot]');
    if (!body) return;
    var list = cart.items();
    if (!list.length) {
      body.innerHTML = '<div class="cart-empty"><p class="h2" style="font-size:1.4rem;margin:0">Il carrello è vuoto</p>' +
        '<p class="muted" style="margin:0">Otto colori, una sola scarpa. Inizia dal colore.</p>' + wallHTML(null, true) + '</div>';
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
        return '<div class="line" style="--box:' + boxVar(p) + '"><a class="line__img" href="prodotto.html#' + p.handle + '">' + picture(p.images.side, p.name, '76px') + '</a>' +
          '<div><div class="line__name">' + esc(M.name) + ' ' + esc(p.name) + '</div><div class="line__meta">Taglia EU ' + l.size + '</div>' +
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
    $$('.drawer.is-open').forEach(function (d) { d.classList.remove('is-open'); d.setAttribute('aria-hidden', 'true'); });
    var s = $('[data-scrim]');
    if (s) s.classList.remove('is-open');
    document.body.style.overflow = '';
    if (!silent && lastFocus) lastFocus.focus({ preventScroll: true });
  }

  function toast(msg) {
    var t = $('[data-toast]');
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(toast.t);
    toast.t = setTimeout(function () { t.classList.remove('is-on'); }, 2600);
  }

  /* selettore taglie riusabile (scheda prodotto, prodotto in evidenza, quick add) */
  function sizesHTML(p, name) {
    return '<fieldset class="sizes" data-sizes="' + p.handle + '"><legend><span>Taglia EU</span><button type="button" data-open="guide" style="border:0;background:none;padding:0;text-decoration:underline;cursor:pointer;font-weight:500">Guida alle taglie</button></legend>' +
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
      var err = $('[data-size-error]', root);
      err.hidden = false;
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
    $('[data-sheet-title]').textContent = M.name + ' ' + p.name;
    var body = $('[data-sheet-body]');
    body.innerHTML = '<div style="display:flex;gap:12px;align-items:center">' +
      '<div class="line__img" style="--box:' + boxVar(p) + ';width:76px;flex:none">' + picture(p.images.side, p.name, '76px') + '</div>' +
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
      if ((t = e.target.closest('.card a, a.color, a.swatch'))) {
        var c = t.closest('.card');
        var im = c ? $('.card__media .main', c) : t.querySelector('img');
        if (im) im.style.viewTransitionName = 'shoe';
      }
    });
    var sheetBody = $('[data-sheet-body]');
    if (sheetBody) bindSizes(sheetBody);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawers(); });

    var form = $('[data-newsletter]');
    if (form) form.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = form.email;
      var msg = $('[data-nl-msg]', form);
      if (!input.value || !input.checkValidity()) {
        msg.style.color = 'var(--cr-error)';
        msg.textContent = 'Controlla l’indirizzo: sembra incompleto.';
        input.setAttribute('aria-invalid', 'true');
        input.focus();
        return;
      }
      input.removeAttribute('aria-invalid');
      msg.style.color = 'var(--cr-ok)';
      msg.textContent = 'Fatto. Ti scriviamo al prossimo colore.';
      form.reset();
    });

    var header = $('[data-header]');
    var sentinel = $('[data-header-sentinel]');
    if (header && sentinel && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { header.classList.toggle('is-scrolled', !en[0].isIntersecting); }).observe(sentinel);
    }
    document.addEventListener('cr:added', function (e) {
      var p = byHandle(e.detail.handle);
      toast(p.name + ', taglia ' + e.detail.size + ': nel carrello.');
    });
  }

  /* ---------- pagine ---------- */
  var pages = {};

  pages.home = function () {
    var hero = $('[data-hero]');
    if (!hero) return;
    var active = 'cielo';
    var p = byHandle(active);
    $('[data-wall]', hero).innerHTML = wallHTML(active);
    function show(h) {
      active = h;
      p = byHandle(h);
      $$('[data-box]', hero).forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.box === h)); });
      $('[data-hero-name]', hero).textContent = M.name + ' ' + p.name;
      $('[data-hero-mat]', hero).textContent = p.materials;
      $('[data-hero-link]', hero).href = 'prodotto.html#' + h;
      $('[data-label-col]', hero).textContent = p.name;
      document.dispatchEvent(new CustomEvent('cr:hero-swap', { detail: { product: p, src: img(p.images.side, 1600), srcset: srcset(p.images.side) } }));
      if (!window.gsap || reduce) {
        var im = $('[data-hero-img]', hero);
        im.srcset = srcset(p.images.side);
        im.src = img(p.images.side, 1600);
      }
    }
    hero.addEventListener('click', function (e) {
      var b = e.target.closest('[data-box]');
      if (b) show(b.dataset.box);
    });
    $('[data-hero-link]', hero).addEventListener('click', function () { $('[data-hero-img]', hero).style.viewTransitionName = 'shoe'; });

    var grid = $('[data-grid="all"]');
    if (grid) grid.innerHTML = P.map(card).join('');

    var feat = $('[data-feature]');
    if (feat) {
      var fp = byHandle(feat.dataset.feature);
      $('[data-feature-sizes]', feat).innerHTML = sizesHTML(fp);
      bindSizes(feat);
      $('[data-add]', feat).addEventListener('click', function (e) { tryAdd(feat, fp.handle, e.currentTarget); });
    }
  };

  pages.shop = function () {
    var t = ['chiari', 'scuri', 'denim'].indexOf(tone) > -1 ? tone : null;
    var list = t ? P.filter(function (p) { return p.tone === t; }) : P;
    $('[data-grid="shop"]').innerHTML = list.map(card).join('');
    $('[data-count]').textContent = list.length + (list.length === 1 ? ' colorazione' : ' colorazioni');
    $('[data-shop-title]').textContent = t ? { chiari: 'Colori chiari', scuri: 'Colori scuri', denim: 'Denim' }[t] : 'Tutti i colori';
    $$('[data-pill]').forEach(function (a) {
      if ((a.dataset.pill || null) === (t || '')) a.setAttribute('aria-current', 'page');
      else if (!t && a.dataset.pill === '') a.setAttribute('aria-current', 'page');
    });
  };

  pages.product = function () {
    var p = byHandle(param('c'));
    document.title = M.name + ' ' + p.name + ' · CREEVE';
    var root = $('[data-pdp]');
    root.style.setProperty('--box', boxVar(p));
    var shots = [p.images.side, p.images.pair, p.images.back34, p.images.back].concat(p.images.extra);
    var alts = ['di lato', 'il paio di tre quarti', 'di tre quarti da dietro', 'da dietro, con i tre rombi', 'il paio', 'il paio'];
    $('[data-gallery]').innerHTML = '<div class="gallery__track" data-track>' + shots.map(function (s, i) {
      return '<figure class="gallery__item">' + picture(s, M.name + ' ' + p.name + ' ' + (alts[i] || ''), '(min-width:1100px) 32vw, 100vw', i === 0 ? 'is-first' : '', i === 0) + '</figure>';
    }).join('') + '</div><div class="gallery__dots" role="tablist" aria-label="Foto">' + shots.map(function (s, i) {
      return '<button type="button" data-dot="' + i + '" aria-label="Foto ' + (i + 1) + '"' + (i === 0 ? ' aria-current="true"' : '') + '></button>';
    }).join('') + '</div>';
    var first = $('.gallery__item img');
    first.style.viewTransitionName = 'shoe';

    $('[data-pdp-title]').textContent = M.name + ' ' + p.name;
    $('[data-pdp-price]').textContent = eur(M.price);
    $('[data-pdp-mat]').textContent = 'Nome colore, materiali e prezzo di esempio: da confermare col cliente.';
    $('[data-pdp-note]').textContent = p.note;
    $('[data-pdp-label]').innerHTML = label(p);
    $('[data-pdp-colors]').innerHTML = wallHTML(p.handle, true);
    $('[data-pdp-colorname]').textContent = p.name;
    $('[data-pdp-sizes]').innerHTML = sizesHTML(p);
    $('[data-pdp-materials]').textContent = p.materials + '. Suola alta con battistrada dentellato, lacci piatti oversize, tre rombi sul tallone. Composizione esatta da confermare.';
    var buy = $('[data-buy]');
    bindSizes(buy, function (s) { $('[data-label-size]').textContent = s; });
    $$('[data-add]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (!tryAdd(buy, p.handle, btn) && btn.closest('.sticky-buy')) {
          $('.sizes', buy).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
        }
      });
    });
    $('[data-sticky-name]').textContent = p.name + ' · ' + eur(M.price);
    $('[data-others]').innerHTML = P.filter(function (q) { return q.handle !== p.handle; }).slice(0, 4).map(card).join('');

    /* indicatore a rombi della galleria */
    var track = $('[data-track]');
    var dots = $$('[data-dot]');
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (en) {
        en.forEach(function (x) {
          if (x.isIntersecting && x.intersectionRatio > 0.6) {
            var i = Array.prototype.indexOf.call(track.children, x.target);
            dots.forEach(function (d, j) { d.setAttribute('aria-current', String(i === j)); });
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
    dots.forEach(function (d) {
      d.addEventListener('click', function () { track.children[Number(d.dataset.dot)].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest', inline: 'center' }); });
    });
  };

  pages.marchio = function () {};

  /* ---------- avvio ---------- */
  renderChrome();
  bindGlobal();
  renderCart();
  if (pages[page]) pages[page]();
  /* stesso file, hash diverso (es. prodotto.html#cielo -> #notte): ricarica la vista */
  if (page === 'product' || page === 'shop') window.addEventListener('hashchange', function () { location.reload(); });

  window.CR = { img: img, srcset: srcset, eur: eur, byHandle: byHandle, card: card, cart: cart, openDrawer: openDrawer, reduce: reduce, label: label };
  document.dispatchEvent(new CustomEvent('cr:ready'));
})();
