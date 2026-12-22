// Modus „Wasser realistisch“: Tankinhalt je Fahrzeug, Verbrauch der Strahlrohre, Wasserversorgung.
import { fahrzeugName } from './mannschaft.ts';
import { fahrzeugTyp, protokolliere, type Auftrag, type FahrzeugInstanz, type Zustand } from './zustand.ts';

const mitPumpe = (z: Zustand, f: FahrzeugInstanz) => f.vorOrt && fahrzeugTyp(z, f.typ).pumpe;
/** Fahrzeuge vor Ort, die Löschwasser abgeben bzw. eingespeist werden können. */
export const pumpenFahrzeuge = (z: Zustand): FahrzeugInstanz[] => z.fahrzeuge.filter((f) => mitPumpe(z, f));
export const hatWasser = (f: FahrzeugInstanz) => !!f.versorgt || (f.wasser ?? 0) > 0;

/** Wasserquelle für einen Löschauftrag: Fahrzeug der Einheit, sonst versorgtes, sonst das mit dem meisten Wasser. */
export function wasserQuelle(z: Zustand, ids: string[]): FahrzeugInstanz | undefined {
  const kandidaten = pumpenFahrzeuge(z).filter(hatWasser);
  const eigenes = z.mannschaft.find((m) => m.id === ids[0])?.fahrzeug;
  return kandidaten.find((f) => f.instanzId === eigenes)
    ?? kandidaten.find((f) => f.versorgt)
    ?? [...kandidaten].sort((a, b) => (b.wasser ?? 0) - (a.wasser ?? 0))[0];
}

/** Wasserverbrauch eines aktiven Auftrags in l/s. */
function verbrauch(z: Zustand, a: Auftrag): number {
  let lpm = 0;
  for (const [m, n] of Object.entries(a.mittel)) {
    const d = z.fz.durchfluss[m];
    if (d) lpm += n * (a.status === 'laeuft' ? d.angriff : d.nachloeschen);
  }
  return lpm / 60;
}

/** Zieht Wasser für `dt` Sekunden ab; bei leerem Tank brechen die Löschaufträge an diesem Fahrzeug ab. */
export function verbraucheWasser(z: Zustand, dt: number, gibFrei: (auftragId: string, status: 'erledigt' | 'abgebrochen') => void): void {
  for (const f of z.fahrzeuge) {
    if (f.versorgt) continue;
    const aktiv = z.auftraege.filter((a) => a.quelle === f.instanzId && (a.status === 'laeuft' || a.status === 'haelt'));
    if (!aktiv.length) continue;
    f.wasser = Math.max(0, (f.wasser ?? 0) - aktiv.reduce((n, a) => n + verbrauch(z, a), 0) * dt);
    if (f.wasser > 0) continue;
    for (const a of aktiv) {
      gibFrei(a.id, a.status === 'laeuft' ? 'abgebrochen' : 'erledigt');
      protokolliere(z, { art: 'rueckmeldung', text: `${a.einheitName}: Wasser weg! Wir gehen zurück.` });
    }
    protokolliere(z, { art: 'verschlechterung', regelId: 'wassermangel', grund: `Löschangriff ohne gesicherte Wasserversorgung abgebrochen (${f.typ}).`, wirkungen: [] });
  }
}

/** Ziel der Wasserversorgung ohne Angabe: Fahrzeug der Einheit, sonst das eigene, sonst das erste mit Pumpe. */
export function versorgungsZiel(z: Zustand, ids: string[]): FahrzeugInstanz | undefined {
  const kandidaten = pumpenFahrzeuge(z);
  const einheit = z.mannschaft.find((m) => m.id === ids[0])?.fahrzeug;
  return kandidaten.find((f) => f.instanzId === einheit) ?? kandidaten.find((f) => f.eigenes) ?? kandidaten[0];
}

/** Fertige Wasserversorgung an das befohlene Fahrzeug anschließen. */
export function schliesseVersorgungAn(z: Zustand, a: Auftrag): void {
  const ziel = z.fahrzeuge.find((f) => f.instanzId === a.fahrzeug) ?? versorgungsZiel(z, a.einheit);
  if (!ziel) {
    protokolliere(z, { art: 'meldung', text: 'Kein Fahrzeug mit Pumpe vor Ort – Wasserversorgung kann nicht angeschlossen werden.' });
    return;
  }
  ziel.versorgt = true;
  protokolliere(z, { art: 'meldung', text: `Wasserversorgung zum ${fahrzeugName(z, ziel)} steht.` });
}

/** Kurztext für die Mannschaftskarte; leer bei Fahrzeugen ohne Pumpe. */
export function wasserAnzeige(z: Zustand, f: FahrzeugInstanz): string {
  const typ = fahrzeugTyp(z, f.typ);
  if (!typ.pumpe) return '';
  if (f.versorgt) return 'Wasser: versorgt';
  if (!typ.wassertank) return 'kein Tank';
  const l = Math.round(f.wasser ?? 0);
  return l > 0 ? `Wasser ${l.toLocaleString('de-DE')} l` : 'Tank leer';
}
