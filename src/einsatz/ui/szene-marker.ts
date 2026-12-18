// Welche Marker das Panorama am aktuellen Standort zeigt – reine Funktion ohne DOM, damit testbar.
import { pruefe } from '../modell/bedingungen.ts';
import { personenAmStandort, type Zustand } from '../sim/index.ts';
import { lage } from '../sim/zustand.ts';

export type SzeneMarker =
  | { art: 'weg'; id: string; ziel: string; label: string; yaw: number; pitch: number }
  | { art: 'person'; id: string; personId: string; name: string; yaw: number; pitch: number; angesprochen: boolean; betreut: boolean; gerettet: boolean }
  | { art: 'overlay'; id: string; overlayArt: 'rauch' | 'feuer' | 'gefahr'; text: string; bild: string; breite: number; hoehe: number; yaw: number; pitch: number };

export function szeneMarker(z: Zustand): SzeneMarker[] {
  const s = z.szenario;
  const punkt = s.punkte.find((p) => p.id === z.standort)!;
  const l = lage(z);
  const wege: SzeneMarker[] = punkt.verbindungen.map((v) => ({ art: 'weg', id: `weg:${v.ziel}`, ziel: v.ziel, label: v.label, yaw: v.yaw, pitch: v.pitch }));
  const personen: SzeneMarker[] = personenAmStandort(z).map((p) => {
    const st = z.personen.find((x) => x.id === p.id)!;
    const gerettet = st.status === 'gerettet';
    const m = (gerettet && p.markerNachRettung) || p.marker!;
    return { art: 'person', id: `person:${p.id}`, personId: p.id, name: p.name, yaw: m.yaw, pitch: m.pitch, angesprochen: st.angesprochen, betreut: st.betreut, gerettet };
  });
  const overlays: SzeneMarker[] = s.overlays.flatMap((o, i) =>
    o.punkt === punkt.id && (!o.sichtbarWenn || pruefe(o.sichtbarWenn, l))
      ? [{ art: 'overlay' as const, id: `overlay:${i}`, overlayArt: o.art, text: o.text, bild: o.bild, breite: o.breite, hoehe: o.hoehe, yaw: o.yaw, pitch: o.pitch }]
      : [],
  );
  return [...wege, ...personen, ...overlays];
}
