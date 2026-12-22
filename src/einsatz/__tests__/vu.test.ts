import { describe, expect, it } from 'vitest';
import vu from '../../../data/szenarien/vu-landstrasse/szenario.json';
import { pruefeSzenarioRoh } from '../modell/validierung.ts';
import { befehl, starte, type Zustand } from '../sim/index.ts';
import { fest, laufe, letzte } from './hilfen.ts';
import { FZ } from './test-szenario.ts';

const neu = (werte = {}) => starte(fest(vu, werte), FZ, { fahrzeuge: ['HLF 20'], modus: 'B' });
const tue = (z: Zustand, aktionId: string, sek: number) => laufe(befehl(z, { art: 'aktion', aktionId }), sek);
const ausgeloest = (z: Zustand) => z.protokoll.flatMap((e) => (e.art === 'verschlechterung' ? [e.regelId] : []));

describe('Szenario vu-landstrasse', () => {
  it('ist in allen Würfelkombinationen gültig', () => {
    expect(pruefeSzenarioRoh(vu, FZ).fehler).toEqual([]);
  });

  it('lässt sich bis zur Endbedingung durchspielen', () => {
    let z = laufe(neu(), 1);
    z = befehl(z, { art: 'aktion', aktionId: 'absichern' });
    z = befehl(z, { art: 'aktion', aktionId: 'brandschutz' });
    z = tue(z, 'unterbauen', 125);
    z = befehl(z, { art: 'aktion', aktionId: 'batterie' });
    z = tue(z, 'erstoeffnung', 95);
    z = befehl(z, { art: 'aktion', aktionId: 'rettung' });
    z = tue(z, 'rettung_beifahrer', 305);
    for (const personId of ['fahrer', 'beifahrer']) z = befehl(z, { art: 'uebergabe', personId });
    z = laufe(z, 1);
    expect(z.beendet?.grund).toBe('endbedingung');
    expect(ausgeloest(z)).not.toContain('r_airbag');
  });

  it('lehnt die Rettung ohne Unterbauen ab', () => {
    const z = befehl(laufe(neu(), 1), { art: 'aktion', aktionId: 'rettung' });
    expect(letzte(z, 'rueckmeldung')).toMatchObject({ text: expect.stringMatching(/Erst das Fahrzeug sichern/) });
  });

  it('kennt keinen Sicherheitstrupp', () => {
    const z = befehl(laufe(neu(), 1), { art: 'sicherheitstrupp' });
    expect(z.sicherheitstrupp).toBeNull();
    expect(letzte(z, 'befehl')).toMatchObject({ ausgefuehrt: false });
    expect(JSON.stringify(vu)).not.toContain('Hauseingang');
  });

  it('meldet jeden Auftrag einmal und mit der eingesetzten Einheit', () => {
    let z = befehl(laufe(neu(), 1), { art: 'auftrag', einheit: { art: 'trupp', fahrzeug: 'f1', trupp: 'angriffstrupp' }, auftrag: 'Betriebsstoffe binden', mittel: ['oelbindemittel'], ziel: 'Fahrbahn' });
    z = laufe(z, 121);
    expect(z.protokoll.flatMap((e) => ('text' in e && e.text.includes('gebunden.') ? [e.text] : []))).toEqual(['Angriffstrupp: Auslaufende Betriebsstoffe gebunden.']);
  });

  it('Umfeld absuchen entfällt, wenn die Beifahrerin schon gerettet ist', () => {
    const z = befehl(tue(laufe(neu(), 1), 'rettung_beifahrer', 121), { art: 'aktion', aktionId: 'umfeld' });
    expect(letzte(z, 'befehl')).toMatchObject({ ausgefuehrt: false });
  });

  it('Entstehungsbrand wird ohne Brandschutz zum Fahrzeugbrand', () => {
    const z = laufe(neu({ brand: 'entstehung' }), 301);
    expect(ausgeloest(z)).toContain('r_fahrzeugbrand');
    expect(z.bereiche[0].feuer).toBe(2);
  });
});
