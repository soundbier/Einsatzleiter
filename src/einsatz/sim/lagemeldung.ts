// Lagemeldung an die Leitstelle und Übergabe an den Zugführer (Meldeschema MELDEN).
import { pruefe } from '../modell/bedingungen.ts';
import { fahrzeugName } from './mannschaft.ts';
import { lage, protokolliere, type Zustand } from './zustand.ts';

export type Empfaenger = 'leitstelle' | 'zugfuehrer';
const NAME: Record<Empfaenger, string> = { leitstelle: 'Leitstelle', zugfuehrer: 'Zugführer' };

/** Text der Meldung: Meldender, Einsatzstelle, Lage, durchgeführte Maßnahmen, Nachforderungen. */
export function meldungsText(z: Zustand, an: Empfaenger, aussagen: number[]): string {
  const s = z.szenario;
  const eigenes = z.fahrzeuge.find((f) => f.eigenes)!;
  const massnahmen = [...new Set(z.auftraege.filter((a) => a.status !== 'abgebrochen' && !a.vorabZu).map((a) => {
    const aktion = s.aktionen.find((x) => x.id === a.aktionId)!;
    return `${aktion.auftrag} ${aktion.ziel}${a.status === 'laeuft' ? ' läuft' : ''}`;
  }))];
  const gewaehlt = (s.lagemeldung ?? []).filter((_, i) => aussagen.includes(i)).map((a) => a.text);
  const teile = [
    an === 'leitstelle' ? `Hier ${fahrzeugName(z, eigenes)}, ${s.alarm.adresse}` : `Übergabe ${s.alarm.adresse}`,
    `Lage: ${gewaehlt.join(', ') || '–'}`,
    `Maßnahmen: ${massnahmen.join(', ') || 'noch keine'}`,
    `Nachforderung: ${z.nachgefordert.length ? z.nachgefordert.join(', ') : 'keine'}`,
  ];
  return `${teile.join('. ')}.`;
}

export function melde(z: Zustand, an: Empfaenger, aussagen: number[]): void {
  const s = z.szenario;
  const liste = s.lagemeldung ?? [];
  const auftrag = an === 'leitstelle' ? 'Lagemeldung' : 'Übergabe an den Zugführer';
  const text = `${auftrag}: ${meldungsText(z, an, aussagen)}`;
  const antwort = (ok: boolean, a: string) => {
    protokolliere(z, { art: 'befehl', modus: '-', text, einheit: NAME[an], auftrag, mittel: [], fehlend: [], ausgefuehrt: ok });
    protokolliere(z, { art: 'rueckmeldung', text: a });
  };
  if (an === 'zugfuehrer' && !z.zugfuehrer?.vorOrt) return antwort(false, 'Der Zugführer ist noch nicht vor Ort.');
  if (!liste.some((_, i) => aussagen.includes(i))) return antwort(false, `${NAME[an]}: Rückfrage – wie ist die Lage?`);
  const l = lage(z);
  const wahr = liste.map((a) => (typeof a.wahr === 'boolean' ? a.wahr : pruefe(a.wahr, l)));
  z.meldungen.push({
    t: z.zeit,
    an,
    falsch: liste.filter((_, i) => aussagen.includes(i) && !wahr[i]).map((a) => a.text),
    fehlend: liste.filter((a, i) => a.wichtig && wahr[i] && !aussagen.includes(i)).map((a) => a.text),
  });
  antwort(true, an === 'leitstelle' ? 'Leitstelle: Lagemeldung verstanden.' : 'Zugführer: Lage verstanden, ich übernehme die Einsatzleitung. Du führst deine Kräfte weiter.');
}
