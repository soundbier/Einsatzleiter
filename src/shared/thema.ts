// Hell/Dunkel: gespeicherte Wahl, sonst Systemeinstellung. index.html setzt das Attribut schon vor dem ersten Zeichnen.
import { icon } from './icons.ts';
import { speicher } from './speicher.ts';

export type Thema = 'hell' | 'dunkel';
export const THEMA_SCHLUESSEL = 'elt.thema';

export function aktuellesThema(): Thema {
  return document.documentElement.dataset.thema === 'dunkel' ? 'dunkel' : 'hell';
}

export function setzeThema(t: Thema): void {
  document.documentElement.dataset.thema = t;
  speicher.setItem(THEMA_SCHLUESSEL, t);
  // Browserleiste in der Farbe der Kopfzeile (Token --kopf aus app.css)
  const kopf = getComputedStyle(document.documentElement).getPropertyValue('--kopf').trim();
  if (kopf) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', kopf);
}

export function themaKnopf(): string {
  const dunkel = aktuellesThema() === 'dunkel';
  const titel = dunkel ? 'Helles Design' : 'Dunkles Design';
  return `<button type="button" class="thema-knopf" data-thema-wechsel title="${titel}" aria-label="${titel}">${icon(dunkel ? 'sonne' : 'mond')}</button>`;
}

/** Ein Klick-Handler für alle Themenknöpfe (auch nach Neuzeichnen). */
export function verdrahteThema(): void {
  document.addEventListener('click', (e) => {
    const k = (e.target as HTMLElement).closest('[data-thema-wechsel]');
    if (!k) return;
    setzeThema(aktuellesThema() === 'dunkel' ? 'hell' : 'dunkel');
    k.outerHTML = themaKnopf();
  });
}
