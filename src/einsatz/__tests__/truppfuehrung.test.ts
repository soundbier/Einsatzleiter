import { describe, expect, it } from 'vitest';
import type { Szenario } from '../modell/typen.ts';
import { befehl, betreuerOptionen, fahrzeugName, starte, standardTrupps, type Zustand } from '../sim/index.ts';
import { laufe, letzte } from './hilfen.ts';
import { FZ, testSzenario } from './test-szenario.ts';

const AT = { art: 'trupp', fahrzeug: 'f1', trupp: 'angriffstrupp' } as const;
const WT = { art: 'trupp', fahrzeug: 'f1', trupp: 'wassertrupp' } as const;
const ST = { art: 'trupp', fahrzeug: 'f1', trupp: 'schlauchtrupp' } as const;
const SOFTBLOCK = 'Kein Sicherheitstrupp gestellt – wir gehen so nicht vor!';

function szenario(f?: (s: Szenario) => void): Szenario {
  const s = testSzenario();
  f?.(s);
  return s;
}
const neu = (s = szenario(), fahrzeuge = ['LF 20'], modus: 'A' | 'B' = 'A') => starte(s, FZ, { fahrzeuge, modus });
const mitInnenangriff = () => szenario((s) => {
  for (const a of s.aktionen) if (a.id === 'rettung' || a.id === 'loeschen') a.innenangriff = true;
});
const rettung = (z: Zustand, mittel = ['pa']) => befehl(z, { art: 'auftrag', einheit: AT, auftrag: 'Menschenrettung', ziel: 'Raum', mittel, weg: 'über die Tür' });
const mitglied = (z: Zustand, id: string) => z.mannschaft.find((m) => m.id === id)!;

describe('Vorab: Rauchschutzvorhang beim Auftrag', () => {
  it('setzt zuerst den Vorhang (eigener Auftrag), Hauptauftrag dauert 45 s länger', () => {
    let z = rettung(neu(), ['pa', 'rauchschutzvorhang']);
    expect(z.auftraege.map((a) => [a.aktionId, a.ende, a.mittel])).toEqual([
      ['vorhang', 45, { rauchschutzvorhang: 1 }],
      ['rettung', 105, {}],
    ]);
    expect(z.auftraege[0].einheit).toEqual([]);
    z = laufe(z, 45);
    expect(z.auftraege[0].status).toBe('erledigt');
    expect(z.mittel.rauchschutzvorhang.gebunden).toBe(0);
    expect(z.protokoll.some((e) => e.art === 'meldung' && e.text === 'Vorhang gesetzt.')).toBe(true);
    z = laufe(z, 60);
    expect(z.personen.find((p) => p.id === 'v1')!.status).toBe('gerettet');
  });
  it('Rückzug vor dem Setzen bricht auch den Vorhang ab und gibt das Mittel frei', () => {
    let z = laufe(rettung(neu(), ['pa', 'rauchschutzvorhang']), 10);
    z = befehl(z, { art: 'zurueckziehen', mitglied: z.auftraege.find((a) => a.aktionId === 'rettung')!.einheit[0] });
    z = laufe(z, 60);
    expect(z.auftraege.map((a) => a.status)).toEqual(['abgebrochen', 'abgebrochen']);
    expect(z.mittel.rauchschutzvorhang.gebunden).toBe(0);
    expect(z.protokoll.some((e) => e.art === 'meldung' && e.text === 'Vorhang gesetzt.')).toBe(false);
  });
  it('Vorab-Aktion schon erledigt → Vorhang ignoriert, keine Zusatzzeit', () => {
    let z = befehl(neu(), { art: 'auftrag', einheit: WT, auftrag: 'Rauchschutz', ziel: 'Raumtür', mittel: ['pa', 'rauchschutzvorhang'] });
    z = laufe(z, 30);
    z = rettung(z, ['pa', 'rauchschutzvorhang']);
    const r = z.auftraege.find((a) => a.aktionId === 'rettung')!;
    expect(r).toMatchObject({ ende: 90, mittel: {} });
    expect(z.auftraege.filter((a) => a.aktionId === 'vorhang')).toHaveLength(1);
  });
});

describe('Sicherheitstrupp', () => {
  it('Softblock: Innenangriff ohne Sicherheitstrupp wird abgelehnt, Rauchschutz allein nicht', () => {
    let z = rettung(neu(mitInnenangriff()));
    expect(letzte(z, 'befehl')).toMatchObject({ ausgefuehrt: false });
    expect(letzte(z, 'rueckmeldung')).toMatchObject({ text: `Angriffstrupp: ${SOFTBLOCK}` });
    z = befehl(z, { art: 'auftrag', einheit: AT, auftrag: 'Rauchschutz', ziel: 'Raumtür', mittel: ['pa', 'rauchschutzvorhang'] });
    expect(letzte(z, 'befehl')).toMatchObject({ ausgefuehrt: true });
  });
  it('stellen bindet 2 PA; danach geht der Innenangriff; Mitglieder sind nicht frei', () => {
    let z = befehl(neu(mitInnenangriff()), { art: 'sicherheitstrupp', einheit: WT, mittel: ['pa'] });
    expect(z.mittel.pa.gebunden).toBe(2);
    expect(mitglied(z, 'f1-WTF')).toMatchObject({ sicherung: true, aufgabe: { art: 'frei' } });
    expect(standardTrupps(z).find((t) => t.trupp === 'wassertrupp')!.frei).toBe(false);
    z = rettung(z);
    expect(letzte(z, 'befehl')).toMatchObject({ ausgefuehrt: true });
    z = befehl(z, { art: 'auftrag', einheit: WT, auftrag: 'Brandbekämpfung', ziel: 'Raum', mittel: ['pa', 'c-rohr'] });
    expect(letzte(z, 'rueckmeldung')).toMatchObject({ text: expect.stringContaining('bereits gebunden') });
  });
  it('ohne PA im Modus A → Rückfrage; nur ein Sicherheitstrupp', () => {
    let z = befehl(neu(), { art: 'sicherheitstrupp', einheit: WT, mittel: [] });
    expect(letzte(z, 'befehl')).toMatchObject({ ausgefuehrt: false, fehlend: ['Mittel: Pressluftatmer'] });
    z = befehl(z, { art: 'sicherheitstrupp', einheit: WT, mittel: ['pa'] });
    z = befehl(z, { art: 'sicherheitstrupp', einheit: ST, mittel: ['pa'] });
    expect(letzte(z, 'rueckmeldung')).toMatchObject({ text: expect.stringContaining('steht bereits') });
  });
  it('Modus B nimmt den Wassertrupp', () => {
    const z = befehl(neu(szenario(), ['LF 20'], 'B'), { art: 'sicherheitstrupp' });
    expect(z.sicherheitstrupp?.ids).toEqual(['f1-WTF', 'f1-WTM']);
  });
  it('Mitglied darf Aufgabe am Eingang übernehmen und bleibt Sicherheitstrupp; Auflösen lässt sie weiterlaufen', () => {
    let z = befehl(neu(), { art: 'sicherheitstrupp', einheit: WT, mittel: ['pa'] });
    z = befehl(z, { art: 'auftrag', einheit: { art: 'trupp', fahrzeug: 'f1', trupp: 'schlauchtrupp' }, auftrag: 'Brandbekämpfung', ziel: 'Raum', mittel: ['pa', 'c-rohr'] });
    z = laufe(z, 30);
    z = befehl(z, { art: 'auftrag', einheit: { art: 'personen', ids: ['f1-WTM'] }, auftrag: 'Lüftung', ziel: 'Raum', mittel: ['luefter'], weg: 'am Eingang' });
    expect(letzte(z, 'befehl')).toMatchObject({ ausgefuehrt: true });
    expect(mitglied(z, 'f1-WTM')).toMatchObject({ sicherung: true, aufgabe: { art: 'einsatz' } });
    z = befehl(z, { art: 'zurueckziehen', mitglied: 'f1-STF' }); // Brandbekämpfung hält → erst Wassertrupp raus
    z = befehl(z, { art: 'zurueckziehen', mitglied: 'f1-WTF' });
    expect(z.sicherheitstrupp).toBeNull();
    expect(z.mittel.pa.gebunden).toBe(2); // unbenutzte PA zurück, die des Schlauchtrupps sind benutzt
    expect(mitglied(z, 'f1-WTM')).toMatchObject({ sicherung: false, aufgabe: { art: 'einsatz' } });
    z = laufe(z, 60);
    expect(z.bereiche[0].gelueftet).toBe(true);
    expect(mitglied(z, 'f1-WTM').aufgabe).toEqual({ art: 'frei' });
  });
  it('Modus B: Aufgabe am Eingang geht bevorzugt an den Sicherheitstrupp', () => {
    let z = befehl(neu(szenario(), ['LF 20'], 'B'), { art: 'sicherheitstrupp' });
    z = befehl(z, { art: 'aktion', aktionId: 'loeschen' });
    z = laufe(z, 30);
    z = befehl(z, { art: 'aktion', aktionId: 'lueften' });
    expect(z.auftraege.at(-1)!.einheit).toEqual(['f1-WTF', 'f1-WTM']);
  });
  it('kann nicht zurückgezogen werden, solange ein Innenangriff läuft', () => {
    let z = befehl(neu(mitInnenangriff()), { art: 'sicherheitstrupp', einheit: WT, mittel: ['pa'] });
    z = rettung(z);
    z = befehl(z, { art: 'zurueckziehen', mitglied: 'f1-WTF' });
    expect(z.sicherheitstrupp).not.toBeNull();
    expect(letzte(z, 'rueckmeldung')).toMatchObject({ text: expect.stringContaining('Innenangriff') });
    z = laufe(z, 60);
    z = befehl(z, { art: 'zurueckziehen', mitglied: 'f1-WTF' });
    expect(z.sicherheitstrupp).toBeNull();
  });
});

describe('Betreuung', () => {
  const mitZeugen = () => szenario((s) => {
    for (const id of ['z2', 'z3', 'z4']) s.personen.push({ ...structuredClone(s.personen[0]), id, name: `Zeuge ${id}` });
  });
  const betreue = (z: Zustand, personId: string, mitglied?: string) => befehl(z, { art: 'betreuung', personId, mitglied });

  it('ein Betreuer betreut bis zu 3 Zeugen an der Sammelstelle', () => {
    let z = neu(mitZeugen());
    for (const p of ['z1', 'z2', 'z3']) z = betreue(z, p, 'f1-Me');
    expect(mitglied(z, 'f1-Me').aufgabe).toEqual({ art: 'betreuung', personIds: ['z1', 'z2', 'z3'] });
    z = betreue(z, 'z4', 'f1-Me');
    expect(letzte(z, 'befehl')).toMatchObject({ ausgefuehrt: false });
    expect(z.personen.find((p) => p.id === 'z4')!.betreut).toBe(false);
  });
  it('ohne Wahl: Vorschlag ist der Betreuer mit freier Sammelstellen-Kapazität', () => {
    let z = betreue(neu(mitZeugen()), 'z1', 'f1-ATF');
    expect(betreuerOptionen(z, 'z2')[0]).toMatchObject({ id: 'f1-ATF', belegt: 1 });
    z = betreue(z, 'z2');
    expect(mitglied(z, 'f1-ATF').aufgabe).toEqual({ art: 'betreuung', personIds: ['z1', 'z2'] });
  });
  it('Betroffene 1:1, nicht beim Zeugen-Betreuer', () => {
    let z = rettung(neu());
    z = laufe(z, 60);
    z = betreue(z, 'z1', 'f1-Me');
    expect(betreuerOptionen(z, 'v1').some((o) => o.id === 'f1-Me')).toBe(false);
    z = betreue(z, 'v1', 'f1-Me');
    expect(letzte(z, 'befehl')).toMatchObject({ ausgefuehrt: false });
    z = betreue(z, 'v1', 'f1-STF');
    z = betreue(z, 'z1', 'f1-STF');
    expect(mitglied(z, 'f1-STF').aufgabe).toEqual({ art: 'betreuung', personIds: ['v1'] });
  });
  it('Zurückziehen eines Zeugen-Betreuers beendet die Betreuung aller seiner Zeugen', () => {
    let z = neu(mitZeugen());
    z = betreue(betreue(z, 'z1', 'f1-Me'), 'z2', 'f1-Me');
    z = befehl(z, { art: 'zurueckziehen', mitglied: 'f1-Me' });
    expect(z.personen.filter((p) => p.betreut)).toEqual([]);
    expect(mitglied(z, 'f1-Me').aufgabe).toEqual({ art: 'frei' });
  });
  it('Sicherheitstrupp-Mitglieder betreuen nicht', () => {
    let z = befehl(neu(), { art: 'sicherheitstrupp', einheit: WT, mittel: ['pa'] });
    expect(betreuerOptionen(z, 'z1').some((o) => o.id === 'f1-WTF')).toBe(false);
    z = betreue(z, 'z1', 'f1-WTF');
    expect(letzte(z, 'befehl')).toMatchObject({ ausgefuehrt: false });
  });
});

describe('Fahrzeugnamen', () => {
  it('Ordnungszahl nur bei mehreren gleichen Typen, auch in Truppnamen', () => {
    const z = laufe(neu(szenario(), ['HLF 20', 'HLF 20', 'MTW']), 200);
    expect(z.fahrzeuge.filter((f) => f.vorOrt).map((f) => fahrzeugName(z, f))).toEqual(['1. HLF 20', '2. HLF 20', 'MTW', 'TSF']);
    expect(standardTrupps(z).map((t) => t.name)).toContain('Angriffstrupp 2. HLF 20');
    expect(standardTrupps(z).map((t) => t.name)).toContain('Angriffstrupp MTW');
  });
});
