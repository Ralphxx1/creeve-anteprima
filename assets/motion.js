/* CREEVE · movimento (GSAP + ScrollTrigger).
   Regole: il contenuto è visibile senza questo file; niente blocca l'acquisto;
   con prefers-reduced-motion non parte nulla.
   Ogni animazione ha un motivo:
   - parete: le mensole di vetro si allungano e le scarpe si posano (racconta che sono da toccare)
   - la camera che si avvicina alla scarpa sta in app.js (Web Animations, va anche senza GSAP)
   - editoriale: la foto resta ferma e la successiva le scorre sopra (come EME, solo CSS sticky)
   - titoli e foto: entrano mentre arrivano in vista (gerarchia di lettura)
   - gira la scarpa: 4 lati guidati dallo scroll (racconto del prodotto)
   - carrello e taglie: conferma e errore (feedback) */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!window.gsap || reduce) return;

  var gsap = window.gsap;
  if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);
  var ST = window.ScrollTrigger;
  var EASE = 'expo.out';
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* avvolge le parole (o le lettere) di un titolo per farle salire da sotto la riga */
  function split(el, byChar) {
    if (el.dataset.splitDone) return $$('.w > span', el);
    var label = el.textContent.trim();
    var keep = $$('.sr-only', el).map(function (n) { return n.outerHTML; }).join('');
    var text = label;
    $$('.sr-only', el).forEach(function (n) { text = text.replace(n.textContent.trim(), '').trim(); });
    var parts = byChar ? text.split('') : text.split(/\s+/);
    el.innerHTML = parts.map(function (w) { return '<span class="w" aria-hidden="true"><span>' + w + '</span></span>'; }).join(byChar ? '' : ' ') +
      (keep ? '<span class="sr-only">' + label + '</span>' : '');
    if (!keep) el.setAttribute('aria-label', label);
    el.dataset.splitDone = '1';
    return $$('.w > span', el);
  }

  /* ---------- la parete: scaffali che si accendono, scarpe che si posano ---------- */
  var hero = $('[data-hero]');
  if (hero) {
    var letters = split($('h1', hero), true);
    var spots = $$('.spot__img', hero);
    var tl = gsap.timeline({ defaults: { ease: EASE } });
    tl.from(letters, { yPercent: 110, duration: 1, stagger: 0.05 }, 0.05)
      .from($('.hero__sub', hero), { opacity: 0, y: 10, duration: 0.7 }, 0.45);
    /* le mensole si allungano dal centro: le anima una variabile CSS ereditata */
    $$('.shelves > li', hero).forEach(function (li, i) {
      tl.fromTo(li, { '--shelf': 0 }, { '--shelf': 1, duration: 0.9, ease: 'power3.out', clearProps: '--shelf' }, 0.3 + (i % 4) * 0.05);
    });
    /* le scarpe si posano sul vetro: scendono poco e si fermano, senza rimbalzo */
    tl.from(spots, { y: -26, opacity: 0, duration: 1.1, stagger: { each: 0.07, from: 'start' }, ease: 'expo.out', clearProps: 'transform,opacity' }, 0.55)
      .fromTo($$('.spot__name', hero), { opacity: 0 }, { opacity: 1, duration: 0.5, stagger: 0.04, clearProps: 'opacity' }, 0.9);
  } else {
    var h1 = $('main h1');
    if (h1 && !h1.closest('[data-pdp]')) gsap.from(split(h1), { yPercent: 105, duration: 0.9, stagger: 0.06, ease: EASE, delay: 0.05 });
  }

  if (ST) {
    /* ---------- titoli di sezione ---------- */
    $$('[data-split]').forEach(function (el) {
      if (el.matches('main h1')) return;
      gsap.from(split(el), { yPercent: 105, duration: 0.85, stagger: 0.05, ease: EASE, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });

    /* ---------- foto e banner: si scoprono dal basso ---------- */
    $$('[data-reveal]').forEach(function (el) {
      var im = $('img', el);
      gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 90%', once: true } })
        .from(el, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1, ease: 'power4.inOut' })
        .from(im, { scale: 1.15, duration: 1.4, ease: EASE }, 0)
        .from($$('.glass-btn', el), { y: 14, opacity: 0, duration: 0.6, ease: EASE }, 0.55);
    });

    /* ---------- card: entrano a gruppi ---------- */
    $$('[data-reveal-group]').forEach(function (group) {
      var cards = $$('[data-card]', group);
      gsap.set(cards, { y: 24, opacity: 0 });
      ST.batch(cards, {
        start: 'top 94%',
        once: true,
        onEnter: function (batch) { gsap.to(batch, { y: 0, opacity: 1, duration: 0.8, stagger: 0.06, ease: EASE, clearProps: 'transform,opacity' }); }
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
      var st = gsap.timeline({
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
        st.fromTo(f, { opacity: 0, scale: 1.04 }, { opacity: 1, scale: 1, duration: 0.5 }, i - 0.25);
        st.to(frames[i - 1], { opacity: 0, duration: 0.5 }, i - 0.25);
      });
      st.to({}, { duration: 0.5 });
    }
  }

  /* ---------- feedback carrello e taglie ---------- */
  document.addEventListener('cr:added', function () {
    gsap.fromTo('[data-cart-count]', { scale: 1.6 }, { scale: 1, duration: 0.6, ease: 'back.out(3)' });
  });
  document.addEventListener('cr:size-missing', function (e) {
    if (e.detail.el) gsap.fromTo(e.detail.el, { x: 0 }, { keyframes: { x: [-7, 7, -5, 5, -2, 0] }, duration: 0.45, ease: 'power1.out' });
  });

  window.addEventListener('load', function () { if (ST) ST.refresh(); });
})();
