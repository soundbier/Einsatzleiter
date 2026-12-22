// Setzt Hell/Dunkel vor dem ersten Zeichnen. Eigene Datei statt Inline-Skript, damit die CSP (public/_headers) keine Inline-Skripte erlauben muss.
(function () {
  var t = null;
  try { t = localStorage.getItem('elt.thema'); } catch (e) { /* Speicher gesperrt */ }
  if (t !== 'hell' && t !== 'dunkel') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dunkel' : 'hell';
  document.documentElement.dataset.thema = t;
  // gleiche Werte wie --kopf in app.css (das Stylesheet ist hier noch nicht geladen)
  if (t === 'dunkel') document.querySelector('meta[name="theme-color"]').setAttribute('content', '#0e0e10');
})();
