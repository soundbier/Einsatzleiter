import { pruefe } from '../modell/bedingungen.ts';
import type { Aktion, Weg } from '../modell/typen.ts';
import { ABFRAGE_S, atme, legeAb, neueGeraete, paAuftraege, rueckweg, ruesteAus, truppDruck } from './atemschutz.ts';
import { melde, type Empfaenger } from './lagemeldung.ts';
import { betreuerOptionen, binde, einheitName, fahrzeugName, fehlendeMittel, freie, istFrei, istFreiAmEingang, mittelBedarf, mitgliedName, standardTrupps, ZEUGEN_JE_BETREUER } from './mannschaft.ts';
import { hatWasser, pumpenFahrzeuge, schliesseVersorgungAn, verbraucheWasser, versorgungsZiel, wasserQuelle } from './wasser.ts';
import { wende } from './wirkungen.ts';
import { eintreffen, kopie, lage, merkeHinweise, merkeSoll, neueId, personMarker, protokolliere, type Auftrag, type EndeGrund, type Zustand } from './zustand.ts';

export type EinheitWahl = { art: 'trupp'; fahrzeug: string; trupp: string } | { art: 'personen'; ids: string[] };

export type Befehl =
  // `fahrzeug` (instanzId): von wo gelöscht bzw. wohin die Wasserleitung gelegt wird; leer = Einheit wählt selbst
  /** Modus A: geführtes Befehlsschema; leere Felder = „ohne Angabe“ */
  | { art: 'auftrag'; einheit: EinheitWahl; auftrag: string; mittel: string[]; ziel?: string; weg?: string; fahrzeug?: string }
  /** Modus B: Aktionsknopf */
  | { art: 'aktion'; aktionId: string; wegId?: string; fahrzeug?: string }
  | { art: 'betreuung'; personId: string; mitglied?: string }
  /** Modus A mit Einheit und Mitteln; Modus B ohne Einheit (automatische Wahl) */
  | { art: 'sicherheitstrupp'; einheit?: EinheitWahl; mittel?: string[] }
  | { art: 'uebergabe'; personId: string }
  | { art: 'nachalarm'; typ: string }
  | { art: 'nachalarmRettungsdienst' }
  | { art: 'zurueckziehen'; mitglied: string }
  /** Atemschutzüberwachung: Druck des Trupps abfragen */
  | { art: 'druckabfrage'; auftragId: string }
  /** `aussagen`: Positionen in `szenario.lagemeldung` */
  | { art: 'meldung'; an: Empfaenger; aussagen: number[] }
  | { art: 'gehe'; punktId: string }
  | { art: 'ansprechen'; personId: string }
  | { art: 'untersuchen'; hinweisId: string }
  | { art: 'abbruch' };

const mittelNamen = (z: Zustand, ids: string[]) => ids.map((m) => z.fz.mittel[m] ?? m);

export const SOFTBLOCK = 'Kein Sicherheitstrupp gestellt – wir gehen so nicht vor!';

/** Innenangriff unter PA? Der Weg kann die Angabe der Aktion ersetzen. */
export const istInnenangriff = (aktion: Aktion, weg: Weg | undefined): boolean => weg?.innenangriff ?? aktion.innenangriff ?? false;
/** Für diesen Weg erforderliche Mittel */
export const erforderlich = (aktion: Aktion, weg: Weg | undefined): string[] => weg?.erforderlich ?? aktion.mittel.erforderlich;

/** Läuft (oder hält) ein Auftrag mit Innenangriff, oder ist ein Trupp noch auf dem Rückweg? */
function innenangriffAktiv(z: Zustand): boolean {
  return z.mannschaft.some((m) => m.aufgabe.art === 'rueckzug') || z.auftraege.some((a) => {
    if (a.status !== 'laeuft' && a.status !== 'haelt') return false;
    const aktion = z.szenario.aktionen.find((x) => x.id === a.aktionId);
    return !!aktion && istInnenangriff(aktion, aktion.wege.find((w) => w.id === a.weg));
  });
}

/** Voraussetzungen von Aktion und Weg; liefert die Absage oder null. */
function nichtMoeglich(z: Zustand, aktion: Aktion, weg: Weg): string | null {
  if (aktion.voraussetzung && !pruefe(aktion.voraussetzung, lage(z))) return aktion.rueckmeldungWennNicht ?? 'Auftrag derzeit nicht durchführbar.';
  if (weg.voraussetzung && !pruefe(weg.voraussetzung, lage(z))) return weg.rueckmeldungWennNicht ?? `Auftrag ${weg.label} derzeit nicht durchführbar.`;
  return null;
}

/** Freie Zusatzkräfte für einen Weg (ohne `ausser`); bei Mangel die Absage. */
function zusatzkraefte(z: Zustand, weg: Weg, ausser: string[]): { ids: string[]; als: string[] } | { fehlt: string } {
  const ids: string[] = [];
  const als: string[] = [];
  for (const zk of weg.zusatzkraefte ?? []) {
    const m = z.mannschaft.find((x) => x.rolle === zk.rolle && istFrei(x) && !ausser.includes(x.id) && !ids.includes(x.id)
      && z.fahrzeuge.find((f) => f.instanzId === x.fahrzeug)?.typ === zk.fahrzeug);
    if (!m) return { fehlt: `${z.fz.rollen[zk.rolle] ?? zk.rolle} (${zk.fahrzeug}) ist nicht frei – ${zk.aufgabe} nicht möglich.` };
    ids.push(m.id);
    als.push(zk.aufgabe);
  }
  return { ids, als };
}

/** „vom LF 20“ bzw. „zum LF 20“ für den Befehlssatz; leer ohne Angabe. */
export function fahrzeugAngabe(z: Zustand, wasser: Aktion['wasser'], instanzId?: string): string | undefined {
  const f = wasser && z.fahrzeuge.find((x) => x.instanzId === instanzId);
  return f ? `${wasser === 'versorgung' ? 'zum' : 'vom'} ${fahrzeugName(z, f)}` : undefined;
}

/** Befehlssatz für Vorschau und Protokoll. */
export function befehlssatz(einheit: string, auftrag: string, mittel: string[], ziel?: string, weg?: string, fahrzeug?: string): string {
  let s = `${einheit}: ${auftrag}`;
  if (mittel.length) s += ` mit ${mittel.length > 1 ? `${mittel.slice(0, -1).join(', ')} und ${mittel.at(-1)}` : mittel[0]}`;
  if (ziel) s += `, Ziel ${ziel}`;
  if (weg) s += `, ${weg}`;
  if (fahrzeug) s += `, ${fahrzeug}`;
  return `${s} – vor!`;
}

function einheitIds(z: Zustand, w: EinheitWahl): string[] {
  if (w.art === 'personen') return w.ids;
  const t = standardTrupps(z).find((s) => s.fahrzeug === w.fahrzeug && s.trupp === w.trupp);
  return t ? t.ids : [];
}

function abgelehnt(z: Zustand, modus: 'A' | 'B', einheit: string, auftrag: string, mittel: string[], ziel: string | undefined, weg: string | undefined, fehlend: string[], antwort: string, fahrzeug?: string) {
  protokolliere(z, { art: 'befehl', modus, text: befehlssatz(einheit, auftrag, mittelNamen(z, mittel), ziel, weg, fahrzeug), einheit, auftrag, mittel, ziel, weg, fehlend, ausgefuehrt: false });
  protokolliere(z, { art: 'rueckmeldung', text: `${einheit}: ${antwort}` });
}

/** Gemeinsame Ausführung einer Szenario-Aktion (Modus A und B). */
function fuehreAus(z: Zustand, modus: 'A' | 'B', aktion: Aktion, ids: string[], mittel: string[], wegId: string, fehlend: string[], fahrzeugId?: string): void {
  const name = ids.length ? einheitName(z, ids) : 'Einheit';
  const weg = aktion.wege.find((w) => w.id === wegId)!;
  const angabe = fahrzeugAngabe(z, aktion.wasser, fahrzeugId);
  const nein = (antwort: string) => abgelehnt(z, modus, name, aktion.auftrag, mittel, aktion.ziel, weg.label, fehlend, antwort, angabe);

  // Truppweises Vorgehen ist die Regel; bei `einheit: 'person'` genügt notfalls auch eine Person
  const min = aktion.einheit === 'trupp' ? 2 : 1;
  if (modus === 'B' && ids.length < min) return nein('Keine freie Einheit verfügbar.');
  if (ids.length < min || ids.length > 2) return nein('Für diesen Auftrag wird ein Trupp (2 Personen) benötigt.');
  const mitglieder = ids.map((id) => z.mannschaft.find((m) => m.id === id));
  if (mitglieder.some((m) => !m)) return nein('Einheit ist nicht vor Ort.');
  const verfuegbar = aktion.amEingang ? istFreiAmEingang : istFrei;
  if (mitglieder.some((m) => !verfuegbar(m!))) return nein('Einheit ist bereits gebunden.');
  const gewaehlt = aktion.wasser && fahrzeugId ? pumpenFahrzeuge(z).find((f) => f.instanzId === fahrzeugId) : undefined;
  if (aktion.wasser && fahrzeugId && !gewaehlt) return nein('Rückfrage – dieses Fahrzeug ist nicht vor Ort oder hat keine Pumpe.');
  const versorgt = aktion.wasser === 'versorgung' ? gewaehlt ?? versorgungsZiel(z, ids) : undefined;
  // Eine weitere Wasserversorgung ist nur zu einem anderen Fahrzeug sinnvoll
  if (z.auftraege.some((a) => a.aktionId === aktion.id && a.status !== 'abgebrochen' && (!versorgt || a.fahrzeug === versorgt.instanzId))) return nein('Auftrag läuft bereits oder ist erledigt.');

  // Vorab-Teilaufgabe (z. B. Rauchschutzvorhang), nur wenn sie noch aussteht
  const vorabAktion = aktion.vorab && mittel.includes(aktion.vorab.mittel) ? z.szenario.aktionen.find((a) => a.id === aktion.vorab!.aktion) : undefined;
  const vorab = vorabAktion && !z.auftraege.some((a) => a.aktionId === vorabAktion.id && a.status !== 'abgebrochen') ? aktion.vorab! : undefined;
  const bedarf = mittelBedarf(z, mittel.filter((m) => m !== aktion.vorab?.mittel), ids.length);
  if ('pa' in bedarf) bedarf.pa = neueGeraete(z, ids);
  const bedarfVorab: Record<string, number> = vorab ? { [vorab.mittel]: 1 } : {};
  const gesamt = { ...bedarf };
  for (const [m, n] of Object.entries(bedarfVorab)) gesamt[m] = (gesamt[m] ?? 0) + n;
  const fehlt = fehlendeMittel(z, gesamt);
  if (fehlt.length) return nein(`Nicht genug Mittel verfügbar: ${fehlt.join(', ')}.${fehlt.includes(z.fz.mittel.pa) ? ' Benutzte Geräte fallen aus – Kräfte nachfordern!' : ''}`);
  const grund = nichtMoeglich(z, aktion, weg);
  if (grund) return nein(grund);
  if (istInnenangriff(aktion, weg) && !z.sicherheitstrupp) return nein(SOFTBLOCK);
  const zusatz = zusatzkraefte(z, weg, ids);
  if ('fehlt' in zusatz) return nein(zusatz.fehlt);
  if (z.wasserModus && aktion.wasser === 'verbrauch' && gewaehlt && !hatWasser(gewaehlt)) return nein(`Kein Löschwasser im ${fahrzeugName(z, gewaehlt)} – erst Wasserversorgung dorthin aufbauen!`);
  const quelle = z.wasserModus && aktion.wasser === 'verbrauch' ? gewaehlt ?? wasserQuelle(z, ids) : undefined;
  if (z.wasserModus && aktion.wasser === 'verbrauch' && !quelle) return nein('Kein Löschwasser – erst Wasserversorgung aufbauen!');

  binde(z, gesamt, 1);
  // Atemschutzgeräte gehören dem Träger, nicht dem Auftrag: benutzt gehen sie nicht zurück in den Pool
  const unterPa = 'pa' in bedarf;
  if (unterPa) {
    ruesteAus(z, ids);
    delete bedarf.pa;
  }
  const id = neueId(z, 'a');
  if (vorab) {
    z.auftraege.push({
      id: neueId(z, 'a'), aktionId: vorabAktion!.id, einheitName: name, einheit: [], mittel: bedarfVorab,
      weg: vorabAktion!.standardWeg, start: z.zeit, ende: z.zeit + vorab.dauer, status: 'laeuft', vorabZu: id,
    });
  }
  for (const m of mitglieder) m!.aufgabe = { art: 'einsatz', auftragId: id };
  zusatz.ids.forEach((zid, i) => (z.mannschaft.find((m) => m.id === zid)!.aufgabe = { art: 'einsatz', auftragId: id, als: zusatz.als[i] }));
  z.auftraege.push({ id, aktionId: aktion.id, einheitName: name, einheit: ids, mittel: bedarf, weg: weg.id, start: z.zeit, ende: z.zeit + weg.dauer + (vorab?.dauer ?? 0), status: 'laeuft', quelle: quelle?.instanzId, fahrzeug: (gewaehlt ?? versorgt ?? quelle)?.instanzId, ...(unterPa ? { pa: { naechste: z.zeit + ABFRAGE_S, abfragen: [] } } : {}) });
  protokolliere(z, {
    art: 'befehl', modus, text: befehlssatz(name, aktion.auftrag, mittelNamen(z, mittel), aktion.ziel, weg.label, angabe),
    einheit: name, auftrag: aktion.auftrag, mittel, ziel: aktion.ziel, weg: weg.label, fehlend, ausgefuehrt: true,
  });
  zusatz.ids.forEach((zid, i) => protokolliere(z, { art: 'rueckmeldung', text: `${mitgliedName(z, zid)}: ${zusatz.als[i]} – verstanden.` }));
}

function befehlA(z: Zustand, b: Extract<Befehl, { art: 'auftrag' }>): void {
  const ids = einheitIds(z, b.einheit);
  const name = ids.length ? einheitName(z, ids) : 'Einheit';
  const kandidaten = z.szenario.aktionen.filter((a) => a.auftrag === b.auftrag);
  if (!kandidaten.length) return abgelehnt(z, 'A', name, b.auftrag, b.mittel, b.ziel, b.weg, [], 'Rückfrage – diesen Auftrag kann ich hier nicht ausführen.');
  if (!b.ziel) return abgelehnt(z, 'A', name, b.auftrag, b.mittel, b.ziel, b.weg, ['Ziel'], 'Rückfrage – wohin?');
  const aktion = kandidaten.find((a) => a.ziel === b.ziel);
  if (!aktion) return abgelehnt(z, 'A', name, b.auftrag, b.mittel, b.ziel, b.weg, [], 'Rückfrage – dieses Ziel passt nicht zum Auftrag.');
  const genannt = b.weg ? aktion.wege.find((w) => w.label === b.weg || w.id === b.weg) : undefined;
  if (b.weg && !genannt) return abgelehnt(z, 'A', name, b.auftrag, b.mittel, b.ziel, b.weg, [], 'Rückfrage – diesen Weg gibt es nicht.');
  // Ohne Weg wählt die Einheit selbst: Standardweg, sonst der erste, der mit den Mitteln und der Lage geht
  const reihe = [aktion.wege.find((w) => w.id === aktion.standardWeg)!, ...aktion.wege.filter((w) => w.id !== aktion.standardWeg)];
  const weg = genannt ?? reihe.find((w) => erforderlich(aktion, w).every((m) => b.mittel.includes(m)) && !nichtMoeglich(z, aktion, w)) ?? reihe[0];
  const ohne = erforderlich(aktion, weg).filter((m) => !b.mittel.includes(m));
  if (ohne.length) {
    const namen = mittelNamen(z, ohne);
    return abgelehnt(z, 'A', name, b.auftrag, b.mittel, b.ziel, b.weg, namen.map((n) => `Mittel: ${n}`), `Rückfrage – ohne ${namen.join(', ')} gehe ich da nicht vor.`);
  }
  fuehreAus(z, 'A', aktion, ids, b.mittel, weg.id, genannt ? [] : ['Weg'], b.fahrzeug);
}

function befehlB(z: Zustand, aktionId: string, wegId?: string, fahrzeug?: string): void {
  const aktion = z.szenario.aktionen.find((a) => a.id === aktionId);
  const weg = aktion?.wege.find((w) => w.id === (wegId ?? aktion.standardWeg));
  if (!aktion || !weg) return;
  // Zusatzkräfte (z. B. Maschinist DLK) nicht in die Einheit ziehen
  const reserviert = (() => {
    const r = zusatzkraefte(z, weg, []);
    return 'ids' in r ? r.ids : [];
  })();
  // Reichen die Atemschutzgeräte nicht mehr, wer noch eins mit genug Druck trägt
  const paFrei = (z.mittel.pa?.gesamt ?? 0) - (z.mittel.pa?.gebunden ?? 0);
  const ohnePa = !erforderlich(aktion, weg).includes('pa');
  const geht = (ids: string[]) => ohnePa || neueGeraete(z, ids) <= paFrei;
  const kandidaten = freie(z).filter((m) => !reserviert.includes(m.id));
  if (!ohnePa && paFrei < 2) kandidaten.sort((a, b) => neueGeraete(z, [a.id]) - neueGeraete(z, [b.id]));
  let ids: string[];
  if (aktion.einheit === 'person') {
    // Trupp, falls einer frei ist (am Eingang zuerst der Sicherheitstrupp), sonst eine Person
    const sicherung = aktion.amEingang ? z.mannschaft.filter((m) => m.sicherung && istFreiAmEingang(m)) : [];
    const std = ['schlauchtrupp', 'wassertrupp', 'angriffstrupp']
      .map((t) => standardTrupps(z).find((x) => x.trupp === t && x.frei && !x.ids.some((id) => reserviert.includes(id))))
      .find(Boolean);
    const paar = kandidaten.filter((m) => m.rolle !== 'Ma').slice(0, 2);
    if (sicherung.length >= 2) ids = sicherung.slice(0, 2).map((m) => m.id);
    else if (std) ids = std.ids;
    else ids = (paar.length === 2 ? paar : [...sicherung, ...kandidaten].slice(0, 1)).map((m) => m.id);
  } else {
    const trupps = standardTrupps(z).filter((t) => t.frei && geht(t.ids));
    const std = trupps.find((t) => t.trupp === aktion.standardEinheit) ?? (ohnePa ? undefined : trupps.find((t) => !t.ids.some((id) => reserviert.includes(id))));
    ids = std ? std.ids : kandidaten.slice(0, 2).map((m) => m.id);
  }
  fuehreAus(z, 'B', aktion, ids, erforderlich(aktion, weg), weg.id, [], fahrzeug);
}

function stelleSicherheitstrupp(z: Zustand, b: Extract<Befehl, { art: 'sicherheitstrupp' }>): void {
  const ziel = z.szenario.sicherheitstrupp?.ziel;
  let ids: string[];
  if (b.einheit) ids = einheitIds(z, b.einheit);
  else {
    const std = ['wassertrupp', 'schlauchtrupp', 'angriffstrupp'].map((t) => standardTrupps(z).find((x) => x.trupp === t && x.frei)).find(Boolean);
    ids = std ? std.ids : freie(z).slice(0, 2).map((m) => m.id);
  }
  const name = ids.length ? einheitName(z, ids) : 'Einheit';
  const modus = b.einheit ? 'A' : 'B';
  const mittel = b.mittel ?? ['pa'];
  const nein = (antwort: string, fehlend: string[] = []) => abgelehnt(z, modus, name, 'Sicherheitstrupp', mittel, ziel, undefined, fehlend, antwort);
  if (!ziel) return nein('Rückfrage – hier geht kein Trupp in den Innenangriff, wozu ein Sicherheitstrupp?');
  if (z.sicherheitstrupp) return nein(`Sicherheitstrupp steht bereits (${z.sicherheitstrupp.name}).`);
  if (!mittel.includes('pa')) return nein('Rückfrage – ohne Pressluftatmer kann ich nicht sichern.', [`Mittel: ${z.fz.mittel.pa ?? 'pa'}`]);
  if (ids.length !== 2) return nein('Für den Sicherheitstrupp wird ein Trupp (2 Personen) benötigt.');
  const mitglieder = ids.map((id) => z.mannschaft.find((m) => m.id === id));
  if (mitglieder.some((m) => !m)) return nein('Einheit ist nicht vor Ort.');
  if (mitglieder.some((m) => !istFrei(m!))) return nein('Einheit ist bereits gebunden.');
  const bedarf = { pa: neueGeraete(z, ids) };
  const fehlt = fehlendeMittel(z, bedarf);
  if (fehlt.length) return nein(`Nicht genug Mittel verfügbar: ${fehlt.join(', ')}.`);
  binde(z, bedarf, 1);
  ruesteAus(z, ids);
  for (const m of mitglieder) m!.sicherung = true;
  z.sicherheitstrupp = { ids, name };
  protokolliere(z, {
    art: 'befehl', modus, text: befehlssatz(name, 'Sicherheitstrupp', mittelNamen(z, ['pa']), ziel), einheit: name, auftrag: 'Sicherheitstrupp',
    mittel: ['pa'], ziel: ziel, fehlend: [], ausgefuehrt: true,
  });
  protokolliere(z, { art: 'rueckmeldung', text: `${name}: Sicherheitstrupp am ${ziel} steht.` });
}

function eingebaut(z: Zustand, text: string, einheit: string, auftrag: string, ok: boolean, antwort: string): void {
  protokolliere(z, { art: 'befehl', modus: '-', text, einheit, auftrag, mittel: [], fehlend: [], ausgefuehrt: ok });
  protokolliere(z, { art: 'rueckmeldung', text: antwort });
}

function gibFrei(z: Zustand, auftragId: string, status: 'erledigt' | 'abgebrochen'): void {
  const a = z.auftraege.find((x) => x.id === auftragId)!;
  a.status = status;
  binde(z, a.mittel, -1);
  for (const m of z.mannschaft) if (m.aufgabe.art === 'einsatz' && m.aufgabe.auftragId === a.id) m.aufgabe = { art: 'frei' };
  if (status === 'abgebrochen') {
    for (const v of z.auftraege) if (v.vorabZu === a.id && v.status === 'laeuft') gibFrei(z, v.id, 'abgebrochen');
  }
}

/** Beendet einen Auftrag. Unter PA im Gebäude braucht der Trupp noch den Rückweg; liefert dann `true`. */
function zieheZurueck(z: Zustand, a: Auftrag): boolean {
  const aktion = z.szenario.aktionen.find((x) => x.id === a.aktionId)!;
  const weg = aktion.wege.find((w) => w.id === a.weg);
  gibFrei(z, a.id, a.status === 'laeuft' ? 'abgebrochen' : 'erledigt');
  if (!a.pa || !istInnenangriff(aktion, weg)) return false;
  const bis = z.zeit + rueckweg(z, a, weg?.dauer ?? 0);
  for (const m of z.mannschaft) if (a.einheit.includes(m.id)) m.aufgabe = { art: 'rueckzug', name: a.einheitName, bis };
  return true;
}

function beende(z: Zustand, grund: EndeGrund): void {
  if (z.denkpause.aktiv) {
    z.denkpausen.push({ von: z.denkpause.seit, bis: z.zeit });
    z.denkpause.aktiv = false;
  }
  z.beendet = { grund, um: z.zeit };
  protokolliere(z, { art: 'ende', grund });
}

function pruefeEnde(z: Zustand): void {
  if (z.beendet) return;
  if (pruefe(z.szenario.ende, lage(z))) beende(z, 'endbedingung');
  else if (z.szenario.maxSpielzeit !== undefined && z.zeit >= z.szenario.maxSpielzeit) beende(z, 'zeit');
}

/** Personen, deren Marker am aktuellen Standort sichtbar ist. */
export function personenAmStandort(z: Zustand) {
  return z.szenario.personen.filter((p) => {
    const s = z.personen.find((x) => x.id === p.id)!;
    if (!s.aktiv || s.status === 'verborgen' || s.status === 'uebergeben') return false;
    return personMarker(s, p)?.punkt === z.standort;
  });
}

/** Hinweise am aktuellen Standort, deren Bedingung erfüllt ist. */
export function hinweiseAmStandort(z: Zustand) {
  const l = lage(z);
  return (z.szenario.hinweise ?? []).filter((h) => h.punkt === z.standort && (!h.sichtbarWenn || pruefe(h.sichtbarWenn, l)));
}

export function befehl(alt: Zustand, b: Befehl): Zustand {
  if (alt.beendet) return alt;
  const z = kopie(alt);
  switch (b.art) {
    case 'auftrag':
      befehlA(z, b);
      break;
    case 'aktion':
      befehlB(z, b.aktionId, b.wegId, b.fahrzeug);
      break;
    case 'betreuung': {
      const p = z.personen.find((x) => x.id === b.personId);
      const daten = z.szenario.personen.find((x) => x.id === b.personId);
      const optionen = p ? betreuerOptionen(z, p.id) : [];
      const m = z.mannschaft.find((x) => x.id === (b.mitglied ?? optionen[0]?.id));
      const wer = m ? mitgliedName(z, m.id) : 'Niemand';
      const text = `${wer}: Betreuung ${daten?.name ?? b.personId}`;
      const nein = (antwort: string) => eingebaut(z, text, wer, 'Betreuung', false, antwort);
      if (!p || !p.aktiv || !daten?.betreubar || p.status === 'verborgen' || p.status === 'uebergeben') nein('Diese Person kann nicht betreut werden.');
      else if (p.betreut) nein(`${daten.name} wird bereits betreut.`);
      else if (!m) nein('Keine freie Einsatzkraft für die Betreuung.');
      else if (!optionen.some((o) => o.id === m.id)) {
        nein(m.aufgabe.art === 'betreuung'
          ? (p.art === 'zeuge' ? `${wer}: Ich betreue schon ${m.aufgabe.personIds.length > 1 ? `${m.aufgabe.personIds.length} Personen` : 'eine verletzte Person'} – mehr geht nicht (Sammelstelle max. ${ZEUGEN_JE_BETREUER} Zeugen).` : `${wer}: Ich betreue schon – Verletzte brauchen eine eigene Betreuung.`)
          : `${wer}: Bin nicht frei.`);
      } else {
        const bisher = m.aufgabe.art === 'betreuung' ? m.aufgabe.personIds : [];
        m.aufgabe = { art: 'betreuung', personIds: [...bisher, p.id] };
        p.betreut = true;
        eingebaut(z, text, wer, 'Betreuung', true, p.art === 'zeuge'
          ? `${wer}: Betreue ${daten.name} an der Sammelstelle (${bisher.length + 1}/${ZEUGEN_JE_BETREUER}).`
          : `${wer}: Betreue ${daten.name}.`);
      }
      break;
    }
    case 'sicherheitstrupp':
      stelleSicherheitstrupp(z, b);
      break;
    case 'uebergabe': {
      const p = z.personen.find((x) => x.id === b.personId);
      const rd = z.externe.find((e) => e.vorOrt && e.belegt < e.kapazitaet);
      const text = `Übergabe ${p?.name ?? b.personId} an den Rettungsdienst`;
      if (!p || !p.aktiv || p.status !== 'gerettet') eingebaut(z, text, 'Rettungsdienst', 'Übergabe', false, 'Übergabe nur für gerettete Personen möglich.');
      else if (!rd) eingebaut(z, text, 'Rettungsdienst', 'Übergabe', false, 'Kein Rettungsmittel mit freier Kapazität vor Ort.');
      else {
        rd.belegt++;
        wende(z, [{ person: p.id, status: 'uebergeben' }]);
        p.betreut = false;
        for (const m of z.mannschaft) {
          if (m.aufgabe.art !== 'betreuung' || !m.aufgabe.personIds.includes(p.id)) continue;
          const rest = m.aufgabe.personIds.filter((x) => x !== p.id);
          m.aufgabe = rest.length ? { art: 'betreuung', personIds: rest } : { art: 'frei' };
        }
        eingebaut(z, text, rd.typ, 'Übergabe', true, `${rd.typ}: ${p.name} übernommen.`);
      }
      break;
    }
    case 'nachalarm': {
      const typ = z.fz.fahrzeuge.find((f) => f.typ === b.typ);
      if (!typ) break;
      const dauer = z.szenario.kraefte.nachalarm.je[b.typ] ?? z.szenario.kraefte.nachalarm.standard;
      z.nachgefordert.push(b.typ);
      z.fahrzeuge.push({ instanzId: neueId(z, 'f'), typ: b.typ, eintreffen: z.zeit + dauer, vorOrt: false, eigenes: false });
      eingebaut(z, `Nachalarmierung ${b.typ}`, 'Leitstelle', 'Nachalarmierung', true, `Leitstelle: ${b.typ} alarmiert, Eintreffen in ca. ${Math.round(dauer / 60)} min.`);
      break;
    }
    case 'nachalarmRettungsdienst': {
      const n = z.szenario.kraefte.rettungsdienstNachalarm;
      z.nachgefordert.push('RTW');
      z.externe.push({ id: neueId(z, 'rd'), typ: 'RTW', eintreffen: z.zeit + n.eintreffen, vorOrt: false, kapazitaet: n.kapazitaet, belegt: 0 });
      eingebaut(z, 'Nachalarmierung RTW', 'Leitstelle', 'Nachalarmierung', true, `Leitstelle: RTW alarmiert, Eintreffen in ca. ${Math.round(n.eintreffen / 60)} min.`);
      break;
    }
    case 'zurueckziehen': {
      const m = z.mannschaft.find((x) => x.id === b.mitglied);
      if (!m) break;
      const wer = mitgliedName(z, m.id);
      if (m.aufgabe.art === 'betreuung') {
        for (const id of m.aufgabe.personIds) z.personen.find((x) => x.id === id)!.betreut = false;
        m.aufgabe = { art: 'frei' };
        eingebaut(z, `${wer}: Betreuung beenden`, wer, 'Zurückziehen', true, `${wer}: Betreuung beendet, bin frei.`);
      } else if (m.aufgabe.art === 'einsatz') {
        const a = z.auftraege.find((x) => x.id === (m.aufgabe as { auftragId: string }).auftragId)!;
        const unterwegs = zieheZurueck(z, a);
        eingebaut(z, `${a.einheitName}: zurück!`, a.einheitName, 'Zurückziehen', true, unterwegs ? `${a.einheitName}: Verstanden, wir gehen zurück.` : `${a.einheitName}: Auftrag beendet, sind frei.`);
      } else if (m.sicherung && z.sicherheitstrupp) {
        const st = z.sicherheitstrupp;
        const text = `${st.name}: Sicherheitstrupp auflösen`;
        if (innenangriffAktiv(z)) {
          eingebaut(z, text, st.name, 'Zurückziehen', false, `${st.name}: Negativ – ein Trupp ist noch im Innenangriff, wir bleiben in Bereitstellung.`);
          break;
        }
        legeAb(z, st.ids);
        for (const x of z.mannschaft) if (st.ids.includes(x.id)) x.sicherung = false;
        z.sicherheitstrupp = null;
        eingebaut(z, text, st.name, 'Zurückziehen', true, `${st.name}: Sicherheitstrupp aufgelöst.`);
      }
      break;
    }
    case 'druckabfrage': {
      const a = paAuftraege(z).find((x) => x.id === b.auftragId);
      if (!a) break;
      const druck = truppDruck(z, a.einheit);
      a.pa!.abfragen.push({ t: z.zeit, druck });
      a.pa!.naechste = z.zeit + ABFRAGE_S;
      eingebaut(z, `${a.einheitName}: Druckabfrage`, a.einheitName, 'Druckabfrage', true, `${a.einheitName}: Niedrigster Druck ${druck} bar.`);
      break;
    }
    case 'meldung':
      melde(z, b.an, b.aussagen);
      break;
    case 'gehe': {
      const hier = z.szenario.punkte.find((p) => p.id === z.standort)!;
      if (!hier.verbindungen.some((v) => v.ziel === b.punktId)) break;
      z.standort = b.punktId;
      if (!z.besucht.includes(b.punktId)) z.besucht.push(b.punktId);
      protokolliere(z, { art: 'erkundung', punktId: b.punktId });
      break;
    }
    case 'ansprechen': {
      if (!personenAmStandort(z).some((p) => p.id === b.personId)) break;
      const p = z.personen.find((x) => x.id === b.personId)!;
      if (!p.angesprochen) protokolliere(z, { art: 'ansprechen', personId: p.id });
      p.angesprochen = true;
      break;
    }
    case 'untersuchen': {
      if (!hinweiseAmStandort(z).some((h) => h.id === b.hinweisId) || z.untersucht.includes(b.hinweisId)) break;
      z.untersucht.push(b.hinweisId);
      protokolliere(z, { art: 'untersuchen', hinweisId: b.hinweisId });
      break;
    }
    case 'abbruch':
      beende(z, 'abbruch');
      return z;
  }
  merkeHinweise(z);
  merkeSoll(z);
  pruefeEnde(z);
  return z;
}

export function schritt(alt: Zustand, dt: number): Zustand {
  if (alt.beendet || dt <= 0) return alt;
  const z = kopie(alt);
  z.zeit += dt;
  const pause = z.denkpause.aktiv;
  if (!pause) z.verschlechterungszeit += dt;

  for (const f of z.fahrzeuge) {
    if (!f.vorOrt && f.eintreffen <= z.zeit) {
      eintreffen(z, f);
      protokolliere(z, { art: 'eintreffen', was: f.typ });
    }
  }
  for (const e of z.externe) {
    if (!e.vorOrt && e.eintreffen <= z.zeit) {
      e.vorOrt = true;
      protokolliere(z, { art: 'eintreffen', was: e.typ });
    }
  }
  if (z.zugfuehrer && !z.zugfuehrer.vorOrt && z.zugfuehrer.eintreffen <= z.zeit) {
    z.zugfuehrer.vorOrt = true;
    protokolliere(z, { art: 'eintreffen', was: 'Zugführer' });
    protokolliere(z, { art: 'meldung', text: 'Zugführer: Bin an der Einsatzstelle. Bitte Lage und Übergabe!' });
  }
  if (z.wasserModus) verbraucheWasser(z, dt, (a) => zieheZurueck(z, a));
  for (const a of z.auftraege) {
    if (a.status !== 'laeuft' || a.ende > z.zeit) continue;
    const aktion = z.szenario.aktionen.find((x) => x.id === a.aktionId)!;
    if (aktion.nachEnde === 'frei') gibFrei(z, a.id, 'erledigt');
    else a.status = 'haelt';
    const weg = aktion.wege.find((w) => w.id === a.weg);
    wende(z, aktion.wirkungen);
    if (z.wasserModus && aktion.wasser === 'versorgung') schliesseVersorgungAn(z, a);
    if (weg?.markerNachRettung) {
      for (const w of aktion.wirkungen) {
        if ('person' in w && 'status' in w && w.status === 'gerettet') z.personen.find((p) => p.id === w.person)!.markerNachRettung = weg.markerNachRettung;
      }
    }
    protokolliere(z, { art: 'rueckmeldung', text: `${a.einheitName}: ${weg?.rueckmeldung ?? aktion.rueckmeldung}` });
  }
  atme(z, dt, (a) => zieheZurueck(z, a));
  if (!pause) {
    for (const r of z.regeln) {
      if (r.ausgeloest) continue;
      const regel = z.szenario.regeln.find((x) => x.id === r.id)!;
      if (!pruefe(regel.wenn, lage(z))) continue;
      r.akkumuliert += dt;
      if (r.akkumuliert >= regel.nachSekunden) {
        r.ausgeloest = true;
        wende(z, regel.wirkungen);
        protokolliere(z, { art: 'verschlechterung', regelId: r.id, grund: regel.grund, wirkungen: regel.wirkungen });
      }
    }
  }
  merkeHinweise(z);
  merkeSoll(z);
  pruefeEnde(z);
  return z;
}

export function setzeDenkpause(alt: Zustand, an: boolean): Zustand {
  if (alt.beendet || alt.denkpause.aktiv === an) return alt;
  const z = kopie(alt);
  if (an) z.denkpause = { aktiv: true, seit: z.zeit };
  else {
    z.denkpausen.push({ von: z.denkpause.seit, bis: z.zeit });
    z.denkpause = { aktiv: false, seit: 0 };
  }
  protokolliere(z, { art: 'denkpause', an });
  return z;
}

export const istBeendet = (z: Zustand): boolean => z.beendet !== null;
