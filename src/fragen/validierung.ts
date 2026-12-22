import { parseCsv } from '../shared/csv.ts';

export const SPALTEN = [
  'id', 'lehrgang', 'kategorie', 'typ', 'frage',
  'antwort_a', 'antwort_b', 'antwort_c', 'antwort_d',
  'richtig', 'musterloesung', 'erklaerung', 'quelle', 'stand',
] as const;

export type Buchstabe = 'a' | 'b' | 'c' | 'd';
const BUCHSTABEN: readonly Buchstabe[] = ['a', 'b', 'c', 'd'];

export interface Frage {
  id: string;
  lehrgang: string;
  kategorie: string;
  typ: 'sc' | 'mc' | 'frei';
  frage: string;
  /** nur nicht-leere Antworten, in Reihenfolge a–d */
  antworten: { buchstabe: Buchstabe; text: string }[];
  richtig: Buchstabe[];
  musterloesung: string;
  /** eigene Ergänzung (Warum, typischer Irrtum, Einsatzbezug), nicht aus der Lernunterlage */
  erklaerung: string;
  quelle: string;
  stand: string;
}

export interface Fehler {
  zeile: number;
  meldung: string;
}

export interface Ergebnis {
  fragen: Frage[];
  fehler: Fehler[];
}

const PFLICHT = ['id', 'lehrgang', 'kategorie', 'typ', 'frage', 'quelle', 'stand'] as const;

/** Liest und prüft den Fragenkatalog. Ungültige Zeilen landen nur in `fehler`. */
export function pruefeFragen(text: string): Ergebnis {
  let zeilen;
  try {
    zeilen = parseCsv(text);
  } catch (e) {
    return { fragen: [], fehler: [{ zeile: 0, meldung: (e as Error).message }] };
  }
  const fehler: Fehler[] = [];
  const fragen: Frage[] = [];
  const [kopf, ...daten] = zeilen;
  if (!kopf || kopf.felder.join(';') !== SPALTEN.join(';')) {
    return { fragen, fehler: [{ zeile: kopf?.zeile ?? 1, meldung: `Kopfzeile muss lauten: ${SPALTEN.join(';')}` }] };
  }

  const ids = new Map<string, number>();
  for (const { zeile, felder } of daten) {
    const melde = (meldung: string) => fehler.push({ zeile, meldung });
    if (felder.length !== SPALTEN.length) {
      melde(`${felder.length} Spalten statt ${SPALTEN.length}`);
      continue;
    }
    const f = Object.fromEntries(SPALTEN.map((s, i) => [s, felder[i].trim()])) as Record<(typeof SPALTEN)[number], string>;
    const vorher = fehler.length;

    for (const p of PFLICHT) if (!f[p]) melde(`Pflichtfeld „${p}“ ist leer`);
    if (f.id) {
      const erste = ids.get(f.id);
      if (erste !== undefined) melde(`ID „${f.id}“ doppelt (zuerst in Zeile ${erste})`);
      else ids.set(f.id, zeile);
    }

    const antworten = BUCHSTABEN.map((b) => ({ buchstabe: b, text: f[`antwort_${b}`] })).filter((a) => a.text);
    const richtigRoh = f.richtig ? f.richtig.split(',').map((s) => s.trim().toLowerCase()) : [];

    if (f.typ === 'mc' || f.typ === 'sc') {
      const t = f.typ;
      if (!f.antwort_a || !f.antwort_b) melde(`${t}: antwort_a und antwort_b sind Pflicht`);
      if (richtigRoh.length === 0) melde(`${t}: „richtig“ ist leer`);
      for (const r of richtigRoh) {
        if (!BUCHSTABEN.includes(r as Buchstabe)) melde(`${t}: „${r}“ in „richtig“ ist kein Buchstabe a–d`);
        else if (!f[`antwort_${r as Buchstabe}`]) melde(`${t}: „richtig“ zeigt auf leere antwort_${r}`);
      }
      if (new Set(richtigRoh).size !== richtigRoh.length) melde(`${t}: Buchstabe in „richtig“ doppelt`);
      if (t === 'sc' && richtigRoh.length > 1) melde('sc: genau ein Buchstabe in „richtig“ erlaubt');
    } else if (f.typ === 'frei') {
      if (antworten.length > 0) melde('frei: antwort_a … antwort_d müssen leer sein');
      if (f.richtig) melde('frei: „richtig“ muss leer sein');
      if (!f.musterloesung) melde('frei: „musterloesung“ ist Pflicht');
    } else if (f.typ) {
      melde(`typ „${f.typ}“ ungültig (erlaubt: sc, mc, frei)`);
    }

    if (fehler.length === vorher) {
      fragen.push({
        id: f.id, lehrgang: f.lehrgang, kategorie: f.kategorie, typ: f.typ as Frage['typ'], frage: f.frage,
        antworten, richtig: richtigRoh as Buchstabe[], musterloesung: f.musterloesung, erklaerung: f.erklaerung, quelle: f.quelle, stand: f.stand,
      });
    }
  }
  return { fragen, fehler };
}
