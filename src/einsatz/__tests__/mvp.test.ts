import { describe, expect, it } from 'vitest';
import mvp from '../../../data/szenarien/zimmerbrand-mfh/szenario.json';
import { auswerten } from '../feedback/auswerten.ts';
import type { Szenario } from '../modell/typen.ts';
import { befehl, starte } from '../sim/index.ts';
import { laufe } from './hilfen.ts';
import { FZ } from './test-szenario.ts';

describe('MVP-Szenario (Gerüst)', () => {
  it('lässt sich in Modus B von Alarm bis Ende durchspielen', () => {
    let z = starte(mvp as Szenario, FZ, { fahrzeug: 'LF 20', modus: 'B' });
    z = befehl(z, { art: 'nachalarmRettungsdienst' });
    z = befehl(z, { art: 'nachalarmRettungsdienst' });
    for (const a of ['rauchschutz', 'wasser_hydrant', 'brand_whg']) z = befehl(z, { art: 'aktion', aktionId: a });
    z = laufe(z, 100); // Rauchschutz fertig (90 s), Angriffstrupp wieder frei
    z = befehl(z, { art: 'aktion', aktionId: 'mr_whg' });
    z = laufe(z, 330); // DLK ab 420 s
    z = befehl(z, { art: 'aktion', aktionId: 'mr_dlk' });
    z = befehl(z, { art: 'aktion', aktionId: 'lueftung' });
    z = laufe(z, 300);
    for (const p of ['kind', 'mutter', 'fenster']) z = befehl(z, { art: 'uebergabe', personId: p });
    z = laufe(z, 1);
    expect(z.beendet?.grund).toBe('endbedingung');
    const f = auswerten(z);
    expect(f.personen.filter((p) => p.art === 'betroffener').every((p) => p.status === 'uebergeben')).toBe(true);
    // Brandbekämpfung lief vor dem Rauchschutz los → Treppenraum verraucht
    expect(f.verschlechterungen.map((v) => v.grund)).toContain('Wohnungstür ohne Rauchschutz offen – Rauch dringt in den Treppenraum.');
  });
});
