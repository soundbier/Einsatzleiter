// Einsatzvorbereitung ohne DOM: gespeicherte Einstellungen, letzte Einsätze, Szenario-Ziehung.
import type { Speicher } from '../fragen/lernstand.ts';
import type { EndeGrund, Modus } from './sim/zustand.ts';

export const EINSTELLUNGEN_SCHLUESSEL = 'elt.einstellungen.v1';
export const VERLAUF_SCHLUESSEL = 'elt.einsaetze.v1';
export const VERLAUF_MAX = 20;

export type Einsatzart = 'alle' | 'brand' | 'hilfe';
export interface Einstellungen {
  /** Reihenfolge = Ausrückefolge, das erste ist das eigene Fahrzeug */
  fahrzeuge: string[];
  modus: Modus;
  wasser: boolean;
  art: Einsatzart;
}
export interface VerlaufEintrag {
  szenarioId: string;
  titel: string;
  /** ISO-Zeit des Einsatzendes */
  am: string;
  grund: EndeGrund;
  dauer: number;
  gerettet: number;
  betroffene: number;
  /** Soll-Maßnahmen im Zeitziel */
  soll?: { erreicht: number; gesamt: number };
}

export const standardEinstellungen = (): Einstellungen => ({ fahrzeuge: ['LF 20'], modus: 'A', wasser: true, art: 'alle' });

const istObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

function lies(s: Speicher, schluessel: string): unknown {
  try {
    return JSON.parse(s.getItem(schluessel) ?? 'null');
  } catch {
    return null;
  }
}

/** Voller oder gesperrter Speicher darf den Einsatz nicht verhindern. */
function schreibe(s: Speicher, schluessel: string, wert: unknown): void {
  try {
    s.setItem(schluessel, JSON.stringify(wert));
  } catch (e) {
    console.warn(`${schluessel} nicht gespeichert:`, e);
  }
}

/** Lädt die Einstellungen; Ungültiges und nicht mehr vorhandene Fahrzeugtypen fallen auf den Standard zurück. */
export function ladeEinstellungen(s: Speicher, typen: string[]): Einstellungen {
  const std = standardEinstellungen();
  const roh = lies(s, EINSTELLUNGEN_SCHLUESSEL);
  if (!istObj(roh)) return std;
  const fahrzeuge = Array.isArray(roh.fahrzeuge) ? roh.fahrzeuge.filter((t): t is string => typen.includes(t as string)) : [];
  return {
    fahrzeuge: fahrzeuge.length ? fahrzeuge : std.fahrzeuge,
    modus: roh.modus === 'B' ? 'B' : 'A',
    wasser: typeof roh.wasser === 'boolean' ? roh.wasser : std.wasser,
    art: roh.art === 'brand' || roh.art === 'hilfe' ? roh.art : 'alle',
  };
}

export const speichereEinstellungen = (s: Speicher, e: Einstellungen): void => schreibe(s, EINSTELLUNGEN_SCHLUESSEL, e);

/** Letzte Einsätze, neuester zuerst. */
export function ladeVerlauf(s: Speicher): VerlaufEintrag[] {
  const roh = lies(s, VERLAUF_SCHLUESSEL);
  if (!Array.isArray(roh)) return [];
  return roh.filter((e): e is VerlaufEintrag =>
    istObj(e) && ['szenarioId', 'titel', 'am'].every((k) => typeof e[k] === 'string')
    && ['endbedingung', 'zeit', 'abbruch'].includes(e.grund as string)
    && ['dauer', 'gerettet', 'betroffene'].every((k) => typeof e[k] === 'number')
    && (e.soll === undefined || (istObj(e.soll) && typeof e.soll.erreicht === 'number' && typeof e.soll.gesamt === 'number')));
}

export const merkeEinsatz = (s: Speicher, e: VerlaufEintrag): void =>
  schreibe(s, VERLAUF_SCHLUESSEL, [e, ...ladeVerlauf(s)].slice(0, VERLAUF_MAX));

interface SzenarioKopf {
  id: string;
  alarm: { stichwort: string };
}
/** Einsatzart nach Alarmstichwort: „TH …“ und „ABC …“ = Hilfeleistung, sonst Brand. */
export const artVon = (szenario: unknown): Exclude<Einsatzart, 'alle'> =>
  /^(TH|ABC)\b/.test((szenario as SzenarioKopf).alarm.stichwort) ? 'hilfe' : 'brand';

/** Zieht zufällig ein Szenario der Einsatzart; das zuletzt gespielte nur, wenn es kein anderes gibt. */
export function zieheSzenario(szenarien: unknown[], art: Einsatzart, letzteId?: string, zufall = Math.random): unknown {
  const passend = szenarien.filter((x) => art === 'alle' || artVon(x) === art);
  const pool = passend.length ? passend : szenarien;
  const andere = pool.filter((x) => (x as SzenarioKopf).id !== letzteId);
  const wahl = andere.length ? andere : pool;
  return wahl[Math.floor(zufall() * wahl.length)];
}
