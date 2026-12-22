import type { EndeGrund, Ereignis, Zustand } from '../sim/zustand.ts';

export interface Feedback {
  titel: string;
  /** gewürfelte Ausgangslage (keine Bewertung) */
  ausgangslage: string[];
  dauer: number;
  grund: EndeGrund | null;
  personen: {
    name: string;
    art: string;
    status: string;
    zustand: string;
    gefundenUm: number | null;
    gerettetUm: number | null;
    uebergebenUm: number | null;
  }[];
  verschlechterungen: { t: number; grund: string }[];
  /** Befehle, Rückmeldungen, Meldungen, Verschlechterungen, Eintreffen, Denkpausen – zeitlich sortiert */
  zeitstrahl: Ereignis[];
  denkpausen: { anzahl: number; gesamt: number; intervalle: { von: number; bis: number }[] };
  /** nur Modus A */
  unvollstaendig: { t: number; text: string; fehlend: string[]; ausgefuehrt: boolean }[];
  erkundung: {
    besucht: string[];
    nichtBesucht: string[];
    angesprochen: string[];
    nichtAngesprochen: string[];
    /** Namen; `uebersehen` nennt nur wichtige, nicht untersuchte Hinweise, die je sichtbar waren */
    hinweise: { untersucht: string[]; uebersehen: string[] };
    wichtigeAussagen: { gehoert: number; gesamt: number };
  };
}

const ZEITSTRAHL = new Set(['befehl', 'rueckmeldung', 'meldung', 'verschlechterung', 'eintreffen', 'denkpause', 'ende']);

export function auswerten(z: Zustand): Feedback {
  const s = z.szenario;
  const pausen = [...z.denkpausen, ...(z.denkpause.aktiv ? [{ von: z.denkpause.seit, bis: z.zeit }] : [])];

  // Erkundung: nur Personen, die man überhaupt ansprechen konnte (nicht verborgen geblieben)
  const erreichbar = s.personen.filter((p) => {
    const st = z.personen.find((x) => x.id === p.id)!;
    return st.aktiv && st.status !== 'verborgen' && (p.marker || p.markerNachRettung);
  });
  const untersucht = [...new Set((s.hinweise ?? []).filter((h) => z.untersucht.includes(h.id)).map((h) => h.name))];
  const angesprochen = erreichbar.filter((p) => z.personen.find((x) => x.id === p.id)!.angesprochen);
  const wichtig = (ps: typeof erreichbar) => ps.reduce((n, p) => n + p.aussagen.filter((a) => a.wichtig).length, 0);

  return {
    titel: s.titel,
    ausgangslage: z.wurf.ausgangslage,
    dauer: z.zeit,
    grund: z.beendet?.grund ?? null,
    personen: z.personen.filter((p) => p.aktiv).map((p) => ({
      name: p.name, art: p.art, status: p.status, zustand: p.zustand,
      gefundenUm: p.gefundenUm, gerettetUm: p.gerettetUm, uebergebenUm: p.uebergebenUm,
    })),
    verschlechterungen: z.protokoll.flatMap((e) => (e.art === 'verschlechterung' ? [{ t: e.t, grund: e.grund }] : [])),
    zeitstrahl: z.protokoll.filter((e) => ZEITSTRAHL.has(e.art)).sort((a, b) => a.t - b.t),
    denkpausen: { anzahl: pausen.length, gesamt: pausen.reduce((n, p) => n + p.bis - p.von, 0), intervalle: pausen },
    unvollstaendig: z.protokoll.flatMap((e) =>
      e.art === 'befehl' && e.modus === 'A' && e.fehlend.length ? [{ t: e.t, text: e.text, fehlend: e.fehlend, ausgefuehrt: e.ausgefuehrt }] : [],
    ),
    erkundung: {
      besucht: s.punkte.filter((p) => z.besucht.includes(p.id)).map((p) => p.name),
      nichtBesucht: s.punkte.filter((p) => !z.besucht.includes(p.id)).map((p) => p.name),
      angesprochen: angesprochen.map((p) => p.name),
      nichtAngesprochen: erreichbar.filter((p) => !angesprochen.includes(p)).map((p) => p.name),
      hinweise: {
        untersucht,
        // je Name einmal: ein Hinweis mit wechselndem Befund (z. B. Fenster mit/ohne Rauch) zählt nur einmal
        uebersehen: [...new Set((s.hinweise ?? []).filter((h) => h.wichtig && z.verfuegbar.includes(h.id) && !untersucht.includes(h.name)).map((h) => h.name))],
      },
      wichtigeAussagen: { gehoert: wichtig(angesprochen), gesamt: wichtig(erreichbar) },
    },
  };
}

export const mmss = (s: number): string => {
  const t = Math.floor(s);
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};
