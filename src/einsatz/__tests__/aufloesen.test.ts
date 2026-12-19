import { describe, expect, it } from 'vitest';
import { aufloesen, grundlage, kombinationen, wuerfelVon } from '../modell/aufloesen.ts';

const W = [
  { id: 'w1', werte: [{ id: 'x', beschreibung: 'Wert x', texte: { G: '2. OG' } }, { id: 'y', texte: { G: '1. OG' } }] },
  { id: 'w2', werte: [{ id: 'p', beschreibung: 'Wert p' }, { id: 'q' }, { id: 'r' }] },
];

describe('aufloesen', () => {
  it('lässt ein Szenario ohne wuerfel unverändert', () => {
    const x = { id: 's', liste: [{ id: 'a' }], text: 'ohne {G}' };
    const r = aufloesen(x);
    expect(r.szenario).toEqual(x);
    expect(r.ergebnis).toEqual({});
    expect(r.ausgangslage).toEqual([]);
  });

  it('filtert Listenelemente nach nurWenn (UND/ODER) und entfernt nurWenn', () => {
    const roh = { wuerfel: W, liste: [{ id: 'a', nurWenn: { w1: 'x' } }, { id: 'b', nurWenn: { w1: 'y', w2: ['p', 'q'] } }, { id: 'c' }] };
    const s = aufloesen(roh, { fest: { w1: 'y', w2: 'q' } }).szenario as unknown as { liste: object[] };
    expect(s.liste).toEqual([{ id: 'b' }, { id: 'c' }]);
    const s2 = aufloesen(roh, { fest: { w1: 'y', w2: 'r' } }).szenario as unknown as { liste: { id: string }[] };
    expect(s2.liste.map((e) => e.id)).toEqual(['c']);
  });

  it('ersetzt $je, auch verschachtelt', () => {
    const roh = {
      wuerfel: W,
      a: { $je: 'w1', x: 300, y: { a: 1 } },
      kraefte: { nachalarm: { je: { 'DLK 23/12': { $je: 'w2', p: 1, q: { $je: 'w1', x: 2, y: 3 }, r: 4 } } } },
    };
    const s = aufloesen(roh, { fest: { w1: 'y', w2: 'q' } }).szenario as unknown as { a: unknown; kraefte: { nachalarm: { je: Record<string, number> } } };
    expect(s.a).toEqual({ a: 1 });
    expect(s.kraefte.nachalarm.je['DLK 23/12']).toBe(3);
  });

  it('ersetzt Platzhalter nur in Zeichenketten-Werten, nicht in Schlüsseln', () => {
    const roh = { wuerfel: W, t: 'Rauch {G}', e: '{{x}}', o: { '{G}': 'Fenster {G}' }, l: ['{G}'] };
    const s = aufloesen(roh, { fest: { w1: 'y', w2: 'p' } }).szenario as unknown as Record<string, unknown>;
    expect(s.t).toBe('Rauch 1. OG');
    expect(s.e).toBe('{x}');
    expect(s.o).toEqual({ '{G}': 'Fenster 1. OG' });
    expect(s.l).toEqual(['1. OG']);
  });

  it('würfelt nach Gewicht ohne Überlauf', () => {
    const roh = { wuerfel: [{ id: 'g', werte: [{ id: 'a', gewicht: 3 }, { id: 'b', gewicht: 1 }] }] };
    expect(aufloesen(roh, { zufall: () => 0.74 }).ergebnis).toEqual({ g: 'a' });
    expect(aufloesen(roh, { zufall: () => 0.75 }).ergebnis).toEqual({ g: 'b' });
    expect(aufloesen(roh, { zufall: () => 0.999999 }).ergebnis).toEqual({ g: 'b' });
  });

  it('wirft bei unbekanntem Wert in fest und würfelt fehlende Würfel', () => {
    const roh = { wuerfel: W };
    expect(() => aufloesen(roh, { fest: { w1: 'nix' } })).toThrow(/w1/);
    expect(() => aufloesen(roh, { fest: { zz: 'x' } })).toThrow(/zz/);
    expect(aufloesen(roh, { fest: {}, zufall: () => 0 }).ergebnis).toEqual({ w1: 'x', w2: 'p' });
    expect(aufloesen(roh, { fest: { w2: 'r' }, zufall: () => 0.99 }).ergebnis).toEqual({ w1: 'y', w2: 'r' });
  });

  it('liefert die Ausgangslage aus den vorhandenen Beschreibungen', () => {
    expect(aufloesen({ wuerfel: W }, { fest: { w1: 'x', w2: 'p' } }).ausgangslage).toEqual(['Wert x', 'Wert p']);
    expect(aufloesen({ wuerfel: W }, { fest: { w1: 'y', w2: 'p' } }).ausgangslage).toEqual(['Wert p']);
  });

  it('ersetzt Platzhalter auch in der Ausgangslage', () => {
    const roh = { wuerfel: [W[0], { id: 'b', werte: [{ id: 'n', beschreibung: 'Brand im {G}' }, { id: 'm' }] }] };
    expect(aufloesen(roh, { fest: { w1: 'y', b: 'n' } }).ausgangslage).toEqual(['Brand im 1. OG']);
  });

  it('bildet alle Kombinationen, Grundlage zuerst', () => {
    const k = kombinationen(W);
    expect(k).toHaveLength(6);
    expect(k[0]).toEqual(grundlage(W));
    expect(grundlage(W)).toEqual({ w1: 'x', w2: 'p' });
    expect(new Set(k.map((e) => JSON.stringify(e))).size).toBe(6);
  });

  it('entfernt den wuerfel-Block und liest ihn mit wuerfelVon', () => {
    expect(wuerfelVon({ wuerfel: W })).toBe(W);
    expect(wuerfelVon({})).toEqual([]);
    expect(aufloesen({ wuerfel: W }).szenario).not.toHaveProperty('wuerfel');
  });
});
