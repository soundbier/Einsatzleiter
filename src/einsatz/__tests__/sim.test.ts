import { describe, expect, it } from 'vitest';
import { lage } from '../sim/zustand.ts';
import { pruefe } from '../modell/bedingungen.ts';
import { pruefeSzenario } from '../modell/validierung.ts';
import { personenAmStandort } from '../sim/engine.ts';
import { auswerten } from '../feedback/auswerten.ts';
import { befehl, istBeendet, setzeDenkpause, starte, type Zustand } from '../sim/index.ts';
import { restAlarmierung } from '../sim/zustand.ts';
import { laufe, letzte } from './hilfen.ts';
import { FZ, testSzenario } from './test-szenario.ts';

const neu = (fahrzeug = 'LF 20', modus: 'A' | 'B' = 'A') => starte(testSzenario(), FZ, { fahrzeuge: [fahrzeug], modus });
const frei = (z: Zustand) => z.mannschaft.filter((m) => m.aufgabe.art === 'frei').map((m) => m.rolle);
const AT = { art: 'trupp', fahrzeug: 'f1', trupp: 'angriffstrupp' } as const;

describe('Start', () => {
  it('eigenes Fahrzeug vor Ort, Führer nicht im Pool, Mittel summiert', () => {
    const z = neu();
    expect(z.mannschaft).toHaveLength(8);
    expect(z.mannschaft.some((m) => m.rolle === 'GF')).toBe(false);
    expect(z.mittel.pa).toEqual({ gesamt: 4, gebunden: 0 });
    expect(z.standort).toBe('a');
  });
});

describe('Mannschafts-Pool', () => {
  it('Trupp nur mit 2 freien Personen', () => {
    let z = neu('TLF 3000'); // Ma + TM
    z = befehl(z, { art: 'betreuung', personId: 'z1', mitglied: 'f1-TM' });
    z = befehl(z, { art: 'auftrag', einheit: { art: 'personen', ids: ['f1-Ma', 'f1-TM'] }, auftrag: 'Menschenrettung', ziel: 'Raum', mittel: ['pa'] });
    expect(letzte(z, 'befehl')).toMatchObject({ ausgefuehrt: false });
    expect(letzte(z, 'rueckmeldung')).toMatchObject({ text: expect.stringContaining('bereits gebunden') });
    z = befehl(z, { art: 'auftrag', einheit: { art: 'personen', ids: ['f1-Ma'] }, auftrag: 'Menschenrettung', ziel: 'Raum', mittel: ['pa'] });
    expect(letzte(z, 'rueckmeldung')).toMatchObject({ text: expect.stringContaining('Trupp (2 Personen)') });
  });
  it('Betreuung bindet die Person; Zurückziehen gibt frei', () => {
    let z = befehl(neu(), { art: 'betreuung', personId: 'z1' });
    expect(z.mannschaft.find((m) => m.rolle === 'Me')!.aufgabe).toEqual({ art: 'betreuung', personIds: ['z1'] });
    expect(z.personen.find((p) => p.id === 'z1')!.betreut).toBe(true);
    z = befehl(z, { art: 'zurueckziehen', mitglied: 'f1-Me' });
    expect(frei(z)).toContain('Me');
    expect(z.personen.find((p) => p.id === 'z1')!.betreut).toBe(false);
  });
  it('Zurückziehen bricht einen laufenden Auftrag ohne Wirkung ab und gibt Einheit und Mittel frei', () => {
    let z = befehl(neu(), { art: 'auftrag', einheit: AT, auftrag: 'Menschenrettung', ziel: 'Raum', mittel: ['pa'] });
    expect(z.mittel.pa.gebunden).toBe(2);
    z = laufe(z, 10);
    z = befehl(z, { art: 'zurueckziehen', mitglied: 'f1-ATF' });
    z = laufe(z, 100);
    expect(z.auftraege[0].status).toBe('abgebrochen');
    expect(z.mittel.pa.gebunden).toBe(2); // benutzte PA bleiben beim Trupp
    expect(frei(z)).toEqual(expect.arrayContaining(['ATF', 'ATM']));
    expect(z.personen.find((p) => p.id === 'v1')!.status).toBe('verborgen');
  });
  it('PA wird je Person gebunden; fehlen Mittel, wird nicht ausgeführt', () => {
    let z = befehl(neu(), { art: 'auftrag', einheit: AT, auftrag: 'Menschenrettung', ziel: 'Raum', mittel: ['pa'] });
    z = befehl(z, { art: 'auftrag', einheit: { art: 'trupp', fahrzeug: 'f1', trupp: 'wassertrupp' }, auftrag: 'Brandbekämpfung', ziel: 'Raum', mittel: ['pa', 'c-rohr'] });
    expect(z.mittel.pa.gebunden).toBe(4);
    z = befehl(z, { art: 'auftrag', einheit: { art: 'personen', ids: ['f1-STF', 'f1-STM'] }, auftrag: 'Lüftung', ziel: 'Raum', mittel: ['luefter'] });
    expect(letzte(z, 'rueckmeldung')).toMatchObject({ text: expect.stringContaining('Erst Feuer aus') }); // Trupp ist zulässig
  });
});

describe('Regeln', () => {
  it('Akkumulator wächst nur, solange die Bedingung wahr ist, und löst genau einmal aus', () => {
    let z = laufe(neu(), 99);
    expect(z.regeln[0]).toMatchObject({ akkumuliert: 99, ausgeloest: false });
    z = laufe(z, 1);
    expect(z.regeln[0].ausgeloest).toBe(true);
    expect(z.personen.find((p) => p.id === 'v1')!.zustand).toBe('schwer');
    z = laufe(z, 300);
    expect(z.protokoll.filter((e) => e.art === 'verschlechterung' && e.regelId === 'r_v1')).toHaveLength(1);
  });
  it('Bedingung falsch → kein Wachstum', () => {
    let z = befehl(neu(), { art: 'auftrag', einheit: { art: 'trupp', fahrzeug: 'f1', trupp: 'wassertrupp' }, auftrag: 'Brandbekämpfung', ziel: 'Raum', mittel: ['pa', 'c-rohr'], weg: 'über den Flur' });
    z = laufe(z, 40); // Feuer nach 30 s aus
    const akk = z.regeln[1].akkumuliert;
    expect(akk).toBe(29); // im Schritt t=30 wirkt der Auftrag vor den Regeln
    z = laufe(z, 300);
    expect(z.regeln[1]).toMatchObject({ akkumuliert: akk, ausgeloest: false });
  });
});

describe('Denkpause', () => {
  it('Spielzeit und Aufträge laufen, Verschlechterung steht; Pausen werden protokolliert', () => {
    let z = befehl(neu(), { art: 'auftrag', einheit: AT, auftrag: 'Menschenrettung', ziel: 'Raum', mittel: ['pa'] });
    z = laufe(z, 10);
    z = setzeDenkpause(z, true);
    z = laufe(z, 200);
    expect(z.zeit).toBe(210);
    expect(z.verschlechterungszeit).toBe(10);
    expect(z.regeln[0]).toMatchObject({ akkumuliert: 10, ausgeloest: false });
    expect(z.personen.find((p) => p.id === 'v1')!.status).toBe('gerettet');
    z = setzeDenkpause(z, false);
    expect(z.denkpausen).toEqual([{ von: 10, bis: 210 }]);
    expect(z.protokoll.filter((e) => e.art === 'denkpause')).toHaveLength(2);
  });
});

describe('Nachalarm', () => {
  it('trifft nach Szenario-Zeit ein, Mannschaft (ohne Führer) und Mittel kommen in den Pool', () => {
    let z = befehl(neu(), { art: 'nachalarm', typ: 'LF 20' });
    z = laufe(z, 119);
    expect(z.mannschaft).toHaveLength(8 + 5); // + alarmiertes TSF nach 50 s
    z = laufe(z, 1);
    expect(z.mannschaft).toHaveLength(8 + 5 + 8);
    expect(z.mittel.pa.gesamt).toBe(4 + 4 + 4);
    expect(z.protokoll.some((e) => e.art === 'eintreffen' && e.was === 'LF 20' && e.t === 120)).toBe(true);
  });
  it('unbekannter Typ nutzt die Standardzeit; Rettungsdienst-Nachalarm', () => {
    let z = befehl(neu(), { art: 'nachalarm', typ: 'HLF 20' });
    z = befehl(z, { art: 'nachalarmRettungsdienst' });
    z = laufe(z, 300);
    expect(z.fahrzeuge.find((f) => f.typ === 'HLF 20')!.vorOrt).toBe(true);
    expect(z.externe.filter((e) => e.vorOrt)).toHaveLength(2);
  });
});

describe('Befehl Modus A', () => {
  it('fehlendes Ziel → Rückfrage, nicht ausgeführt', () => {
    const z = befehl(neu(), { art: 'auftrag', einheit: AT, auftrag: 'Menschenrettung', mittel: ['pa'] });
    expect(letzte(z, 'befehl')).toMatchObject({ ausgefuehrt: false, fehlend: ['Ziel'] });
    expect(z.auftraege).toHaveLength(0);
  });
  it('fehlendes erforderliches Mittel → Rückfrage, nicht ausgeführt', () => {
    const z = befehl(neu(), { art: 'auftrag', einheit: AT, auftrag: 'Menschenrettung', ziel: 'Raum', mittel: ['c-rohr'] });
    expect(letzte(z, 'befehl')).toMatchObject({ ausgefuehrt: false, fehlend: ['Mittel: Pressluftatmer'] });
    expect(z.auftraege).toHaveLength(0);
  });
  it('fehlender Weg → Standardweg, ausgeführt, als unvollständig protokolliert', () => {
    const z = befehl(neu(), { art: 'auftrag', einheit: AT, auftrag: 'Menschenrettung', ziel: 'Raum', mittel: ['pa', 'c-rohr'] });
    expect(letzte(z, 'befehl')).toMatchObject({
      ausgefuehrt: true, fehlend: ['Weg'], weg: 'über die Tür',
      text: 'Angriffstrupp: Menschenrettung mit Pressluftatmer und C-Rohr, Ziel Raum, über die Tür – vor!',
    });
    expect(z.auftraege[0]).toMatchObject({ weg: 'tuer', ende: 60 });
  });
  it('Voraussetzung nicht erfüllt → Rückmeldung aus dem Szenario', () => {
    const z = befehl(neu(), { art: 'auftrag', einheit: { art: 'personen', ids: ['f1-Me'] }, auftrag: 'Lüftung', ziel: 'Raum', mittel: ['luefter'], weg: 'eingang' });
    expect(letzte(z, 'rueckmeldung')).toMatchObject({ text: 'Me: Erst Feuer aus.' });
  });
});

describe('Modus B', () => {
  it('nimmt Standard-Trupp, erforderliche Mittel und Standardweg', () => {
    const z = befehl(neu('LF 20', 'B'), { art: 'aktion', aktionId: 'loeschen' });
    expect(z.auftraege[0]).toMatchObject({ einheitName: 'Wassertrupp', mittel: { 'c-rohr': 1 }, weg: 'innen' });
    expect(z.mittel.pa.gebunden).toBe(2);
  });
  it('ohne Standard-Trupp zwei beliebige freie Personen (Maschinist zuletzt)', () => {
    const z = befehl(neu('TLF 3000', 'B'), { art: 'aktion', aktionId: 'rettung' });
    expect(z.auftraege[0].einheit).toEqual(['f1-TM', 'f1-Ma']);
  });
});

describe('Erkundung', () => {
  it('Wechsel nur über Verbindungen; Ansprechen nur am Standort', () => {
    let z = befehl(neu(), { art: 'gehe', punktId: 'b' });
    expect(z.standort).toBe('b');
    z = befehl(z, { art: 'ansprechen', personId: 'z1' });
    expect(z.personen[0].angesprochen).toBe(false);
    z = befehl(z, { art: 'gehe', punktId: 'a' });
    z = befehl(z, { art: 'ansprechen', personId: 'z1' });
    expect(z.personen[0].angesprochen).toBe(true);
    expect(z.besucht).toEqual(['a', 'b']);
  });
});

describe('Ende und Feedback', () => {
  function durchspielen(): Zustand {
    let z = neu('LF 20', 'A');
    z = befehl(z, { art: 'ansprechen', personId: 'z1' });
    z = befehl(z, { art: 'auftrag', einheit: AT, auftrag: 'Menschenrettung', ziel: 'Raum', mittel: ['pa'], weg: 'über die Tür' });
    z = befehl(z, { art: 'auftrag', einheit: { art: 'trupp', fahrzeug: 'f1', trupp: 'wassertrupp' }, auftrag: 'Brandbekämpfung', ziel: 'Raum', mittel: ['pa', 'c-rohr'] });
    z = setzeDenkpause(z, true);
    z = laufe(z, 20);
    z = setzeDenkpause(z, false);
    z = laufe(z, 60); // t = 80: Rettung fertig (60), Feuer aus (30), RTW da (80)
    z = befehl(z, { art: 'auftrag', einheit: { art: 'personen', ids: ['f1-Me'] }, auftrag: 'Lüftung', ziel: 'Raum', mittel: ['luefter'], weg: 'am Eingang' });
    z = befehl(z, { art: 'uebergabe', personId: 'v1' });
    expect(istBeendet(z)).toBe(false);
    return laufe(z, 60);
  }

  it('Endbedingung erfüllt → beendet', () => {
    const z = durchspielen();
    expect(istBeendet(z)).toBe(true);
    expect(z.beendet).toEqual({ grund: 'endbedingung', um: 140 });
    expect(laufe(z, 10).zeit).toBe(140);
  });
  it('Feedback enthält Personen, Verschlechterungen, Zeitstrahl, Denkpausen, unvollständige Befehle, Erkundung', () => {
    const f = auswerten(durchspielen());
    expect(f.grund).toBe('endbedingung');
    expect(f.personen.find((p) => p.name === 'Vermisster')).toMatchObject({ status: 'uebergeben', gerettetUm: 60, uebergebenUm: 80, zustand: 'leicht' });
    expect(f.verschlechterungen).toEqual([]);
    expect(f.zeitstrahl.filter((e) => e.art === 'befehl')).toHaveLength(4);
    expect(f.zeitstrahl.map((e) => e.t)).toEqual([...f.zeitstrahl.map((e) => e.t)].sort((a, b) => a - b));
    expect(f.denkpausen).toMatchObject({ anzahl: 1, gesamt: 20 });
    expect(f.unvollstaendig).toEqual([expect.objectContaining({ fehlend: ['Weg'], ausgefuehrt: true })]);
    expect(f.erkundung).toMatchObject({ besucht: ['Vorne'], nichtBesucht: ['Hinten'], wichtigeAussagen: { gehoert: 1, gesamt: 1 } });
  });
  it('Optionale Standorte gelten nur besucht als erkundet, nie als versäumt', () => {
    const s = testSzenario();
    s.punkte[1].optional = true;
    const z = starte(s, FZ, { fahrzeuge: ['LF 20'], modus: 'B' });
    expect(auswerten(z).erkundung).toMatchObject({ besucht: ['Vorne'], nichtBesucht: [] });
    expect(JSON.stringify(auswerten(z).fragen)).not.toContain('nicht vollständig erkundet');
    expect(auswerten(befehl(z, { art: 'gehe', punktId: 'b' })).erkundung).toMatchObject({ besucht: ['Vorne', 'Hinten'], nichtBesucht: [] });
  });
  it('Feedback nennt übersehene wichtige Hinweise', () => {
    expect(auswerten(neu()).erkundung.hinweise).toEqual({ untersucht: [], uebersehen: ['Fenster'] });
    const z = befehl(neu(), { art: 'untersuchen', hinweisId: 'h1' });
    expect(auswerten(z).erkundung.hinweise).toEqual({ untersucht: ['Fenster'], uebersehen: [] });
  });
  it('Verschlechterung erscheint im Feedback; Abbruch beendet mit Grund', () => {
    let z = laufe(neu(), 100);
    z = befehl(z, { art: 'abbruch' });
    const f = auswerten(z);
    expect(f.grund).toBe('abbruch');
    expect(f.verschlechterungen).toEqual([{ t: 100, grund: 'Zu spät gerettet.' }]);
  });
  it('maxSpielzeit beendet mit Grund „zeit“', () => {
    const s = testSzenario();
    s.maxSpielzeit = 5;
    const z = laufe(starte(s, FZ, { fahrzeuge: ['LF 20'], modus: 'B' }), 10);
    expect(z.beendet).toEqual({ grund: 'zeit', um: 5 });
  });
});

describe('Ausrückeordnung', () => {
  const mit = (fahrzeuge: string[]) => starte(testSzenario(), FZ, { fahrzeuge, modus: 'A' });

  it('weitere eigene Fahrzeuge treffen gestaffelt ein, Szenario-Kräfte danach', () => {
    const z = mit(['LF 20', 'MTW', 'DLK 23/12']);
    expect(z.fahrzeuge.map((f) => [f.instanzId, f.typ, f.eintreffen, f.eigenes])).toEqual([
      ['f1', 'LF 20', 0, true],
      ['f2', 'MTW', 90, false],
      ['f3', 'DLK 23/12', 180, false],
      ['f4', 'TSF', 50, false],
    ]);
  });

  it('selbst gewählter Typ wird vom Szenario nicht doppelt alarmiert', () => {
    const z = mit(['LF 20', 'TSF']);
    expect(z.fahrzeuge.some((f) => f.eintreffen === 50)).toBe(false);
    expect(z.fahrzeuge.filter((f) => f.typ === 'TSF')).toHaveLength(1);
  });

  it('restAlarmierung entfernt je gewähltem Fahrzeug höchstens ein Vorkommen', () => {
    expect(restAlarmierung([{ typ: 'DLK 23/12', eintreffen: 420 }], ['LF 20', 'DLK 23/12', 'DLK 23/12'])).toEqual([]);
    expect(restAlarmierung([{ typ: 'TSF', eintreffen: 50 }], ['LF 20'])).toEqual([{ typ: 'TSF', eintreffen: 50 }]);
  });

  it('Nachalarm erzeugt keine doppelte instanzId', () => {
    const z = befehl(mit(['LF 20', 'MTW']), { art: 'nachalarm', typ: 'LF 20' });
    const ids = z.fahrzeuge.map((f) => f.instanzId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('leere Auswahl wirft', () => {
    expect(() => mit([])).toThrow();
  });
});

describe('Personen, die erst später zur Lage gehören (aktiv)', () => {
  const mitSpaet = () => {
    const s = testSzenario();
    s.personen.push({
      id: 'spaet', name: 'Bewohner oben', art: 'betroffener', status: 'sichtbar', zustand: 'leicht', betreubar: true, aktiv: false,
      marker: { punkt: 'a', yaw: 2, pitch: 0 }, aussagen: [{ text: 'Hilfe!', wichtig: true }],
    });
    s.regeln.push({ id: 'r_aktiv', wenn: { bereich: 'raum', feuerMindestens: 1 }, nachSekunden: 10, wirkungen: [{ person: 'spaet', aktiv: true }], grund: 'Feuer greift über.' });
    return starte(s, FZ, { fahrzeuge: ['LF 20'], modus: 'B' });
  };

  it('blockiert alleBetroffenen nicht, solange inaktiv', () => {
    const z = mitSpaet();
    z.personen.find((p) => p.id === 'v1')!.status = 'uebergeben';
    expect(pruefe({ alleBetroffenen: 'uebergeben' }, lage(z))).toBe(true);
    expect(pruefe({ person: 'spaet', aktiv: true }, lage(z))).toBe(false);
  });

  it('erscheint erst nach Aktivierung am Standort und in der Auswertung', () => {
    let z = mitSpaet();
    expect(personenAmStandort(z).map((p) => p.id)).not.toContain('spaet');
    expect(auswerten(z).personen.map((p) => p.name)).not.toContain('Bewohner oben');
    z = laufe(z, 11);
    expect(pruefe({ person: 'spaet', aktiv: true }, lage(z))).toBe(true);
    expect(personenAmStandort(z).map((p) => p.id)).toContain('spaet');
    expect(auswerten(z).personen.map((p) => p.name)).toContain('Bewohner oben');
  });

  it('nimmt keine Befehle für inaktive Personen an', () => {
    let z = mitSpaet();
    z = befehl(z, { art: 'ansprechen', personId: 'spaet' });
    expect(z.personen.find((p) => p.id === 'spaet')!.angesprochen).toBe(false);
    z = befehl(z, { art: 'betreuung', personId: 'spaet' });
    expect(z.personen.find((p) => p.id === 'spaet')!.betreut).toBe(false);
    z.personen.find((p) => p.id === 'spaet')!.status = 'gerettet';
    z = laufe(z, 5);
    z = befehl(z, { art: 'uebergabe', personId: 'spaet' });
    expect(z.personen.find((p) => p.id === 'spaet')!.status).toBe('gerettet');
  });

  it('Validierung erlaubt nur aktiv: true als Wirkung', () => {
    const s = testSzenario() as unknown as Record<string, any>;
    s.personen[1].aktiv = false;
    s.regeln[0].wirkungen = [{ person: 'v1', aktiv: false }];
    expect(pruefeSzenario(s, FZ).fehler).toEqual(['regeln[0].wirkungen[0].aktiv: true erwartet']);
  });
});

describe('Würfelergebnis im Zustand', () => {
  it('übernimmt die Ausgangslage ins Feedback', () => {
    const z = starte(testSzenario(), FZ, { fahrzeuge: ['LF 20'], modus: 'B' }, { ergebnis: { a: 'x' }, ausgangslage: ['Brand 1. OG'] });
    expect(z.wurf.ergebnis).toEqual({ a: 'x' });
    expect(auswerten(z).ausgangslage).toEqual(['Brand 1. OG']);
  });
  it('ohne Wurf ist die Ausgangslage leer', () => {
    expect(auswerten(neu()).ausgangslage).toEqual([]);
  });
});

describe('Verfügbare Hinweise', () => {
  it('übergeht Hinweise, deren Bedingung nie erfüllt war', () => {
    const s = testSzenario();
    s.hinweise![0].sichtbarWenn = { bereich: 'raum', rauchMindestens: 3 };
    const z = starte(s, FZ, { fahrzeuge: ['LF 20'], modus: 'B' });
    expect(auswerten(z).erkundung.hinweise.uebersehen).toEqual([]);
  });
});
