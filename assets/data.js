/* CREEVE · catalogo di esempio.
   Nomi colorazione, prezzi, materiali e descrizioni sono CONTENUTO DI ESEMPIO
   da confermare col cliente. Le foto sono quelle vere (assets/img, generate
   da tools/make-images.py).
   `cut` = scontornato trasparente per gli scaffali della home (tools/make-cutouts.py).
   Shopify: un prodotto per colorazione, variante "Taglia", collegati con
   un'app Linked Options. `tag` = etichetta sulla card (es. "Nuovo"): su
   Shopify diventa un tag prodotto o un metafield. */
window.CR_MODEL = {
  name: 'CREEVE 01',
  price: 169,
  sizes: [36, 37, 38, 39, 40, 41, 42, 43, 44, 45],
  freeShippingFrom: 100,
  returnDays: 30
};

window.CR_PRODUCTS = [
  {
    handle: 'cielo', name: 'Cielo', tone: 'chiari',
    swatch: ['#A9C6E0', '#9C9893'],
    materials: 'Camoscio celeste, punta in camoscio grigio',
    note: 'Il colore del primo giorno di primavera, con la punta grigia che non teme la città.',
    images: { cut: 'cielo-cut', side: 'cielo-side', pair: 'cielo-pair', back34: 'cielo-back34', back: 'cielo-back', extra: ['cielo-pair2'] },
    soldOut: [36]
  },
  {
    handle: 'inchiostro', name: 'Inchiostro', tone: 'scuri',
    swatch: ['#1C1C1E', '#F2F1EC'],
    materials: 'Canvas nero, pelle bianca, tallone in camoscio',
    note: 'Il contrasto più netto: canvas nero, fascione in pelle bianca, cuciture a vista.',
    images: { cut: 'inchiostro-cut', side: 'inchiostro-side', pair: 'inchiostro-pair', back34: 'inchiostro-back34', back: 'inchiostro-back', extra: ['inchiostro-pair2', 'inchiostro-pair3'] },
    soldOut: [44, 45]
  },
  {
    handle: 'notte', name: 'Notte', tone: 'denim',
    swatch: ['#26334F', '#0F1115'],
    materials: 'Denim blu notte, pelle nera',
    note: 'Denim blu scuro con il tallone in pelle nera: il denim che va con tutto.',
    images: { cut: 'notte-cut', side: 'notte-side', pair: 'notte-pair', back34: 'notte-back34', back: 'notte-back', extra: [] },
    soldOut: []
  },
  {
    handle: 'ombra', name: 'Ombra', tone: 'scuri',
    swatch: ['#121214', '#3A3A3C'],
    materials: 'Camoscio nero, inserto in pelle nera',
    note: 'Tutto nero, tranne la suola e i lacci: la più facile da portare ovunque.',
    images: { cut: 'ombra-cut', side: 'ombra-side', pair: 'ombra-pair', back34: 'ombra-back34', back: 'ombra-back', extra: [] },
    soldOut: [38]
  },
  {
    handle: 'grafite', name: 'Grafite', tone: 'denim',
    swatch: ['#2E2F33', '#121214'],
    materials: 'Denim nero, pelle nera',
    note: 'Denim nero con la trama in vista e il tallone in pelle liscia.',
    images: { cut: 'grafite-cut', side: 'grafite-side', pair: 'grafite-pair', back34: 'grafite-back34', back: 'grafite-back', extra: [] },
    soldOut: []
  },
  {
    handle: 'intreccio', name: 'Intreccio', tone: 'scuri',
    swatch: ['#141416', '#4A4440'],
    materials: 'Camoscio nero, inserto intrecciato',
    note: 'Un pannello intrecciato sul fianco: si vede solo quando la luce lo prende.',
    images: { cut: 'intreccio-cut', side: 'intreccio-side', pair: 'intreccio-pair', back34: 'intreccio-back34', back: 'intreccio-back', extra: [] },
    soldOut: [45]
  },
  {
    handle: 'riva', name: 'Riva', tone: 'denim', tag: 'Nuovo',
    swatch: ['#6F8FB5', '#B9B6B0'],
    materials: 'Denim chiaro, camoscio grigio',
    note: 'Denim schiarito dal sole e camoscio grigio: l\'estate in una scarpa.',
    images: { cut: 'riva-cut', side: 'riva-side', pair: 'riva-pair', back34: 'riva-back34', back: 'riva-back', extra: [] },
    soldOut: []
  },
  {
    handle: 'ghiaccio', name: 'Ghiaccio', tone: 'chiari', tag: 'Nuovo',
    swatch: ['#F3F3EF', '#CFE2EA'],
    materials: 'Pelle bianca, pannello ghiaccio, colletto nero',
    note: 'Bianco latte con un riflesso ghiaccio sul fianco e il colletto nero a chiudere.',
    images: { cut: 'ghiaccio-cut', side: 'ghiaccio-side', pair: 'ghiaccio-pair', back34: 'ghiaccio-back34', back: 'ghiaccio-back', extra: ['ghiaccio-pair2', 'ghiaccio-pair3'] },
    soldOut: [37]
  }
];
