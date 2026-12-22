// Atemschutzüberwachung: Druck je Geräteträger, Druckabfragen, Restdruckwarner, Rückzug.
// Vereinfachte Werte: 300-bar-Gerät, Verbrauch 10–13 bar/min (rund 60–80 l/min bei 6-l-Flasche).
import type { Auftrag, Mitglied, Zustand } from './zustand.ts';
import { protokolliere } from './zustand.ts';

export const FUELLDRUCK = 300;
/** Darunter geht ein Trupp mit dem Gerät nicht noch einmal vor */
export const MINDESTDRUCK = 150;
/** Ansprechdruck des Restdruckwarners */
export const WARNDRUCK = 55;
/** Druckabfrage mindestens nach zehn Minuten (Lernunterlage GF I, S. 62) */
export const ABFRAGE_S = 600;

const nutzbar = (m: Mitglied) => (m.pa?.druck ?? 0) >= MINDESTDRUCK;
const traeger = (z: Zustand, ids: string[]) => ids.map((id) => z.mannschaft.find((m) => m.id === id)).filter((m) => m !== undefined);

/** Wie viele neue Pressluftatmer die Personen brauchen (ein getragenes Gerät mit genug Druck genügt). */
export const neueGeraete = (z: Zustand, ids: string[]): number => traeger(z, ids).filter((m) => !nutzbar(m)).length;

/** Rüstet aus; die Geräte sind vorher zu binden. Leere Geräte bleiben gebunden (= verbraucht). */
export function ruesteAus(z: Zustand, ids: string[]): void {
  for (const m of traeger(z, ids)) {
    if (nutzbar(m)) continue;
    const streuung = [...m.id].reduce((n, c) => n + c.charCodeAt(0), 0) % 4;
    m.pa = { druck: FUELLDRUCK, verbrauch: 10 + streuung };
  }
}

/** Unbenutzte Geräte zurück in den Pool; benutzte behält der Träger. */
export function legeAb(z: Zustand, ids: string[]): void {
  for (const m of traeger(z, ids)) {
    if (m.pa?.druck !== FUELLDRUCK) continue;
    delete m.pa;
    z.mittel.pa.gebunden--;
  }
}

/** Niedrigster Druck im Trupp in bar, auf 10 abgerundet (wie am Manometer abgelesen). */
export const truppDruck = (z: Zustand, ids: string[]): number =>
  Math.floor(Math.min(...traeger(z, ids).map((m) => m.pa?.druck ?? 0)) / 10) * 10;

/** Laufende Aufträge unter Atemschutz */
export const paAuftraege = (z: Zustand): Auftrag[] => z.auftraege.filter((a) => a.pa && (a.status === 'laeuft' || a.status === 'haelt'));

/** Dauer des Rückwegs: ein Drittel der Auftragsdauer (20–120 s), höchstens so lang wie der bisherige Einsatz. */
export const rueckweg = (z: Zustand, a: Auftrag, wegDauer: number): number =>
  Math.min(120, Math.max(20, wegDauer / 3), Math.max(1, z.zeit - a.start));

/** Rückzugsdruck: Restdruckwarner plus doppelte Luftmenge des Hinwegs, auf 10 bar aufgerundet. */
export const rueckzugsdruck = (wegDauer: number): number =>
  Math.ceil((WARNDRUCK + 2 * (Math.min(120, Math.max(20, wegDauer / 3)) / 60) * 13) / 10) * 10;

/** Luftverbrauch, fällige Druckabfragen, Restdruckwarner und Ende des Rückzugs. */
export function atme(z: Zustand, dt: number, zieheZurueck: (a: Auftrag) => void): void {
  const verbrauche = (m: Mitglied) => {
    if (m.pa) m.pa.druck = Math.max(0, m.pa.druck - (m.pa.verbrauch * dt) / 60);
  };
  // Trupps, die schon auf dem Rückweg sind (vor neuen Rückzügen, sonst zählt der Takt doppelt)
  const zurueck = new Map<string, Mitglied[]>();
  for (const m of z.mannschaft) {
    if (m.aufgabe.art !== 'rueckzug') continue;
    verbrauche(m);
    if (m.aufgabe.bis <= z.zeit) zurueck.set(m.aufgabe.name, [...(zurueck.get(m.aufgabe.name) ?? []), m]);
  }
  for (const [name, ms] of zurueck) {
    for (const m of ms) m.aufgabe = { art: 'frei' };
    protokolliere(z, { art: 'rueckmeldung', text: `${name}: Zurück aus dem Gefahrenbereich, Restdruck ${truppDruck(z, ms.map((m) => m.id))} bar.` });
  }
  for (const a of paAuftraege(z)) {
    const ms = traeger(z, a.einheit);
    ms.forEach(verbrauche);
    if (ms.some((m) => (m.pa?.druck ?? 0) <= WARNDRUCK)) {
      z.atemschutz.warnungen.push({ t: z.zeit, name: a.einheitName });
      protokolliere(z, { art: 'meldung', text: `${a.einheitName}: Restdruckwarner spricht an – wir gehen sofort zurück!` });
      zieheZurueck(a);
    } else if (z.zeit >= a.pa!.naechste) {
      a.pa!.naechste += ABFRAGE_S;
      z.atemschutz.versaeumt.push({ t: z.zeit, name: a.einheitName });
      protokolliere(z, { art: 'meldung', text: `Atemschutzüberwachung: ${a.einheitName} seit ${ABFRAGE_S / 60} min ohne Druckabfrage!` });
    }
  }
}
