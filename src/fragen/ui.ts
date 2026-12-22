import katalog from '../../data/fragen.csv?raw';
import { esc } from '../shared/html.ts';
import { icon } from '../shared/icons.ts';
import { speicher } from '../shared/speicher.ts';
import { filtere, mitGemischtenAntworten, waehle, type Filter } from './auswahl.ts';
import { bewerte, fachVon, ladeLernstand, speichereLernstand, type Lernstand } from './lernstand.ts';
import { pruefeFragen, type Buchstabe, type Frage } from './validierung.ts';

const eindeutig = (werte: string[]) => [...new Set(werte)].sort((a, b) => a.localeCompare(b, 'de'));

/** Baut den Fragenmodus in `ziel` auf; `ids` beschränkt ihn auf vorgeschlagene Fragen (z. B. aus der Einsatz-Auswertung). */
export function zeigeFragenmodus(ziel: HTMLElement, ids: string[] = []): () => void {
  const { fragen: alle, fehler } = pruefeFragen(katalog);
  const vorgeschlagen = alle.filter((q) => ids.includes(q.id));
  const fragen = vorgeschlagen.length ? vorgeschlagen : alle;
  for (const f of fehler) console.warn(`fragen.csv Zeile ${f.zeile}: ${f.meldung}`);

  let lernstand: Lernstand = ladeLernstand(speicher);
  const filter: Filter = {
    lehrgaenge: new Set(fragen.map((q) => q.lehrgang)),
    kategorien: new Set(fragen.map((q) => q.kategorie)),
  };
  let aktuell: Frage | undefined;
  let aufgeloest = false;
  /** die vom Nutzer gewählten Antworten (angeklickt bzw. angekreuzt) */
  let gewaehlt = new Set<Buchstabe>();

  ziel.innerHTML = `<main class="fragen">
    <button type="button" class="knopf leise filter-schalter" aria-expanded="false" aria-controls="fragen-filter">${icon('liste')}<span>Filter</span><span class="filter-zahl"></span></button>
    <aside class="filter" id="fragen-filter" aria-label="Filter"></aside>
    <section class="karte"></section>
  </main>`;
  const seite = ziel.querySelector<HTMLElement>('.filter')!;
  const karte = ziel.querySelector<HTMLElement>('.karte')!;
  // Schmale Bildschirme: Filter auf- und zuklappen (breit ist er immer sichtbar, der Knopf ausgeblendet)
  const schalter = ziel.querySelector<HTMLButtonElement>('.filter-schalter')!;
  schalter.addEventListener('click', () => {
    const offen = ziel.querySelector('.fragen')!.classList.toggle('filter-offen');
    schalter.setAttribute('aria-expanded', String(offen));
  });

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
    const anzahl = `${liste.length} ${liste.length === 1 ? 'Frage' : 'Fragen'}`;
    seite.innerHTML = `${vorgeschlagen.length ? `<p class="auswahl-hinweis">Nur vorgeschlagene Fragen. <a href="#/fragen">Alle Fragen</a></p>` : ''}
      <h2>Lehrgang</h2>${kaestchen('lehrgang', lehrgaenge, filter.lehrgaenge)}
      <div class="filter-kopf"><h2>Kategorie</h2><span><button type="button" class="text-knopf" data-alle="kategorie">Alle</button><button type="button" class="text-knopf" data-keine="kategorie">Keine</button></span></div>
      ${kaestchen('kategorie', kategorien, filter.kategorien)}
      <p class="zaehler">${anzahl}<br />davon ${fach1} in Fach 1</p>`;
    schalter.querySelector('.filter-zahl')!.textContent = anzahl;
  }

  function naechste(): void {
    const frage = waehle(gefiltert(), lernstand, aktuell?.id);
    aktuell = frage && mitGemischtenAntworten(frage);
    aufgeloest = false;
    gewaehlt = new Set();
    zeichneKarte();
  }

  function antwortListe(q: Frage, mehrfach: boolean): string {
    return q.antworten
      .map(({ buchstabe, text }, i) => {
        const klasse = aufgeloest ? `${q.richtig.includes(buchstabe) ? 'richtig' : 'falsch'}${gewaehlt.has(buchstabe) ? ' gewaehlt' : ''}` : '';
        const marke = mehrfach
          ? `<input type="checkbox" value="${buchstabe}" ${aufgeloest ? 'disabled' : ''} ${gewaehlt.has(buchstabe) ? 'checked' : ''} />`
          : `<span class="buchstabe">${'ABCD'[i]}</span>`;
        const tag = mehrfach ? 'label' : 'button';
        const attr = mehrfach ? '' : ` type="button" data-antwort="${buchstabe}" ${aufgeloest ? 'disabled' : ''}`;
        return `<${tag} class="antwort ${klasse}"${attr}>${marke} ${esc(text)}</${tag}>`;
      })
      .join('');
  }

  function zeichneKarte(ergebnis?: boolean): void {
    const q = aktuell;
    if (!q) {
      karte.innerHTML = '<div class="leer"><p class="leer-titel">Keine Fragen für diese Auswahl.</p><p>Wähle im Filter mindestens einen Lehrgang und eine Kategorie.</p></div>';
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
    const loesung = aufgeloest && q.musterloesung ? `<div class="musterloesung"><strong>Musterlösung</strong><p>${esc(q.musterloesung)}</p>${q.erklaerung ? `<strong>Praxis (Ergänzung, nicht aus der Lernunterlage)</strong><p>${esc(q.erklaerung)}</p>` : ''}</div>` : '';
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
      <p class="quelle"><span>Quelle: ${esc(q.quelle)} · Stand ${esc(q.stand)}</span><span class="tasten">${q.typ === 'frei' ? '<kbd>Enter</kbd> aufdecken / weiter' : `<kbd>1–${q.antworten.length}</kbd> antworten · <kbd>Enter</kbd> ${mehrfach ? 'prüfen / weiter' : 'weiter'}`}</span></p>`;
  }

  function werte(gewusst: boolean): void {
    lernstand = bewerte(lernstand, aktuell!.id, gewusst);
    speichereLernstand(speicher, lernstand);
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
    if (!aktuell || !gefiltert().some((q) => q.id === aktuell!.id)) naechste();
  });

  seite.addEventListener('click', (e) => {
    const k = (e.target as HTMLElement).closest<HTMLElement>('[data-alle], [data-keine]');
    if (!k) return;
    filter.kategorien.clear();
    if (k.dataset.alle) for (const q of fragen) if (filter.lehrgaenge.has(q.lehrgang)) filter.kategorien.add(q.kategorie);
    zeichneFilter();
    if (!aktuell || !gefiltert().some((q) => q.id === aktuell!.id)) naechste();
  });

  // Tastatur: 1–4 bzw. A–D wählt eine Antwort, Enter prüft, deckt auf oder geht weiter.
  function taste(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target as HTMLElement;
    if (t.closest('select, textarea, input[type="text"], .filter')) return;
    const nr = '1234'.indexOf(e.key) >= 0 ? '1234'.indexOf(e.key) : 'abcd'.indexOf(e.key.toLowerCase());
    if (nr >= 0 && e.key.length === 1) {
      const ziel = karte.querySelectorAll<HTMLElement>('.antwort')[nr];
      const box = ziel?.querySelector<HTMLInputElement>('input');
      if (box && !box.disabled) box.checked = !box.checked;
      else if (ziel instanceof HTMLButtonElement && !ziel.disabled) ziel.click();
      else return;
      e.preventDefault();
    } else if (e.key === 'Enter' && !(t instanceof HTMLButtonElement) && t.tagName !== 'A') {
      const knopf = karte.querySelector<HTMLElement>('[data-aktion="weiter"], [data-aktion="pruefen"], [data-aktion="aufdecken"]');
      if (!knopf) return;
      e.preventDefault();
      knopf.click();
      karte.querySelector<HTMLElement>('[data-aktion="weiter"], .antwort:not(:disabled), [data-aktion="aufdecken"]')?.focus();
    }
  }
  document.addEventListener('keydown', taste);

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
  return () => document.removeEventListener('keydown', taste);
}
