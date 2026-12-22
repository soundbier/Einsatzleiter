import { SOFTBLOCK } from '../sim/engine.ts';
import type { EndeGrund, Ereignis, Zustand } from '../sim/zustand.ts';

/** Stand einer Soll-Maßnahme; `offen`: Übung endete vor Ablauf der Frist */
export type SollStand = 'rechtzeitig' | 'spaet' | 'fehlt' | 'offen';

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
  /** Musterlösung in Reihenfolge der Zeitziele; `ziel` und `um` in Einsatzzeit */
  soll: { text: string; begruendung: string; ziel: number; um: number | null; stand: SollStand }[];
  /** `trupps`: Aufträge unter Atemschutz */
  atemschutz: { trupps: number; abfragen: number; versaeumt: { t: number; name: string }[]; warnungen: { t: number; name: string }[] };
  meldungen: Zustand['meldungen'];
  /** Fragen aus fragen.csv zu den Fehlern dieses Einsatzes */
  fragen: { grund: string; ids: string[] }[];
}

/** Fragen zu Fehlern, die in jedem Szenario vorkommen können */
const FRAGEN = {
  befehl: ['GF1-076', 'GF1-011', 'GF1-075'],
  atemschutz: ['GF1-085', 'GF1-086', 'GF1-084'],
  sicherheitstrupp: ['GF1-084', 'GF1-099'],
  meldung: ['GF1-077'],
  erkundung: ['GF1-073', 'GF1-072'],
  wasser: ['GF1-096', 'GF1-095'],
};

function bewerteSoll(z: Zustand): (Feedback['soll'][number] & { fragen: string[] })[] {
  return (z.szenario.soll ?? []).flatMap((s) => {
    const e = z.soll.find((x) => x.id === s.id)!;
    // ohne Fristbeginn war die Maßnahme nicht nötig – außer sie wurde trotzdem (vorausschauend) getroffen
    if (e.ab === null && e.um === null) return [];
    const ziel = (e.ab ?? e.um!) + s.bis;
    const stand: SollStand = e.um !== null ? (e.um <= ziel ? 'rechtzeitig' : 'spaet') : z.zeit > ziel || (z.beendet?.grund === 'endbedingung' && !s.ab) ? 'fehlt' : 'offen';
    return [{ text: s.text, begruendung: s.begruendung, ziel, um: e.um, stand, fragen: s.fragen ?? [] }];
  }).sort((a, b) => a.ziel - b.ziel);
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
  // je Name einmal: ein Hinweis mit wechselndem Befund (z. B. Fenster mit/ohne Rauch) zählt nur einmal
  const uebersehen = (s.hinweise ?? []).filter((h) => h.wichtig && z.verfuegbar.includes(h.id) && !untersucht.includes(h.name));
  const uebersehenMitFragen = uebersehen.filter((h) => h.fragen?.length);
  const namen = (hs: typeof uebersehen) => [...new Set(hs.map((h) => h.name))];
  const angesprochen = erreichbar.filter((p) => z.personen.find((x) => x.id === p.id)!.angesprochen);
  const nichtBesucht = s.punkte.filter((p) => !p.optional && !z.besucht.includes(p.id));
  const soll = bewerteSoll(z);
  const unvollstaendig = z.protokoll.some((e) => e.art === 'befehl' && e.modus === 'A' && e.fehlend.length > 0);
  const ohneSicherung = z.protokoll.some((e) => e.art === 'rueckmeldung' && e.text.includes(SOFTBLOCK));
  const fragen = [
    ...soll.filter((s) => (s.stand === 'fehlt' || s.stand === 'spaet') && s.fragen.length).map((s) => ({ grund: `${s.stand === 'fehlt' ? 'Fehlt' : 'Zu spät'}: ${s.text}`, ids: s.fragen })),
    ...(z.atemschutz.versaeumt.length || z.atemschutz.warnungen.length ? [{ grund: 'Lücken in der Atemschutzüberwachung', ids: FRAGEN.atemschutz }] : []),
    ...(ohneSicherung ? [{ grund: 'Vorgehen ohne Sicherheitstrupp befohlen', ids: FRAGEN.sicherheitstrupp }] : []),
    ...(z.meldungen.some((m) => m.falsch.length || m.fehlend.length) ? [{ grund: 'Lagemeldung falsch oder unvollständig', ids: FRAGEN.meldung }] : []),
    ...(z.protokoll.some((e) => e.art === 'verschlechterung' && e.regelId === 'wassermangel') ? [{ grund: 'Löschwasser ausgegangen', ids: FRAGEN.wasser }] : []),
    ...(unvollstaendig ? [{ grund: 'Unvollständige Befehle', ids: FRAGEN.befehl }] : []),
    ...(nichtBesucht.length ? [{ grund: 'Einsatzstelle nicht vollständig erkundet', ids: FRAGEN.erkundung }] : []),
    ...(uebersehenMitFragen.length ? [{ grund: `Nicht untersucht: ${namen(uebersehenMitFragen).join(', ')}`, ids: [...new Set(uebersehenMitFragen.flatMap((h) => h.fragen!))] }] : []),
  ];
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
      nichtBesucht: nichtBesucht.map((p) => p.name),
      angesprochen: angesprochen.map((p) => p.name),
      nichtAngesprochen: erreichbar.filter((p) => !angesprochen.includes(p)).map((p) => p.name),
      hinweise: {
        untersucht,
        uebersehen: namen(uebersehen),
      },
      wichtigeAussagen: { gehoert: wichtig(angesprochen), gesamt: wichtig(erreichbar) },
    },
    soll: soll.map(({ fragen: _, ...rest }) => rest),
    atemschutz: {
      trupps: z.auftraege.filter((a) => a.pa).length,
      abfragen: z.auftraege.reduce((n, a) => n + (a.pa?.abfragen.length ?? 0), 0),
      ...z.atemschutz,
    },
    meldungen: z.meldungen,
    fragen,
  };
}

export const mmss = (s: number): string => {
  const t = Math.floor(s);
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};

/** Soll-Maßnahmen im Zeitziel; offene zählen nicht mit. */
export const sollBilanz = (f: Feedback): { erreicht: number; gesamt: number } => ({
  erreicht: f.soll.filter((s) => s.stand === 'rechtzeitig').length,
  gesamt: f.soll.filter((s) => s.stand !== 'offen').length,
});
