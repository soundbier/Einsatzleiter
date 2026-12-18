import katalog from '../../data/fragen.csv?raw';
import { esc } from '../shared/html.ts';
import { icon } from '../shared/icons.ts';
import { filtere, waehle, type Filter } from './auswahl.ts';
import { bewerte, fachVon, ladeLernstand, speichereLernstand, type Lernstand } from './lernstand.ts';
import { pruefeFragen, type Buchstabe, type Frage } from './validierung.ts';

const eindeutig = (werte: string[]) => [...new Set(werte)].sort((a, b) => a.localeCompare(b, 'de'));

/** Baut den Fragenmodus in `ziel` auf. */
export function zeigeFragenmodus(ziel: HTMLElement): void {
  const { fragen, fehler } = pruefeFragen(katalog);
  for (const f of fehler) console.warn(`fragen.csv Zeile ${f.zeile}: ${f.meldung}`);

  let lernstand: Lernstand = ladeLernstand(localStorage);
  const filter: Filter = {
    lehrgaenge: new Set(fragen.map((q) => q.lehrgang)),
    kategorien: new Set(fragen.map((q) => q.kategorie)),
  };
  let aktuell: Frage | undefined;
  let aufgeloest = false;
  /** die vom Nutzer gewählten Antworten (angeklickt bzw. angekreuzt) */
  let gewaehlt = new Set<Buchstabe>();

  ziel.innerHTML = `<main class="fragen">
    <aside class="filter"></aside>
    <section class="karte"></section>
  </main>`;
  const seite = ziel.querySelector<HTMLElement>('.filter')!;
  const karte = ziel.querySelector<HTMLElement>('.karte')!;

  const gefiltert = () => filtere(fragen, filter);

  function kaestchen(gruppe: string, werte: string[], aktiv: Set<string>): string {
    return werte
      .map((w) => `<label><input type="checkbox" data-gruppe="${gruppe}" value="${esc(w)}" ${aktiv.has(w) ? 'checked' : ''} />${esc(w)}</label>`)
      .join('');
  }

  function zeichneFilter(): void {
    const lehrgaenge = eindeutig(fragen.map((q) => q.lehrgang));
    const kategorien = eindeutig(fragen.filter((q) => filter.lehrgaenge.has(q.lehrgang)).map((q) => q.kategorie));
    const liste = gefiltert();
    const fach1 = liste.filter((q) => fachVon(lernstand, q.id) === 1).length;
    seite.innerHTML = `
      <h3>Lehrgang</h3>${kaestchen('lehrgang', lehrgaenge, filter.lehrgaenge)}
      <h3>Kategorie</h3>${kaestchen('kategorie', kategorien, filter.kategorien)}
      <p class="zaehler">${liste.length} ${liste.length === 1 ? 'Frage' : 'Fragen'}<br />davon ${fach1} in Fach 1</p>`;
  }

  function naechste(): void {
    aktuell = waehle(gefiltert(), lernstand, aktuell?.id);
    aufgeloest = false;
    gewaehlt = new Set();
    zeichneKarte();
  }

  function antwortListe(q: Frage, mehrfach: boolean): string {
    return q.antworten
      .map(({ buchstabe, text }) => {
        const klasse = aufgeloest ? `${q.richtig.includes(buchstabe) ? 'richtig' : 'falsch'}${gewaehlt.has(buchstabe) ? ' gewaehlt' : ''}` : '';
        const marke = mehrfach
          ? `<input type="checkbox" value="${buchstabe}" ${aufgeloest ? 'disabled' : ''} ${gewaehlt.has(buchstabe) ? 'checked' : ''} />`
          : `<span class="buchstabe">${buchstabe.toUpperCase()}</span>`;
        const tag = mehrfach ? 'label' : 'button';
        const attr = mehrfach ? '' : ` type="button" data-antwort="${buchstabe}" ${aufgeloest ? 'disabled' : ''}`;
        return `<${tag} class="antwort ${klasse}"${attr}>${marke} ${esc(text)}</${tag}>`;
      })
      .join('');
  }

  function zeichneKarte(ergebnis?: boolean): void {
    const q = aktuell;
    if (!q) {
      karte.innerHTML = '<p class="leer">Keine Fragen für diese Auswahl.</p>';
      return;
    }
    const mehrfach = q.typ === 'mc' && q.richtig.length > 1;
    let inhalt = '';
    if (q.typ !== 'frei') {
      inhalt = `${mehrfach ? '<p class="hinweis">Mehrere Antworten richtig</p>' : ''}
        <div class="antworten">${antwortListe(q, mehrfach)}</div>
        ${mehrfach && !aufgeloest ? '<button type="button" class="knopf" data-aktion="pruefen">Prüfen</button>' : ''}`;
    } else if (!aufgeloest) {
      inhalt = '<button type="button" class="knopf" data-aktion="aufdecken">Antwort aufdecken</button>';
    }
    const ergebnisText = ergebnis === undefined ? '' : `<p class="ergebnis ${ergebnis ? 'richtig' : 'falsch'}">${ergebnis ? 'Richtig' : 'Falsch'}</p>`;
    const loesung = aufgeloest && q.musterloesung ? `<div class="musterloesung"><strong>Musterlösung</strong><p>${esc(q.musterloesung)}</p></div>` : '';
    const frei = q.typ === 'frei' && aufgeloest && ergebnis === undefined
      ? `<div class="reihe"><button type="button" class="knopf" data-aktion="gewusst">Gewusst</button>
         <button type="button" class="knopf leise" data-aktion="nicht-gewusst">Nicht gewusst</button></div>`
      : '';
    const weiter = aufgeloest && (q.typ !== 'frei' || ergebnis !== undefined)
      ? `<button type="button" class="knopf weiter" data-aktion="weiter">Nächste Frage ${icon('pfeil')}</button>`
      : '';

    karte.innerHTML = `
      <div class="karte-kopf"><span>${esc(q.lehrgang)} · ${esc(q.kategorie)}</span><span class="mono">Fach ${fachVon(lernstand, q.id)}/5</span></div>
      <h2 class="frage">${esc(q.frage)}</h2>
      ${inhalt}${ergebnisText}${loesung}${frei}${weiter}
      <p class="quelle">Quelle: ${esc(q.quelle)} · Stand ${esc(q.stand)}</p>`;
  }

  function werte(gewusst: boolean): void {
    lernstand = bewerte(lernstand, aktuell!.id, gewusst);
    speichereLernstand(localStorage, lernstand);
    aufgeloest = true;
    zeichneFilter();
    zeichneKarte(gewusst);
  }

  seite.addEventListener('change', (e) => {
    const box = e.target as HTMLInputElement;
    const menge = box.dataset.gruppe === 'lehrgang' ? filter.lehrgaenge : filter.kategorien;
    if (box.checked) menge.add(box.value);
    else menge.delete(box.value);
    if (box.dataset.gruppe === 'lehrgang') {
      // neu sichtbare Kategorien sind zunächst angehakt
      for (const q of fragen) if (box.checked && q.lehrgang === box.value) filter.kategorien.add(q.kategorie);
    }
    zeichneFilter();
    if (!aktuell || !gefiltert().includes(aktuell)) naechste();
  });

  karte.addEventListener('click', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-antwort], [data-aktion]');
    if (!el || !aktuell) return;
    const q = aktuell;
    if (el.dataset.antwort) {
      const b = el.dataset.antwort as Buchstabe;
      gewaehlt = new Set([b]);
      return werte(q.richtig.includes(b));
    }
    switch (el.dataset.aktion) {
      case 'pruefen': {
        gewaehlt = new Set([...karte.querySelectorAll<HTMLInputElement>('.antwort input:checked')].map((i) => i.value as Buchstabe));
        return werte(gewaehlt.size === q.richtig.length && [...gewaehlt].every((b) => q.richtig.includes(b)));
      }
      case 'aufdecken':
        aufgeloest = true;
        return zeichneKarte();
      case 'gewusst':
        return werte(true);
      case 'nicht-gewusst':
        return werte(false);
      case 'weiter':
        return naechste();
    }
  });

  zeichneFilter();
  naechste();
}
