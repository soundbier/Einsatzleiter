import './styles/app.css';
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

function platzhalter(titel: string, phase: number): string {
  return `${kopf(titel, true)}<main class="platzhalter"><p>Folgt in Phase ${phase}.</p></main>`;
}

const SEITEN: Record<Route, (ziel: HTMLElement) => void> = {
  start: (ziel) => (ziel.innerHTML = startseite()),
  fragen: (ziel) => {
    ziel.innerHTML = kopf('Fragenmodus', true);
    const rumpf = document.createElement('div');
    ziel.append(rumpf);
    zeigeFragenmodus(rumpf);
  },
  einsatz: (ziel) => (ziel.innerHTML = platzhalter('Einsatzmodus', 3)),
};

function render(): void {
  SEITEN[parseRoute(location.hash)](app);
}

window.addEventListener('hashchange', render);
render();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('/sw.js').catch((e) => console.warn('Service Worker:', e));
}
