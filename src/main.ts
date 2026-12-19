import './styles/app.css';
import { zeigeEinsatzmodus } from './einsatz/ui/einsatz.ts';
import { zeigeFragenmodus } from './fragen/ui.ts';
import { parseRoute, routeHref, type Route } from './router.ts';
import katalog from '../data/fragen.csv?raw';
import { pruefeFragen } from './fragen/validierung.ts';
import { FAHRZEUGE, ladeSzenarien } from './einsatz/ui/daten.ts';
import { fachVon, ladeLernstand } from './fragen/lernstand.ts';
import { icon } from './shared/icons.ts';
import { esc } from './shared/html.ts';
import { themaKnopf, verdrahteThema } from './shared/thema.ts';

const app = document.querySelector<HTMLDivElement>('#app')!;

const MARKE = '<span class="marke-zeichen" aria-hidden="true"></span><span class="marke-name">Einsatzleiter-Trainer</span>';

/** Kopfzeile: auf der Startseite nur die Marke, sonst Marke (Link zur Startseite) / Seitentitel; rechts der Themenknopf. */
function kopf(titel?: string): string {
  const links = titel
    ? `<a class="marke" href="${routeHref('start')}">${MARKE}</a><span class="trenner">/</span><h1>${titel}</h1>`
    : `<h1 class="marke">${MARKE}</h1>`;
  return `<header class="kopf">${links}<span class="kopf-rechts">${themaKnopf()}</span></header>`;
}

const anzahl = (n: number, eins: string, mehr: string) => `${n} ${n === 1 ? eins : mehr}`;

function startseite(): string {
  const { fragen } = pruefeFragen(katalog);
  const lehrgaenge = [...new Set(fragen.map((q) => q.lehrgang))];
  const szenarien = ladeSzenarien();
  const fahrzeuge = FAHRZEUGE.fahrzeuge.filter((f) => f.eigenesFahrzeugWaehlbar).length;
  const lernstand = ladeLernstand(localStorage);
  const faecher = [1, 2, 3, 4, 5].map((n) => fragen.filter((q) => fachVon(lernstand, q.id) === n).length);
  const bearbeitet = fragen.filter((q) => lernstand[q.id]).length;
  const sicher = faecher[3] + faecher[4];
  const balken = faecher
    .map((n, i) => (n ? `<span class="fach-${i + 1}" style="flex:${n}" title="Fach ${i + 1}: ${anzahl(n, 'Frage', 'Fragen')}"></span>` : ''))
    .join('');
  return `${kopf()}
  <main class="start">
    <section class="start-intro">
      <p class="start-kicker">Übung für Gruppenführer</p>
      <h2>Wissen festigen, Einsätze durchspielen.</h2>
      <p class="start-text">Fragen aus den Lernunterlagen GF I und GF II im Karteikasten, dazu ein 360°-Planspiel, in dem du erkundest, Befehle gibst und hinterher eine Auswertung bekommst.</p>
    </section>
    <div class="modi">
      <a class="modus-karte" href="${routeHref('fragen')}">
        <span class="modus-icon">${icon('buch', 24)}</span>
        <h3>Fragenmodus</h3>
        <p>Quiz und Karteikarten nach dem Leitner-Prinzip. Falsch beantwortete Fragen kommen öfter dran.</p>
        <dl class="modus-zahlen">
          <div><dt>Fragen</dt><dd>${fragen.length}</dd></div>
          <div><dt>Lehrgänge</dt><dd class="text">${esc(lehrgaenge.join(' · '))}</dd></div>
          <div><dt>Bearbeitet</dt><dd>${bearbeitet}</dd></div>
        </dl>
        <span class="knopf">Fragen üben ${icon('pfeil')}</span>
      </a>
      <a class="modus-karte" href="${routeHref('einsatz')}">
        <span class="modus-icon rot">${icon('alarm', 24)}</span>
        <h3>Einsatzmodus</h3>
        <p>360°-Planspiel als Gruppenführer: Lage erkunden, Personen ansprechen, Trupps einsetzen, nachalarmieren.</p>
        <dl class="modus-zahlen">
          <div><dt>Szenarien</dt><dd>${szenarien.length}</dd></div>
          <div><dt>Fahrzeugtypen</dt><dd>${fahrzeuge}</dd></div>
          <div><dt>Befehlsmodi</dt><dd>2</dd></div>
        </dl>
        <span class="knopf">Einsatz starten ${icon('pfeil')}</span>
      </a>
    </div>
    <section class="lernstand">
      <div class="lernstand-kopf">
        <h3>Dein Lernstand</h3>
        <span>${bearbeitet ? `${sicher} von ${fragen.length} Fragen sitzen (Fach 4–5)` : 'Noch keine Frage beantwortet'}</span>
      </div>
      <div class="faecher-balken">${balken}</div>
      <ol class="faecher-legende">${faecher.map((n, i) => `<li><i class="fach-${i + 1}"></i>Fach ${i + 1}<b>${n}</b></li>`).join('')}</ol>
    </section>
  </main>`;
}

/** Baut eine Seite mit Kopfzeile; der Rückgabewert räumt beim Seitenwechsel auf (z. B. Einsatz-Uhr). */
function mitKopf(titel: string, inhalt: (ziel: HTMLElement) => (() => void) | void) {
  return (ziel: HTMLElement) => {
    ziel.innerHTML = kopf(titel);
    const rumpf = document.createElement('div');
    ziel.append(rumpf);
    return inhalt(rumpf);
  };
}

const SEITEN: Record<Route, (ziel: HTMLElement) => (() => void) | void> = {
  start: (ziel) => void (ziel.innerHTML = startseite()),
  fragen: mitKopf('Fragenmodus', zeigeFragenmodus),
  einsatz: mitKopf('Einsatzmodus', zeigeEinsatzmodus),
};

let aufraeumen: (() => void) | void;

function render(): void {
  aufraeumen?.();
  aufraeumen = SEITEN[parseRoute(location.hash)](app);
}

verdrahteThema();
window.addEventListener('hashchange', render);
render();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('/sw.js').catch((e) => console.warn('Service Worker:', e));
}
