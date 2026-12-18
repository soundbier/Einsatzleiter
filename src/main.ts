import './styles/app.css';
import { zeigeEinsatzmodus } from './einsatz/ui/einsatz.ts';
import { zeigeFragenmodus } from './fragen/ui.ts';
import { parseRoute, routeHref, type Route } from './router.ts';
import katalog from '../data/fragen.csv?raw';
import { pruefeFragen } from './fragen/validierung.ts';
import { FAHRZEUGE, ladeSzenarien } from './einsatz/ui/daten.ts';

const app = document.querySelector<HTMLDivElement>('#app')!;

const MARKE = '<span class="marke-zeichen"></span>Einsatzleiter-Trainer';

/** Kopfzeile: auf der Startseite nur die Marke, sonst Marke (Link zur Startseite) / Seitentitel. */
function kopf(titel?: string): string {
  return titel
    ? `<header class="kopf"><a class="marke" href="${routeHref('start')}">${MARKE}</a><span class="trenner">/</span><h1>${titel}</h1></header>`
    : `<header class="kopf"><h1 class="marke">${MARKE}</h1></header>`;
}

const anzahl = (n: number, eins: string, mehr: string) => `${n} ${n === 1 ? eins : mehr}`;

function startseite(): string {
  const { fragen } = pruefeFragen(katalog);
  const lehrgaenge = new Set(fragen.map((q) => q.lehrgang)).size;
  const szenarien = ladeSzenarien().length;
  const fahrzeuge = FAHRZEUGE.fahrzeuge.filter((f) => f.eigenesFahrzeugWaehlbar).length;
  return `${kopf()}
  <main class="kacheln">
    <a class="kachel" href="${routeHref('fragen')}">
      <h2>Fragenmodus</h2>
      <p>NLBK-Fragenkataloge<br />Quiz und Karteikarten</p>
      <p class="meta">${anzahl(fragen.length, 'Frage', 'Fragen')} · ${anzahl(lehrgaenge, 'Lehrgang', 'Lehrgänge')}</p>
      <span class="knopf">Starten</span>
    </a>
    <a class="kachel" href="${routeHref('einsatz')}">
      <h2>Einsatzmodus</h2>
      <p>360°-Planspiel<br />als Gruppenführer</p>
      <p class="meta">${anzahl(szenarien, 'Szenario', 'Szenarien')} · ${anzahl(fahrzeuge, 'Fahrzeug', 'Fahrzeuge')}</p>
      <span class="knopf">Starten</span>
    </a>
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

window.addEventListener('hashchange', render);
render();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('/sw.js').catch((e) => console.warn('Service Worker:', e));
}
