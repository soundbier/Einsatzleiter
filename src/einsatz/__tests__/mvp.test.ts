import { describe, expect, it } from 'vitest';
import mvp from '../../../data/szenarien/zimmerbrand-mfh/szenario.json';
import { auswerten } from '../feedback/auswerten.ts';
import { befehl, setzeDenkpause, starte, type EinheitWahl } from '../sim/index.ts';
import { fest, laufe } from './hilfen.ts';
import { pruefeSzenarioRoh } from '../modell/validierung.ts';
import { aufloesen, grundlage, wuerfelVon } from '../modell/aufloesen.ts';
import { FZ } from './test-szenario.ts';

describe('MVP-Szenario: Durchspiel von Alarm bis Feedback', () => {
  it('lässt sich in Modus B von Alarm bis Ende durchspielen', () => {
    let z = starte(fest(mvp), FZ, { fahrzeuge: ['LF 20'], modus: 'B' });
    z = befehl(z, { art: 'nachalarmRettungsdienst' });
    z = befehl(z, { art: 'nachalarmRettungsdienst' });
    z = befehl(z, { art: 'aktion', aktionId: 'brand_whg' });
    expect(z.protokoll.at(-1)).toMatchObject({ text: expect.stringContaining('Kein Sicherheitstrupp') });
    z = befehl(z, { art: 'sicherheitstrupp' });
    for (const a of ['wasser_hydrant', 'mr_whg']) z = befehl(z, { art: 'aktion', aktionId: a });
    z = laufe(z, 185); // Menschenrettung fertig (180 s), Angriffstrupp frei
    z = befehl(z, { art: 'aktion', aktionId: 'brand_whg' });
    z = laufe(z, 240);
    z = befehl(z, { art: 'aktion', aktionId: 'mr_3og', wegId: 'steckleiter' });
    z = befehl(z, { art: 'aktion', aktionId: 'lueftung' });
    expect(z.auftraege.at(-1)!.einheit).toEqual(['f1-WTF', 'f1-WTM']); // Sicherheitstrupp stellt den Lüfter
    z = laufe(z, 365);
    for (const p of ['kind', 'mutter', 'fenster']) z = befehl(z, { art: 'uebergabe', personId: p });
    z = laufe(z, 1);
    expect(z.beendet?.grund).toBe('endbedingung');
    const f = auswerten(z);
    expect(f.personen.filter((p) => p.art === 'betroffener').every((p) => p.status === 'uebergeben')).toBe(true);
    // Menschenrettung ohne Rauchschutz → Treppenraum verraucht
    expect(f.verschlechterungen.map((v) => v.grund)).toContain('Wohnungstür ohne Rauchschutz offen – Rauch dringt in den Treppenraum.');
  });

  it('lässt sich in Modus A (Befehlsschema) mit Erkundung und Denkpause durchspielen', () => {
    const trupp = (t: string): EinheitWahl => ({ art: 'trupp', fahrzeug: 'f1', trupp: t });
    const person = (...ids: string[]): EinheitWahl => ({ art: 'personen', ids });
    let z = starte(fest(mvp), FZ, { fahrzeuge: ['HLF 20'], modus: 'A' });

    // Erkunden: Anruferin ansprechen, Rückseite ansehen
    z = befehl(z, { art: 'ansprechen', personId: 'anruferin' });
    z = befehl(z, { art: 'gehe', punktId: 'rueckseite' });
    z = befehl(z, { art: 'gehe', punktId: 'vorne' });
    z = setzeDenkpause(z, true);
    z = laufe(z, 20);
    z = setzeDenkpause(z, false);

    // Befehle nach FwDV 3 – einer ohne Weg (unvollständig, aber ausgeführt)
    z = befehl(z, { art: 'auftrag', einheit: trupp('schlauchtrupp'), auftrag: 'Wasserversorgung', mittel: ['standrohr', 'b-schlauch'], ziel: 'Hydrant vor dem Haus' });
    z = befehl(z, { art: 'sicherheitstrupp', einheit: trupp('wassertrupp'), mittel: ['pa'] });
    z = befehl(z, { art: 'betreuung', personId: 'anruferin' });
    z = befehl(z, { art: 'nachalarmRettungsdienst' });
    z = befehl(z, { art: 'nachalarmRettungsdienst' });
    // Angriffstrupp setzt den Rauchschutzvorhang selbst und rettet danach
    z = befehl(z, { art: 'auftrag', einheit: trupp('angriffstrupp'), auftrag: 'Menschenrettung', mittel: ['pa', 'fluchthaube', 'rauchschutzvorhang'], ziel: 'Wohnung 2. OG links', weg: 'über den Treppenraum' });
    z = laufe(z, 230);
    // 4 PA: 2 beim Sicherheitstrupp, 2 beim Angriffstrupp – der hat noch genug Luft und löscht
    z = befehl(z, { art: 'auftrag', einheit: trupp('angriffstrupp'), auftrag: 'Brandbekämpfung', mittel: ['pa', 'c-rohr'], ziel: 'Wohnung 2. OG links', weg: 'über den Treppenraum' });
    z = laufe(z, 180);
    z = befehl(z, { art: 'auftrag', einheit: person('f1-STF', 'f1-STM'), auftrag: 'Menschenrettung', mittel: ['steckleiter'], ziel: 'Person 2. OG (Fenster Rückseite)', weg: 'über die Steckleiter an der Gebäuderückseite' });
    z = befehl(z, { art: 'auftrag', einheit: person('f1-WTM'), auftrag: 'Überdrucklüftung', mittel: ['luefter'], ziel: 'Treppenraum und Wohnung 2. OG', weg: 'am Hauseingang' });
    z = laufe(z, 365);
    for (const p of ['kind', 'mutter', 'fenster']) z = befehl(z, { art: 'uebergabe', personId: p });
    z = laufe(z, 1);

    expect(z.beendet?.grund).toBe('endbedingung');
    const f = auswerten(z);
    expect(f.personen.filter((p) => p.art === 'betroffener').map((p) => p.status)).toEqual(['uebergeben', 'uebergeben', 'uebergeben']);
    expect(f.unvollstaendig).toEqual([expect.objectContaining({ fehlend: ['Weg'], ausgefuehrt: true })]);
    expect(f.denkpausen).toMatchObject({ anzahl: 1, gesamt: 20 });
    expect(f.erkundung.besucht).toEqual(['Gebäudevorderseite', 'Gebäuderückseite']);
    expect(f.erkundung.wichtigeAussagen.gehoert).toBe(3); // Anruferin: Vermisste, Fundort, 2. OG Mitte
    // Rauchschutz stand vor dem Vorgehen → Treppenraum bleibt rauchfrei, keine Rauch-Verschlechterung
    expect(f.verschlechterungen.map((v) => v.grund)).not.toContain('Wohnungstür ohne Rauchschutz offen – Rauch dringt in den Treppenraum.');
  });

  it('ist in allen Würfelkombinationen gültig', () => {
    expect(pruefeSzenarioRoh(mvp, FZ).fehler).toEqual([]);
  });

  it('große Lage: Nachbarwohnung brennt, keine DLK – bis zum Ende spielbar', () => {
    const s = fest(mvp, { anfang: 'nachbar_brennt', dlk: 'keine', vermisste: 'eins' });
    expect(s.alarm.meldebild).toContain('Drehleiter');
    expect(s.personen.map((p) => p.id)).not.toContain('mutter');
    let z = starte(s, FZ, { fahrzeuge: ['HLF 20', 'LF 20'], modus: 'B' });
    z = befehl(z, { art: 'sicherheitstrupp' });
    for (const a of ['wasser_hydrant', 'mr_whg']) z = befehl(z, { art: 'aktion', aktionId: a });
    z = laufe(z, 185);
    for (const a of ['brand_whg', 'brand_nachbar']) z = befehl(z, { art: 'aktion', aktionId: a });
    expect(z.protokoll.filter((e) => e.art === 'befehl').every((e) => e.ausgefuehrt)).toBe(true);
    z = laufe(z, 160);
    expect(z.bereiche.find((b) => b.id === 'whg')!.feuer).toBe(0);
    expect(z.bereiche.find((b) => b.id === 'whg_nachbar')!.feuer).toBe(0);
    z = befehl(z, { art: 'aktion', aktionId: 'lueftung' });
    z = laufe(z, 95);
    z = befehl(z, { art: 'aktion', aktionId: 'mr_3og', wegId: 'treppenraum' });
    expect(z.protokoll.at(-1)).toMatchObject({ art: 'befehl', ausgefuehrt: true });
    z = befehl(z, { art: 'nachalarmRettungsdienst' });
    z = laufe(z, 600);
    for (const p of ['kind', 'fenster']) z = befehl(z, { art: 'uebergabe', personId: p });
    z = laufe(z, 1);
    expect(z.beendet?.grund).toBe('endbedingung');
    const lage = aufloesen(mvp, { fest: { ...grundlage(wuerfelVon(mvp)), anfang: 'nachbar_brennt' } }).ausgangslage.join(' ');
    expect(lage).toContain('Die Wohnung 2. OG rechts brennt schon');
  });

  it('ohne Brandbekämpfung greift das Feuer auf die Wohnung darüber über', () => {
    let z = starte(fest(mvp), FZ, { fahrzeuge: ['HLF 20', 'LF 20'], modus: 'B' });
    z = laufe(z, 730);
    expect(z.bereiche.find((b) => b.id === 'whg_darueber')!.feuer).toBeGreaterThanOrEqual(1);
    expect(z.personen.find((p) => p.id === 'oben')!.aktiv).toBe(true);
    expect(z.protokoll.some((e) => e.art === 'meldung' && e.text.includes('3. OG links'))).toBe(true);
    z = befehl(z, { art: 'nachalarmRettungsdienst' });
    z = befehl(z, { art: 'nachalarmRettungsdienst' });
    z = befehl(z, { art: 'nachalarmRettungsdienst' });
    z = befehl(z, { art: 'sicherheitstrupp' });
    for (const a of ['wasser_hydrant', 'mr_whg', 'brand_whg', 'mr_3og']) z = befehl(z, { art: 'aktion', aktionId: a, ...(a === 'mr_3og' ? { wegId: 'steckleiter' } : {}) });
    z = laufe(z, 185);
    for (const a of ['mr_darueber', 'brand_darueber']) z = befehl(z, { art: 'aktion', aktionId: a });
    z = laufe(z, 320);
    z = befehl(z, { art: 'aktion', aktionId: 'lueftung' });
    z = laufe(z, 95);
    for (const p of ['kind', 'mutter', 'fenster', 'oben']) z = befehl(z, { art: 'uebergabe', personId: p });
    z = laufe(z, 1);
    expect(z.beendet?.grund).toBe('endbedingung');
  });

  it('bei einer vermissten Person spricht niemand von zweien', () => {
    const s = fest(mvp, { vermisste: 'eins' });
    expect(s.personen.map((p) => p.id)).not.toContain('mutter');
    const texte = JSON.stringify(s.personen.flatMap((p) => p.aussagen)) + JSON.stringify(s.aktionen.map((a) => [a.rueckmeldung, a.wege.map((w) => w.rueckmeldung)]));
    expect(texte).not.toMatch(/die beiden|Frau und Kind/);
  });

  it('kein Hilferuf einer schon geretteten Bewohnerin beim späteren Überschlag', () => {
    let z = starte(fest(mvp), FZ, { fahrzeuge: ['HLF 20'], modus: 'B' });
    const oben = z.personen.find((p) => p.id === 'oben')!;
    oben.aktiv = true;
    oben.status = 'uebergeben';
    z = laufe(z, 730);
    expect(z.bereiche.find((b) => b.id === 'whg_darueber')!.feuer).toBeGreaterThanOrEqual(1);
    expect(z.protokoll.some((e) => e.art === 'meldung' && e.text.includes('ruft'))).toBe(false);
  });

  it('der ältere Herr wohnt im 2. OG Mitte – kein Widerspruch zu den Wohnungen daneben', () => {
    {
      const texte = fest(mvp).personen.find((p) => p.id === 'anruferin')!.aussagen.map((a) => a.text).join(' ');
      expect(texte).toContain('2. OG in der Mitte');
    }
  });

  it('Anruferin gibt einen Hinweis auf den Fundort, Leitstelle meldet fehlende DLK', () => {
    const s = fest(mvp, { fundort: 'bad', dlk: 'keine' });
    expect(s.personen.find((p) => p.id === 'anruferin')!.aussagen.map((a) => a.text).join(' ')).toContain('im Bad');
    expect(s.alarm.meldebild).toMatch(/Drehleiter/);
    expect(fest(mvp).alarm.meldebild).not.toMatch(/Drehleiter/);
  });
});

