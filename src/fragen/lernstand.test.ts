import { describe, expect, it } from 'vitest';
import { bewerte, fachVon, ladeLernstand, SCHLUESSEL, speichereLernstand, type Speicher } from './lernstand.ts';

const speicher = (): Speicher & { daten: Map<string, string> } => {
  const daten = new Map<string, string>();
  return { daten, getItem: (k) => daten.get(k) ?? null, setItem: (k, v) => void daten.set(k, v) };
};

describe('Lernstand', () => {
  it('neu = Fach 1; richtig steigt bis 5; falsch fällt auf 1', () => {
    let l = {};
    expect(fachVon(l, 'x')).toBe(1);
    for (let i = 0; i < 6; i++) l = bewerte(l, 'x', true);
    expect(fachVon(l, 'x')).toBe(5);
    l = bewerte(l, 'x', false);
    expect(fachVon(l, 'x')).toBe(1);
  });
  it('speichert und lädt; kaputte Daten ergeben leeren Lernstand', () => {
    const s = speicher();
    speichereLernstand(s, bewerte({}, 'x', true, new Date('2026-01-01T00:00:00Z')));
    expect(ladeLernstand(s).x).toEqual({ fach: 2, richtig: 1, falsch: 0, zuletzt: '2026-01-01T00:00:00.000Z' });
    s.setItem(SCHLUESSEL, '{kaputt');
    expect(ladeLernstand(s)).toEqual({});
  });
});
