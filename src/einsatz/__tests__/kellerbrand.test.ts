import { describe, expect, it } from 'vitest';
import kb from '../../../data/szenarien/kellerbrand-gewerbe/szenario.json';
import { pruefeSzenario } from '../modell/validierung.ts';
import type { Szenario } from '../modell/typen.ts';
import { befehl, starte } from '../sim/index.ts';
import { laufe } from './hilfen.ts';
import { FZ } from './test-szenario.ts';

describe('Szenario kellerbrand-gewerbe', () => {
  it('ist gültig', () => {
    expect(pruefeSzenario(kb, FZ).fehler).toEqual([]);
  });

  it('lässt sich in Modus B bis zur Endbedingung durchspielen', () => {
    let z = starte(kb as Szenario, FZ, { fahrzeuge: ['HLF 20'], modus: 'B' });
    z = laufe(z, 185);
    z = befehl(z, { art: 'sicherungstrupp' });
    for (const a of ['wasser_hof', 'mr_keller']) z = befehl(z, { art: 'aktion', aktionId: a });
    z = laufe(z, 185); // Menschenrettung fertig, Angriffstrupp frei
    z = befehl(z, { art: 'aktion', aktionId: 'brand_keller' });
    z = laufe(z, 165);
    expect(z.bereiche.find((b) => b.id === 'keller')!.feuer).toBe(0);
    z = befehl(z, { art: 'aktion', aktionId: 'lueftung_eg' });
    z = laufe(z, 95);
    z = befehl(z, { art: 'uebergabe', personId: 'mitarbeiter' });
    z = laufe(z, 1);
    expect(z.beendet?.grund).toBe('endbedingung');
  });
});
