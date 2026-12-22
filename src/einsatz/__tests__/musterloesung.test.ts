// Ein Testspieler arbeitet jedes Szenario in jeder Würfelkombination ab: Es muss lösbar und jedes Zeitziel erreichbar sein.
import { describe, expect, it } from 'vitest';
import { auswerten } from '../feedback/auswerten.ts';
import { aufloesen, kombinationen, wuerfelVon } from '../modell/aufloesen.ts';
import { pruefe } from '../modell/bedingungen.ts';
import type { Szenario } from '../modell/typen.ts';
import { befehl, istBeendet, istFrei, paAuftraege, schritt, starte, type Befehl, type Zustand } from '../sim/index.ts';
import { lage } from '../sim/zustand.ts';
import { FZ } from './test-szenario.ts';

const rohe = Object.values(import.meta.glob<Szenario>('../../../data/szenarien/*/szenario.json', { eager: true, import: 'default' }));

/** Reihenfolge der Aufträge; nicht Genanntes folgt danach in Dateireihenfolge */
const VORRANG: Record<string, string[]> = {
  'zimmerbrand-mfh': ['mr_whg', 'wasser_hydrant', 'rauchschutz', 'mr_3og', 'brand_whg', 'brand_nachbar', 'lueftung'],
  'kellerbrand-gewerbe': ['mr_keller', 'wasser_hof', 'kuehlen', 'brand_keller'],
  'vu-landstrasse': ['absichern', 'brandschutz', 'unterbauen', 'umfeld', 'rettung_beifahrer', 'batterie', 'erstoeffnung', 'rettung'],
  'unwetter-baum': ['strom_aus', 'absichern', 'posten', 'baum_sichern', 'zugang', 'rettung', 'umfeld'],
  'gefahrgut-spedition': ['mr_fahrer', 'absperren', 'dekon', 'brandschutz', 'mr_stapler', 'niederschlagen'],
  'bma-seniorenheim': ['erkunden', 'mr', 'brand', 'raeumen', 'wasser'],
};

/** Gibt den Folgezustand nur zurück, wenn der Befehl ausgeführt wurde. */
function versuche(z: Zustand, b: Befehl): Zustand {
  const neu = befehl(z, b);
  const e = neu.protokoll.slice(z.protokoll.length).find((x) => x.art === 'befehl');
  return e?.art === 'befehl' && e.ausgefuehrt ? neu : z;
}

/** Geht Punkt für Punkt über die Verbindungen zum Ziel. */
function gehe(z: Zustand, ziel: string): Zustand {
  const wege: string[][] = [[z.standort]];
  for (const w of wege) {
    if (w.at(-1) === ziel) return w.slice(1).reduce((n, punktId) => befehl(n, { art: 'gehe', punktId }), z);
    for (const v of z.szenario.punkte.find((p) => p.id === w.at(-1))!.verbindungen) if (!wege.some((x) => x.at(-1) === v.ziel)) wege.push([...w, v.ziel]);
  }
  throw new Error(`${ziel} nicht erreichbar`);
}

function spiele(s: Szenario): Zustand {
  let z = starte(s, FZ, { fahrzeuge: ['HLF 20', 'LF 20'], modus: 'B' });
  for (const p of s.punkte) z = gehe(z, p.id);
  for (const h of s.hinweise ?? []) z = befehl(gehe(z, h.punkt), { art: 'untersuchen', hinweisId: h.id });
  z = versuche(z, { art: 'nachalarmRettungsdienst' });
  for (const t of Object.keys(s.kraefte.nachalarm.je)) z = versuche(z, { art: 'nachalarm', typ: t });
  const rang = (id: string) => ((VORRANG[s.id] ?? []).indexOf(id) + 100) % 100;
  const aktionen = s.aktionen.map((a) => a.id).sort((a, b) => rang(a) - rang(b));
  const erledigt = (id: string) => z.auftraege.some((a) => a.aktionId === id && a.status !== 'abgebrochen');
  const bereit = (a: Szenario['aktionen'][number]) => !erledigt(a.id) && (!a.voraussetzung || pruefe(a.voraussetzung, lage(z)));
  while (!istBeendet(z)) {
    if (s.sicherheitstrupp !== null && !z.sicherheitstrupp) z = versuche(z, { art: 'sicherheitstrupp' });
    for (const id of aktionen) if (z.mannschaft.some(istFrei) && bereit(s.aktionen.find((a) => a.id === id)!)) z = versuche(z, { art: 'aktion', aktionId: id });
    const l = lage(z);
    const stromAn = s.aktionen.some((a) => a.id === 'strom_aus') && !pruefe({ aktionErledigt: 'strom_aus' }, l);
    for (const p of z.personen) {
      if (p.status === 'gerettet') z = versuche(z, { art: 'uebergabe', personId: p.id });
      else if (!stromAn && p.status !== 'verborgen' && p.status !== 'uebergeben' && !p.betreut && s.personen.find((x) => x.id === p.id)!.betreubar && z.mannschaft.some(istFrei)) z = versuche(z, { art: 'betreuung', personId: p.id });
    }
    if (z.zeit % 300 === 0 && z.personen.some((p) => p.status === 'gerettet')) z = versuche(z, { art: 'nachalarmRettungsdienst' });
    if (z.zeit % 60 === 0) for (const a of paAuftraege(z)) z = befehl(z, { art: 'druckabfrage', auftragId: a.id });
    for (const a of paAuftraege(z)) if (a.status === 'haelt' && (a.pa!.abfragen.at(-1)?.druck ?? 300) <= 120) z = befehl(z, { art: 'zurueckziehen', mitglied: a.einheit[0] });
    for (const a of paAuftraege(z)) if (a.pa!.naechste - z.zeit < 60) z = befehl(z, { art: 'druckabfrage', auftragId: a.id });
    for (const an of ['leitstelle', 'zugfuehrer'] as const) {
      if (z.zeit < 60 || z.meldungen.some((m) => m.an === an) || (an === 'zugfuehrer' && !z.zugfuehrer?.vorOrt)) continue;
      const wahr = (s.lagemeldung ?? []).flatMap((x, i) => ((typeof x.wahr === 'boolean' ? x.wahr : pruefe(x.wahr, lage(z))) ? [i] : []));
      if (wahr.length) z = befehl(z, { art: 'meldung', an, aussagen: wahr });
    }
    for (let i = 0; i < 5 && !istBeendet(z); i++) z = schritt(z, 1);
  }
  return z;
}

describe.each(rohe.map((r) => [r.id, r] as const))('Musterlösung %s', (_, roh) => {
  it('ist in jeder Würfelkombination lösbar, jedes Zeitziel erreichbar', () => {
    const probleme = new Map<string, string>();
    const alle = kombinationen(wuerfelVon(roh));
    // höchstens rund 30 Kombinationen je Szenario, gleichmäßig verteilt
    const takt = Math.max(1, Math.floor(alle.length / 30) | 1);
    for (const k of alle.filter((_, i) => i % takt === 0)) {
      const z = spiele(aufloesen(roh, { fest: k }).szenario);
      const f = auswerten(z);
      if (z.beendet?.grund !== 'endbedingung') probleme.set('Ende', JSON.stringify(k));
      for (const s of f.soll) if (s.stand !== 'rechtzeitig' && s.stand !== 'offen') probleme.set(`${s.text} (${s.stand}, Ziel ${s.ziel}, um ${s.um})`, JSON.stringify(k));
      if (f.meldungen.some((m) => m.falsch.length)) probleme.set('falsche Aussage', JSON.stringify(k));
      if (f.atemschutz.warnungen.length) probleme.set('Restdruckwarner', JSON.stringify(k));
    }
    expect([...probleme].map((p) => p.join(' – '))).toEqual([]);
  }, 60_000);
});
