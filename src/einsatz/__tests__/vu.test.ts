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

  it('Entstehungsbrand wird ohne Brandschutz zum Fahrzeugbrand', () => {
    const z = laufe(neu({ brand: 'entstehung' }), 301);
    expect(ausgeloest(z)).toContain('r_fahrzeugbrand');
    expect(z.bereiche[0].feuer).toBe(2);
  });
});
