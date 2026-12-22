// Anzeige bei Programmfehlern: ganze Seite, wenn eine Ansicht nicht aufgebaut werden kann, sonst ein Hinweis am Rand.
import { icon } from './icons.ts';

export const MELDEN_URL = 'https://github.com/soundbier/Einsatzleiter/issues';

const knoepfe = `<button type="button" class="knopf" data-neu-laden>Neu laden</button>
  <a class="knopf leise" href="${MELDEN_URL}" target="_blank" rel="noopener noreferrer">Fehler melden</a>`;

export const fehlerseite = (): string => `<main class="platzhalter" role="alert">
  <span class="modus-icon">${icon('warnung', 20)}</span>
  <p class="platzhalter-titel">Diese Seite konnte nicht geladen werden.</p>
  <p>Dein gespeicherter Lernstand bleibt erhalten. Lade die Seite neu oder gehe zurück zur Startseite.</p>
  <div class="fehler-knoepfe">${knoepfe}<a class="knopf leise" href="#/">Startseite</a></div>
</main>`;

/** Fehler im laufenden Betrieb: einmaliger Hinweis, der einen laufenden Einsatz nicht abbricht. */
export function meldeFehler(): void {
  if (document.querySelector('.fehler-hinweis')) return;
  const el = document.createElement('div');
  el.className = 'fehler-hinweis';
  el.setAttribute('role', 'alert');
  el.innerHTML = `<p><b>Es ist ein Fehler aufgetreten.</b> Wenn etwas nicht mehr reagiert, lade die Seite neu. Ein laufender Einsatz geht dabei verloren.</p>
    <div class="fehler-knoepfe">${knoepfe}<button type="button" class="knopf leise" data-schliessen>Schließen</button></div>`;
  // nur ausblenden: ein Fehler im Sekundentakt soll den Hinweis nicht immer wieder öffnen
  el.querySelector('[data-schliessen]')!.addEventListener('click', () => (el.hidden = true));
  document.body.append(el);
}
