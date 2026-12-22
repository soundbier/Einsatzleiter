// Sicherungsdatei: Lernstand, letzte Einsätze und Einstellungen als JSON sichern und wieder einlesen.
import { EINSTELLUNGEN_SCHLUESSEL, ladeVerlauf, VERLAUF_MAX, VERLAUF_SCHLUESSEL, type VerlaufEintrag } from '../einsatz/vorbereitung.ts';
import { ladeLernstand, speichereLernstand, type Eintrag, type Lernstand, type Speicher } from '../fragen/lernstand.ts';

const KENNUNG = 'einsatzleiter-trainer';

const istObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const istZahl = (x: unknown, min: number, max = Infinity): x is number => Number.isInteger(x) && (x as number) >= min && (x as number) <= max;

export function exportiere(s: Speicher, jetzt = new Date()): string {
  const roh = s.getItem(EINSTELLUNGEN_SCHLUESSEL);
  let einstellungen: unknown = null;
  try {
    einstellungen = roh ? JSON.parse(roh) : null;
  } catch { /* unlesbare Einstellungen weglassen */ }
  return JSON.stringify({ app: KENNUNG, version: 1, erstellt: jetzt.toISOString(), lernstand: ladeLernstand(s), einsaetze: ladeVerlauf(s), einstellungen }, null, 2);
}

/**
 * Liest eine Sicherung ein und führt sie mit dem vorhandenen Stand zusammen: je Frage gilt der neuere Eintrag,
 * Einsätze werden ergänzt, Einstellungen nur übernommen, wenn es noch keine gibt. Wirft bei fremden Dateien.
 */
export function importiere(s: Speicher, text: string): { fragen: number; einsaetze: number } {
  let d: unknown;
  try {
    d = JSON.parse(text);
  } catch {
    throw new Error('Die Datei ist keine gültige Sicherung.');
  }
  if (!istObj(d) || d.app !== KENNUNG || d.version !== 1 || !istObj(d.lernstand)) throw new Error('Die Datei ist keine Sicherung des Einsatzleiter-Trainers.');

  const stand: Lernstand = { ...ladeLernstand(s) };
  let fragen = 0;
  for (const [id, e] of Object.entries(d.lernstand)) {
    if (!istObj(e) || !istZahl(e.fach, 1, 5) || !istZahl(e.richtig, 0) || !istZahl(e.falsch, 0) || typeof e.zuletzt !== 'string' || Number.isNaN(Date.parse(e.zuletzt))) continue;
    if (Object.hasOwn(stand, id) && stand[id].zuletzt >= e.zuletzt) continue;
    stand[id] = { fach: e.fach, richtig: e.richtig, falsch: e.falsch, zuletzt: e.zuletzt } satisfies Eintrag;
    fragen++;
  }
  speichereLernstand(s, stand);

  const vorher = ladeVerlauf(s);
  // über ladeVerlauf prüfen lassen, damit für Dateien dieselben Regeln gelten wie für den Speicher
  const ausDatei: VerlaufEintrag[] = ladeVerlauf({ getItem: () => JSON.stringify(d.einsaetze ?? []), setItem: () => {} });
  const neue = ausDatei.filter((e) => !Number.isNaN(Date.parse(e.am)) && !vorher.some((v) => v.am === e.am && v.szenarioId === e.szenarioId));
  if (neue.length) s.setItem(VERLAUF_SCHLUESSEL, JSON.stringify([...vorher, ...neue].sort((a, b) => b.am.localeCompare(a.am)).slice(0, VERLAUF_MAX)));
  if (istObj(d.einstellungen) && s.getItem(EINSTELLUNGEN_SCHLUESSEL) === null) s.setItem(EINSTELLUNGEN_SCHLUESSEL, JSON.stringify(d.einstellungen));
  return { fragen, einsaetze: neue.length };
}
