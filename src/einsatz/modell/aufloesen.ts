// Löst die Würfel eines Szenarios auf (siehe docs/design.md, Abschnitt 12):
// `$je` ersetzen → Listenelemente nach `nurWenn` filtern → `{PLATZHALTER}` in Texten ersetzen.
import type { Szenario } from './typen.ts';

export interface WuerfelWert {
  id: string;
  gewicht?: number;
  beschreibung?: string;
  texte?: Record<string, string>;
}
export interface Wuerfel {
  id: string;
  werte: WuerfelWert[];
}
export type WuerfelErgebnis = Record<string, string>;
export interface Aufgeloest {
  szenario: Szenario;
  ergebnis: WuerfelErgebnis;
  ausgangslage: string[];
}

type O = Record<string, unknown>;
const istObj = (x: unknown): x is O => !!x && typeof x === 'object' && !Array.isArray(x);

export function wuerfelVon(roh: unknown): Wuerfel[] {
  return istObj(roh) && Array.isArray(roh.wuerfel) ? (roh.wuerfel as Wuerfel[]) : [];
}

export const grundlage = (wuerfel: Wuerfel[]): WuerfelErgebnis => Object.fromEntries(wuerfel.map((w) => [w.id, w.werte[0].id]));

export function kombinationen(wuerfel: Wuerfel[]): WuerfelErgebnis[] {
  return wuerfel.reduce<WuerfelErgebnis[]>((acc, w) => acc.flatMap((k) => w.werte.map((v) => ({ ...k, [w.id]: v.id }))), [{}]);
}

function wuerfle(w: Wuerfel, zufall: () => number): string {
  const summe = w.werte.reduce((n, v) => n + (v.gewicht ?? 1), 0);
  const r = zufall() * summe;
  let kum = 0;
  for (const v of w.werte) if (r < (kum += v.gewicht ?? 1)) return v.id;
  return w.werte[w.werte.length - 1].id;
}

/** Passt `nurWenn` zum Ergebnis? Alle Würfel müssen passen (UND), ein Array nennt erlaubte Werte (ODER). */
export function passt(nurWenn: O, ergebnis: WuerfelErgebnis): boolean {
  return Object.entries(nurWenn).every(([w, v]) => (Array.isArray(v) ? v.includes(ergebnis[w]) : v === ergebnis[w]));
}

const PLATZHALTER = /\{\{|\}\}|\{([A-Z0-9_]+)\}/g;

function loese(x: unknown, e: WuerfelErgebnis, texte: Record<string, string>): unknown {
  if (typeof x === 'string') return x.replace(PLATZHALTER, (m, name?: string) => (m === '{{' ? '{' : m === '}}' ? '}' : (texte[name!] ?? m)));
  if (Array.isArray(x)) {
    return x
      .map((el) => (istObj(el) && '$je' in el ? je(el, e) : el))
      .filter((el) => !(istObj(el) && istObj(el.nurWenn) && !passt(el.nurWenn, e)))
      .map((el) => loese(el, e, texte));
  }
  if (istObj(x)) {
    if ('$je' in x) return loese(je(x, e), e, texte);
    const aus: O = {};
    for (const [k, v] of Object.entries(x)) if (k !== 'nurWenn') aus[k] = loese(v, e, texte);
    return aus;
  }
  return x;
}

const je = (x: O, e: WuerfelErgebnis): unknown => x[e[x.$je as string]];

export function aufloesen(roh: unknown, opt: { zufall?: () => number; fest?: Partial<WuerfelErgebnis> } = {}): Aufgeloest {
  const wuerfel = wuerfelVon(roh);
  const fest = opt.fest ?? {};
  for (const [w, v] of Object.entries(fest)) {
    const def = wuerfel.find((x) => x.id === w);
    if (!def) throw new Error(`Unbekannter Würfel „${w}“`);
    if (!def.werte.some((x) => x.id === v)) throw new Error(`Würfel „${w}“ hat keinen Wert „${v}“`);
  }
  const zufall = opt.zufall ?? Math.random;
  const ergebnis: WuerfelErgebnis = {};
  const texte: Record<string, string> = {};
  const ausgangslage: string[] = [];
  for (const w of wuerfel) {
    const id = fest[w.id] ?? wuerfle(w, zufall);
    ergebnis[w.id] = id;
    const wert = w.werte.find((v) => v.id === id)!;
    Object.assign(texte, wert.texte);
    if (wert.beschreibung) ausgangslage.push(wert.beschreibung);
  }
  if (!wuerfel.length) return { szenario: roh as Szenario, ergebnis, ausgangslage };
  const { wuerfel: _, ...rest } = roh as O;
  return { szenario: loese(rest, ergebnis, texte) as Szenario, ergebnis, ausgangslage: loese(ausgangslage, ergebnis, texte) as string[] };
}
