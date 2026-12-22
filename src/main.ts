import './styles/app.css';
import { zeigeEinsatzmodus } from './einsatz/ui/einsatz.ts';
import { zeigeFragenmodus } from './fragen/ui.ts';
import { zeigePruefung } from './fragen/pruefung-ui.ts';
import { fragenIds, parseRoute, routeHref, type Route } from './router.ts';
import katalog from '../data/fragen.csv?raw';
import { pruefeFragen } from './fragen/validierung.ts';
import { mmss } from './einsatz/feedback/auswerten.ts';
import { GRUND } from './einsatz/ui/feedback.ts';
import { ART_NAMEN, WAEHLBARE_TYPEN } from './einsatz/ui/startmenue.ts';
import { ladeEinstellungen, ladeVerlauf } from './einsatz/vorbereitung.ts';
import { fachVon, ladeLernstand } from './fragen/lernstand.ts';
import { icon } from './shared/icons.ts';
import { esc } from './shared/html.ts';
import { exportiere, importiere } from './shared/sicherung.ts';
import { speicher } from './shared/speicher.ts';
import { darfVerlassen } from './shared/verlassen.ts';
import { fehlerseite, meldeFehler } from './shared/fehler.ts';
import { DATENSCHUTZ, fusszeile, IMPRESSUM, UEBER } from './seiten/infoseiten.ts';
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

const tag = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit' });

function verlaufHtml(): string {
  const verlauf = ladeVerlauf(speicher).slice(0, 3);
  if (!verlauf.length) return '<p class="verlauf-leer">Noch kein Einsatz gefahren. Hier stehen später deine letzten Ergebnisse.</p>';
  return `<ul class="verlauf">${verlauf.map((v) => {
    const ton = v.grund === 'endbedingung' ? 'gut' : v.grund === 'zeit' ? 'warn' : 'aus';
    const datum = new Date(v.am);
    return `<li>
      <span class="verlauf-text"><b>${esc(v.titel)}</b><small>${Number.isNaN(datum.getTime()) ? '' : `${tag.format(datum)} · `}${mmss(v.dauer)} min · ${v.gerettet}/${v.betroffene} gerettet${v.soll?.gesamt ? ` · ${v.soll.erreicht}/${v.soll.gesamt} Maßnahmen` : ''}</small></span>
      <span class="verlauf-ton ${ton}">${GRUND[v.grund]}</span>
    </li>`;
  }).join('')}</ul>`;
}

/** Ergebnis der letzten Sicherung, übersteht das Neuzeichnen der Startseite */
let sicherungMeldung = '';

function zeigeStart(ziel: HTMLElement): void {
  ziel.innerHTML = startseite();
  sicherungMeldung = '';
  const datei = ziel.querySelector<HTMLInputElement>('[data-sicherung-datei]')!;
  ziel.querySelector('[data-sichern]')!.addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([exportiere(speicher)], { type: 'application/json' }));
    a.download = `einsatzleiter-lernstand-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  });
  ziel.querySelector('[data-einlesen]')!.addEventListener('click', () => datei.click());
  datei.addEventListener('change', async () => {
    const f = datei.files?.[0];
    if (!f) return;
    try {
      const n = importiere(speicher, await f.text());
      sicherungMeldung = `Eingelesen: ${n.fragen} Fragen und ${n.einsaetze} Einsätze übernommen. Neuere Einträge auf diesem Gerät sind geblieben.`;
    } catch (e) {
      sicherungMeldung = (e as Error).message;
    }
    if (parseRoute(location.hash) === 'start') zeigeStart(ziel);
  });
}

function startseite(): string {
  const { fragen } = pruefeFragen(katalog);
  const lernstand = ladeLernstand(speicher);
  const bearbeitet = fragen.filter((q) => lernstand[q.id]);
  const neu = fragen.length - bearbeitet.length;
  const imFach = (...f: number[]) => bearbeitet.filter((q) => f.includes(fachVon(lernstand, q.id))).length;
  const stufen = [
    { klasse: 'sitzt', name: 'Sitzt', n: imFach(4, 5) },
    { klasse: 'lernt', name: 'Im Aufbau', n: imFach(2, 3) },
    { klasse: 'wackelt', name: 'Wiederholen', n: imFach(1) },
    { klasse: 'neu', name: 'Neu', n: neu },
  ];
  const e = ladeEinstellungen(speicher, WAEHLBARE_TYPEN);
  return `${kopf()}
  <main class="start">
    <section class="modus-karte einsatz" aria-labelledby="start-einsatz">
      <h2 id="start-einsatz">${icon('alarm', 20)}Einsatz</h2>
      <p>360°-Planspiel als Gruppenführer: Lage erkunden, Befehle geben, Auswertung bekommen.</p>
      <dl class="start-wahl">
        <div><dt>Du rückst aus mit</dt><dd>${esc(e.fahrzeuge.join(' · '))}</dd></div>
        <div><dt>Einsatzart</dt><dd>${ART_NAMEN[e.art]}</dd></div>
        <div><dt>Befehle</dt><dd>${e.modus === 'A' ? 'Selbst formulieren' : 'Fertige Befehle'}</dd></div>
      </dl>
      <div class="start-knoepfe">
        <a class="knopf gross" data-aktion="alarm" href="${routeHref('alarm')}">${icon('alarm')}Alarm auslösen</a>
        <a class="knopf gross leise" href="${routeHref('einsatz')}">Einsatz anpassen</a>
      </div>
      <h3>Letzte Einsätze</h3>
      ${verlaufHtml()}
    </section>
    <section class="modus-karte" aria-labelledby="start-fragen">
      <h2 id="start-fragen">${icon('buch', 20)}Fragen</h2>
      <p>${fragen.length} Fragen aus GF I und GF II. Was du falsch beantwortest, kommt öfter dran.</p>
      <p class="lernstand-zahl"><b>${stufen[0].n}</b> von ${fragen.length} sitzen</p>
      <div class="lernstand-balken" aria-hidden="true">${stufen.map((s) => (s.n ? `<span class="${s.klasse}" style="flex:${s.n}"></span>` : '')).join('')}</div>
      <ul class="lernstand-legende">${stufen.map((s) => `<li><i class="${s.klasse}"></i>${s.name}<b>${s.n}</b></li>`).join('')}</ul>
      <div class="start-knoepfe"><a class="knopf gross" href="${routeHref('fragen')}">${bearbeitet.length ? 'Weiter üben' : 'Fragen üben'} ${icon('pfeil')}</a>
        <a class="knopf gross leise" href="${routeHref('pruefung')}">${icon('uhr')}Prüfung</a></div>
      <h3>Lernstand sichern</h3>
      <div class="start-knoepfe sicherung">
        <button type="button" class="knopf klein leise" data-sichern>${icon('sichern')}In Datei sichern</button>
        <button type="button" class="knopf klein leise" data-einlesen>${icon('einlesen')}Aus Datei einlesen</button>
        <input type="file" accept="application/json,.json" data-sicherung-datei hidden />
      </div>
      <p class="sicherung-meldung" role="status">${esc(sicherungMeldung)}</p>
    </section>
  </main>${fusszeile()}`;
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

/** Wie `mitKopf`, zusätzlich mit Fußzeile. Der Einsatz hat keine: Er füllt den ganzen Bildschirm. */
function mitFuss(titel: string, inhalt: (ziel: HTMLElement) => (() => void) | void) {
  return (ziel: HTMLElement) => {
    const ende = mitKopf(titel, inhalt)(ziel);
    ziel.insertAdjacentHTML('beforeend', fusszeile());
    return ende;
  };
}

const infoseite = (titel: string, html: string) => mitFuss(titel, (z) => void (z.innerHTML = `<main class="info">${html}</main>`));

const SEITEN: Record<Route, (ziel: HTMLElement) => (() => void) | void> = {
  start: zeigeStart,
  fragen: mitFuss('Fragenmodus', (z) => zeigeFragenmodus(z, fragenIds(location.hash))),
  pruefung: mitFuss('Prüfungsmodus', zeigePruefung),
  ueber: infoseite('Über und Anleitung', UEBER),
  impressum: infoseite('Impressum', IMPRESSUM),
  datenschutz: infoseite('Datenschutz', DATENSCHUTZ),
  einsatz: mitKopf('Einsatzmodus', (z) => zeigeEinsatzmodus(z)),
  alarm: mitKopf('Einsatzmodus', (z) => zeigeEinsatzmodus(z, true)),
};

const NAME = 'Einsatzleiter-Trainer';
const TITEL: Record<Route, string> = {
  start: NAME,
  fragen: `Fragen üben – ${NAME}`,
  pruefung: `Prüfung – ${NAME}`,
  einsatz: `Einsatz – ${NAME}`,
  alarm: `Einsatz – ${NAME}`,
  ueber: `Über und Anleitung – ${NAME}`,
  impressum: `Impressum – ${NAME}`,
  datenschutz: `Datenschutz – ${NAME}`,
};

let aufraeumen: (() => void) | void;
let gezeigterHash = location.hash;

function render(): void {
  gezeigterHash = location.hash;
  const route = parseRoute(location.hash);
  document.title = TITEL[route];
  try {
    const vorher = aufraeumen;
    aufraeumen = undefined;
    vorher?.();
    aufraeumen = SEITEN[route](app);
  } catch (e) {
    console.error(e);
    app.innerHTML = kopf('Fehler') + fehlerseite();
  }
}

window.addEventListener('error', (e) => {
  // ohne `error`: Browserhinweise wie „ResizeObserver loop“, kein Absturz
  if (e.error) meldeFehler();
});
window.addEventListener('unhandledrejection', meldeFehler);
document.addEventListener('click', (e) => {
  if ((e.target as HTMLElement).closest('[data-neu-laden]')) location.reload();
});

verdrahteThema();
window.addEventListener('hashchange', () => {
  if (location.hash === gezeigterHash) return;
  if (darfVerlassen()) {
    render();
    window.scrollTo(0, 0);
  } else history.pushState(null, '', gezeigterHash || '#/');
});
render();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('/sw.js').catch((e) => console.warn('Service Worker:', e));
}
