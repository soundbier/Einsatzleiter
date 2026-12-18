import { describe, expect, it } from 'vitest';
import { filtere, waehle } from './auswahl.ts';
import type { Frage } from './validierung.ts';

const frage = (id: string, lehrgang = 'GF', kategorie = 'K'): Frage => ({
  id, lehrgang, kategorie, typ: 'frei', frage: '?', antworten: [], richtig: [], musterloesung: '!', quelle: 'Q', stand: 'S',
});

describe('Auswahl', () => {
  it('filtert nach Lehrgang und Kategorie', () => {
    const f = [frage('1', 'GF', 'A'), frage('2', 'TF', 'A'), frage('3', 'GF', 'B')];
    expect(filtere(f, { lehrgaenge: new Set(['GF']), kategorien: new Set(['A']) }).map((q) => q.id)).toEqual(['1']);
  });
  it('gewichtet Fach 1 16-mal stärker als Fach 5', () => {
    const f = [frage('neu'), frage('alt')];
    const l = { alt: { fach: 5, richtig: 4, falsch: 0, zuletzt: '' } };
    // Summe 17: [0,16) → neu, [16,17) → alt
    expect(waehle(f, l, undefined, () => 15.9 / 17)?.id).toBe('neu');
    expect(waehle(f, l, undefined, () => 16.1 / 17)?.id).toBe('alt');
  });
  it('wiederholt die letzte Frage nicht direkt, außer sie ist die einzige', () => {
    expect(waehle([frage('1'), frage('2')], {}, '1', () => 0)?.id).toBe('2');
    expect(waehle([frage('1')], {}, '1', () => 0)?.id).toBe('1');
    expect(waehle([], {})).toBeUndefined();
  });
});
