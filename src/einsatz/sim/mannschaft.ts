import { fahrzeugTyp, type FahrzeugInstanz, type Mitglied, type Zustand } from './zustand.ts';

/** Frei für jeden Auftrag (nicht im Sicherheitstrupp). */
export const istFrei = (m: Mitglied) => m.aufgabe.art === 'frei' && !m.sicherung;
/** Frei für Aufgaben am Bereitstellungsort (auch Sicherheitstrupp). */
export const istFreiAmEingang = (m: Mitglied) => m.aufgabe.art === 'frei';

/** Max. Zeugen je Betreuer an der Sammelstelle */
export const ZEUGEN_JE_BETREUER = 3;

/** „HLF 20“ bzw. „2. HLF 20“, wenn mehrere Fahrzeuge dieses Typs im Einsatz sind. */
export function fahrzeugName(z: Zustand, f: FahrzeugInstanz): string {
  const gleiche = z.fahrzeuge.filter((x) => x.typ === f.typ);
  return gleiche.length > 1 ? `${gleiche.indexOf(f) + 1}. ${f.typ}` : f.typ;
}

const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Standard-Trupps aller Fahrzeuge vor Ort: Anzeigename und Mitglieder-IDs. */
export function standardTrupps(z: Zustand): { fahrzeug: string; trupp: string; name: string; ids: string[]; frei: boolean }[] {
  const liste = [];
  const typen = z.fahrzeuge.filter((f) => f.vorOrt);
  for (const f of typen) {
    for (const [trupp, rollen] of Object.entries(fahrzeugTyp(z, f.typ).trupps)) {
      const ids = rollen.map((r) => `${f.instanzId}-${r}`);
      const zusatz = f.eigenes ? '' : ` ${fahrzeugName(z, f)}`;
      liste.push({
        fahrzeug: f.instanzId, trupp, name: `${gross(trupp)}${zusatz}`, ids,
        frei: ids.every((id) => z.mannschaft.some((m) => m.id === id && istFrei(m))),
      });
    }
  }
  return liste;
}

export function mitgliedName(z: Zustand, id: string): string {
  const m = z.mannschaft.find((x) => x.id === id);
  if (!m) return id;
  const f = z.fahrzeuge.find((x) => x.instanzId === m.fahrzeug)!;
  return f.eigenes ? m.rolle : `${m.rolle} (${fahrzeugName(z, f)})`;
}

/** Wer `personId` betreuen kann; Reihenfolge = Vorschlag (Sammelstelle mit Platz, Melder, übrige Freie). */
export function betreuerOptionen(z: Zustand, personId: string): { id: string; name: string; belegt: number }[] {
  const zeuge = z.personen.find((p) => p.id === personId)?.art === 'zeuge';
  const istZeuge = (id: string) => z.personen.find((p) => p.id === id)?.art === 'zeuge';
  const sammel = zeuge
    ? z.mannschaft.filter((m) => m.aufgabe.art === 'betreuung' && !m.aufgabe.personIds.includes(personId)
      && m.aufgabe.personIds.length < ZEUGEN_JE_BETREUER && m.aufgabe.personIds.every(istZeuge))
    : [];
  const fr = freie(z);
  return [...sammel, ...fr.filter((m) => m.rolle === 'Me'), ...fr.filter((m) => m.rolle !== 'Me')].map((m) => ({
    id: m.id, name: mitgliedName(z, m.id), belegt: m.aufgabe.art === 'betreuung' ? m.aufgabe.personIds.length : 0,
  }));
}

export function einheitName(z: Zustand, ids: string[]): string {
  const t = standardTrupps(z).find((s) => s.ids.length === ids.length && s.ids.every((i) => ids.includes(i)));
  return t ? t.name : ids.map((i) => mitgliedName(z, i)).join(' + ');
}

/** Freie Mitglieder; der Maschinist zuletzt (er bleibt bevorzugt an der Pumpe). */
export function freie(z: Zustand): Mitglied[] {
  const f = z.mannschaft.filter(istFrei);
  return [...f.filter((m) => m.rolle !== 'Ma'), ...f.filter((m) => m.rolle === 'Ma')];
}

/** Bedarf je Mittel: „je Person“-Mittel (z. B. PA) einmal pro Einheitsmitglied, sonst 1. */
export function mittelBedarf(z: Zustand, mittel: string[], personen: number): Record<string, number> {
  const bedarf: Record<string, number> = {};
  for (const m of new Set(mittel)) bedarf[m] = z.fz.mittelJePerson.includes(m) ? personen : 1;
  return bedarf;
}

export function fehlendeMittel(z: Zustand, bedarf: Record<string, number>): string[] {
  return Object.entries(bedarf)
    .filter(([id, n]) => (z.mittel[id]?.gesamt ?? 0) - (z.mittel[id]?.gebunden ?? 0) < n)
    .map(([id]) => z.fz.mittel[id] ?? id);
}

export function binde(z: Zustand, bedarf: Record<string, number>, vorzeichen: 1 | -1): void {
  for (const [id, n] of Object.entries(bedarf)) z.mittel[id].gebunden += vorzeichen * n;
}
