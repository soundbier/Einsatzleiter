export const SCHLUESSEL = 'elt.lernstand.v1';

export interface Eintrag {
  fach: number;
  richtig: number;
  falsch: number;
  zuletzt: string;
}
export type Lernstand = Record<string, Eintrag>;

/** Minimale Speicher-Schnittstelle (localStorage oder Test-Ersatz). */
export interface Speicher {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
}

export function ladeLernstand(s: Speicher): Lernstand {
  try {
    const roh = JSON.parse(s.getItem(SCHLUESSEL) ?? '{}');
    return roh && typeof roh === 'object' && !Array.isArray(roh) ? (roh as Lernstand) : {};
  } catch {
    return {};
  }
}

export function speichereLernstand(s: Speicher, l: Lernstand): void {
  s.setItem(SCHLUESSEL, JSON.stringify(l));
}

export function fachVon(l: Lernstand, id: string): number {
  return l[id]?.fach ?? 1;
}

/** Leitner: richtig → Fach + 1 (max. 5), falsch → Fach 1. Gibt einen neuen Lernstand zurück. */
export function bewerte(l: Lernstand, id: string, gewusst: boolean, jetzt = new Date()): Lernstand {
  const alt = l[id] ?? { fach: 1, richtig: 0, falsch: 0, zuletzt: '' };
  return {
    ...l,
    [id]: {
      fach: gewusst ? Math.min(5, alt.fach + 1) : 1,
      richtig: alt.richtig + (gewusst ? 1 : 0),
      falsch: alt.falsch + (gewusst ? 0 : 1),
      zuletzt: jetzt.toISOString(),
    },
  };
}
