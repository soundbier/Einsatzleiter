import { schritt, type Zustand } from '../sim/index.ts';

/** Lässt die Simulation `sek` Sekunden in 1-s-Schritten laufen. */
export function laufe(z: Zustand, sek: number): Zustand {
  for (let i = 0; i < sek; i++) z = schritt(z, 1);
  return z;
}

export const letzte = (z: Zustand, art: string) => [...z.protokoll].reverse().find((e) => e.art === art);
