import { pruefe, type Lage } from '../modell/bedingungen.ts';
import type { FahrzeugDaten, Marker, Person, PersonStatus, Szenario, Wirkung } from '../modell/typen.ts';

export type Modus = 'A' | 'B';

export type Aufgabe = { art: 'frei' } | { art: 'rueckzug'; name: string; bis: number } | { art: 'betreuung'; personIds: string[] } | { art: 'einsatz'; auftragId: string; /** Zusatzaufgabe, z. B. „Drehleiter bedienen“ */ als?: string };

export interface Mitglied {
  id: string;
  fahrzeug: string;
  rolle: string;
  aufgabe: Aufgabe;
  /** Teil des Sicherheitstrupps (zusätzlich zur Aufgabe) */
  sicherung: boolean;
  /** getragener Pressluftatmer: Druck (bar) und Verbrauch (bar/min) */
  pa?: { druck: number; verbrauch: number };
}

export interface FahrzeugInstanz {
  instanzId: string;
  typ: string;
  eintreffen: number;
  vorOrt: boolean;
  eigenes: boolean;
  /** Löschwasser im Tank (l), gesetzt beim Eintreffen */
  wasser?: number;
  /** Wasserversorgung (z. B. Hydrant) an diesem Fahrzeug angeschlossen */
  versorgt?: boolean;
}

export interface PersonZustand {
  id: string;
  name: string;
  art: 'zeuge' | 'betroffener';
  status: PersonStatus;
  zustand: string;
  betreut: boolean;
  angesprochen: boolean;
  /** gehört zur Lage (siehe `Person.aktiv`) */
  aktiv: boolean;
  gefundenUm: number | null;
  gerettetUm: number | null;
  uebergebenUm: number | null;
  /** Standort nach der Rettung, wenn der Rettungsweg ihn vorgibt */
  markerNachRettung?: Marker;
}

/** Marker einer Person im aktuellen Zustand (nach der Rettung ggf. vom Rettungsweg vorgegeben). */
export function personMarker(st: PersonZustand, p: Person): Marker | undefined {
  return (st.status === 'gerettet' && (st.markerNachRettung ?? p.markerNachRettung)) || p.marker;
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
  /** Vorab-Teilaufgabe: ID des Hauptauftrags; bricht mit ihm ab */
  vorabZu?: string;
  /** Fahrzeug, aus dem der Auftrag Löschwasser bezieht (Modus „Wasser realistisch“) */
  quelle?: string;
  /** Fahrzeug, von dem aus gelöscht bzw. zu dem die Wasserversorgung gelegt wird */
  fahrzeug?: string;
  /** Atemschutzüberwachung: Zeitpunkt, bis zu dem die nächste Druckabfrage fällig ist, und bisherige Abfragen */
  pa?: { naechste: number; abfragen: { t: number; druck: number }[] };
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
  | { art: 'untersuchen'; hinweisId: string }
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
  /** ids der untersuchten Hinweise */
  untersucht: string[];
  /** ids der Hinweise, deren Bedingung mindestens einmal erfüllt war (nur sie können übersehen werden) */
  verfuegbar: string[];
  fahrzeuge: FahrzeugInstanz[];
  mannschaft: Mitglied[];
  mittel: Record<string, { gesamt: number; gebunden: number }>;
  personen: PersonZustand[];
  bereiche: { id: string; name: string; feuer: number; rauch: number; gelueftet: boolean }[];
  auftraege: Auftrag[];
  /** Gestellter Sicherheitstrupp */
  sicherheitstrupp: { ids: string[]; name: string } | null;
  regeln: { id: string; akkumuliert: number; ausgeloest: boolean }[];
  externe: Externer[];
  protokoll: Ereignis[];
  beendet: null | { grund: EndeGrund; um: number };
  zaehler: number;
  /** Würfelergebnis des Szenarios (siehe modell/aufloesen.ts) */
  wurf: Wurf;
  /** Modus „Wasser realistisch“ */
  wasserModus: boolean;
  atemschutz: { versaeumt: { t: number; name: string }[]; warnungen: { t: number; name: string }[] };
  zugfuehrer: { eintreffen: number; vorOrt: boolean } | null;
  /** nachalarmierte Fahrzeugtypen bzw. „RTW“ */
  nachgefordert: string[];
  /** Lagemeldungen und Übergabe mit falschen und fehlenden Aussagen */
  meldungen: { t: number; an: 'leitstelle' | 'zugfuehrer'; falsch: string[]; fehlend: string[] }[];
  /** Fristbeginn und Erledigung je Soll-Maßnahme */
  soll: { id: string; ab: number | null; um: number | null }[];
}

export interface Wurf {
  ergebnis: Record<string, string>;
  /** Beschreibungen der gewürfelten Werte für das Feedback */
  ausgangslage: string[];
}

export interface Wahl {
  /** Eigene Ausrückeordnung in Wahlreihenfolge; das erste ist das Fahrzeug des Spielers. */
  fahrzeuge: string[];
  modus: Modus;
  /** Modus „Wasser realistisch“ (Standard aus) */
  wasser?: boolean;
}

/** Abstand (s), mit dem weitere eigene Fahrzeuge nacheinander eintreffen. */
export const STAFFEL_S = 90;

/** Szenario-Alarmierung ohne die Typen, die selbst mitgebracht werden (je eigenem Fahrzeug ein Vorkommen). */
export function restAlarmierung<T extends { typ: string }>(alarmiert: T[], eigene: string[]): T[] {
  const rest = [...alarmiert];
  for (const typ of eigene) {
    const i = rest.findIndex((a) => a.typ === typ);
    if (i >= 0) rest.splice(i, 1);
  }
  return rest;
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
    sicherheitstrupp: z.sicherheitstrupp !== null,
    lagemeldung: z.meldungen.some((m) => m.an === 'leitstelle'),
    zugfuehrer: z.zugfuehrer?.vorOrt ?? false,
    uebergeben: z.meldungen.some((m) => m.an === 'zugfuehrer'),
    nachgefordert: z.nachgefordert,
    besucht: z.besucht,
    untersucht: z.untersucht,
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
  inst.wasser = typ.wassertank?.liter ?? 0;
  inst.versorgt = false;
  for (const rolle of typ.rollen) z.mannschaft.push({ id: `${inst.instanzId}-${rolle}`, fahrzeug: inst.instanzId, rolle, aufgabe: { art: 'frei' }, sicherung: false });
  for (const m of typ.mittel) {
    const e = (z.mittel[m.id] ??= { gesamt: 0, gebunden: 0 });
    e.gesamt += m.anzahl;
  }
}

export function merkeHinweise(z: Zustand): void {
  const l = lage(z);
  for (const h of z.szenario.hinweise ?? []) {
    if (!z.verfuegbar.includes(h.id) && (!h.sichtbarWenn || pruefe(h.sichtbarWenn, l))) z.verfuegbar.push(h.id);
  }
}

/** Merkt, wann die Frist einer Soll-Maßnahme beginnt und wann sie erledigt ist. */
export function merkeSoll(z: Zustand): void {
  if (!z.szenario.soll) return;
  const l = lage(z);
  for (const e of z.soll) {
    if (e.um !== null) continue;
    const s = z.szenario.soll.find((x) => x.id === e.id)!;
    if (e.ab === null && s.ab && pruefe(s.ab, l)) e.ab = z.zeit;
    if (pruefe(s.erfuellt, l)) e.um = z.zeit;
  }
}

export function starte(szenario: Szenario, fz: FahrzeugDaten, wahl: Wahl, wurf: Wurf = { ergebnis: {}, ausgangslage: [] }): Zustand {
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
    untersucht: [],
    verfuegbar: [],
    fahrzeuge: [],
    mannschaft: [],
    mittel: {},
    personen: szenario.personen.map((p) => ({
      id: p.id, name: p.name, art: p.art, status: p.status, zustand: p.zustand, betreut: false, angesprochen: false, aktiv: p.aktiv ?? true,
      gefundenUm: null, gerettetUm: null, uebergebenUm: null,
    })),
    bereiche: szenario.bereiche.map((b) => ({ ...b })),
    auftraege: [],
    sicherheitstrupp: null,
    regeln: szenario.regeln.map((r) => ({ id: r.id, akkumuliert: 0, ausgeloest: false })),
    externe: szenario.kraefte.rettungsdienst.map((r) => ({ ...r, vorOrt: false, belegt: 0 })),
    protokoll: [],
    beendet: null,
    zaehler: 0,
    wurf: structuredClone(wurf),
    wasserModus: wahl.wasser ?? false,
    atemschutz: { versaeumt: [], warnungen: [] },
    zugfuehrer: szenario.kraefte.zugfuehrer ? { ...szenario.kraefte.zugfuehrer, vorOrt: false } : null,
    nachgefordert: [],
    meldungen: [],
    soll: (szenario.soll ?? []).map((s) => ({ id: s.id, ab: s.ab ? null : 0, um: null })),
  };
  if (!wahl.fahrzeuge.length) throw new Error('Mindestens ein eigenes Fahrzeug wählen');
  for (const typ of wahl.fahrzeuge) fahrzeugTyp(z, typ);
  wahl.fahrzeuge.forEach((typ, i) => z.fahrzeuge.push({ instanzId: `f${i + 1}`, typ, eintreffen: i * STAFFEL_S, vorOrt: false, eigenes: i === 0 }));
  eintreffen(z, z.fahrzeuge[0]);
  protokolliere(z, { art: 'eintreffen', was: `${wahl.fahrzeuge[0]} (eigenes Fahrzeug)` });
  for (const a of restAlarmierung(szenario.kraefte.alarmiert, wahl.fahrzeuge)) {
    z.fahrzeuge.push({ instanzId: `f${z.fahrzeuge.length + 1}`, typ: a.typ, eintreffen: a.eintreffen, vorOrt: false, eigenes: false });
  }
  z.zaehler = z.fahrzeuge.length;
  merkeHinweise(z);
  return z;
}
