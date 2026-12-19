import { schritt, type Zustand } from '../sim/index.ts';
import { aufloesen, grundlage, wuerfelVon, type WuerfelErgebnis } from '../modell/aufloesen.ts';
import type { Szenario } from '../modell/typen.ts';

/** Lässt die Simulation `sek` Sekunden in 1-s-Schritten laufen. */
export function laufe(z: Zustand, sek: number): Zustand {
  for (let i = 0; i < sek; i++) z = schritt(z, 1);
  return z;
}

export const letzte = (z: Zustand, art: string) => [...z.protokoll].reverse().find((e) => e.art === art);

/** Szenario in Rohform mit festen Würfelwerten auflösen (fehlende = Grundlage, also erster Wert). */
export function fest(roh: unknown, werte: Partial<WuerfelErgebnis> = {}): Szenario {
  return aufloesen(roh, { fest: { ...grundlage(wuerfelVon(roh)), ...werte } }).szenario;
}
