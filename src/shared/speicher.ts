// localStorage, der nie wirft: ist er voll oder gesperrt, gelten die Werte nur für diese Sitzung.
import type { Speicher } from '../fragen/lernstand.ts';

export function sichererSpeicher(hole: () => Speicher): Speicher {
  /** Werte, die nicht dauerhaft gespeichert werden konnten */
  const ersatz = new Map<string, string>();
  return {
    getItem(k) {
      const e = ersatz.get(k);
      if (e !== undefined) return e;
      try {
        return hole().getItem(k);
      } catch {
        return null;
      }
    },
    setItem(k, v) {
      try {
        hole().setItem(k, v);
        ersatz.delete(k);
      } catch (e) {
        ersatz.set(k, v);
        console.warn(`${k} nur für diese Sitzung gespeichert:`, e);
      }
    },
  };
}

export const speicher = sichererSpeicher(() => localStorage);
