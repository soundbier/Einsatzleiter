import { describe, expect, it } from 'vitest';
import kb from '../../../data/szenarien/kellerbrand-gewerbe/szenario.json';
import { auswerten } from '../feedback/auswerten.ts';
import { pruefeSzenarioRoh } from '../modell/validierung.ts';
import { befehl, hinweiseAmStandort, personenAmStandort, starte, type Zustand } from '../sim/index.ts';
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
    z = befehl(z, { art: 'sicherheitstrupp' });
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
    z = befehl(z, { art: 'sicherheitstrupp' });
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
    z = befehl(z, { art: 'sicherheitstrupp' });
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
    z = befehl(z, { art: 'sicherheitstrupp' });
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

describe('Hinweise im Kellerbrand', () => {
  const hinweise = (z: Zustand) => hinweiseAmStandort(z).map((h) => h.id).filter((id) => id.startsWith('fenster'));
  const neu = (eg_rauch: string) => starte(fest(kb, { eg_rauch }), FZ, { fahrzeuge: ['HLF 20'], modus: 'B' });

  it('Fenster EG folgt dem Rauch, nicht dem Würfel', () => {
    let z = neu('leicht');
    expect(hinweise(z)).toEqual(['fenster_eg']);
    expect(hinweise(neu('stark'))).toEqual(['fenster_eg_rauch']);
    z.bereiche.find((b) => b.id === 'eg')!.rauch = 3;
    expect(hinweise(z)).toEqual(['fenster_eg_rauch']);
  });

  it('zählt nur Hinweise als übersehen, die je sichtbar waren', () => {
    const uebersehen = auswerten(neu('leicht')).erkundung.hinweise.uebersehen;
    expect(uebersehen).toContain('Kellertür');
    expect(uebersehen.filter((n) => n === 'Fenster Erdgeschoss')).toHaveLength(1);
    let z = befehl(neu('leicht'), { art: 'untersuchen', hinweisId: 'fenster_eg' });
    z.bereiche.find((b) => b.id === 'eg')!.rauch = 3;
    z = laufe(z, 1);
    expect(auswerten(z).erkundung.hinweise.uebersehen).not.toContain('Fenster Erdgeschoss');
  });
});

describe('Neue Standorte im Kellerbrand', () => {
  const gehe = (...wege: string[]) => wege.reduce((z, punktId) => befehl(z, { art: 'gehe', punktId }), starte(fest(kb), FZ, { fahrzeuge: ['HLF 20'], modus: 'B' }));
  const ids = (z: Zustand) => hinweiseAmStandort(z).map((h) => h.id);

  it('Rückseite ist vom Hof und vom Kellerabgang erreichbar', () => {
    expect(gehe('rueckseite').standort).toBe('rueckseite');
    expect(gehe('kellerabgang', 'rueckseite').standort).toBe('rueckseite');
    expect(ids(gehe('rueckseite'))).toEqual(['zugang2', 'schaechte_hinten']);
  });

  it('im Eingang hängt der Feuerwehrplan, der Rauch folgt der Lage', () => {
    expect(ids(gehe('eingang'))).toEqual(['feuerwehrplan', 'hauptschalter', 'eg_luft']);
    expect(fest(kb, { gefahrstoff: 'gasflaschen' }).hinweise!.map((h) => h.id)).toContain('plan_gas');
    const z = gehe('eingang');
    z.bereiche.find((b) => b.id === 'eg')!.rauch = 3;
    expect(ids(z)).toContain('eg_rauch_dicht');
    expect(ids(z)).not.toContain('eg_luft');
  });

  it('am Sammelplatz wartet die Mitarbeiterin', () => {
    expect(personenAmStandort(gehe('sammelplatz')).map((p) => p.id)).toEqual(['mitarbeiterin']);
  });
});
