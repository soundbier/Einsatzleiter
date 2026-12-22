import { describe, expect, it } from 'vitest';
import mvp from '../../../data/szenarien/zimmerbrand-mfh/szenario.json';
import { pruefeSzenario } from '../modell/validierung.ts';
import { befehl, personenAmStandort, starte, type EinheitWahl, type Zustand } from '../sim/index.ts';
import { fest, laufe, letzte } from './hilfen.ts';
import { FZ } from './test-szenario.ts';

const S = fest(mvp);
// Das Szenario hat an der Rückseite keine DLK. Für die Tests der Zusatzkraft-Mechanik wird der Weg ergänzt.
const dlkWeg = (label: string) => ({ id: 'dlk', label, dauer: 300, voraussetzung: { fahrzeugVorOrt: 'DLK 23/12' }, rueckmeldungWennNicht: 'Ohne Drehleiter vor Ort geht das nicht.', zusatzkraefte: [{ fahrzeug: 'DLK 23/12', rolle: 'Ma', aufgabe: 'Drehleiter bedienen' }] });
S.aktionen.find((a) => a.id === 'mr_whg')!.wege.push(dlkWeg('über die Drehleiter an der Gebäuderückseite (Küchenfenster)'));
S.aktionen.find((a) => a.id === 'mr_3og')!.wege.unshift(dlkWeg('über die Drehleiter an der Gebäuderückseite'));
const ZIEL_FENSTER = 'Person 2. OG (Fenster Rückseite)';
const at: EinheitWahl = { art: 'trupp', fahrzeug: 'f1', trupp: 'angriffstrupp' };
const neu = (modus: 'A' | 'B' = 'A') => starte(S, FZ, { fahrzeuge: ['HLF 20'], modus });
const mitSicherung = (z: Zustand) => befehl(z, { art: 'sicherheitstrupp', einheit: { art: 'trupp', fahrzeug: 'f1', trupp: 'wassertrupp' }, mittel: ['pa'] });
const dlkMa = (z: Zustand) => z.mannschaft.find((m) => m.rolle === 'Ma' && z.fahrzeuge.find((f) => f.instanzId === m.fahrzeug)?.typ === 'DLK 23/12');

describe('Wege mit eigenen Mitteln, Voraussetzungen und Zusatzkräften', () => {
  it('Menschenrettung 2. OG Mitte über den Treppenraum mit PA und Fluchthaube – ohne Drehleiter', () => {
    let z = mitSicherung(neu());
    z = befehl(z, { art: 'auftrag', einheit: at, auftrag: 'Menschenrettung', mittel: ['pa', 'fluchthaube'], ziel: ZIEL_FENSTER, weg: 'über den Treppenraum' });
    expect(letzte(z, 'befehl')).toMatchObject({ ausgefuehrt: true });
    z = laufe(z, 241);
    expect(z.personen.find((p) => p.id === 'fenster')!.status).toBe('gerettet');
    expect(z.protokoll.some((e) => e.art === 'rueckmeldung' && e.text.includes('Fluchthaube über den Treppenraum'))).toBe(true);
    // über den Treppenraum gerettet → steht vorne, nicht an der Rückseite
    expect(personenAmStandort(z).map((p) => p.id)).toContain('fenster');
  });

  it('über den Treppenraum ohne Fluchthaube → Rückfrage', () => {
    let z = mitSicherung(neu());
    z = befehl(z, { art: 'auftrag', einheit: at, auftrag: 'Menschenrettung', mittel: ['pa'], ziel: ZIEL_FENSTER, weg: 'über den Treppenraum' });
    expect(letzte(z, 'befehl')).toMatchObject({ ausgefuehrt: false, fehlend: ['Mittel: Fluchthaube'] });
  });

  it('über den Treppenraum ist Innenangriff → Softblock ohne Sicherheitstrupp', () => {
    const z = befehl(neu(), { art: 'auftrag', einheit: at, auftrag: 'Menschenrettung', mittel: ['pa', 'fluchthaube'], ziel: ZIEL_FENSTER, weg: 'über den Treppenraum' });
    expect(letzte(z, 'rueckmeldung')).toMatchObject({ text: expect.stringContaining('Kein Sicherheitstrupp') });
  });

  it('über die Drehleiter bindet automatisch den Maschinisten der DLK und gibt ihn danach frei', () => {
    let z = laufe(neu(), 420);
    z = befehl(z, { art: 'auftrag', einheit: at, auftrag: 'Menschenrettung', mittel: [], ziel: ZIEL_FENSTER, weg: 'über die Drehleiter an der Gebäuderückseite' });
    const auftrag = z.auftraege.at(-1)!;
    expect(dlkMa(z)!.aufgabe).toEqual({ art: 'einsatz', auftragId: auftrag.id, als: 'Drehleiter bedienen' });
    expect(z.protokoll.some((e) => e.art === 'rueckmeldung' && e.text.includes('Drehleiter bedienen'))).toBe(true);
    z = laufe(z, 301);
    expect(z.personen.find((p) => p.id === 'fenster')!.status).toBe('gerettet');
    expect(dlkMa(z)!.aufgabe).toEqual({ art: 'frei' });
    expect(personenAmStandort(z).map((p) => p.id)).not.toContain('fenster'); // Drehleiter: an der Rückseite
  });

  it('Drehleiter-Weg ohne freien DLK-Maschinisten → Absage', () => {
    let z = laufe(neu(), 420);
    const ma = dlkMa(z)!.id;
    z = befehl(z, { art: 'betreuung', personId: 'anruferin', mitglied: ma });
    z = befehl(z, { art: 'auftrag', einheit: at, auftrag: 'Menschenrettung', mittel: [], ziel: ZIEL_FENSTER, weg: 'über die Drehleiter an der Gebäuderückseite' });
    expect(letzte(z, 'befehl')).toMatchObject({ ausgefuehrt: false });
    expect(letzte(z, 'rueckmeldung')).toMatchObject({ text: expect.stringContaining('Maschinist (DLK 23/12) ist nicht frei') });
  });

  it('Drehleiter-Weg vor Eintreffen der DLK → Absage mit Grund', () => {
    const z = befehl(neu(), { art: 'auftrag', einheit: at, auftrag: 'Menschenrettung', mittel: [], ziel: ZIEL_FENSTER, weg: 'über die Drehleiter an der Gebäuderückseite' });
    expect(letzte(z, 'rueckmeldung')).toMatchObject({ text: expect.stringContaining('Ohne Drehleiter') });
  });

  it('ohne Weg wählt die Einheit einen machbaren Weg (Treppenraum, solange keine DLK da ist)', () => {
    let z = mitSicherung(neu());
    z = befehl(z, { art: 'auftrag', einheit: at, auftrag: 'Menschenrettung', mittel: ['pa', 'fluchthaube'], ziel: ZIEL_FENSTER });
    expect(letzte(z, 'befehl')).toMatchObject({ ausgefuehrt: true, fehlend: ['Weg'] });
    expect(z.auftraege.at(-1)!.weg).toBe('treppenraum');
  });

  it('Modus B: eigener Knopf je Weg', () => {
    let z = mitSicherung(neu('B'));
    z = befehl(z, { art: 'aktion', aktionId: 'mr_3og', wegId: 'treppenraum' });
    expect(z.auftraege.at(-1)).toMatchObject({ aktionId: 'mr_3og', weg: 'treppenraum', mittel: { pa: 2, fluchthaube: 1 } });
  });

  it('Modus B über Drehleiter: der DLK-Maschinist wird nicht in den Trupp gezogen', () => {
    let z = laufe(neu('B'), 420);
    for (const t of ['angriffstrupp', 'wassertrupp', 'schlauchtrupp']) z = befehl(z, { art: 'sicherheitstrupp', einheit: { art: 'trupp', fahrzeug: 'f1', trupp: t }, mittel: ['pa'] });
    z = befehl(z, { art: 'aktion', aktionId: 'mr_3og', wegId: 'dlk' });
    const a = z.auftraege.at(-1)!;
    expect(a.einheit).not.toContain(dlkMa(z)!.id);
    expect(dlkMa(z)!.aufgabe).toMatchObject({ als: 'Drehleiter bedienen' });
  });

  it('Menschenrettung 2. OG über die Drehleiter verraucht den Treppenraum nicht', () => {
    let z = mitSicherung(laufe(neu(), 420));
    z = befehl(z, { art: 'auftrag', einheit: at, auftrag: 'Menschenrettung', mittel: ['pa'], ziel: 'Wohnung 2. OG links', weg: 'über die Drehleiter an der Gebäuderückseite (Küchenfenster)' });
    expect(letzte(z, 'befehl')).toMatchObject({ ausgefuehrt: true });
    z = laufe(z, 120);
    expect(z.protokoll.some((e) => e.art === 'verschlechterung' && e.regelId === 'r_treppenraum')).toBe(false);
  });

  it('Steckleiter-Weg verlangt die Steckleiter', () => {
    let z = mitSicherung(neu());
    z = befehl(z, { art: 'auftrag', einheit: at, auftrag: 'Menschenrettung', mittel: ['pa'], ziel: 'Wohnung 2. OG links', weg: 'über die Steckleiter' });
    expect(letzte(z, 'befehl')).toMatchObject({ ausgefuehrt: false, fehlend: ['Mittel: Steckleiter'] });
  });

  it('Älterer Herr: Rettung über die Steckleiter ohne Drehleiter', () => {
    let z = befehl(neu('B'), { art: 'aktion', aktionId: 'mr_3og', wegId: 'steckleiter' });
    expect(z.auftraege.at(-1)).toMatchObject({ aktionId: 'mr_3og', weg: 'steckleiter', mittel: { steckleiter: 1 } });
    z = laufe(z, 365);
    expect(z.personen.find((p) => p.id === 'fenster')!.status).toBe('gerettet');
    expect(z.protokoll.some((e) => e.art === 'rueckmeldung' && e.text.includes('über die Steckleiter gerettet'))).toBe(true);
  });

  it('Validierung: Zusatzkraft mit Rolle, die das Fahrzeug nicht hat', () => {
    const s = structuredClone(S);
    s.aktionen.find((a) => a.id === 'mr_3og')!.wege[0].zusatzkraefte = [{ fahrzeug: 'DLK 23/12', rolle: 'ATF', aufgabe: 'x' }];
    expect(pruefeSzenario(s, FZ).fehler).toContain('aktionen[5].wege[0].zusatzkraefte[0].rolle: Rolle „ATF“ ist nicht auf DLK 23/12');
  });
});
