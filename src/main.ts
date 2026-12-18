import './styles/app.css';
import { zeigeEinsatzmodus } from './einsatz/ui/einsatz.ts';
import { zeigeFragenmodus } from './fragen/ui.ts';
import { parseRoute, routeHref, type Route } from './router.ts';

const app = document.querySelector<HTMLDivElement>('#app')!;

function kopf(titel: string, zurueck: boolean): string {
  const link = zurueck ? `<a class="zurueck" href="${routeHref('start')}">← Start</a>` : '';
  return `<header class="kopf">${link}<h1>${titel}</h1></header>`;
}

function startseite(): string {
  return `${kopf('Einsatzleiter-Trainer', false)}
  <main class="kacheln">
    <a class="kachel" href="${routeHref('fragen')}">
      <h2>Fragenmodus</h2>
      <p>NLBK-Fragenkataloge<br />Quiz und Karteikarten</p>
      <span class="knopf">Starten</span>
    </a>
    <a class="kachel" href="${routeHref('einsatz')}">
      <h2>Einsatzmodus</h2>
      <p>360°-Planspiel<br />als Gruppenführer</p>
      <span class="knopf">Starten</span>
    </a>
  </main>`;
}

/** Baut eine Seite mit Kopfzeile; der Rückgabewert räumt beim Seitenwechsel auf (z. B. Einsatz-Uhr). */
function mitKopf(titel: string, inhalt: (ziel: HTMLElement) => (() => void) | void) {
  return (ziel: HTMLElement) => {
    ziel.innerHTML = kopf(titel, true);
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
