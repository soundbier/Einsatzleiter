import { statusRang } from '../modell/bedingungen.ts';
import type { Wirkung } from '../modell/typen.ts';
import { protokolliere, type Zustand } from './zustand.ts';

const stufe = (v: number) => Math.max(0, Math.min(3, v));

/** Wendet Wirkungen auf `z` an (verändert `z`). Personen-Status steigt nur, er fällt nie zurück. */
export function wende(z: Zustand, wirkungen: Wirkung[]): void {
  for (const w of wirkungen) {
    if ('meldung' in w) {
      protokolliere(z, { art: 'meldung', text: w.meldung });
    } else if ('person' in w) {
      const p = z.personen.find((x) => x.id === w.person)!;
      if ('aktiv' in w) {
        p.aktiv = true;
      } else if ('status' in w) {
        if (statusRang(w.status) <= statusRang(p.status)) continue;
        p.status = w.status;
        if (statusRang(w.status) >= statusRang('gefunden')) p.gefundenUm ??= z.zeit;
        if (statusRang(w.status) >= statusRang('gerettet')) p.gerettetUm ??= z.zeit;
        if (w.status === 'uebergeben') p.uebergebenUm ??= z.zeit;
        protokolliere(z, { art: 'personStatus', personId: p.id, status: w.status });
      } else {
        const skala = z.szenario.zustaende;
        const i = 'zustand' in w ? skala.indexOf(w.zustand) : skala.indexOf(p.zustand) + w.zustandStufe;
        p.zustand = skala[Math.max(0, Math.min(skala.length - 1, i))];
      }
    } else {
      const b = z.bereiche.find((x) => x.id === w.bereich)!;
      if ('feuer' in w) b.feuer = stufe(w.feuer);
      else if ('feuerStufe' in w) b.feuer = stufe(b.feuer + w.feuerStufe);
      else if ('rauch' in w) b.rauch = stufe(w.rauch);
      else if ('rauchStufe' in w) b.rauch = stufe(b.rauch + w.rauchStufe);
      else b.gelueftet = w.gelueftet;
    }
  }
}
