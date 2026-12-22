import { describe, expect, it } from 'vitest';
import { auswerten } from '../feedback/auswerten.ts';
import { pruefeFahrzeuge, pruefeSzenario } from '../modell/validierung.ts';
import { befehl, starte, type Zustand } from '../sim/index.ts';
import { laufe, letzte } from './hilfen.ts';
import { FZ, testSzenario } from './test-szenario.ts';

const neu = (fahrzeug: string, wasser = true) => starte(testSzenario(), FZ, { fahrzeuge: [fahrzeug], modus: 'B', wasser });
const raum = (z: Zustand) => z.bereiche.find((b) => b.id === 'raum')!;
const auftrag = (z: Zustand, aktionId: string) => z.auftraege.find((a) => a.aktionId === aktionId);
const mitSicherung = (z: Zustand) => befehl(z, { art: 'sicherheitstrupp' });

describe('Löschwasser realistisch', () => {
  it('ausgeschaltet: TSF löscht wie bisher ohne Wasserversorgung', () => {
    let z = mitSicherung(neu('TSF', false));
    z = befehl(z, { art: 'aktion', aktionId: 'loeschen' });
    z = laufe(z, 31);
    expect(raum(z).feuer).toBe(0);
  });

  it('TSF ohne Tank: Brandbekämpfung erst nach Wasserversorgung', () => {
    let z = neu('TSF');
    expect(z.fahrzeuge[0].wasser).toBe(0);
    z = befehl(z, { art: 'aktion', aktionId: 'loeschen' });
    expect(letzte(z, 'rueckmeldung')).toMatchObject({ text: expect.stringContaining('Kein Löschwasser') });
    expect(auftrag(z, 'loeschen')).toBeUndefined();
    z = befehl(z, { art: 'aktion', aktionId: 'versorgung' });
    z = laufe(z, 61);
    expect(z.fahrzeuge[0].versorgt).toBe(true);
    expect(z.protokoll.some((e) => e.art === 'meldung' && e.text === 'Wasserversorgung zum TSF steht.')).toBe(true);
    z = befehl(z, { art: 'aktion', aktionId: 'loeschen' });
    z = laufe(z, 31);
    expect(raum(z).feuer).toBe(0);
  });

  it('LF 20: Tank 2000 l, C-Rohr 130 l/min im Angriff, 60 l/min beim Nachlöschen', () => {
    let z = mitSicherung(neu('LF 20'));
    expect(z.fahrzeuge[0].wasser).toBe(2000);
    z = befehl(z, { art: 'aktion', aktionId: 'loeschen' });
    z = laufe(z, 30);
    expect(z.fahrzeuge[0].wasser).toBeCloseTo(2000 - 65, 0);
    expect(auftrag(z, 'loeschen')!.status).toBe('haelt');
    z = laufe(z, 60);
    expect(z.fahrzeuge[0].wasser).toBeCloseTo(2000 - 65 - 60, 0);
  });

  it('Tank leer: Löschangriff bricht ab, Feuer bleibt, Verschlechterung im Feedback', () => {
    let z = mitSicherung(neu('LF 20'));
    z.fahrzeuge[0].wasser = 50;
    z = befehl(z, { art: 'aktion', aktionId: 'loeschen' });
    z = laufe(z, 25);
    expect(z.fahrzeuge[0].wasser).toBe(0);
    expect(auftrag(z, 'loeschen')!.status).toBe('abgebrochen');
    expect(raum(z).feuer).toBe(2);
    expect(z.mannschaft.filter((m) => m.rolle.startsWith('WT') && m.fahrzeug === 'f1').every((m) => m.aufgabe.art === 'frei')).toBe(true);
    expect(z.protokoll.some((e) => e.art === 'rueckmeldung' && e.text.includes('Wasser weg'))).toBe(true);
    expect(auswerten(z).verschlechterungen.map((v) => v.grund)).toContain('Löschangriff ohne gesicherte Wasserversorgung abgebrochen (LF 20).');
    z = befehl(z, { art: 'aktion', aktionId: 'loeschen' });
    expect(letzte(z, 'rueckmeldung')).toMatchObject({ text: expect.stringContaining('Kein Löschwasser') });
  });

  it('versorgtes Fahrzeug verbraucht kein Tankwasser', () => {
    let z = mitSicherung(neu('LF 20'));
    z = befehl(z, { art: 'aktion', aktionId: 'versorgung' });
    z = laufe(z, 61);
    z = befehl(z, { art: 'aktion', aktionId: 'loeschen' });
    z = laufe(z, 120);
    expect(z.fahrzeuge[0].wasser).toBe(2000);
    expect(raum(z).feuer).toBe(0);
  });

  it('Validierung: wasser-Angabe und Fahrzeugdaten', () => {
    const s = testSzenario() as unknown as Record<string, any>;
    s.aktionen[0].wasser = 'viel';
    expect(pruefeSzenario(s, FZ).fehler).toContain('aktionen[0].wasser: einer von verbrauch, versorgung erwartet');
    const fz = structuredClone(FZ) as unknown as Record<string, any>;
    delete fz.fahrzeuge[2].pumpe;
    fz.durchfluss['c-rohr'].angriff = 0;
    expect(pruefeFahrzeuge(fz).fehler).toEqual(expect.arrayContaining([
      'fahrzeuge[2].pumpe: true/false erwartet',
      'durchfluss.c-rohr.angriff: Zahl > 0 erwartet',
    ]));
  });
});

describe('Fahrzeugwahl', () => {
  const zwei = () => mitSicherung(starte(testSzenario(), FZ, { fahrzeuge: ['LF 20', 'HLF 20', 'MTW', 'TSF'], modus: 'B', wasser: true }));
  // alle Fahrzeuge sofort vor Ort
  const da = () => laufe(zwei(), 600);

  it('löscht vom gewählten Fahrzeug, nicht aus dem eigenen Tank', () => {
    let z = da();
    z = befehl(z, { art: 'aktion', aktionId: 'loeschen', fahrzeug: 'f2' });
    expect(letzte(z, 'befehl')).toMatchObject({ ausgefuehrt: true, text: expect.stringContaining('vom HLF 20') });
    z = laufe(z, 10);
    expect(z.fahrzeuge[0].wasser).toBe(2000);
    expect(z.fahrzeuge[1].wasser).toBeLessThan(1600);
  });

  it('legt die Leitung zum gewählten Fahrzeug, danach auch zu einem weiteren', () => {
    let z = befehl(da(), { art: 'aktion', aktionId: 'versorgung', fahrzeug: 'f2' });
    z = laufe(z, 61);
    expect(z.fahrzeuge.map((f) => !!f.versorgt)).toEqual([false, true, false, false]);
    z = befehl(z, { art: 'aktion', aktionId: 'versorgung', fahrzeug: 'f2' });
    expect(letzte(z, 'befehl')).toMatchObject({ ausgefuehrt: false });
    z = laufe(befehl(z, { art: 'aktion', aktionId: 'versorgung', fahrzeug: 'f1' }), 61);
    expect(z.fahrzeuge[0].versorgt).toBe(true);
  });

  it('lehnt Fahrzeuge ohne Pumpe oder ohne Wasser ab', () => {
    let z = befehl(da(), { art: 'aktion', aktionId: 'loeschen', fahrzeug: 'f3' });
    expect(letzte(z, 'rueckmeldung')).toMatchObject({ text: expect.stringContaining('keine Pumpe') });
    z = befehl(z, { art: 'aktion', aktionId: 'loeschen', fahrzeug: 'f4' });
    expect(letzte(z, 'rueckmeldung')).toMatchObject({ text: expect.stringContaining('Kein Löschwasser im TSF') });
  });
});

describe('Löschwasser in den Szenarien', () => {
  it('Zimmerbrand mit TSF: erst Wasserversorgung, dann Brandbekämpfung', async () => {
    const { default: mvp } = await import('../../../data/szenarien/zimmerbrand-mfh/szenario.json');
    const { fest } = await import('./hilfen.ts');
    let z = starte(fest(mvp), FZ, { fahrzeuge: ['TSF', 'LF 20'], modus: 'B', wasser: true });
    z = laufe(z, 91); // LF 20 da
    z = befehl(z, { art: 'sicherheitstrupp' });
    z = befehl(z, { art: 'aktion', aktionId: 'wasser_hydrant' });
    z = befehl(z, { art: 'aktion', aktionId: 'brand_whg' });
    expect(z.protokoll.filter((e) => e.art === 'befehl').at(-1)).toMatchObject({ ausgefuehrt: true });
    expect(z.auftraege.find((a) => a.aktionId === 'brand_whg')!.quelle).toBe('f2'); // Tank des LF, TSF hat keinen
    z = laufe(z, 155);
    expect(z.bereiche.find((b) => b.id === 'whg')!.feuer).toBe(0);
  });

  it('Kellerbrand: Kühlen verbraucht Wasser aus dem HLF', async () => {
    const { default: kb } = await import('../../../data/szenarien/kellerbrand-gewerbe/szenario.json');
    const { fest } = await import('./hilfen.ts');
    let z = starte(fest(kb, { gefahrstoff: 'gasflaschen' }), FZ, { fahrzeuge: ['HLF 20'], modus: 'B', wasser: true });
    expect(z.fahrzeuge[0].wasser).toBe(1600);
    z = befehl(z, { art: 'sicherheitstrupp' });
    z = befehl(z, { art: 'aktion', aktionId: 'kuehlen' });
    z = laufe(z, 120);
    expect(z.fahrzeuge[0].wasser).toBeCloseTo(1600 - 130 - 60, 0);
  });
});

describe('Wasseranzeige je Fahrzeug', () => {
  it('zeigt Tankinhalt, Versorgung, leeren Tank und Fahrzeuge ohne Tank', async () => {
    const { wasserAnzeige } = await import('../sim/wasser.ts');
    const z = starte(testSzenario(), FZ, { fahrzeuge: ['LF 20', 'TSF', 'MTW'], modus: 'B', wasser: true });
    const [lf, tsf] = z.fahrzeuge;
    lf.wasser = 1450.4;
    expect(wasserAnzeige(z, lf)).toBe('Wasser 1.450 l');
    lf.wasser = 0;
    expect(wasserAnzeige(z, lf)).toBe('Tank leer');
    lf.versorgt = true;
    expect(wasserAnzeige(z, lf)).toBe('Wasser: versorgt');
    expect(wasserAnzeige(z, tsf)).toBe('kein Tank');
    expect(wasserAnzeige(z, z.fahrzeuge[2])).toBe('');
  });
});
