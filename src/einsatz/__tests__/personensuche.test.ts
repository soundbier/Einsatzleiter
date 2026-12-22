import { describe, expect, it } from 'vitest';
import kb from '../../../data/szenarien/kellerbrand-gewerbe/szenario.json';
import zb from '../../../data/szenarien/zimmerbrand-mfh/szenario.json';
import { pruefeSzenarioRoh } from '../modell/validierung.ts';
import { befehl, starte } from '../sim/index.ts';
import { fest, laufe } from './hilfen.ts';
import { FZ } from './test-szenario.ts';

describe('Personensuche', () => {
  it.each([
    [kb, 'eg_person', 'suche_eg', 'kunde'],
    [zb, 'treppe_person', 'suche_treppenraum', 'treppe'],
  ])('findet die unentdeckte Person (%#)', (roh, wuerfel, aktionId, personId) => {
    expect(pruefeSzenarioRoh(roh, FZ).fehler).toEqual([]);
    let z = starte(fest(roh, { [wuerfel]: 'ja' }), FZ, { fahrzeuge: ['HLF 20'], modus: 'B' });
    z = befehl(z, { art: 'sicherheitstrupp' });
    z = befehl(z, { art: 'aktion', aktionId });
    z = laufe(z, 155);
    expect(z.personen.find((p) => p.id === personId)!.status).toBe('gerettet');
  });
});
