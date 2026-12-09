/* CREEVE · movimento (GSAP + ScrollTrigger).
   Regole: il contenuto è visibile senza questo file; niente blocca l'acquisto;
   con prefers-reduced-motion non parte nulla.
   Ogni animazione ha un motivo:
   - intro: la scatola si apre e mostra la scarpa (prima visita, < 1,2 s)
   - titoli e foto: entrano mentre arrivano in vista (gerarchia di lettura)
   - parete delle scatole: la scarpa cambia colore (cambio di stato)
   - gira la scarpa: 4 lati guidati dallo scroll (racconto del prodotto)
   - carrello e taglie: conferma e errore (feedback) */
(function () {
  'use strict';
  var html = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  try { sessionStorage.setItem('cr-curtain', '1'); } catch (e) { /* storage non disponibile */ }
  if (!window.gsap || reduce) { html.classList.remove('cr-intro'); return; }

  var gsap = window.gsap;
  if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);
  var ST = window.ScrollTrigger;
  var EASE = 'expo.out';
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* avvolge le parole di un titolo per farle salire da sotto la riga */
  function split(el) {
    if (el.dataset.splitDone) return $$('.w > span', el);
    var words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words.map(function (w) { return '<span class="w" aria-hidden="true"><span>' + w + '</span></span>'; }).join(' ');
    el.dataset.splitDone = '1';
    return $$('.w > span', el);
  }

  /* ---------- intro: il coperchio si alza ---------- */
  var hero = $('[data-hero]');
  if (hero && html.classList.contains('cr-intro')) {
    var stage = $('.hero__stage', hero);
    var lbl = $('.label', hero);
    var h1Words = split($('h1', hero));
    var boxes = $$('.box', hero);
    gsap.set(stage, { clipPath: 'inset(0% 0% 100% 0%)' });
    gsap.set($('img', stage), { scale: 1.12, yPercent: 4 });
    gsap.set(h1Words, { yPercent: 105 });
    gsap.set(lbl, { y: -28, rotate: -5, opacity: 0 });
    gsap.set($('.lead', hero), { opacity: 0, y: 10 });
    html.classList.remove('cr-intro');
    gsap.timeline({ defaults: { ease: EASE } })
      .to(stage, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.9, ease: 'power4.inOut' }, 0)
      .to($('img', stage), { scale: 1, yPercent: 0, duration: 1.3 }, 0.15)
      .to(h1Words, { yPercent: 0, duration: 0.9, stagger: 0.06 }, 0.35)
      .to(lbl, { y: 0, rotate: -2, opacity: 1, duration: 0.8, ease: 'back.out(1.6)' }, 0.7)
      .to($('.lead', hero), { opacity: 1, y: 0, duration: 0.6 }, 0.6)
      .from(boxes, { y: 14, opacity: 0, duration: 0.6, stagger: 0.035, clearProps: 'all' }, 0.5);
  } else {
    html.classList.remove('cr-intro');
    var h1 = $('main h1');
    if (h1 && !h1.closest('[data-pdp]')) gsap.from(split(h1), { yPercent: 105, duration: 0.9, stagger: 0.06, ease: EASE, delay: 0.05 });
  }

  /* ---------- titoli di sezione ---------- */
  if (ST) {
    $$('[data-split]').forEach(function (el) {
      if (el.matches('main h1') || el.closest('[data-hero]')) return;
      var words = split(el);
      gsap.from(words, { yPercent: 105, duration: 0.85, stagger: 0.05, ease: EASE, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });

    /* ---------- foto: si scoprono dall'alto, come un coperchio ---------- */
    $$('[data-reveal]').forEach(function (el) {
      var im = $('img', el);
      gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 88%', once: true } })
        .from(el, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1, ease: 'power4.inOut' })
        .from(im, { scale: 1.14, duration: 1.4, ease: EASE }, 0);
    });

    /* ---------- card: entrano a gruppi ---------- */
    $$('[data-reveal-group]').forEach(function (group) {
      var cards = $$('[data-card]', group);
      gsap.set(cards, { y: 28, opacity: 0 });
      ST.batch(cards, {
        start: 'top 92%',
        once: true,
        onEnter: function (batch) { gsap.to(batch, { y: 0, opacity: 1, duration: 0.8, stagger: 0.07, ease: EASE, clearProps: 'transform,opacity' }); }
      });
    });

    /* ---------- gira la scarpa ---------- */
    var spin = $('[data-spin]');
    if (spin) {
      var frames = $$('.spin__frame', spin);
      var notes = $$('[data-spin-notes] li', spin);
      spin.classList.add('is-live');
      var inner = $('.spin__inner', spin);
      var fits = inner.offsetHeight <= window.innerHeight - 40;
      var tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: fits ? inner : spin,
          start: fits ? 'center center' : 'top 55%',
          end: fits ? '+=140%' : 'bottom 45%',
          pin: fits,
          scrub: 0.4,
          onUpdate: function (self) {
            var i = Math.min(frames.length - 1, Math.floor(self.progress * frames.length));
            notes.forEach(function (n, j) { n.classList.toggle('is-on', j === i); });
          }
        }
      });
      frames.forEach(function (f, i) {
        if (i === 0) return;
        tl.fromTo(f, { opacity: 0, scale: 1.04 }, { opacity: 1, scale: 1, duration: 0.5 }, i - 0.25);
        tl.to(frames[i - 1], { opacity: 0, duration: 0.5 }, i - 0.25);
      });
      tl.to({}, { duration: 0.5 });
    }
  }

  /* ---------- parete delle scatole: cambio colore ---------- */
  document.addEventListener('cr:hero-swap', function (e) {
    var stage = $('[data-hero-stage]');
    var old = $('[data-hero-img]', stage);
    var next = old.cloneNode();
    next.removeAttribute('fetchpriority');
    next.srcset = e.detail.srcset;
    next.src = e.detail.src;
    next.alt = 'CREEVE 01 ' + e.detail.product.name + ', vista di lato';
    stage.insertBefore(next, $('.label', stage));
    gsap.set(next, { clipPath: 'inset(0% 100% 0% 0%)' });
    var go = function () {
      gsap.timeline({ onComplete: function () { old.remove(); next.style.clipPath = ''; } })
        .to(next, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.7, ease: 'power4.inOut' })
        .fromTo(next, { scale: 1.06 }, { scale: 1, duration: 1, ease: EASE }, 0)
        .to(old, { xPercent: -6, duration: 0.7, ease: 'power4.inOut' }, 0);
    };
    if (next.complete) go(); else { next.onload = go; next.onerror = go; }
    var col = $('[data-label-col]', stage);
    gsap.fromTo(col, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: EASE });
    gsap.fromTo($('.label', stage), { rotate: -5 }, { rotate: -2, duration: 0.6, ease: 'back.out(2)' });
  });

  /* ---------- feedback carrello e taglie ---------- */
  document.addEventListener('cr:added', function () {
    gsap.fromTo('[data-cart-count]', { scale: 1.6 }, { scale: 1, duration: 0.6, ease: 'back.out(3)' });
  });
  document.addEventListener('cr:size-missing', function (e) {
    if (e.detail.el) gsap.fromTo(e.detail.el, { x: 0 }, { keyframes: { x: [-7, 7, -5, 5, -2, 0] }, duration: 0.45, ease: 'power1.out' });
  });

  window.addEventListener('load', function () { if (ST) ST.refresh(); });
})();
