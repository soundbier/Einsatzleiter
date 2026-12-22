import { describe, expect, it } from 'vitest';
import { istRichtig, werteAus, zieheFragen } from './pruefung.ts';
import type { Frage } from './validierung.ts';

const frage = (id: string, kategorie: string, richtig: string, typ = 'sc') =>
  ({ id, kategorie, lehrgang: 'GF1', typ, frage: id, antworten: ['a', 'b', 'c'].map((b) => ({ buchstabe: b, text: b })), richtig: [...richtig] }) as unknown as Frage;
const F = [frage('1', 'Recht', 'a'), frage('2', 'Recht', 'ab', 'mc'), frage('3', 'Taktik', 'c'), frage('4', 'Taktik', '', 'frei')];

describe('Prüfungsmodus', () => {
  it('zieht verschiedene Fragen ohne Karteikarten', () => {
    const ids = zieheFragen(F, 10).map((q) => q.id).sort();
    expect(ids).toEqual(['1', '2', '3']);
    expect(zieheFragen(F, 2)).toHaveLength(2);
  });
  it('mc zählt nur vollständig', () => {
    expect(istRichtig(F[1], ['b', 'a'])).toBe(true);
    expect(istRichtig(F[1], ['a'])).toBe(false);
    expect(istRichtig(F[1], ['a', 'b', 'c'])).toBe(false);
    expect(istRichtig(F[0], undefined)).toBe(false);
  });
  it('Ergebnis je Kategorie, schwächste zuerst', () => {
    const e = werteAus(F.slice(0, 3), { 1: ['a'], 2: ['a'] });
    expect(e).toMatchObject({ richtig: 1, gesamt: 3, unbeantwortet: 1 });
    expect(e.kategorien).toEqual([{ name: 'Taktik', richtig: 0, gesamt: 1 }, { name: 'Recht', richtig: 1, gesamt: 2 }]);
    expect(e.falsche.map((q) => q.id)).toEqual(['2', '3']);
  });
});
