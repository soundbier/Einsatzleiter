import { describe, expect, it } from 'vitest';
import mvp from '../../../data/szenarien/zimmerbrand-mfh/szenario.json';
import { auswerten } from '../feedback/auswerten.ts';
import type { Szenario } from '../modell/typen.ts';
import { befehl, setzeDenkpause, starte, type EinheitWahl } from '../sim/index.ts';
import { laufe } from './hilfen.ts';
import { FZ } from './test-szenario.ts';

describe('MVP-Szenario: Durchspiel von Alarm bis Feedback', () => {
  it('lässt sich in Modus B von Alarm bis Ende durchspielen', () => {
    let z = starte(mvp as Szenario, FZ, { fahrzeuge: ['LF 20'], modus: 'B' });
    z = befehl(z, { art: 'nachalarmRettungsdienst' });
    z = befehl(z, { art: 'nachalarmRettungsdienst' });
    z = befehl(z, { art: 'aktion', aktionId: 'brand_whg' });
    expect(z.protokoll.at(-1)).toMatchObject({ text: expect.stringContaining('Kein Sicherungstrupp') });
    z = befehl(z, { art: 'sicherungstrupp' });
    for (const a of ['wasser_hydrant', 'mr_whg']) z = befehl(z, { art: 'aktion', aktionId: a });
    z = laufe(z, 185); // Menschenrettung fertig (180 s), Angriffstrupp frei
    z = befehl(z, { art: 'aktion', aktionId: 'brand_whg' });
    z = laufe(z, 240); // DLK ab 420 s
    z = befehl(z, { art: 'aktion', aktionId: 'mr_3og' });
    z = befehl(z, { art: 'aktion', aktionId: 'lueftung' });
    expect(z.auftraege.at(-1)!.einheit).toEqual(['f1-WTF']); // Sicherungstrupp stellt den Lüfter
    z = laufe(z, 300);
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
    let z = starte(mvp as Szenario, FZ, { fahrzeuge: ['HLF 20'], modus: 'A' });

    // Erkunden: Anruferin ansprechen, Rückseite ansehen
    z = befehl(z, { art: 'ansprechen', personId: 'anruferin' });
    z = befehl(z, { art: 'gehe', punktId: 'rueckseite' });
    z = befehl(z, { art: 'gehe', punktId: 'vorne' });
    z = setzeDenkpause(z, true);
    z = laufe(z, 20);
    z = setzeDenkpause(z, false);

    // Befehle nach FwDV 3 – einer ohne Weg (unvollständig, aber ausgeführt)
    z = befehl(z, { art: 'auftrag', einheit: trupp('schlauchtrupp'), auftrag: 'Wasserversorgung', mittel: ['standrohr', 'b-schlauch'], ziel: 'Hydrant vor dem Haus' });
    z = befehl(z, { art: 'sicherungstrupp', einheit: trupp('wassertrupp'), mittel: ['pa'] });
    z = befehl(z, { art: 'betreuung', personId: 'anruferin' });
    z = befehl(z, { art: 'nachalarmRettungsdienst' });
    z = befehl(z, { art: 'nachalarmRettungsdienst' });
    // Angriffstrupp setzt den Rauchschutzvorhang selbst und rettet danach
    z = befehl(z, { art: 'auftrag', einheit: trupp('angriffstrupp'), auftrag: 'Menschenrettung', mittel: ['pa', 'fluchthaube', 'rauchschutzvorhang'], ziel: 'Wohnung 2. OG links', weg: 'über den Treppenraum' });
    z = laufe(z, 230);
    z = befehl(z, { art: 'auftrag', einheit: trupp('schlauchtrupp'), auftrag: 'Brandbekämpfung', mittel: ['pa', 'c-rohr'], ziel: 'Wohnung 2. OG links', weg: 'über den Treppenraum' });
    z = laufe(z, 180); // DLK ab 420 s
    z = befehl(z, { art: 'auftrag', einheit: person('f1-ATF', 'f1-ATM'), auftrag: 'Menschenrettung', mittel: [], ziel: 'Person 3. OG (Fenster Rückseite)', weg: 'über die Drehleiter an der Gebäuderückseite' });
    z = befehl(z, { art: 'auftrag', einheit: person('f1-WTM'), auftrag: 'Überdrucklüftung', mittel: ['luefter'], ziel: 'Treppenraum und Wohnung 2. OG', weg: 'am Hauseingang' });
    z = laufe(z, 310);
    for (const p of ['kind', 'mutter', 'fenster']) z = befehl(z, { art: 'uebergabe', personId: p });
    z = laufe(z, 1);

    expect(z.beendet?.grund).toBe('endbedingung');
    const f = auswerten(z);
    expect(f.personen.filter((p) => p.art === 'betroffener').map((p) => p.status)).toEqual(['uebergeben', 'uebergeben', 'uebergeben']);
    expect(f.unvollstaendig).toEqual([expect.objectContaining({ fehlend: ['Weg'], ausgefuehrt: true })]);
    expect(f.denkpausen).toMatchObject({ anzahl: 1, gesamt: 20 });
    expect(f.erkundung.besucht).toEqual(['Gebäudevorderseite', 'Gebäuderückseite']);
    expect(f.erkundung.wichtigeAussagen.gehoert).toBe(2);
    // Rauchschutz stand vor dem Vorgehen → Treppenraum bleibt rauchfrei, keine Rauch-Verschlechterung
    expect(f.verschlechterungen.map((v) => v.grund)).not.toContain('Wohnungstür ohne Rauchschutz offen – Rauch dringt in den Treppenraum.');
  });
});
