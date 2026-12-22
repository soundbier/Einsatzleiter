import { PERSON_STATUS, type Bedingung, type PersonStatus } from './typen.ts';

/** Was eine Bedingung über den laufenden Einsatz wissen muss (vom Sim-Zustand bereitgestellt). */
export interface Lage {
  zustaende: string[];
  personen: { id: string; art: string; aktiv: boolean; status: PersonStatus; zustand: string; betreut: boolean }[];
  bereiche: { id: string; feuer: number; rauch: number; gelueftet: boolean }[];
  auftraege: { aktionId: string | null; weg?: string; status: 'laeuft' | 'haelt' | 'erledigt' | 'abgebrochen' }[];
  fahrzeuge: { typ: string; vorOrt: boolean }[];
  externe: { vorOrt: boolean }[];
  sicherheitstrupp?: boolean;
  lagemeldung?: boolean;
  zugfuehrer?: boolean;
  uebergeben?: boolean;
  nachgefordert?: string[];
  besucht?: string[];
  untersucht?: string[];
}

export const statusRang = (s: PersonStatus): number => PERSON_STATUS.indexOf(s);

export function pruefe(b: Bedingung, l: Lage): boolean {
  if ('alle' in b) return b.alle.every((x) => pruefe(x, l));
  if ('eine' in b) return b.eine.some((x) => pruefe(x, l));
  if ('nicht' in b) return !pruefe(b.nicht, l);
  if ('person' in b) {
    const p = l.personen.find((x) => x.id === b.person);
    if (!p) return false;
    if ('status' in b) return statusRang(p.status) >= statusRang(b.status);
    if ('betreut' in b) return p.betreut === b.betreut;
    if ('aktiv' in b) return p.aktiv === b.aktiv;
    return l.zustaende.indexOf(p.zustand) >= l.zustaende.indexOf(b.zustandMindestens);
  }
  if ('bereich' in b) {
    const r = l.bereiche.find((x) => x.id === b.bereich);
    if (!r) return false;
    if ('feuerHoechstens' in b) return r.feuer <= b.feuerHoechstens;
    if ('feuerMindestens' in b) return r.feuer >= b.feuerMindestens;
    if ('rauchHoechstens' in b) return r.rauch <= b.rauchHoechstens;
    if ('rauchMindestens' in b) return r.rauch >= b.rauchMindestens;
    return r.gelueftet === b.gelueftet;
  }
  if ('aktionLaeuft' in b) return l.auftraege.some((a) => a.aktionId === b.aktionLaeuft && (!b.ueber || a.weg === b.ueber) && (a.status === 'laeuft' || a.status === 'haelt'));
  if ('aktionErledigt' in b) return l.auftraege.some((a) => a.aktionId === b.aktionErledigt && (a.status === 'haelt' || a.status === 'erledigt'));
  if ('fahrzeugVorOrt' in b) return l.fahrzeuge.some((f) => f.typ === b.fahrzeugVorOrt && f.vorOrt);
  if ('rettungsdienstVorOrt' in b) return l.externe.some((e) => e.vorOrt) === b.rettungsdienstVorOrt;
  if ('sicherheitstruppSteht' in b) return (l.sicherheitstrupp ?? false) === b.sicherheitstruppSteht;
  if ('lagemeldung' in b) return (l.lagemeldung ?? false) === b.lagemeldung;
  if ('zugfuehrerVorOrt' in b) return (l.zugfuehrer ?? false) === b.zugfuehrerVorOrt;
  if ('uebergeben' in b) return (l.uebergeben ?? false) === b.uebergeben;
  if ('nachgefordert' in b) return l.nachgefordert?.includes(b.nachgefordert) ?? false;
  if ('besucht' in b) return l.besucht?.includes(b.besucht) ?? false;
  if ('untersucht' in b) return l.untersucht?.includes(b.untersucht) ?? false;
  return l.personen.filter((p) => p.art === 'betroffener' && p.aktiv).every((p) => statusRang(p.status) >= statusRang(b.alleBetroffenen));
}
