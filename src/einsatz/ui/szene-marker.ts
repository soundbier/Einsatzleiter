// Welche Marker das Panorama am aktuellen Standort zeigt – reine Funktion ohne DOM, damit testbar.
import { pruefe } from '../modell/bedingungen.ts';
import { hinweiseAmStandort, personenAmStandort, type Zustand } from '../sim/index.ts';
import { lage, personMarker } from '../sim/zustand.ts';

export type SzeneMarker =
  | { art: 'weg'; id: string; ziel: string; label: string; yaw: number; pitch: number }
  | { art: 'person'; id: string; personId: string; name: string; yaw: number; pitch: number; angesprochen: boolean; betreut: boolean; gerettet: boolean }
  | { art: 'hinweis'; id: string; hinweisId: string; name: string; yaw: number; pitch: number; untersucht: boolean }
  | { art: 'overlay'; id: string; overlayArt: 'rauch' | 'feuer' | 'gefahr'; text: string; bild: string; breite: number; hoehe: number; yaw: number; pitch: number };

/** Bild und Beschreibung des aktuellen Standorts, je nach Lage (`punkte[].varianten`). */
export function szenenBild(z: Zustand): { bild: string; beschreibung: string } {
  const punkt = z.szenario.punkte.find((p) => p.id === z.standort)!;
  const v = punkt.varianten?.find((x) => pruefe(x.wenn, lage(z)));
  return { bild: v?.bild ?? punkt.bild, beschreibung: v?.beschreibung ?? punkt.beschreibung };
}

export function szeneMarker(z: Zustand): SzeneMarker[] {
  const s = z.szenario;
  const punkt = s.punkte.find((p) => p.id === z.standort)!;
  const l = lage(z);
  const wege: SzeneMarker[] = punkt.verbindungen.map((v) => ({ art: 'weg', id: `weg:${v.ziel}`, ziel: v.ziel, label: v.label, yaw: v.yaw, pitch: v.pitch }));
  const personen: SzeneMarker[] = personenAmStandort(z).map((p) => {
    const st = z.personen.find((x) => x.id === p.id)!;
    const gerettet = st.status === 'gerettet';
    const m = personMarker(st, p)!;
    return { art: 'person', id: `person:${p.id}`, personId: p.id, name: p.name, yaw: m.yaw, pitch: m.pitch, angesprochen: st.angesprochen, betreut: st.betreut, gerettet };
  });
  const hinweise: SzeneMarker[] = hinweiseAmStandort(z).map((h) => ({ art: 'hinweis', id: `hinweis:${h.id}`, hinweisId: h.id, name: h.name, yaw: h.yaw, pitch: h.pitch, untersucht: z.untersucht.includes(h.id) }));
  const overlays: SzeneMarker[] = s.overlays.flatMap((o, i) =>
    o.punkt === punkt.id && (!o.sichtbarWenn || pruefe(o.sichtbarWenn, l))
      ? [{ art: 'overlay' as const, id: `overlay:${i}`, overlayArt: o.art, text: o.text, bild: o.bild, breite: o.breite, hoehe: o.hoehe, yaw: o.yaw, pitch: o.pitch }]
      : [],
  );
  return [...wege, ...personen, ...hinweise, ...overlays];
}
