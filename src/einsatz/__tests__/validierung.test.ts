import { describe, expect, it } from 'vitest';
import mvp from '../../../data/szenarien/zimmerbrand-mfh/szenario.json';
import { pruefeFahrzeuge, pruefeSzenario, pruefeSzenarioRoh } from '../modell/validierung.ts';
import { FZ, testSzenario } from './test-szenario.ts';

describe('Validierung', () => {
  it('fahrzeuge.json, Test- und MVP-Szenario sind gültig', () => {
    expect(pruefeFahrzeuge(FZ).fehler).toEqual([]);
    expect(pruefeSzenario(testSzenario(), FZ).fehler).toEqual([]);
    expect(pruefeSzenarioRoh(mvp, FZ).fehler).toEqual([]);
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

  it('Innenangriff ohne Bereitstellungsort des Sicherheitstrupps ist ein Fehler', () => {
    const s = testSzenario();
    s.aktionen[0].innenangriff = true;
    expect(pruefeSzenario(s, FZ).fehler).toEqual([]);
    delete s.sicherheitstrupp;
    expect(pruefeSzenario(s, FZ).fehler).toEqual([expect.stringContaining('sicherheitstrupp')]);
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

  it('prüft Bildvarianten', () => {
    const s = testSzenario() as unknown as Record<string, any>;
    s.punkte[0].varianten = [{ wenn: { bereich: 'nix', feuerHoechstens: 0 }, bild: 'bilder/x.jpg' }];
    const { fehler } = pruefeSzenario(s, FZ, new Set(['bilder/a.jpg', 'bilder/b.jpg', 'overlays/rauch.png']));
    expect(fehler).toHaveLength(2);
    expect(fehler).toEqual(expect.arrayContaining([expect.stringContaining('varianten[0].wenn'), expect.stringContaining('varianten[0].bild')]));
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

describe('Validierung der Würfel (pruefeSzenarioRoh)', () => {
  const mitWuerfel = (extra: (s: Record<string, any>) => void = () => {}) => {
    const s = testSzenario() as unknown as Record<string, any>;
    s.wuerfel = [
      { id: 'w1', werte: [{ id: 'x', texte: { G: '2. OG' } }, { id: 'y', texte: { G: '1. OG' } }] },
      { id: 'w2', werte: [{ id: 'p' }, { id: 'q' }] },
    ];
    extra(s);
    return s;
  };
  const roh = (s: unknown) => pruefeSzenarioRoh(s, FZ).fehler;

  it('gültige Würfel ergeben keine Fehler', () => {
    expect(roh(mitWuerfel((s) => { s.alarm.meldebild = 'Rauch {G}'; s.personen[0].aussagen.push({ text: 'nur bei q', wichtig: false, nurWenn: { w2: 'q' } }); }))).toEqual([]);
  });

  it('meldet Würfel-Reste in Szenarien ohne wuerfel', () => {
    const s = testSzenario() as unknown as Record<string, any>;
    s.personen[0].nurWenn = { w1: 'x' };
    s.maxSpielzeit = { $je: 'w1', x: 100 };
    s.titel = 'Test {G}';
    expect(roh(s)).toEqual(expect.arrayContaining([
      'personen[0].nurWenn: unbekannter Würfel „w1“',
      'maxSpielzeit: unbekannter Würfel „w1“ in $je',
      'titel: unbekannter Platzhalter {G}',
    ]));
  });

  it('ohne wuerfel gleiche Fehler wie pruefeSzenario', () => {
    const s = testSzenario() as unknown as Record<string, any>;
    s.kraefte.alarmiert[0].typ = 'UFO';
    expect(roh(s)).toEqual(pruefeSzenario(s, FZ).fehler);
  });

  it('meldet unbekannte Würfel und Werte in nurWenn', () => {
    const f = roh(mitWuerfel((s) => { s.personen[0].nurWenn = { zz: 'x' }; s.personen[1].nurWenn = { w1: 'nix' }; }));
    expect(f).toEqual(expect.arrayContaining([
      'personen[0].nurWenn: unbekannter Würfel „zz“',
      'personen[1].nurWenn: Würfel „w1“ hat keinen Wert „nix“',
    ]));
  });

  it('meldet $je ohne Eintrag für einen Wert', () => {
    expect(roh(mitWuerfel((s) => { s.maxSpielzeit = { $je: 'w1', x: 100 }; }))).toContain('maxSpielzeit: $je „w1“ ohne Eintrag für „y“');
  });

  it('meldet fehlerhafte Würfel-Blöcke', () => {
    const f = roh(mitWuerfel((s) => {
      s.wuerfel.push({ id: 'w2', werte: [{ id: 'a' }, { id: 'b', gewicht: 0 }] });
      s.wuerfel.push({ id: 'einzeln', werte: [{ id: 'a' }] });
      s.wuerfel[0].werte[1].texte = { H: 'x' };
    }));
    expect(f).toEqual(expect.arrayContaining([
      'wuerfel[2].id: ID „w2“ doppelt',
      'wuerfel[2].werte[1].gewicht: Zahl > 0 erwartet',
      'wuerfel[3].werte: mindestens 2 Werte erwartet',
      'wuerfel[0].werte[1].texte: gleiche Platzhalter wie der erste Wert erwartet (G)',
    ]));
  });

  it('meldet Fehler einer Kombination mit Präfix', () => {
    const f = roh(mitWuerfel((s) => { s.personen.push({ ...s.personen[1], nurWenn: { w1: 'y' } }); }));
    expect(f).toEqual(['[w1=y, w2=p] personen[2].id: ID „v1“ doppelt']);
  });

  it('meldet unbekannte Platzhalter nach dem Auflösen', () => {
    expect(roh(mitWuerfel((s) => { s.titel = 'Test {XY}'; }))).toEqual(['titel: unbekannter Platzhalter {XY}']);
  });

  it('meldet leere Bedingungsliste nach dem Filtern', () => {
    const f = roh(mitWuerfel((s) => { s.regeln[0].wenn = { eine: [{ nurWenn: { w2: 'q' }, bereich: 'raum', feuerMindestens: 1 }] }; }));
    expect(f).toEqual(['[w1=x, w2=p] regeln[0].wenn.eine: nicht-leere Liste erwartet']);
  });

  it('meldet zu viele Kombinationen', () => {
    const f = roh(mitWuerfel((s) => { s.wuerfel = Array.from({ length: 13 }, (_, i) => ({ id: `w${i}`, werte: [{ id: 'a' }, { id: 'b' }] })); }));
    expect(f).toEqual(['wuerfel: zu viele Kombinationen (8192, höchstens 5000)']);
  });
});
