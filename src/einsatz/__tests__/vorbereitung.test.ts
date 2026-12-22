import { describe, expect, it } from 'vitest';
import type { Speicher } from '../../fragen/lernstand.ts';
import {
  artVon, EINSTELLUNGEN_SCHLUESSEL, ladeEinstellungen, ladeVerlauf, merkeEinsatz, speichereEinstellungen, standardEinstellungen,
  VERLAUF_MAX, VERLAUF_SCHLUESSEL, zieheSzenario, type VerlaufEintrag,
} from '../vorbereitung.ts';

const speicher = (): Speicher => {
  const d = new Map<string, string>();
  return { getItem: (k) => d.get(k) ?? null, setItem: (k, v) => void d.set(k, v) };
};
const TYPEN = ['LF 20', 'DLK 23/12'];
const eintrag = (titel: string): VerlaufEintrag => ({ szenarioId: 'x', titel, am: '2026-01-01T00:00:00Z', grund: 'zeit', dauer: 60, gerettet: 1, betroffene: 2 });

describe('Einstellungen', () => {
  it('speichert und lädt, auch die Reihenfolge der Fahrzeuge', () => {
    const s = speicher();
    const e = { fahrzeuge: ['DLK 23/12', 'LF 20', 'LF 20'], modus: 'B', wasser: false, art: 'hilfe' } as const;
    speichereEinstellungen(s, { ...e, fahrzeuge: [...e.fahrzeuge] });
    expect(ladeEinstellungen(s, TYPEN)).toEqual(e);
  });
  it('kaputte Daten und unbekannte Fahrzeuge ergeben den Standard', () => {
    const s = speicher();
    s.setItem(EINSTELLUNGEN_SCHLUESSEL, '{kaputt');
    expect(ladeEinstellungen(s, TYPEN)).toEqual(standardEinstellungen());
    s.setItem(EINSTELLUNGEN_SCHLUESSEL, '{"fahrzeuge":["RW"],"modus":"C","wasser":1,"art":"x"}');
    expect(ladeEinstellungen(s, TYPEN)).toEqual(standardEinstellungen());
  });
  it('ein voller Speicher wirft nicht', () => {
    const s: Speicher = { getItem: () => null, setItem: () => { throw new Error('voll'); } };
    expect(() => speichereEinstellungen(s, standardEinstellungen())).not.toThrow();
  });
});

describe('Verlauf', () => {
  it('neuester zuerst, begrenzt, ungültige Einträge fallen weg', () => {
    const s = speicher();
    s.setItem(VERLAUF_SCHLUESSEL, '[{"titel":1},null]');
    expect(ladeVerlauf(s)).toEqual([]);
    for (let i = 0; i < VERLAUF_MAX + 2; i++) merkeEinsatz(s, eintrag(`E${i}`));
    expect(ladeVerlauf(s)).toHaveLength(VERLAUF_MAX);
    expect(ladeVerlauf(s)[0].titel).toBe(`E${VERLAUF_MAX + 1}`);
  });
});

describe('zieheSzenario', () => {
  const f1 = { id: 'f1', alarm: { stichwort: 'F2 – Kellerbrand' } };
  const f2 = { id: 'f2', alarm: { stichwort: 'F2 Y – Zimmerbrand' } };
  const th = { id: 'th', alarm: { stichwort: 'TH Y – Verkehrsunfall' } };
  it('erkennt die Einsatzart am Stichwort', () => {
    expect([f1, th].map(artVon)).toEqual(['brand', 'hilfe']);
  });
  it('filtert nach Art und wiederholt das letzte nicht direkt', () => {
    for (const r of [0, 0.5, 0.99]) {
      expect(zieheSzenario([f1, f2, th], 'brand', 'f1', () => r)).toBe(f2);
      expect(zieheSzenario([f1, f2, th], 'alle', 'th', () => r)).not.toBe(th);
    }
  });
  it('wiederholt, wenn es kein anderes gibt', () => {
    expect(zieheSzenario([f1, th], 'hilfe', 'th')).toBe(th);
  });
});
