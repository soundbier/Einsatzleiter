import fahrzeugeJson from '../../../data/fahrzeuge.json';
import type { FahrzeugDaten, Szenario } from '../modell/typen.ts';

export const FZ = fahrzeugeJson as FahrzeugDaten;

/** Kleines Szenario nur für Tests. Zeiten sind bewusst kurz und rund. */
export function testSzenario(): Szenario {
  return {
    schemaVersion: 1,
    id: 'test',
    titel: 'Test',
    alarm: { stichwort: 'F1', meldebild: 'Test', adresse: 'Teststraße 1' },
    maxSpielzeit: 3600,
    sicherheitstrupp: { ziel: 'Hauseingang', punkt: 'a' },
    zustaende: ['unverletzt', 'leicht', 'schwer', 'kritisch'],
    punkte: [
      { id: 'a', name: 'Vorne', beschreibung: 'Vorderseite', bild: 'bilder/a.jpg', start: true, verbindungen: [{ ziel: 'b', label: 'Nach hinten', yaw: 1.5, pitch: -0.1 }] },
      { id: 'b', name: 'Hinten', beschreibung: 'Rückseite', bild: 'bilder/b.jpg', verbindungen: [{ ziel: 'a', label: 'Nach vorne', yaw: -1.5, pitch: -0.1 }] },
    ],
    bereiche: [{ id: 'raum', name: 'Raum', feuer: 2, rauch: 2, gelueftet: false }],
    overlays: [{ punkt: 'a', art: 'rauch', text: 'Rauch', bild: 'overlays/rauch.png', breite: 200, hoehe: 150, yaw: 0, pitch: 0.3, sichtbarWenn: { bereich: 'raum', rauchMindestens: 1 } }],
    personen: [
      {
        id: 'z1', name: 'Zeugin', art: 'zeuge', status: 'sichtbar', zustand: 'unverletzt', betreubar: true,
        marker: { punkt: 'a', yaw: 0, pitch: 0 },
        aussagen: [{ text: 'Im Raum ist noch jemand.', wichtig: true }, { text: 'Belanglos.', wichtig: false }],
      },
      {
        id: 'v1', name: 'Vermisster', art: 'betroffener', status: 'verborgen', zustand: 'leicht', betreubar: true,
        markerNachRettung: { punkt: 'a', yaw: 1, pitch: 0 },
        aussagen: [],
      },
    ],
    hinweise: [
      { id: 'h1', name: 'Fenster', befund: 'Rauch hinter dem Fenster.', wichtig: true, punkt: 'a', yaw: 0.5, pitch: 0, sichtbarWenn: { bereich: 'raum', rauchMindestens: 1 } },
      { id: 'h2', name: 'Tonne', befund: 'Eine Mülltonne.', wichtig: false, punkt: 'b', yaw: 0, pitch: 0 },
    ],
    aktionen: [
      {
        id: 'rettung', auftrag: 'Menschenrettung', ziel: 'Raum', einheit: 'trupp', standardEinheit: 'angriffstrupp',
        mittel: { erforderlich: ['pa'], optionen: ['pa', 'c-rohr', 'rauchschutzvorhang'] },
        vorab: { mittel: 'rauchschutzvorhang', aktion: 'vorhang', dauer: 45 },
        wege: [{ id: 'tuer', label: 'über die Tür', dauer: 60 }, { id: 'fenster', label: 'über das Fenster', dauer: 120 }],
        standardWeg: 'tuer', voraussetzung: null, rueckmeldungWennNicht: null,
        wirkungen: [{ person: 'v1', status: 'gerettet' }], rueckmeldung: 'Person gerettet.', nachEnde: 'frei', knopf: 'Menschenrettung',
      },
      {
        id: 'loeschen', auftrag: 'Brandbekämpfung', ziel: 'Raum', einheit: 'trupp', standardEinheit: 'wassertrupp',
        mittel: { erforderlich: ['pa', 'c-rohr'], optionen: ['pa', 'c-rohr', 'wbk'] },
        wege: [{ id: 'innen', label: 'über den Flur', dauer: 30 }],
        standardWeg: 'innen', voraussetzung: null, rueckmeldungWennNicht: null,
        wirkungen: [{ bereich: 'raum', feuer: 0 }], rueckmeldung: 'Feuer aus.', nachEnde: 'gebunden', knopf: 'Brandbekämpfung', wasser: 'verbrauch',
      },
      {
        id: 'lueften', auftrag: 'Lüftung', ziel: 'Raum', einheit: 'person',
        mittel: { erforderlich: ['luefter'], optionen: ['luefter'] },
        wege: [{ id: 'eingang', label: 'am Eingang', dauer: 60 }],
        standardWeg: 'eingang', amEingang: true, voraussetzung: { bereich: 'raum', feuerHoechstens: 0 }, rueckmeldungWennNicht: 'Erst Feuer aus.',
        wirkungen: [{ bereich: 'raum', gelueftet: true }, { bereich: 'raum', rauch: 0 }], rueckmeldung: 'Gelüftet.', nachEnde: 'frei', knopf: 'Lüftung',
      },
      {
        id: 'vorhang', auftrag: 'Rauchschutz', ziel: 'Raumtür', einheit: 'trupp', standardEinheit: 'angriffstrupp',
        mittel: { erforderlich: ['pa', 'rauchschutzvorhang'], optionen: ['pa', 'rauchschutzvorhang'] },
        wege: [{ id: 'flur', label: 'über den Flur', dauer: 30 }],
        standardWeg: 'flur', voraussetzung: null, rueckmeldungWennNicht: null,
        wirkungen: [{ meldung: 'Vorhang gesetzt.' }], rueckmeldung: 'Rauchschutz steht.', nachEnde: 'frei', knopf: 'Rauchschutz',
      },
      {
        id: 'versorgung', auftrag: 'Wasserversorgung', ziel: 'Hydrant', einheit: 'trupp', standardEinheit: 'schlauchtrupp',
        mittel: { erforderlich: ['standrohr', 'b-schlauch'], optionen: ['standrohr', 'b-schlauch'] },
        wege: [{ id: 'strasse', label: 'über die Straße', dauer: 60 }],
        standardWeg: 'strasse', voraussetzung: null, rueckmeldungWennNicht: null,
        wirkungen: [{ meldung: 'Wasser marsch.' }], rueckmeldung: 'Wasserversorgung steht.', nachEnde: 'frei', knopf: 'Wasserversorgung', wasser: 'versorgung',
      },
    ],
    regeln: [
      { id: 'r_v1', wenn: { nicht: { person: 'v1', status: 'gerettet' } }, nachSekunden: 100, wirkungen: [{ person: 'v1', zustand: 'schwer' }], grund: 'Zu spät gerettet.' },
      { id: 'r_rauch', wenn: { bereich: 'raum', feuerMindestens: 1 }, nachSekunden: 200, wirkungen: [{ bereich: 'raum', rauchStufe: 1 }], grund: 'Feuer breitet sich aus.' },
    ],
    kraefte: {
      alarmiert: [{ typ: 'TSF', eintreffen: 50 }],
      nachalarm: { standard: 300, je: { 'LF 20': 120 } },
      rettungsdienst: [{ id: 'rtw1', typ: 'RTW', eintreffen: 80, kapazitaet: 1 }],
      rettungsdienstNachalarm: { eintreffen: 200, kapazitaet: 1 },
    },
    ende: { alle: [{ alleBetroffenen: 'uebergeben' }, { bereich: 'raum', feuerHoechstens: 0 }, { bereich: 'raum', gelueftet: true }] },
  };
}
