import type { Lage } from '../modell/bedingungen.ts';
import type { FahrzeugDaten, PersonStatus, Szenario, Wirkung } from '../modell/typen.ts';

export type Modus = 'A' | 'B';

export type Aufgabe = { art: 'frei' } | { art: 'betreuung'; personId: string } | { art: 'einsatz'; auftragId: string };

export interface Mitglied {
  id: string;
  fahrzeug: string;
  rolle: string;
  aufgabe: Aufgabe;
}

export interface FahrzeugInstanz {
  instanzId: string;
  typ: string;
  eintreffen: number;
  vorOrt: boolean;
  eigenes: boolean;
}

export interface PersonZustand {
  id: string;
  name: string;
  art: 'zeuge' | 'betroffener';
  status: PersonStatus;
  zustand: string;
  betreut: boolean;
  angesprochen: boolean;
  gefundenUm: number | null;
  gerettetUm: number | null;
  uebergebenUm: number | null;
}

export type AuftragStatus = 'laeuft' | 'haelt' | 'erledigt' | 'abgebrochen';

export interface Auftrag {
  id: string;
  aktionId: string;
  einheitName: string;
  einheit: string[];
  /** gebundene Mittel je ID */
  mittel: Record<string, number>;
  weg: string;
  start: number;
  ende: number;
  status: AuftragStatus;
}

export interface Externer {
  id: string;
  typ: string;
  eintreffen: number;
  vorOrt: boolean;
  kapazitaet: number;
  belegt: number;
}

export type Ereignis = { t: number } & (
  | {
      art: 'befehl';
      modus: Modus | '-';
      text: string;
      einheit: string;
      auftrag: string;
      mittel: string[];
      ziel?: string;
      weg?: string;
      fehlend: string[];
      ausgefuehrt: boolean;
    }
  | { art: 'rueckmeldung'; text: string }
  | { art: 'meldung'; text: string }
  | { art: 'verschlechterung'; regelId: string; grund: string; wirkungen: Wirkung[] }
  | { art: 'eintreffen'; was: string }
  | { art: 'personStatus'; personId: string; status: PersonStatus }
  | { art: 'denkpause'; an: boolean }
  | { art: 'erkundung'; punktId: string }
  | { art: 'ansprechen'; personId: string }
  | { art: 'ende'; grund: EndeGrund }
);

export type EndeGrund = 'endbedingung' | 'zeit' | 'abbruch';

export interface Zustand {
  szenario: Szenario;
  fz: FahrzeugDaten;
  modus: Modus;
  zeit: number;
  verschlechterungszeit: number;
  denkpause: { aktiv: boolean; seit: number };
  denkpausen: { von: number; bis: number }[];
  standort: string;
  besucht: string[];
  fahrzeuge: FahrzeugInstanz[];
  mannschaft: Mitglied[];
  mittel: Record<string, { gesamt: number; gebunden: number }>;
  personen: PersonZustand[];
  bereiche: { id: string; name: string; feuer: number; rauch: number; gelueftet: boolean }[];
  auftraege: Auftrag[];
  regeln: { id: string; akkumuliert: number; ausgeloest: boolean }[];
  externe: Externer[];
  protokoll: Ereignis[];
  beendet: null | { grund: EndeGrund; um: number };
  zaehler: number;
}

export interface Wahl {
  fahrzeug: string;
  modus: Modus;
}

/** Tiefe Kopie ohne die unveränderlichen Stammdaten. */
export function kopie(z: Zustand): Zustand {
  const { szenario, fz, ...rest } = z;
  return { ...structuredClone(rest), szenario, fz };
}

export function lage(z: Zustand): Lage {
  return {
    zustaende: z.szenario.zustaende,
    personen: z.personen,
    bereiche: z.bereiche,
    auftraege: z.auftraege,
    fahrzeuge: z.fahrzeuge,
    externe: z.externe,
  };
}

export function fahrzeugTyp(z: Zustand, typ: string) {
  const f = z.fz.fahrzeuge.find((x) => x.typ === typ);
  if (!f) throw new Error(`Fahrzeugtyp „${typ}“ unbekannt`);
  return f;
}

export function neueId(z: Zustand, praefix: string): string {
  z.zaehler++;
  return `${praefix}${z.zaehler}`;
}

export function protokolliere(z: Zustand, e: Ereignis extends infer E ? (E extends Ereignis ? Omit<E, 't'> : never) : never): void {
  z.protokoll.push({ t: z.zeit, ...e } as Ereignis);
}

/** Fahrzeug trifft ein: Mannschaft (ohne Führer) und Mittel kommen in den Pool. */
export function eintreffen(z: Zustand, inst: FahrzeugInstanz): void {
  const typ = fahrzeugTyp(z, inst.typ);
  inst.vorOrt = true;
  for (const rolle of typ.rollen) z.mannschaft.push({ id: `${inst.instanzId}-${rolle}`, fahrzeug: inst.instanzId, rolle, aufgabe: { art: 'frei' } });
  for (const m of typ.mittel) {
    const e = (z.mittel[m.id] ??= { gesamt: 0, gebunden: 0 });
    e.gesamt += m.anzahl;
  }
}

export function starte(szenario: Szenario, fz: FahrzeugDaten, wahl: Wahl): Zustand {
  const start = szenario.punkte.find((p) => p.start)!;
  const z: Zustand = {
    szenario,
    fz,
    modus: wahl.modus,
    zeit: 0,
    verschlechterungszeit: 0,
    denkpause: { aktiv: false, seit: 0 },
    denkpausen: [],
    standort: start.id,
    besucht: [start.id],
    fahrzeuge: [],
    mannschaft: [],
    mittel: {},
    personen: szenario.personen.map((p) => ({
      id: p.id, name: p.name, art: p.art, status: p.status, zustand: p.zustand, betreut: false, angesprochen: false,
      gefundenUm: null, gerettetUm: null, uebergebenUm: null,
    })),
    bereiche: szenario.bereiche.map((b) => ({ ...b })),
    auftraege: [],
    regeln: szenario.regeln.map((r) => ({ id: r.id, akkumuliert: 0, ausgeloest: false })),
    externe: szenario.kraefte.rettungsdienst.map((r) => ({ ...r, vorOrt: false, belegt: 0 })),
    protokoll: [],
    beendet: null,
    zaehler: 0,
  };
  fahrzeugTyp(z, wahl.fahrzeug);
  const eigenes: FahrzeugInstanz = { instanzId: 'f1', typ: wahl.fahrzeug, eintreffen: 0, vorOrt: false, eigenes: true };
  z.fahrzeuge.push(eigenes);
  eintreffen(z, eigenes);
  protokolliere(z, { art: 'eintreffen', was: `${wahl.fahrzeug} (eigenes Fahrzeug)` });
  szenario.kraefte.alarmiert.forEach((a, i) => {
    z.fahrzeuge.push({ instanzId: `f${i + 2}`, typ: a.typ, eintreffen: a.eintreffen, vorOrt: false, eigenes: false });
  });
  return z;
}
