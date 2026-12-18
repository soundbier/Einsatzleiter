import { describe, expect, it } from 'vitest';
import mvp from '../../../data/szenarien/zimmerbrand-mfh/szenario.json';
import { pruefeFahrzeuge, pruefeSzenario } from '../modell/validierung.ts';
import { FZ, testSzenario } from './test-szenario.ts';

describe('Validierung', () => {
  it('fahrzeuge.json, Test- und MVP-Szenario sind gültig', () => {
    expect(pruefeFahrzeuge(FZ).fehler).toEqual([]);
    expect(pruefeSzenario(testSzenario(), FZ).fehler).toEqual([]);
    expect(pruefeSzenario(mvp, FZ).fehler).toEqual([]);
  });

  it('kaputtes Szenario liefert die erwarteten Fehler mit Pfad', () => {
    const s = testSzenario() as unknown as Record<string, any>;
    s.punkte.push({ id: 'insel', name: 'Insel', beschreibung: 'unerreichbar', verbindungen: [] });
    s.punkte[0].verbindungen[0].ziel = 'gibtsnicht';
    s.personen[1].id = 'z1';
    s.aktionen[0].wege[0].dauer = 0;
    s.aktionen[0].mittel.erforderlich = ['zauberstab'];
    s.aktionen[1].standardWeg = 'fehlt';
    s.regeln[0].wenn = { person: 'niemand', status: 'gerettet' };
    s.regeln[1].wirkungen = [{ bereich: 'raum', farbe: 'rot' }];
    s.kraefte.alarmiert[0].typ = 'UFO';
    s.ende = { irgendwas: true };
    const f = pruefeSzenario(s, FZ, new Set()).fehler;
    expect(f).toEqual(expect.arrayContaining([
      'punkte[0].verbindungen[0].ziel: Punkt „gibtsnicht“ existiert nicht',
      'punkte: Punkt „b“ ist vom Startpunkt aus nicht erreichbar',
      'punkte: Punkt „insel“ ist vom Startpunkt aus nicht erreichbar',
      'personen[1].id: ID „z1“ doppelt',
      'aktionen[0].wege[0].dauer: Zahl > 0 erwartet',
      'aktionen[0].mittel.erforderlich[0]: Mittel „zauberstab“ existiert nicht',
      'aktionen[0].mittel.erforderlich[0]: „zauberstab“ fehlt in optionen',
      'aktionen[1].standardWeg: Weg „fehlt“ existiert nicht',
      'regeln[0].wenn.person: Person „niemand“ existiert nicht',
      'regeln[1].wirkungen[0]: unbekannte Bereichs-Wirkung „farbe“',
      'kraefte.alarmiert[0].typ: Fahrzeugtyp „UFO“ existiert nicht',
      'ende: unbekannte Bedingung {irgendwas}',
    ]));
  });

  it('Bilder sind Pflicht: fehlende Angabe und fehlende Datei sind Fehler', () => {
    const s = testSzenario() as unknown as Record<string, any>;
    const dateien = new Set(['bilder/a.jpg', 'bilder/b.jpg', 'overlays/rauch.png']);
    expect(pruefeSzenario(s, FZ, dateien).fehler).toEqual([]);
    expect(pruefeSzenario(s, FZ, new Set(['bilder/b.jpg', 'overlays/rauch.png'])).fehler).toEqual(['punkte[0].bild: Datei „bilder/a.jpg“ fehlt im Szenario-Ordner']);
    delete s.punkte[1].bild;
    delete s.overlays[0].bild;
    expect(pruefeSzenario(s, FZ).fehler).toEqual(expect.arrayContaining(['punkte[1].bild: Text erwartet', 'overlays[0].bild: Text erwartet']));
  });

  it('Panorama braucht Positionen: Verbindungen mit yaw/pitch, Overlays mit Größe', () => {
    const s = testSzenario() as unknown as Record<string, any>;
    delete s.punkte[0].verbindungen[0].yaw;
    delete s.overlays[0].breite;
    s.overlays[0].hoehe = 0;
    expect(pruefeSzenario(s, FZ).fehler).toEqual(expect.arrayContaining([
      'punkte[0].verbindungen[0].yaw: Zahl erwartet',
      'overlays[0].breite: Zahl erwartet',
      'overlays[0].hoehe: Zahl > 0 erwartet',
    ]));
  });

  it('fahrzeuge.json: Rollenzahl muss zur Besatzung passen, Trupps nur aus eigenen Rollen', () => {
    const d = structuredClone(FZ) as any;
    d.fahrzeuge[4].rollen.pop();
    d.fahrzeuge[2].trupps.angriffstrupp = ['ATF', 'STM'];
    const f = pruefeFahrzeuge(d).fehler;
    expect(f).toContain('fahrzeuge[4].rollen: 7 Rollen, Besatzung nennt 8');
    expect(f).toContain('fahrzeuge[2].trupps.angriffstrupp[1]: Rolle „STM“ ist nicht auf dem Fahrzeug');
  });
});
