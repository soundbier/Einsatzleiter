// Prüfungsmodus ohne DOM: Fragen ziehen, Antworten bewerten, Ergebnis je Kategorie.
import { mische, mitGemischtenAntworten } from './auswahl.ts';
import type { Buchstabe, Frage } from './validierung.ts';

export type Antworten = Record<string, Buchstabe[]>;

/** Zieht `anzahl` verschiedene Fragen gleichverteilt, je mit gemischten Antworten; Karteikarten (`frei`) lassen sich nicht automatisch werten. */
export function zieheFragen(fragen: Frage[], anzahl: number, zufall = Math.random): Frage[] {
  return mische(fragen.filter((q) => q.typ !== 'frei'), zufall)
    .slice(0, anzahl)
    .map((q) => mitGemischtenAntworten(q, zufall));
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
