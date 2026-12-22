// Prüfungsmodus ohne DOM: Fragen ziehen, Antworten bewerten, Ergebnis je Kategorie.
import type { Buchstabe, Frage } from './validierung.ts';

export type Antworten = Record<string, Buchstabe[]>;

/** Zieht `anzahl` verschiedene Fragen gleichverteilt; Karteikarten (`frei`) lassen sich nicht automatisch werten. */
export function zieheFragen(fragen: Frage[], anzahl: number, zufall = Math.random): Frage[] {
  const pool = fragen.filter((q) => q.typ !== 'frei');
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(zufall() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, anzahl);
}

/** Richtig nur, wenn genau die richtigen Antworten gewählt sind. */
export const istRichtig = (q: Frage, gewaehlt: Buchstabe[] = []): boolean =>
  gewaehlt.length === q.richtig.length && gewaehlt.every((b) => q.richtig.includes(b));

export interface PruefungsErgebnis {
  richtig: number;
  gesamt: number;
  unbeantwortet: number;
  /** schwächste Kategorie zuerst */
  kategorien: { name: string; richtig: number; gesamt: number }[];
  falsche: Frage[];
}

export function werteAus(fragen: Frage[], antworten: Antworten): PruefungsErgebnis {
  const kategorien = new Map<string, { name: string; richtig: number; gesamt: number }>();
  for (const q of fragen) {
    const k = kategorien.get(q.kategorie) ?? { name: q.kategorie, richtig: 0, gesamt: 0 };
    k.gesamt++;
    if (istRichtig(q, antworten[q.id])) k.richtig++;
    kategorien.set(q.kategorie, k);
  }
  const falsche = fragen.filter((q) => !istRichtig(q, antworten[q.id]));
  return {
    richtig: fragen.length - falsche.length,
    gesamt: fragen.length,
    unbeantwortet: fragen.filter((q) => !antworten[q.id]?.length).length,
    kategorien: [...kategorien.values()].sort((a, b) => a.richtig / a.gesamt - b.richtig / b.gesamt || a.name.localeCompare(b.name, 'de')),
    falsche,
  };
}
