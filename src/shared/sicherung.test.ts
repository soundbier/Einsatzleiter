import { describe, expect, it } from 'vitest';
import { ladeVerlauf, merkeEinsatz } from '../einsatz/vorbereitung.ts';
import { ladeLernstand, speichereLernstand, type Speicher } from '../fragen/lernstand.ts';
import { exportiere, importiere } from './sicherung.ts';

function neuerSpeicher(): Speicher {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v) };
}
const e = (fach: number, zuletzt: string) => ({ fach, richtig: 1, falsch: 0, zuletzt });
const einsatz = { szenarioId: 'x', titel: 'X', am: '2026-01-02T10:00:00.000Z', grund: 'abbruch', dauer: 5, gerettet: 0, betroffene: 1 } as const;

describe('Sicherungsdatei', () => {
  it('überträgt alles auf ein neues Gerät, zweites Einlesen ändert nichts', () => {
    const a = neuerSpeicher();
    speichereLernstand(a, { 'GF1-001': e(3, '2026-01-01T00:00:00.000Z') });
    merkeEinsatz(a, einsatz);
    const b = neuerSpeicher();
    expect(importiere(b, exportiere(a))).toEqual({ fragen: 1, einsaetze: 1 });
    expect(ladeLernstand(b)).toEqual(ladeLernstand(a));
    expect(ladeVerlauf(b)).toEqual([einsatz]);
    expect(importiere(b, exportiere(a))).toEqual({ fragen: 0, einsaetze: 0 });
  });
  it('behält je Frage den neueren Eintrag', () => {
    const alt = neuerSpeicher();
    speichereLernstand(alt, { q: e(1, '2026-01-01T00:00:00.000Z') });
    const neu = neuerSpeicher();
    speichereLernstand(neu, { q: e(4, '2026-02-01T00:00:00.000Z') });
    importiere(neu, exportiere(alt));
    expect(ladeLernstand(neu).q.fach).toBe(4);
  });
  it('lehnt fremde Dateien ab und überspringt kaputte Einträge', () => {
    const s = neuerSpeicher();
    expect(() => importiere(s, 'kein json')).toThrow(/keine gültige/);
    expect(() => importiere(s, '{"app":"anders"}')).toThrow(/keine Sicherung/);
    const kaputt = JSON.stringify({ app: 'einsatzleiter-trainer', version: 1, lernstand: { a: { fach: 9 }, b: null }, einsaetze: [{ titel: '<b>' }] });
    expect(importiere(s, kaputt)).toEqual({ fragen: 0, einsaetze: 0 });
  });
});
