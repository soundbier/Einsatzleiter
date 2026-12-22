import { PERSON_STATUS, type FahrzeugDaten } from './typen.ts';
import { aufloesen, kombinationen, wuerfelVon } from './aufloesen.ts';

export interface Pruefergebnis {
  fehler: string[];
  /** Nicht blockierend, z. B. fehlende Bilder solange es nur die Text-UI gibt */
  hinweise: string[];
}

type O = Record<string, unknown>;

/** Kleiner Helfer: prüft Felder und sammelt Meldungen mit Pfad (z. B. `aktionen[3].wege[0].dauer`). */
class Pruefer {
  fehler: string[] = [];
  hinweise: string[] = [];
  melde(pfad: string, text: string) {
    this.fehler.push(`${pfad}: ${text}`);
  }
  obj(v: unknown, pfad: string): v is O {
    if (v && typeof v === 'object' && !Array.isArray(v)) return true;
    this.melde(pfad, 'Objekt erwartet');
    return false;
  }
  str(o: O, k: string, pfad: string, optional = false): string | undefined {
    const v = o[k];
    if (v === undefined && optional) return undefined;
    if (typeof v === 'string' && v.trim() !== '') return v;
    this.melde(`${pfad}.${k}`, 'Text erwartet');
    return undefined;
  }
  zahl(o: O, k: string, pfad: string, { min = -Infinity, positiv = false, ganz = false, optional = false } = {}): number | undefined {
    const v = o[k];
    if (v === undefined && optional) return undefined;
    if (typeof v !== 'number' || !Number.isFinite(v)) this.melde(`${pfad}.${k}`, 'Zahl erwartet');
    else if (positiv && v <= 0) this.melde(`${pfad}.${k}`, 'Zahl > 0 erwartet');
    else if (v < min) this.melde(`${pfad}.${k}`, `Zahl ≥ ${min} erwartet`);
    else if (ganz && !Number.isInteger(v)) this.melde(`${pfad}.${k}`, 'ganze Zahl erwartet');
    else return v;
    return undefined;
  }
  bool(o: O, k: string, pfad: string, optional = false): boolean | undefined {
    const v = o[k];
    if (v === undefined && optional) return undefined;
    if (typeof v === 'boolean') return v;
    this.melde(`${pfad}.${k}`, 'true/false erwartet');
    return undefined;
  }
  liste(o: O, k: string, pfad: string): unknown[] {
    const v = o[k];
    if (Array.isArray(v)) return v;
    this.melde(`${pfad}.${k}`, 'Liste erwartet');
    return [];
  }
  wahl<T extends string>(o: O, k: string, pfad: string, werte: readonly T[]): T | undefined {
    const v = o[k];
    if (typeof v === 'string' && (werte as readonly string[]).includes(v)) return v as T;
    this.melde(`${pfad}.${k}`, `einer von ${werte.join(', ')} erwartet`);
    return undefined;
  }
  ref(id: unknown, menge: Set<string>, pfad: string, was: string) {
    if (typeof id !== 'string' || !menge.has(id)) this.melde(pfad, `${was} „${String(id)}“ existiert nicht`);
  }
  eindeutig(ids: (string | undefined)[], pfad: string): Set<string> {
    const s = new Set<string>();
    ids.forEach((id, i) => {
      if (id === undefined) return;
      if (s.has(id)) this.melde(`${pfad}[${i}].id`, `ID „${id}“ doppelt`);
      s.add(id);
    });
    return s;
  }
}

// ---------- fahrzeuge.json ----------

export function pruefeFahrzeuge(d: unknown): Pruefergebnis {
  const p = new Pruefer();
  if (!p.obj(d, 'fahrzeuge.json')) return p;
  if (d.schemaVersion !== 1) p.melde('schemaVersion', '1 erwartet');
  const rollen = p.obj(d.rollen, 'rollen') ? new Set(Object.keys(d.rollen as O)) : new Set<string>();
  const mittel = p.obj(d.mittel, 'mittel') ? new Set(Object.keys(d.mittel as O)) : new Set<string>();
  p.liste(d, 'mittelJePerson', '').forEach((m, i) => p.ref(m, mittel, `mittelJePerson[${i}]`, 'Mittel'));
  if (p.obj(d.durchfluss, 'durchfluss')) {
    for (const [m, w] of Object.entries(d.durchfluss as O)) {
      p.ref(m, mittel, `durchfluss.${m}`, 'Mittel');
      if (!p.obj(w, `durchfluss.${m}`)) continue;
      p.zahl(w, 'angriff', `durchfluss.${m}`, { positiv: true });
      p.zahl(w, 'nachloeschen', `durchfluss.${m}`, { positiv: true });
      p.bool(w, 'unsicher', `durchfluss.${m}`, true);
    }
  }

  const liste = p.liste(d, 'fahrzeuge', '');
  const typen: (string | undefined)[] = [];
  liste.forEach((f, i) => {
    const pf = `fahrzeuge[${i}]`;
    if (!p.obj(f, pf)) return;
    typen.push(p.str(f, 'typ', pf));
    p.str(f, 'name', pf);
    p.str(f, 'norm', pf);
    p.bool(f, 'eigenesFahrzeugWaehlbar', pf);
    let mannschaft: number | undefined;
    if (p.obj(f.besatzung, `${pf}.besatzung`)) {
      const b = f.besatzung as O;
      p.zahl(b, 'fuehrer', `${pf}.besatzung`, { min: 0, ganz: true });
      mannschaft = p.zahl(b, 'mannschaft', `${pf}.besatzung`, { min: 0, ganz: true });
      p.bool(b, 'unsicher', `${pf}.besatzung`, true);
    }
    p.ref(f.fuehrerRolle, rollen, `${pf}.fuehrerRolle`, 'Rolle');
    const fr = p.liste(f, 'rollen', pf);
    fr.forEach((r, j) => p.ref(r, rollen, `${pf}.rollen[${j}]`, 'Rolle'));
    if (new Set(fr).size !== fr.length) p.melde(`${pf}.rollen`, 'Rolle doppelt');
    if (mannschaft !== undefined && fr.length !== mannschaft) p.melde(`${pf}.rollen`, `${fr.length} Rollen, Besatzung nennt ${mannschaft}`);
    if (p.obj(f.trupps, `${pf}.trupps`)) {
      for (const [name, t] of Object.entries(f.trupps as O)) {
        if (!Array.isArray(t) || t.length !== 2) p.melde(`${pf}.trupps.${name}`, 'genau 2 Rollen erwartet');
        else t.forEach((r, j) => { if (!fr.includes(r)) p.melde(`${pf}.trupps.${name}[${j}]`, `Rolle „${r}“ ist nicht auf dem Fahrzeug`); });
      }
    }
    p.liste(f, 'mittel', pf).forEach((m, j) => {
      const pm = `${pf}.mittel[${j}]`;
      if (!p.obj(m, pm)) return;
      p.ref(m.id, mittel, `${pm}.id`, 'Mittel');
      p.zahl(m, 'anzahl', pm, { positiv: true, ganz: true });
      p.bool(m, 'unsicher', pm, true);
    });
    if (f.wassertank !== undefined && p.obj(f.wassertank, `${pf}.wassertank`)) {
      p.zahl(f.wassertank as O, 'liter', `${pf}.wassertank`, { positiv: true });
      p.bool(f.wassertank as O, 'unsicher', `${pf}.wassertank`, true);
    }
    p.bool(f, 'pumpe', pf);
  });
  p.eindeutig(typen, 'fahrzeuge');
  return p;
}

// ---------- szenario.json ----------

interface Refs {
  punkte: Set<string>;
  personen: Set<string>;
  bereiche: Set<string>;
  aktionen: Set<string>;
  fahrzeuge: Set<string>;
  hinweise: Set<string>;
  zustaende: string[];
}

function pruefeBedingung(p: Pruefer, b: unknown, pfad: string, r: Refs): void {
  if (!p.obj(b, pfad)) return;
  const k = Object.keys(b);
  const hat = (...s: string[]) => s.every((x) => k.includes(x)) && k.length === s.length;
  if (hat('alle') || hat('eine')) {
    const liste = b[k[0]];
    if (!Array.isArray(liste) || liste.length === 0) p.melde(`${pfad}.${k[0]}`, 'nicht-leere Liste erwartet');
    else liste.forEach((x, i) => pruefeBedingung(p, x, `${pfad}.${k[0]}[${i}]`, r));
  } else if (hat('nicht')) pruefeBedingung(p, b.nicht, `${pfad}.nicht`, r);
  else if (k.includes('person') && k.length === 2) {
    p.ref(b.person, r.personen, `${pfad}.person`, 'Person');
    if ('status' in b) p.wahl(b, 'status', pfad, PERSON_STATUS);
    else if ('betreut' in b) p.bool(b, 'betreut', pfad);
    else if ('aktiv' in b) p.bool(b, 'aktiv', pfad);
    else if ('zustandMindestens' in b) p.wahl(b, 'zustandMindestens', pfad, r.zustaende);
    else p.melde(pfad, 'unbekannte Personen-Bedingung');
  } else if (k.includes('bereich') && k.length === 2) {
    p.ref(b.bereich, r.bereiche, `${pfad}.bereich`, 'Bereich');
    const art = k.find((x) => x !== 'bereich')!;
    if (art === 'gelueftet') p.bool(b, art, pfad);
    else if (['feuerHoechstens', 'feuerMindestens', 'rauchHoechstens', 'rauchMindestens'].includes(art)) p.zahl(b, art, pfad, { min: 0 });
    else p.melde(pfad, `unbekannte Bereichs-Bedingung „${art}“`);
  } else if (hat('aktionLaeuft', 'ueber')) {
    p.ref(b.aktionLaeuft, r.aktionen, `${pfad}.aktionLaeuft`, 'Aktion');
    p.str(b, 'ueber', pfad);
  } else if (hat('aktionLaeuft') || hat('aktionErledigt')) p.ref(b[k[0]], r.aktionen, `${pfad}.${k[0]}`, 'Aktion');
  else if (hat('fahrzeugVorOrt')) p.ref(b.fahrzeugVorOrt, r.fahrzeuge, `${pfad}.fahrzeugVorOrt`, 'Fahrzeugtyp');
  else if (hat('rettungsdienstVorOrt')) p.bool(b, 'rettungsdienstVorOrt', pfad);
  else if (hat('alleBetroffenen')) p.wahl(b, 'alleBetroffenen', pfad, PERSON_STATUS);
  else if (k.length === 1 && ['sicherheitstruppSteht', 'lagemeldung', 'zugfuehrerVorOrt', 'uebergeben'].includes(k[0])) p.bool(b, k[0], pfad);
  else if (hat('nachgefordert')) { if (b.nachgefordert !== 'RTW') p.ref(b.nachgefordert, r.fahrzeuge, `${pfad}.nachgefordert`, 'Fahrzeugtyp'); }
  else if (hat('besucht')) p.ref(b.besucht, r.punkte, `${pfad}.besucht`, 'Punkt');
  else if (hat('untersucht')) p.ref(b.untersucht, r.hinweise, `${pfad}.untersucht`, 'Hinweis');
  else p.melde(pfad, `unbekannte Bedingung {${k.join(', ')}}`);
}

function pruefeWirkung(p: Pruefer, w: unknown, pfad: string, r: Refs): void {
  if (!p.obj(w, pfad)) return;
  const k = Object.keys(w);
  if (k.length === 1 && k[0] === 'meldung') p.str(w, 'meldung', pfad);
  else if (k.includes('person') && k.length === 2) {
    p.ref(w.person, r.personen, `${pfad}.person`, 'Person');
    if ('status' in w) p.wahl(w, 'status', pfad, PERSON_STATUS.slice(1));
    else if ('zustand' in w) p.wahl(w, 'zustand', pfad, r.zustaende);
    else if ('zustandStufe' in w) p.zahl(w, 'zustandStufe', pfad, { ganz: true });
    else if ('aktiv' in w) { if (w.aktiv !== true) p.melde(`${pfad}.aktiv`, 'true erwartet'); }
    else p.melde(pfad, 'unbekannte Personen-Wirkung');
  } else if (k.includes('bereich') && k.length === 2) {
    p.ref(w.bereich, r.bereiche, `${pfad}.bereich`, 'Bereich');
    const art = k.find((x) => x !== 'bereich')!;
    if (art === 'gelueftet') p.bool(w, art, pfad);
    else if (art === 'feuer' || art === 'rauch') p.zahl(w, art, pfad, { min: 0, ganz: true });
    else if (art === 'feuerStufe' || art === 'rauchStufe') p.zahl(w, art, pfad, { ganz: true });
    else p.melde(pfad, `unbekannte Bereichs-Wirkung „${art}“`);
  } else p.melde(pfad, `unbekannte Wirkung {${k.join(', ')}}`);
}

function pruefeBild(p: Pruefer, o: O, pfad: string, dateien?: Set<string>) {
  const bild = p.str(o, 'bild', pfad);
  if (bild !== undefined && dateien && !dateien.has(bild)) p.melde(`${pfad}.bild`, `Datei „${bild}“ fehlt im Szenario-Ordner`);
}

function pruefeBlick(p: Pruefer, o: O, pfad: string, optional = false) {
  p.zahl(o, 'yaw', pfad, { optional });
  p.zahl(o, 'pitch', pfad, { optional });
}

/**
 * Prüft ein Szenario gegen das Schema und querprüft alle Verweise.
 * `dateien`: relative Pfade der Dateien im Szenario-Ordner (für die Bildprüfung).
 */
export function pruefeSzenario(d: unknown, fz: FahrzeugDaten, dateien?: Set<string>): Pruefergebnis {
  const p = new Pruefer();
  if (!p.obj(d, 'szenario')) return p;
  if (d.schemaVersion !== 1) p.melde('schemaVersion', '1 erwartet');
  p.str(d, 'id', '');
  p.str(d, 'titel', '');
  if (p.obj(d.alarm, 'alarm')) for (const k of ['stichwort', 'meldebild', 'adresse']) p.str(d.alarm as O, k, 'alarm');
  if ((d.alarm as O | undefined)?.kalteLage !== undefined) {
    p.liste(d.alarm as O, 'kalteLage', 'alarm').forEach((e, i) => {
      const pf = `alarm.kalteLage[${i}]`;
      if (p.obj(e, pf)) for (const k of ['titel', 'text']) p.str(e as O, k, pf);
    });
  }
  p.zahl(d, 'maxSpielzeit', '', { positiv: true, optional: true });
  const zustaende = p.liste(d, 'zustaende', '').filter((z): z is string => typeof z === 'string');
  if (zustaende.length < 2) p.melde('zustaende', 'mindestens 2 Zustände erwartet');

  const ids = (k: string) => p.eindeutig(p.liste(d, k, '').map((x) => (x && typeof x === 'object' ? ((x as O).id as string) : undefined)), k);
  const mittel = new Set(Object.keys(fz.mittel));
  const r: Refs = {
    punkte: ids('punkte'),
    personen: ids('personen'),
    bereiche: ids('bereiche'),
    aktionen: ids('aktionen'),
    fahrzeuge: new Set(fz.fahrzeuge.map((f) => f.typ)),
    hinweise: d.hinweise === undefined ? new Set() : ids('hinweise'),
    zustaende,
  };
  ids('regeln');

  // Punkte
  const punkte = p.liste(d, 'punkte', '');
  const kanten = new Map<string, string[]>();
  let start: string | undefined;
  let starts = 0;
  punkte.forEach((pt, i) => {
    const pf = `punkte[${i}]`;
    if (!p.obj(pt, pf)) return;
    const id = p.str(pt, 'id', pf);
    p.str(pt, 'name', pf);
    p.str(pt, 'beschreibung', pf);
    pruefeBild(p, pt, pf, dateien);
    if (pt.varianten !== undefined) {
      p.liste(pt, 'varianten', pf).forEach((v, j) => {
        const pv = `${pf}.varianten[${j}]`;
        if (!p.obj(v, pv)) return;
        pruefeBedingung(p, v.wenn, `${pv}.wenn`, r);
        pruefeBild(p, v, pv, dateien);
        if (v.beschreibung !== undefined) p.str(v, 'beschreibung', pv);
      });
    }
    if (p.bool(pt, 'start', pf, true)) {
      starts++;
      start = id;
    }
    p.bool(pt, 'optional', pf, true);
    if (pt.blick !== undefined && p.obj(pt.blick, `${pf}.blick`)) pruefeBlick(p, pt.blick as O, `${pf}.blick`);
    const ziele: string[] = [];
    p.liste(pt, 'verbindungen', pf).forEach((v, j) => {
      const pv = `${pf}.verbindungen[${j}]`;
      if (!p.obj(v, pv)) return;
      p.ref(v.ziel, r.punkte, `${pv}.ziel`, 'Punkt');
      if (v.ziel === id) p.melde(`${pv}.ziel`, 'Verbindung auf sich selbst');
      p.str(v, 'label', pv);
      pruefeBlick(p, v, pv);
      if (typeof v.ziel === 'string') ziele.push(v.ziel);
    });
    if (id) kanten.set(id, ziele);
  });
  if (starts !== 1) p.melde('punkte', `genau ein Startpunkt erwartet (gefunden: ${starts})`);
  if (start) {
    const erreicht = new Set([start]);
    const offen = [start];
    while (offen.length) for (const z of kanten.get(offen.pop()!) ?? []) if (!erreicht.has(z)) erreicht.add(z), offen.push(z);
    for (const id of r.punkte) if (!erreicht.has(id)) p.melde('punkte', `Punkt „${id}“ ist vom Startpunkt aus nicht erreichbar`);
  }

  // Sicherheitstrupp: Pflicht, sobald ein Innenangriff möglich ist
  if (d.sicherheitstrupp !== undefined) {
    if (p.obj(d.sicherheitstrupp, 'sicherheitstrupp')) {
      p.str(d.sicherheitstrupp as O, 'ziel', 'sicherheitstrupp');
      p.ref((d.sicherheitstrupp as O).punkt, r.punkte, 'sicherheitstrupp.punkt', 'Punkt');
    }
  } else if (Array.isArray(d.aktionen) && (d.aktionen as (O | null)[]).some((a) => a?.innenangriff || (Array.isArray(a?.wege) && (a.wege as (O | null)[]).some((w) => w?.innenangriff)))) {
    p.melde('sicherheitstrupp', 'fehlt, obwohl ein Innenangriff möglich ist');
  }

  // Bereiche
  p.liste(d, 'bereiche', '').forEach((b, i) => {
    const pf = `bereiche[${i}]`;
    if (!p.obj(b, pf)) return;
    p.str(b, 'id', pf);
    p.str(b, 'name', pf);
    for (const k of ['feuer', 'rauch']) {
      const v = p.zahl(b, k, pf, { min: 0, ganz: true });
      if (v !== undefined && v > 3) p.melde(`${pf}.${k}`, 'Wert 0–3 erwartet');
    }
    p.bool(b, 'gelueftet', pf);
  });

  // Overlays
  p.liste(d, 'overlays', '').forEach((o, i) => {
    const pf = `overlays[${i}]`;
    if (!p.obj(o, pf)) return;
    p.ref(o.punkt, r.punkte, `${pf}.punkt`, 'Punkt');
    p.wahl(o, 'art', pf, ['rauch', 'feuer', 'gefahr'] as const);
    p.str(o, 'text', pf);
    pruefeBild(p, o, pf, dateien);
    pruefeBlick(p, o, pf);
    p.zahl(o, 'breite', pf, { positiv: true });
    p.zahl(o, 'hoehe', pf, { positiv: true });
    if (o.sichtbarWenn !== null) pruefeBedingung(p, o.sichtbarWenn, `${pf}.sichtbarWenn`, r);
  });

  // Hinweise
  if (d.hinweise !== undefined) {
    p.liste(d, 'hinweise', '').forEach((h, i) => {
      const pf = `hinweise[${i}]`;
      if (!p.obj(h, pf)) return;
      p.str(h, 'id', pf);
      p.ref(h.punkt, r.punkte, `${pf}.punkt`, 'Punkt');
      p.str(h, 'name', pf);
      p.str(h, 'befund', pf);
      p.bool(h, 'wichtig', pf);
      pruefeBlick(p, h, pf);
      if (h.sichtbarWenn !== undefined) pruefeBedingung(p, h.sichtbarWenn, `${pf}.sichtbarWenn`, r);
      if (h.fragen !== undefined) p.liste(h, 'fragen', pf).forEach((f, j) => { if (typeof f !== 'string') p.melde(`${pf}.fragen[${j}]`, 'Text erwartet'); });
    });
  }

  // Personen
  p.liste(d, 'personen', '').forEach((ps, i) => {
    const pf = `personen[${i}]`;
    if (!p.obj(ps, pf)) return;
    p.str(ps, 'id', pf);
    p.str(ps, 'name', pf);
    p.wahl(ps, 'art', pf, ['zeuge', 'betroffener'] as const);
    const status = p.wahl(ps, 'status', pf, PERSON_STATUS);
    p.wahl(ps, 'zustand', pf, zustaende);
    p.bool(ps, 'betreubar', pf);
    p.bool(ps, 'aktiv', pf, true);
    for (const k of ['marker', 'markerNachRettung']) {
      if (ps[k] === undefined) continue;
      if (p.obj(ps[k], `${pf}.${k}`)) {
        p.ref((ps[k] as O).punkt, r.punkte, `${pf}.${k}.punkt`, 'Punkt');
        pruefeBlick(p, ps[k] as O, `${pf}.${k}`);
      }
    }
    if (status && status !== 'verborgen' && ps.marker === undefined) p.melde(`${pf}.marker`, 'sichtbare Person braucht einen Marker');
    p.liste(ps, 'aussagen', pf).forEach((a, j) => {
      const pa = `${pf}.aussagen[${j}]`;
      if (!p.obj(a, pa)) return;
      p.str(a, 'text', pa);
      p.bool(a, 'wichtig', pa);
    });
  });

  // Aktionen
  p.liste(d, 'aktionen', '').forEach((a, i) => {
    const pf = `aktionen[${i}]`;
    if (!p.obj(a, pf)) return;
    for (const k of ['id', 'auftrag', 'ziel', 'rueckmeldung', 'knopf']) p.str(a, k, pf);
    const einheit = p.wahl(a, 'einheit', pf, ['trupp', 'person'] as const);
    const std = p.str(a, 'standardEinheit', pf, true);
    if (std && einheit === 'person') p.melde(`${pf}.standardEinheit`, 'nur bei einheit „trupp“ erlaubt');
    if (std && !fz.fahrzeuge.some((f) => std in f.trupps)) p.melde(`${pf}.standardEinheit`, `Trupp „${std}“ gibt es auf keinem Fahrzeug`);
    if (p.obj(a.mittel, `${pf}.mittel`)) {
      const m = a.mittel as O;
      const opt = p.liste(m, 'optionen', `${pf}.mittel`);
      opt.forEach((x, j) => p.ref(x, mittel, `${pf}.mittel.optionen[${j}]`, 'Mittel'));
      p.liste(m, 'erforderlich', `${pf}.mittel`).forEach((x, j) => {
        p.ref(x, mittel, `${pf}.mittel.erforderlich[${j}]`, 'Mittel');
        if (!opt.includes(x)) p.melde(`${pf}.mittel.erforderlich[${j}]`, `„${String(x)}“ fehlt in optionen`);
      });
    }
    const wege = p.liste(a, 'wege', pf);
    if (wege.length === 0) p.melde(`${pf}.wege`, 'mindestens ein Weg erwartet');
    const wegIds = p.eindeutig(wege.map((w, j) => {
      const pw = `${pf}.wege[${j}]`;
      if (!p.obj(w, pw)) return undefined;
      p.str(w, 'label', pw);
      p.zahl(w, 'dauer', pw, { positiv: true });
      if (w.erforderlich !== undefined) {
        const opt = ((a.mittel as O | undefined)?.optionen as unknown[] | undefined) ?? [];
        p.liste(w, 'erforderlich', pw).forEach((x, n) => {
          p.ref(x, mittel, `${pw}.erforderlich[${n}]`, 'Mittel');
          if (!opt.includes(x)) p.melde(`${pw}.erforderlich[${n}]`, `„${String(x)}“ fehlt in mittel.optionen`);
        });
      }
      if (w.voraussetzung !== undefined) pruefeBedingung(p, w.voraussetzung, `${pw}.voraussetzung`, r);
      for (const k of ['rueckmeldungWennNicht', 'rueckmeldung', 'knopf']) p.str(w, k, pw, true);
      p.bool(w, 'innenangriff', pw, true);
      if (w.markerNachRettung !== undefined && p.obj(w.markerNachRettung, `${pw}.markerNachRettung`)) {
        p.ref((w.markerNachRettung as O).punkt, r.punkte, `${pw}.markerNachRettung.punkt`, 'Punkt');
        pruefeBlick(p, w.markerNachRettung as O, `${pw}.markerNachRettung`);
      }
      if (w.zusatzkraefte !== undefined) {
        p.liste(w, 'zusatzkraefte', pw).forEach((zk, n) => {
          const pz = `${pw}.zusatzkraefte[${n}]`;
          if (!p.obj(zk, pz)) return;
          p.ref(zk.fahrzeug, r.fahrzeuge, `${pz}.fahrzeug`, 'Fahrzeugtyp');
          const typ = fz.fahrzeuge.find((f) => f.typ === zk.fahrzeug);
          if (typ && !typ.rollen.includes(zk.rolle as string)) p.melde(`${pz}.rolle`, `Rolle „${String(zk.rolle)}“ ist nicht auf ${typ.typ}`);
          p.str(zk, 'aufgabe', pz);
        });
      }
      return p.str(w, 'id', pw);
    }), `${pf}.wege`);
    p.ref(a.standardWeg, wegIds, `${pf}.standardWeg`, 'Weg');
    if (a.voraussetzung !== null) pruefeBedingung(p, a.voraussetzung, `${pf}.voraussetzung`, r);
    if (a.rueckmeldungWennNicht !== null) p.str(a, 'rueckmeldungWennNicht', pf);
    p.liste(a, 'wirkungen', pf).forEach((w, j) => pruefeWirkung(p, w, `${pf}.wirkungen[${j}]`, r));
    p.wahl(a, 'nachEnde', pf, ['frei', 'gebunden'] as const);
    p.bool(a, 'innenangriff', pf, true);
    p.bool(a, 'amEingang', pf, true);
    if (a.wasser !== undefined) p.wahl(a, 'wasser', pf, ['verbrauch', 'versorgung'] as const);
    if (a.vorab !== undefined && p.obj(a.vorab, `${pf}.vorab`)) {
      const v = a.vorab as O;
      p.ref(v.mittel, mittel, `${pf}.vorab.mittel`, 'Mittel');
      if (!((a.mittel as O | undefined)?.optionen as unknown[] | undefined)?.includes(v.mittel)) p.melde(`${pf}.vorab.mittel`, `„${String(v.mittel)}“ fehlt in mittel.optionen`);
      p.ref(v.aktion, r.aktionen, `${pf}.vorab.aktion`, 'Aktion');
      if (v.aktion === a.id) p.melde(`${pf}.vorab.aktion`, 'darf nicht auf sich selbst zeigen');
      p.zahl(v, 'dauer', `${pf}.vorab`, { positiv: true });
    }
  });

  // Regeln
  p.liste(d, 'regeln', '').forEach((g, i) => {
    const pf = `regeln[${i}]`;
    if (!p.obj(g, pf)) return;
    p.str(g, 'id', pf);
    pruefeBedingung(p, g.wenn, `${pf}.wenn`, r);
    p.zahl(g, 'nachSekunden', pf, { min: 0 });
    p.liste(g, 'wirkungen', pf).forEach((w, j) => pruefeWirkung(p, w, `${pf}.wirkungen[${j}]`, r));
    p.str(g, 'grund', pf);
  });

  // Kräfte
  if (p.obj(d.kraefte, 'kraefte')) {
    const k = d.kraefte as O;
    p.liste(k, 'alarmiert', 'kraefte').forEach((a, i) => {
      const pf = `kraefte.alarmiert[${i}]`;
      if (!p.obj(a, pf)) return;
      p.ref(a.typ, r.fahrzeuge, `${pf}.typ`, 'Fahrzeugtyp');
      p.zahl(a, 'eintreffen', pf, { min: 0 });
    });
    if (p.obj(k.nachalarm, 'kraefte.nachalarm')) {
      const n = k.nachalarm as O;
      p.zahl(n, 'standard', 'kraefte.nachalarm', { positiv: true });
      if (p.obj(n.je, 'kraefte.nachalarm.je')) {
        for (const [typ, t] of Object.entries(n.je as O)) {
          p.ref(typ, r.fahrzeuge, `kraefte.nachalarm.je.${typ}`, 'Fahrzeugtyp');
          if (typeof t !== 'number' || t <= 0) p.melde(`kraefte.nachalarm.je.${typ}`, 'Zahl > 0 erwartet');
        }
      }
    }
    const rd = p.liste(k, 'rettungsdienst', 'kraefte');
    p.eindeutig(rd.map((x, i) => {
      const pf = `kraefte.rettungsdienst[${i}]`;
      if (!p.obj(x, pf)) return undefined;
      p.str(x, 'typ', pf);
      p.zahl(x, 'eintreffen', pf, { min: 0 });
      p.zahl(x, 'kapazitaet', pf, { positiv: true, ganz: true });
      return p.str(x, 'id', pf);
    }), 'kraefte.rettungsdienst');
    if (p.obj(k.rettungsdienstNachalarm, 'kraefte.rettungsdienstNachalarm')) {
      p.zahl(k.rettungsdienstNachalarm as O, 'eintreffen', 'kraefte.rettungsdienstNachalarm', { positiv: true });
      p.zahl(k.rettungsdienstNachalarm as O, 'kapazitaet', 'kraefte.rettungsdienstNachalarm', { positiv: true, ganz: true });
    }
    if (k.zugfuehrer !== undefined && p.obj(k.zugfuehrer, 'kraefte.zugfuehrer')) p.zahl(k.zugfuehrer as O, 'eintreffen', 'kraefte.zugfuehrer', { positiv: true });
  }

  // Musterlösung und Aussagen für die Lagemeldung
  if (d.soll !== undefined) {
    ids('soll');
    p.liste(d, 'soll', '').forEach((s, i) => {
      const pf = `soll[${i}]`;
      if (!p.obj(s, pf)) return;
      for (const k of ['id', 'text', 'begruendung']) p.str(s, k, pf);
      pruefeBedingung(p, s.erfuellt, `${pf}.erfuellt`, r);
      if (s.ab !== undefined) pruefeBedingung(p, s.ab, `${pf}.ab`, r);
      p.zahl(s, 'bis', pf, { positiv: true });
      if (s.fragen !== undefined) p.liste(s, 'fragen', pf).forEach((f, j) => { if (typeof f !== 'string') p.melde(`${pf}.fragen[${j}]`, 'Text erwartet'); });
    });
  }
  if (d.lagemeldung !== undefined) {
    p.liste(d, 'lagemeldung', '').forEach((a, i) => {
      const pf = `lagemeldung[${i}]`;
      if (!p.obj(a, pf)) return;
      p.str(a, 'text', pf);
      p.bool(a, 'wichtig', pf);
      if (typeof a.wahr !== 'boolean') pruefeBedingung(p, a.wahr, `${pf}.wahr`, r);
    });
  }

  pruefeBedingung(p, d.ende, 'ende', r);
  return p;
}

// ---------- Würfel (Rohform von szenario.json) ----------

const MAX_KOMBINATIONEN = 5000;

/** Prüft Würfelblock, `nurWenn`, `$je` und Platzhalter in der Rohform. */
function pruefeWuerfelangaben(p: Pruefer, d: O): void {
  const wliste = d.wuerfel === undefined ? [] : p.liste(d, 'wuerfel', '');
  const werteVon = new Map<string, Set<string>>();
  const namen = new Set<string>();
  p.eindeutig(wliste.map((w, i) => {
    const pf = `wuerfel[${i}]`;
    if (!p.obj(w, pf)) return undefined;
    const id = p.str(w, 'id', pf);
    const werte = p.liste(w, 'werte', pf);
    if (werte.length < 2) p.melde(`${pf}.werte`, 'mindestens 2 Werte erwartet');
    let ersteTexte: string[] | undefined;
    const ids = p.eindeutig(werte.map((v, j) => {
      const pv = `${pf}.werte[${j}]`;
      if (!p.obj(v, pv)) return undefined;
      p.zahl(v, 'gewicht', pv, { positiv: true, optional: true });
      p.str(v, 'beschreibung', pv, true);
      let texte: string[] = [];
      if (v.texte !== undefined && p.obj(v.texte, `${pv}.texte`)) {
        texte = Object.keys(v.texte as O).sort();
        for (const [k, t] of Object.entries(v.texte as O)) {
          if (!/^[A-Z0-9_]+$/.test(k)) p.melde(`${pv}.texte.${k}`, 'Name aus A–Z, 0–9, _ erwartet');
          if (typeof t !== 'string') p.melde(`${pv}.texte.${k}`, 'Text erwartet');
          namen.add(k);
        }
      }
      if (ersteTexte === undefined) ersteTexte = texte;
      else if (texte.join() !== ersteTexte.join()) p.melde(`${pv}.texte`, `gleiche Platzhalter wie der erste Wert erwartet (${ersteTexte.join(', ')})`);
      return p.str(v, 'id', pv);
    }), `${pf}.werte`);
    if (id && !werteVon.has(id)) werteVon.set(id, ids);
    return id;
  }), 'wuerfel');

  const lauf = (x: unknown, pfad: string, imListe: boolean): void => {
    if (typeof x === 'string') {
      for (const m of x.replace(/\{\{|\}\}/g, '').matchAll(/\{([A-Z0-9_]+)\}/g)) {
        if (!namen.has(m[1])) p.melde(pfad, `unbekannter Platzhalter {${m[1]}}`);
      }
      return;
    }
    if (Array.isArray(x)) return x.forEach((e, i) => lauf(e, `${pfad}[${i}]`, true));
    if (!x || typeof x !== 'object') return;
    const o = x as O;
    if ('$je' in o) {
      const w = o.$je;
      const werte = typeof w === 'string' ? werteVon.get(w) : undefined;
      if (!werte) p.melde(pfad, `unbekannter Würfel „${String(w)}“ in $je`);
      else {
        for (const v of werte) if (!(v in o)) p.melde(pfad, `$je „${w}“ ohne Eintrag für „${v}“`);
        for (const k of Object.keys(o)) if (k !== '$je' && !werte.has(k)) p.melde(pfad, `$je „${w}“ hat keinen Wert „${k}“`);
      }
      for (const [k, v] of Object.entries(o)) if (k !== '$je') lauf(v, pfad, imListe);
      return;
    }
    for (const [k, v] of Object.entries(o)) {
      const pk = pfad ? `${pfad}.${k}` : k;
      if (k === 'nurWenn') {
        if (!imListe) p.melde(pk, 'nur an Listenelementen erlaubt');
        if (!p.obj(v, pk)) continue;
        for (const [w, wert] of Object.entries(v as O)) {
          const werte = werteVon.get(w);
          if (!werte) { p.melde(pk, `unbekannter Würfel „${w}“`); continue; }
          for (const e of Array.isArray(wert) ? wert : [wert]) if (typeof e !== 'string' || !werte.has(e)) p.melde(pk, `Würfel „${w}“ hat keinen Wert „${String(e)}“`);
        }
      } else if (k !== 'wuerfel') lauf(v, pk, false);
    }
  };
  lauf(d, '', false);
  wliste.forEach((w, i) => {
    const werte = (w as O | undefined)?.werte;
    if (Array.isArray(werte)) werte.forEach((v, j) => lauf((v as O | undefined)?.beschreibung, `wuerfel[${i}].werte[${j}].beschreibung`, false));
  });
}

/**
 * Prüft ein Szenario in Rohform (mit `wuerfel`): erst die Würfelangaben, dann jede Kombination
 * aufgelöst mit `pruefeSzenario`. Fehler einer Kombination beginnen mit `[würfel=wert, …] `.
 */
export function pruefeSzenarioRoh(d: unknown, fz: FahrzeugDaten, dateien?: Set<string>): Pruefergebnis {
  const wuerfel = wuerfelVon(d);
  const p = new Pruefer();
  if (d && typeof d === 'object' && !Array.isArray(d)) pruefeWuerfelangaben(p, d as O);
  if (p.fehler.length) return p;
  if (!(d && typeof d === 'object' && 'wuerfel' in d)) return pruefeSzenario(d, fz, dateien);
  const anzahl = wuerfel.reduce((n, w) => n * w.werte.length, 1);
  if (anzahl > MAX_KOMBINATIONEN) {
    p.melde('wuerfel', `zu viele Kombinationen (${anzahl}, höchstens ${MAX_KOMBINATIONEN})`);
    return p;
  }
  const gesehen = new Set<string>();
  for (const k of kombinationen(wuerfel)) {
    const r = pruefeSzenario(aufloesen(d, { fest: k }).szenario, fz, dateien);
    const praefix = `[${Object.entries(k).map(([w, v]) => `${w}=${v}`).join(', ')}] `;
    for (const f of r.fehler) if (!gesehen.has(f)) gesehen.add(f), p.fehler.push(praefix + f);
    for (const h of r.hinweise) if (!gesehen.has(h)) gesehen.add(h), p.hinweise.push(praefix + h);
  }
  return p;
}
