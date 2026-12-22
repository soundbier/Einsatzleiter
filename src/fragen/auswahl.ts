import { fachVon, type Lernstand } from './lernstand.ts';
import type { Frage } from './validierung.ts';

export interface Filter {
  lehrgaenge: Set<string>;
  kategorien: Set<string>;
}

export function filtere(fragen: Frage[], f: Filter): Frage[] {
  return fragen.filter((q) => f.lehrgaenge.has(q.lehrgang) && f.kategorien.has(q.kategorie));
}

/** Neue Liste in zufälliger Reihenfolge (Fisher-Yates). */
export function mische<T>(liste: readonly T[], zufall = Math.random): T[] {
  const neu = [...liste];
  for (let i = neu.length - 1; i > 0; i--) {
    const j = Math.floor(zufall() * (i + 1));
    [neu[i], neu[j]] = [neu[j], neu[i]];
  }
  return neu;
}

/** Frage mit gemischten Antworten; `buchstabe` bleibt die Kennung aus der CSV und ist nicht die angezeigte Position. */
export const mitGemischtenAntworten = (q: Frage, zufall = Math.random): Frage => ({ ...q, antworten: mische(q.antworten, zufall) });

export const gewicht = (fach: number): number => 2 ** (5 - fach);

/**
 * Gewichteter Zufall (Fach 1 = 16-fach, Fach 5 = 1-fach).
 * Die zuletzt gezeigte Frage kommt nicht direkt wieder, außer sie ist die einzige.
 */
export function waehle(fragen: Frage[], l: Lernstand, letzteId?: string, zufall = Math.random): Frage | undefined {
  const pool = fragen.length > 1 ? fragen.filter((q) => q.id !== letzteId) : fragen;
  const summe = pool.reduce((s, q) => s + gewicht(fachVon(l, q.id)), 0);
  let r = zufall() * summe;
  for (const q of pool) {
    r -= gewicht(fachVon(l, q.id));
    if (r < 0) return q;
  }
  return pool.at(-1);
}
