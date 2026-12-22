import { describe, expect, it } from 'vitest';
import kb from '../../../data/szenarien/kellerbrand-gewerbe/szenario.json';
import { auswerten } from '../feedback/auswerten.ts';
import { pruefeSzenarioRoh } from '../modell/validierung.ts';
import { befehl, hinweiseAmStandort, starte, type Zustand } from '../sim/index.ts';
import { fest, laufe } from './hilfen.ts';
import { FZ } from './test-szenario.ts';

const bereich = (z: Zustand, id: string) => z.bereiche.find((b) => b.id === id)!;
const ausgeloest = (z: Zustand) => z.protokoll.flatMap((e) => (e.art === 'verschlechterung' ? [e.regelId] : []));

describe('Szenario kellerbrand-gewerbe', () => {
  it('ist in allen Würfelkombinationen gültig', () => {
    expect(pruefeSzenarioRoh(kb, FZ).fehler).toEqual([]);
  });

  it('lässt sich in Modus B bis zur Endbedingung durchspielen (Grundlage)', () => {
    let z = starte(fest(kb), FZ, { fahrzeuge: ['HLF 20'], modus: 'B' });
    z = laufe(z, 185);
    z = befehl(z, { art: 'sicherungstrupp' });
    for (const a of ['wasser_hof', 'mr_keller']) z = befehl(z, { art: 'aktion', aktionId: a });
    z = laufe(z, 185); // Menschenrettung fertig, Angriffstrupp frei
    z = befehl(z, { art: 'aktion', aktionId: 'brand_keller' });
    z = laufe(z, 165);
    expect(bereich(z, 'keller').feuer).toBe(0);
    z = befehl(z, { art: 'aktion', aktionId: 'lueftung_eg' });
    z = laufe(z, 95);
    expect(hinweiseAmStandort(z).map((h) => h.id)).not.toContain('lichtschaechte');
    z = befehl(z, { art: 'uebergabe', personId: 'mitarbeiter' });
    z = laufe(z, 1);
    expect(z.beendet?.grund).toBe('endbedingung');
  });

  it('zeigt das Warnschild nur bei Gefahrstoff', () => {
    const schilder = (g: string) => fest(kb, { gefahrstoff: g }).hinweise!.filter((h) => h.id.startsWith('warnschild')).map((h) => h.id);
    expect(schilder('keiner')).toEqual([]);
    expect(schilder('gasflaschen')).toEqual(['warnschild']);
  });

  it('ohne Vermissten: löschen und lüften reicht, Hausmeister sagt „alle draußen“', () => {
    const s = fest(kb, { vermisst: 'nein' });
    expect(s.personen.map((p) => p.id)).not.toContain('mitarbeiter');
    expect(s.personen.find((p) => p.id === 'hausmeister')!.aussagen.map((a) => a.text).join(' ')).toMatch(/draußen/);
    let z = starte(s, FZ, { fahrzeuge: ['HLF 20'], modus: 'B' });
    z = laufe(z, 185);
    z = befehl(z, { art: 'sicherungstrupp' });
    for (const a of ['wasser_hof', 'brand_keller']) z = befehl(z, { art: 'aktion', aktionId: a });
    z = laufe(z, 165);
    z = befehl(z, { art: 'aktion', aktionId: 'lueftung_eg' });
    z = laufe(z, 95);
    expect(z.beendet?.grund).toBe('endbedingung');
  });

  it('Gasflaschen ohne Kühlung: Verschlechterung nach 240 s', () => {
    let z = starte(fest(kb, { gefahrstoff: 'gasflaschen' }), FZ, { fahrzeuge: ['HLF 20'], modus: 'B' });
    z = laufe(z, 241);
    expect(ausgeloest(z)).toContain('r_gasflaschen');
    expect(bereich(z, 'keller').feuer).toBe(3);
  });

  it('Gasflaschen mit Kühlung: keine Verschlechterung', () => {
    let z = starte(fest(kb, { gefahrstoff: 'gasflaschen' }), FZ, { fahrzeuge: ['HLF 20'], modus: 'B' });
    z = befehl(z, { art: 'sicherungstrupp' });
    z = befehl(z, { art: 'aktion', aktionId: 'kuehlen' });
    z = laufe(z, 300);
    expect(ausgeloest(z)).not.toContain('r_gasflaschen');
  });

  it('Lösemittel: Ausbreitung im Keller schon nach 240 s', () => {
    let z = starte(fest(kb, { gefahrstoff: 'loesemittel' }), FZ, { fahrzeuge: ['HLF 20'], modus: 'B' });
    z = laufe(z, 241);
    expect(bereich(z, 'keller').feuer).toBe(3);
  });

  it('Warten lässt das Feuer ins EG übergreifen, die Lage bleibt lösbar', () => {
    let z = starte(fest(kb), FZ, { fahrzeuge: ['HLF 20', 'LF 20'], modus: 'B' });
    z = laufe(z, 790);
    expect(ausgeloest(z)).toContain('r_ins_eg');
    expect(bereich(z, 'eg').feuer).toBeGreaterThanOrEqual(1);
    z = befehl(z, { art: 'sicherungstrupp' });
    for (const a of ['wasser_hof', 'mr_keller', 'brand_keller']) z = befehl(z, { art: 'aktion', aktionId: a });
    z = laufe(z, 185);
    z = befehl(z, { art: 'aktion', aktionId: 'brand_eg' });
    z = laufe(z, 125);
    expect(bereich(z, 'keller').feuer).toBe(0);
    expect(bereich(z, 'eg').feuer).toBe(0);
    z = befehl(z, { art: 'aktion', aktionId: 'lueftung_eg' });
    z = laufe(z, 95);
    z = befehl(z, { art: 'uebergabe', personId: 'mitarbeiter' });
    z = laufe(z, 1);
    expect(z.beendet?.grund).toBe('endbedingung');
    expect(auswerten(z).verschlechterungen.map((v) => v.grund).join(' ')).toMatch(/Erdgeschoss/);
  });
});
