import fahrzeugeJson from '../../../data/fahrzeuge.json';
import type { FahrzeugDaten } from '../modell/typen.ts';
import { pruefeFahrzeuge, pruefeSzenarioRoh } from '../modell/validierung.ts';

export const FAHRZEUGE = fahrzeugeJson as FahrzeugDaten;

const dateien = import.meta.glob('/data/szenarien/*/szenario.json', { eager: true, import: 'default' });

/** Alle gültigen Szenarien in Rohform (mit Würfeln, vor `aufloesen`); ungültige werden übersprungen und in der Konsole gemeldet. */
export function ladeSzenarien(): unknown[] {
  const fz = pruefeFahrzeuge(FAHRZEUGE);
  if (fz.fehler.length) {
    console.error('fahrzeuge.json ungültig:', fz.fehler);
    return [];
  }
  return Object.entries(dateien).flatMap(([pfad, s]) => {
    const r = pruefeSzenarioRoh(s, FAHRZEUGE);
    if (r.fehler.length) {
      console.error(`${pfad} ungültig:`, r.fehler);
      return [];
    }
    return [s];
  });
}

const bilder = import.meta.glob('/data/szenarien/*/**/*.{jpg,jpeg,png,webp}', { eager: true, import: 'default', query: '?url' }) as Record<string, string>;

/** URL einer Bilddatei; `pfad` ist relativ zum Szenario-Ordner (wie in szenario.json). */
export function bildUrl(szenarioId: string, pfad: string): string {
  const url = bilder[`/data/szenarien/${szenarioId}/${pfad}`];
  if (!url) throw new Error(`Bild ${szenarioId}/${pfad} nicht gefunden`);
  return url;
}
