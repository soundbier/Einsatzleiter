import { fahrzeugTyp, type Mitglied, type Zustand } from './zustand.ts';

export const istFrei = (m: Mitglied) => m.aufgabe.art === 'frei';

const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Standard-Trupps aller Fahrzeuge vor Ort: Anzeigename und Mitglieder-IDs. */
export function standardTrupps(z: Zustand): { fahrzeug: string; trupp: string; name: string; ids: string[]; frei: boolean }[] {
  const liste = [];
  const typen = z.fahrzeuge.filter((f) => f.vorOrt);
  for (const f of typen) {
    const doppelt = typen.filter((x) => x.typ === f.typ).length > 1;
    for (const [trupp, rollen] of Object.entries(fahrzeugTyp(z, f.typ).trupps)) {
      const ids = rollen.map((r) => `${f.instanzId}-${r}`);
      const zusatz = f.eigenes ? '' : ` ${f.typ}${doppelt ? ` (${f.instanzId})` : ''}`;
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
  return f.eigenes ? m.rolle : `${m.rolle} (${f.typ})`;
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
