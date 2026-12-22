import { describe, expect, it } from 'vitest';
import { befehl, starte } from '../sim/index.ts';
import { szenenBild, szeneMarker } from '../ui/szene-marker.ts';
import { laufe } from './hilfen.ts';
import { FZ, testSzenario } from './test-szenario.ts';

const neu = () => starte(testSzenario(), FZ, { fahrzeuge: ['LF 20'], modus: 'B' });

describe('szenenBild', () => {
  it('wechselt Bild und Beschreibung, sobald die Bedingung gilt', () => {
    const s = testSzenario();
    s.punkte[0].varianten = [{ wenn: { bereich: 'raum', feuerHoechstens: 0 }, bild: 'bilder/a-aus.jpg', beschreibung: 'Feuer aus' }];
    let z = starte(s, FZ, { fahrzeuge: ['LF 20'], modus: 'B' });
    expect(szenenBild(z)).toEqual({ bild: 'bilder/a.jpg', beschreibung: 'Vorderseite' });
    z = laufe(befehl(z, { art: 'aktion', aktionId: 'loeschen' }), 31);
    expect(szenenBild(z)).toEqual({ bild: 'bilder/a-aus.jpg', beschreibung: 'Feuer aus' });
  });
});

describe('szeneMarker', () => {
  it('liefert Wege, sichtbare Personen und Overlays des aktuellen Punkts', () => {
    const m = szeneMarker(neu());
    expect(m).toEqual([
      { art: 'weg', id: 'weg:b', ziel: 'b', label: 'Nach hinten', yaw: 1.5, pitch: -0.1 },
      { art: 'person', id: 'person:z1', personId: 'z1', name: 'Zeugin', yaw: 0, pitch: 0, angesprochen: false, betreut: false, gerettet: false },
      { art: 'hinweis', id: 'hinweis:h1', hinweisId: 'h1', name: 'Fenster', yaw: 0.5, pitch: 0, untersucht: false },
      { art: 'overlay', id: 'overlay:0', overlayArt: 'rauch', text: 'Rauch', bild: 'overlays/rauch.png', breite: 200, hoehe: 150, yaw: 0, pitch: 0.3 },
    ]);
  });

  it('merkt sich untersuchte Hinweise', () => {
    const z = befehl(neu(), { art: 'untersuchen', hinweisId: 'h1' });
    expect(szeneMarker(z).find((x) => x.id === 'hinweis:h1')).toMatchObject({ untersucht: true });
  });

  it('wechselt mit dem Standort und blendet Overlays nach Bedingung aus', () => {
    let z = befehl(neu(), { art: 'gehe', punktId: 'b' });
    expect(szeneMarker(z).map((x) => x.id)).toEqual(['weg:a', 'hinweis:h2']);
    z = befehl(z, { art: 'gehe', punktId: 'a' });
    z = befehl(z, { art: 'aktion', aktionId: 'loeschen' });
    z = laufe(z, 31);
    z = befehl(z, { art: 'aktion', aktionId: 'lueften' });
    z = laufe(z, 61);
    expect(szeneMarker(z).some((x) => x.art === 'overlay')).toBe(false);
  });

  it('zeigt gerettete Personen an ihrer Position nach der Rettung', () => {
    let z = befehl(neu(), { art: 'aktion', aktionId: 'rettung' });
    z = laufe(z, 61);
    const p = szeneMarker(z).find((x) => x.id === 'person:v1');
    expect(p).toMatchObject({ art: 'person', yaw: 1, pitch: 0, gerettet: true });
  });
});
