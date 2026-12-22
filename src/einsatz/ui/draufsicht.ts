// Draufsicht in Spieloptik. Positionen der Einheiten werden aus den Aufträgen abgeleitet (reine Anzeige, die Simulation kennt keine Orte).
import { esc } from '../../shared/html.ts';
import { pruefe } from '../modell/bedingungen.ts';
import type { Lageplan, Ort } from '../modell/typen.ts';
import { einheitName, fahrzeugName } from '../sim/mannschaft.ts';
import { lage, personMarker, type Zustand } from '../sim/zustand.ts';

/** Laufgeschwindigkeit in Planeinheiten je Sekunde */
const TEMPO = 4;

export interface Figur {
  id: string;
  text: string;
  art: 'trupp' | 'sicherung' | 'person';
  ort: Ort;
  /** im Gebäude: Position nur angenommen */
  innen: boolean;
  /** im Untergeschoss */
  keller?: boolean;
  laeuft?: boolean;
  /** Anteil des Auftrags, 0–1 */
  fortschritt?: number;
  /** unter Pressluftatmer */
  pa?: boolean;
}

export interface Schlauch {
  weg: Ort[];
  /** führt Wasser zum Rohr (C) oder zum Fahrzeug (B, Versorgung) */
  art: 'angriff' | 'versorgung';
}

const abstand = (a: Ort, b: Ort) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const laenge = (weg: Ort[]) => weg.slice(1).reduce((s, p, i) => s + abstand(weg[i], p), 0);

/** Teilstück des Streckenzugs bis `strecke`; der letzte Punkt ist die aktuelle Position. */
function bis(weg: Ort[], strecke: number): Ort[] {
  for (let i = 1; i < weg.length; i++) {
    const d = abstand(weg[i - 1], weg[i]);
    if (strecke < d) {
      const t = Math.max(0, strecke) / d;
      return [...weg.slice(0, i), [weg[i - 1][0] + (weg[i][0] - weg[i - 1][0]) * t, weg[i - 1][1] + (weg[i][1] - weg[i - 1][1]) * t]];
    }
    strecke -= d;
  }
  return weg;
}

const umriss = (f: Lageplan['flaechen'][number]): Ort[] => f.umriss ?? [[f.x, f.y], [f.x + f.breite, f.y], [f.x + f.breite, f.y + f.hoehe], [f.x, f.y + f.hoehe]];

/** Punkt im Vieleck (Strahlverfahren) */
function imVieleck(ecken: Ort[], [x, y]: Ort): boolean {
  let drin = false;
  ecken.forEach(([x1, y1], i) => {
    const [x2, y2] = ecken[(i + 1) % ecken.length];
    if (y1 > y !== y2 > y && x < x1 + ((y - y1) / (y2 - y1)) * (x2 - x1)) drin = !drin;
  });
  return drin;
}

const istInnen = (plan: Lageplan, ort: Ort) => plan.flaechen.some((f) => f.art === 'gebaeude' && imVieleck(umriss(f), ort));

/** Einheiten, Personen und verlegte Schläuche zum aktuellen Zeitpunkt. */
function szene(z: Zustand): { figuren: Figur[]; schlaeuche: Schlauch[] } {
  const plan = z.szenario.lageplan;
  if (!plan) return { figuren: [], schlaeuche: [] };
  const stellplatz = (fz: string): Ort => plan.stellplaetze[z.fahrzeuge.findIndex((f) => f.instanzId === fz) % plan.stellplaetze.length];
  const figur = (id: string, text: string, art: Figur['art'], ort: Ort, mehr: Partial<Figur> = {}): Figur => ({ id, text, art, ort, innen: istInnen(plan, ort), ...mehr });

  // je Einheit zählt nur der jüngste Auftrag
  const trupps = new Map<string, Figur>();
  const schlaeuche: Schlauch[] = [];
  for (const a of z.auftraege) {
    if (!a.einheit.length) continue;
    const id = a.einheit.join('+');
    const ziel = plan.wege[`${a.aktionId}/${a.weg}`] ?? plan.wege[a.aktionId];
    if (!ziel || a.status === 'abgebrochen') {
      trupps.delete(id);
      continue;
    }
    const weg = [stellplatz(z.mannschaft.find((m) => m.id === a.einheit[0])!.fahrzeug), ...ziel];
    const gesamt = laenge(weg);
    const aktion = z.szenario.aktionen.find((x) => x.id === a.aktionId)!;
    const rettung = aktion.wirkungen.some((w) => 'status' in w && w.status === 'gerettet');
    // Hinweg; Rückweg nach Auftragsende (Rettung: schon vor Ende, damit sie mit der Person draußen ankommen)
    const zurueckAb = rettung ? Math.max(a.ende - gesamt / TEMPO, (a.start + a.ende) / 2) : a.status === 'erledigt' ? a.ende : Infinity;
    const tempo = rettung ? gesamt / Math.max(a.ende - zurueckAb, 1) : TEMPO;
    const hin = z.zeit < zurueckAb;
    const strecke = hin ? Math.min(gesamt, (z.zeit - a.start) * TEMPO) : gesamt - (z.zeit - zurueckAb) * tempo;
    const teil = bis(weg, strecke);
    // Schlauch beginnt am befohlenen Fahrzeug, auch wenn der Trupp von einem anderen kommt
    const ab = a.fahrzeug ? stellplatz(a.fahrzeug) : weg[0];
    const leitung = (w: Ort[]): Ort[] => [ab, ...w.slice(1)];
    if (aktion.wasser === 'versorgung') schlaeuche.push({ weg: leitung(a.status === 'erledigt' ? weg : teil), art: 'versorgung' });
    else if (aktion.wasser === 'verbrauch' && a.status !== 'erledigt') schlaeuche.push({ weg: leitung(teil), art: 'angriff' });
    if (strecke <= 0 && a.status === 'erledigt') trupps.delete(id);
    else {
      trupps.set(id, figur(id, einheitName(z, a.einheit), 'trupp', teil.at(-1)!, {
        laeuft: strecke > 0 && (hin ? strecke < gesamt : true),
        fortschritt: a.status === 'laeuft' ? Math.min(1, (z.zeit - a.start) / Math.max(a.ende - a.start, 1)) : undefined,
        pa: 'pa' in a.mittel,
        keller: !!plan.keller?.aktionen.includes(a.aktionId) && istInnen(plan, teil.at(-1)!),
      }));
    }
  }

  const aus = [...trupps.values()];
  if (z.sicherheitstrupp && !z.sicherheitstrupp.ids.some((i) => z.mannschaft.find((m) => m.id === i)?.aufgabe.art === 'einsatz')) {
    aus.push(figur('sicherung', `Sicherung: ${z.sicherheitstrupp.name}`, 'sicherung', plan.punkte[z.szenario.sicherheitstrupp!.punkt], { pa: true }));
  }
  for (const p of z.szenario.personen) {
    const st = z.personen.find((x) => x.id === p.id)!;
    const punkt = personMarker(st, p)?.punkt;
    // nur, was der Gruppenführer schon weiß: gerettet oder am besuchten Standort gesehen
    if (!punkt || !st.aktiv || st.status === 'verborgen' || st.status === 'uebergeben') continue;
    if (st.status !== 'gerettet' && !z.besucht.includes(punkt)) continue;
    aus.push(figur(p.id, p.name, 'person', plan.punkte[punkt]));
  }
  return { figuren: aus, schlaeuche };
}

export const figuren = (z: Zustand): Figur[] => szene(z).figuren;

// ---------- Zeichnen ----------

const rechteck = (x: number, y: number, b: number, h: number, fill: string, mehr = '') => `<rect x="${x}" y="${y}" width="${b}" height="${h}" fill="${fill}" ${mehr}/>`;
const kreis = (x: number, y: number, r: number, fill: string, mehr = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${mehr}/>`;

const vieleck = (ecken: Ort[], fill: string, mehr = '') => `<polygon points="${ecken.join(' ')}" fill="${fill}" ${mehr}/>`;

function flaeche(f: Lageplan['flaechen'][number]): string {
  const { x, y, breite: b, hoehe: h } = f;
  if (f.art === 'gebaeude') {
    return vieleck(umriss(f), '#000', 'opacity=".35" transform="translate(1.4 1.6)"') + vieleck(umriss(f), 'url(#ds-boden)');
  }
  let s = rechteck(x, y, b, h, `url(#ds-${f.art})`);
  if (f.art === 'strasse' && b > h) s += `<line x1="${x}" y1="${y + h / 2}" x2="${x + b}" y2="${y + h / 2}" stroke="#d9dee6" stroke-width=".35" stroke-dasharray="3 2.5" opacity=".55"/>`;
  if (f.art === 'weg') s += rechteck(x, y, b, h, 'none', 'stroke="#c9ced6" stroke-width=".25" opacity=".35"');
  return s;
}

function objekt(o: Lageplan['objekte'][number]): string {
  const [x, y] = o.ort;
  const g = (inhalt: string) => `<g transform="translate(${x} ${y}) rotate(${o.dreh ?? 0})">${inhalt}</g>`;
  const schatten = (b: number, h: number) => rechteck(-b / 2 + 0.7, -h / 2 + 0.8, b, h, '#000', 'opacity=".35" rx="1"');
  switch (o.art) {
    case 'auto':
      return g(schatten(9, 4.4) + rechteck(-4.5, -2.2, 9, 4.4, o.farbe ?? '#667', 'rx="1.3" stroke="#10131a" stroke-width=".2"')
        + rechteck(-2.2, -1.8, 4.6, 3.6, '#1c2533', 'rx=".8"') + rechteck(-1.3, -1.7, 2.6, 3.4, o.farbe ?? '#667', 'rx=".4"') + rechteck(3.9, -1.7, 0.5, 0.9, '#fde68a') + rechteck(3.9, 0.8, 0.5, 0.9, '#fde68a'));
    case 'baum':
      return g(kreis(1, 1.2, 3.6, '#000', 'opacity=".3"') + kreis(0, 0, 3.5, '#24512f') + kreis(-1, -0.8, 2.3, '#2f6a3b') + kreis(0.9, -1.1, 1.4, '#3d8049'));
    case 'busch':
      return g(kreis(-1, 0, 1.5, '#24512f') + kreis(0.8, -0.2, 1.7, '#2f6a3b') + kreis(2, 0.3, 1.1, '#24512f'));
    case 'container':
      return g(schatten(5.6, 3.6) + rechteck(-2.8, -1.8, 5.6, 3.6, '#3b5b4a', 'rx=".4"') + rechteck(-2.4, -1.4, 4.8, 1.2, '#4c725e'));
    case 'hydrant':
      return g(kreis(0, 0, 2.6, 'none', 'class="ds-puls" stroke="#60a5fa" stroke-width=".3"') + rechteck(-1.6, -0.45, 3.2, 0.9, '#b91c1c', 'rx=".3"') + kreis(0, 0, 1.1, '#ef4444', 'stroke="#7f1d1d" stroke-width=".3"') + kreis(0, 0, 0.35, '#fecaca'));
    case 'schacht':
      return g(rechteck(-3, -1, 6, 2, '#1a1d23', 'stroke="#8a919c" stroke-width=".3"') + [-2, -1, 0, 1, 2].map((i) => rechteck(i - 0.12, -1, 0.24, 2, '#8a919c')).join(''));
    case 'tuer':
      return g(rechteck(-1.8, -0.55, 3.6, 1.1, '#8b5a2b', 'stroke="#3f2a14" stroke-width=".25"'));
    case 'treppe': {
      const [b, h] = [o.breite ?? 5, o.hoehe ?? 4];
      return g(rechteck(-b / 2, -h / 2, b, h, '#b4bac2', 'stroke="#3a3f47" stroke-width=".25"')
        + Array.from({ length: 5 }, (_, i) => rechteck(-b / 2, -h / 2 + ((i + 1) * h) / 6, b, 0.22, '#3a3f47')).join(''));
    }
    case 'tor':
      return g(rechteck(-(o.breite ?? 4) / 2, -0.7, o.breite ?? 4, 1.4, '#c3c8cf', 'stroke="#3a3f47" stroke-width=".25"') + rechteck(-(o.breite ?? 4) / 2, -0.1, o.breite ?? 4, 0.2, '#6b7280'));
    case 'schrank':
      return g(rechteck(-1.6, -0.5, 3.2, 1.2, '#7c8794', 'stroke="#2b3038" stroke-width=".25"') + rechteck(-0.3, -0.3, 0.6, 0.8, '#facc15'));
    case 'wandhydrant':
      return g(rechteck(-0.45, -1.5, 0.9, 3, '#dc2626', 'stroke="#7f1d1d" stroke-width=".2"'));
    case 'sammelplatz':
      return g(rechteck(-1.8, -1.8, 3.6, 3.6, '#15803d', 'rx=".4" stroke="#fff" stroke-width=".3"') + '<text y=".65" fill="#fff" font-size="1.8">SP</text>');
  }
}

/** Dach als eigene Ebene: blendet aus, sobald Einheiten im Gebäude sind. */
function dach(f: Lageplan['flaechen'][number]): string {
  const { x, y, breite: b, hoehe: h } = f;
  if (f.dach === 'flach') return `<g class="ds-dach">${vieleck(umriss(f), 'url(#ds-flachdach)')}</g>`;
  return `<g class="ds-dach">${rechteck(x, y, b, h, 'url(#ds-dach)')}${rechteck(x, y, b, h / 2, '#fff', 'opacity=".07"')}
    <line x1="${x}" y1="${y + h / 2}" x2="${x + b}" y2="${y + h / 2}" stroke="#2a1512" stroke-width=".5" opacity=".6"/>
    ${[0.18, 0.7].map((a) => rechteck(x + b * a, y + h * 0.18, 4, 3, '#7f8b99', 'stroke="#2b3038" stroke-width=".4"')).join('')}
    ${rechteck(x + b * 0.44, y + h * 0.6, 2.2, 2.2, '#54585f', 'stroke="#22252b" stroke-width=".4"')}</g>`;
}

function linie(l: NonNullable<Lageplan['linien']>[number]): string {
  const zug = (farbe: string, breite: number, striche: string) => `<polyline points="${l.punkte.join(' ')}" fill="none" stroke="${farbe}" stroke-width="${breite}" stroke-dasharray="${striche}"/>`;
  return l.art === 'zaun' ? zug('#20242b', 0.5, 'none') + zug('#c5cbd3', 0.9, '.3 1.4') : zug('#e5e7eb', 0.3, '1.2 .8');
}

const kellerBild = (plan: Lageplan) => plan.keller!.raeume.map((r) =>
  `${rechteck(r.x, r.y, r.breite, r.hoehe, '#2c313a', 'stroke="#c9b99b" stroke-width=".5"')}<text class="ds-ortstext"${r.breite < 7 && r.hoehe <= 2 * r.breite ? ' style="font-size:1.1px"' : ''} x="${r.x + r.breite / 2}" y="${r.y + r.hoehe / 2 + 0.6}"${r.hoehe > 2 * r.breite ? ` transform="rotate(-90 ${r.x + r.breite / 2} ${r.y + r.hoehe / 2})"` : ''}>${esc(r.text)}</text>`).join('');

function fahrzeugBild(typ: string): string {
  const rtw = /RTW|NEF/.test(typ);
  const dlk = typ.startsWith('DLK');
  const b = dlk || /LF 20|HLF|TLF/.test(typ) ? 15 : /ELW|TSF|MTF/.test(typ) || rtw ? 11 : 13;
  const farbe = rtw ? '#f4f4f5' : '#d01f26';
  const l = -b / 2;
  return rechteck(l + 0.9, -2.6, b, 6.2, '#000', 'opacity=".4" rx="1"')
    + [l + 2, -l - 4].map((x) => rechteck(x, -3.6, 2.6, 7.2, '#0b0d11', 'rx=".6"')).join('')
    + rechteck(l, -3.1, b, 6.2, farbe, 'rx=".9" stroke="#3b0a0c" stroke-width=".25"')
    + rechteck(-l - 3.6, -2.8, 3.2, 5.6, rtw ? '#dc2626' : '#a8151b', 'rx=".6"') + rechteck(-l - 1.2, -2.5, 0.9, 5, '#9fd3f5', 'rx=".3"')
    + rechteck(l, -3.1, b, 0.55, rtw ? '#dc2626' : '#fde047') + rechteck(l, 2.55, b, 0.55, rtw ? '#dc2626' : '#fde047')
    + (dlk
      ? `<g stroke="#e5e7eb" stroke-width=".35" fill="none"><path d="M${l - 1} -1.2H${-l - 2}M${l - 1} 1.2H${-l - 2}${Array.from({ length: 9 }, (_, i) => `M${l + i * 1.5} -1.2v2.4`).join('')}"/></g>`
      : rechteck(l + 1, -2, b - 6, 4, '#8f1117', 'rx=".4"') + (rtw ? rechteck(-1.6, -0.5, 3, 1, '#dc2626') + rechteck(-0.6, -1.5, 1, 3, '#dc2626') : rechteck(l + 1.6, -1.1, b - 7.2, 0.5, '#cbd5e1') + rechteck(l + 1.6, 0.6, b - 7.2, 0.5, '#cbd5e1')))
    + [-2.4, 1.2].map((y) => `<g class="ds-blau">${kreis(-l - 3, y + 0.6, 2.2, '#3b82f6', 'opacity=".35"')}${rechteck(-l - 3.5, y, 1, 1.2, '#60a5fa', 'rx=".3"')}</g>`).join('');
}

/** Einsatzkraft von oben: Schultern, Helm, ggf. Pressluftatmer. */
const mann = (x: number, helm: string, pa: boolean) => `<g transform="translate(${x} 0)"><g class="ds-mann">
  <ellipse rx="1.35" ry=".95" cy=".25" fill="#1f2a44" stroke="#05070b" stroke-width=".2"/>
  <path d="M-1.2 .45Q0 1.15 1.2 .45" fill="none" stroke="#d9f99d" stroke-width=".28"/>
  ${pa ? rechteck(-0.55, 0.45, 1.1, 1.35, '#9ca3af', 'rx=".5" stroke="#1f2937" stroke-width=".18"') : ''}
  ${kreis(0, -0.15, 0.85, helm, 'stroke="#05070b" stroke-width=".18"')}${kreis(-0.25, -0.4, 0.25, '#fff', 'opacity=".75"')}</g></g>`;

const FARBE = { trupp: '#fb923c', sicherung: '#60a5fa', person: '#4ade80' };

function figurBild(f: Figur): string {
  const schatten = `<ellipse cx=".5" cy=".8" rx="${f.art === 'person' ? 1.6 : 2.9}" ry="1.4" fill="#000" opacity=".4"/>`;
  const ring = `<ellipse rx="${f.art === 'person' ? 2.1 : 3.3}" ry="2.2" fill="none" stroke="${FARBE[f.art]}" stroke-width=".3" opacity=".9"/>`;
  if (f.art === 'person') {
    return schatten + ring + kreis(0, 0, 2.2, 'none', `class="ds-puls" stroke="${FARBE.person}" stroke-width=".3"`)
      + `<ellipse rx="1.3" ry=".9" cy=".3" fill="#16a34a" stroke="#05070b" stroke-width=".2"/>${kreis(0, -0.2, 0.75, '#f1c9a5', 'stroke="#05070b" stroke-width=".18"')}`;
  }
  const helm = f.art === 'sicherung' ? '#60a5fa' : '#e9f542';
  return schatten + ring + mann(-1.35, helm, !!f.pa) + mann(1.35, helm, !!f.pa);
}

const schildBreite = (text: string) => text.length * 0.92 + 2;

function schild(f: Figur, y: number): string {
  const b = schildBreite(f.text);
  return `<g class="ds-schild" transform="translate(0 ${y})"><rect x="${-b / 2}" y="-1.6" width="${b}" height="2.5" rx=".6" stroke="${FARBE[f.art]}"/>
    <text y=".2">${esc(f.text)}</text>
    ${f.fortschritt === undefined ? '' : rechteck(-b / 2, 1.1, b, 0.55, '#0b0e14') + rechteck(-b / 2, 1.1, b * f.fortschritt, 0.55, FARBE[f.art])}</g>`;
}

function effekt(e: Lageplan['effekte'][number]): string {
  const [x, y] = e.ort;
  if (e.art === 'feuer') {
    return `<g transform="translate(${x} ${y})">${kreis(0, 0, 6, 'url(#ds-glut)')}${[-2, 0, 2].map((dx, i) =>
      `<g transform="translate(${dx} 0)"><path class="ds-flamme" style="animation-delay:${-i * 0.17}s" d="M0-2.6C1.4-1 1.7.2 1 1.2 .4 2-.4 2-1 1.2-1.7.2-.9-.8 0-2.6Z" fill="#f97316"/><path class="ds-flamme" d="M0-.9C.8 0 .8.7.4 1.2-.1 1.6-.7 1.2-.6.5Z" fill="#fde047"/></g>`).join('')}</g>`;
  }
  return `<g transform="translate(${x} ${y})">${[0, 1, 2, 3, 4].map((i) => kreis((i % 2) - 0.5, 0, 2.6, 'url(#ds-rauch)', `class="ds-qualm" style="animation-delay:${-i * 0.8}s"`)).join('')}</g>`;
}

const muster = (id: string, grund: string, inhalt: string, g = 6) => `<pattern id="ds-${id}" width="${g}" height="${g}" patternUnits="userSpaceOnUse">${rechteck(0, 0, g, g, grund)}${inhalt}</pattern>`;
const DEFS = `<defs>
  ${muster('strasse', '#3a3f47', kreis(1, 2, 0.18, '#4b515b') + kreis(4, 4.5, 0.22, '#30343b') + kreis(5, 1, 0.12, '#565d68'))}
  ${muster('rasen', '#3f6b3a', `<path d="M1 2l.3-.9.3.9M4 5l.3-.9.3.9M5 1.6l.2-.6.2.6" stroke="#5c8f4c" stroke-width=".2" fill="none"/>` + kreis(2.5, 4, 0.5, '#365e33'))}
  ${muster('weg', '#6f747c', `<path d="M0 3H6M3 0V3M0 0H6M1 3V6" stroke="#5b6068" stroke-width=".18"/>`)}
  ${muster('boden', '#b9a584', `<path d="M0 0H4M0 0V4" stroke="#9d8a6c" stroke-width=".25"/>`, 4)}
  ${muster('dach', '#8c3b2e', `<path d="M0 0H4M0 2H4M1 0V2M3 2V4" stroke="#6b2a20" stroke-width=".3"/>`, 4)}
  ${muster('flachdach', '#6d727a', `<path d="M0 0V6" stroke="#5a5f67" stroke-width=".5"/>` + kreis(3, 3, 0.15, '#868c95'))}
  <radialGradient id="ds-rauch"><stop offset="0" stop-color="#2b2e33" stop-opacity=".95"/><stop offset=".6" stop-color="#4a4e55" stop-opacity=".7"/><stop offset="1" stop-color="#6b7079" stop-opacity="0"/></radialGradient>
  <radialGradient id="ds-glut"><stop offset="0" stop-color="#ffb347" stop-opacity=".75"/><stop offset="1" stop-color="#ff5a1f" stop-opacity="0"/></radialGradient>
  <radialGradient id="ds-vignette" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
</defs>`;

/** Baut die Karte in `el` auf; die zurückgegebene Funktion bewegt die Figuren. */
export function erstelleDraufsicht(el: HTMLElement, start: Zustand): (z: Zustand) => void {
  const plan = start.szenario.lageplan!;
  const haus = plan.flaechen.filter((f) => f.art === 'gebaeude');
  const boden = plan.flaechen.map(flaeche).join('');
  const waende = plan.waende.map(([a, b]) => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#4a4038" stroke-width=".8" stroke-linecap="square"/>`).join('');
  const aussen = haus.map((f) => vieleck(umriss(f), 'none', 'stroke="#e7e0d4" stroke-width="1.2"')).join('');
  const texte = plan.flaechen.filter((f) => f.text).map((f) =>
    `<text class="ds-ortstext" x="${f.art === 'gebaeude' ? f.x + f.breite / 2 : 50}" y="${f.art === 'gebaeude' ? f.y + 3 : Math.min(f.y + f.hoehe, 60) - 0.6}">${esc(f.text!)}</text>`).join('')
    + (plan.beschriftungen ?? []).map((t) => `<text class="ds-ortstext" x="${t.ort[0]}" y="${t.ort[1]}">${esc(t.text)}</text>`).join('');
  el.innerHTML = `<svg viewBox="0 0 100 60" role="img" aria-label="Draufsicht der Einsatzstelle">${DEFS}
    ${boden}${waende}${plan.objekte.filter((o) => o.innen).map(objekt).join('')}<g data-daecher>${haus.map(dach).join('')}</g>
    <g class="ds-keller">${plan.keller ? kellerBild(plan) : ''}</g>${aussen}${(plan.linien ?? []).map(linie).join('')}${plan.objekte.filter((o) => !o.innen).map(objekt).join('')}<g class="ds-oben">${texte}</g>
    <g data-hier></g><g data-schlaeuche></g><g data-fahrzeuge></g><g data-figuren></g><g data-effekte></g><g data-schilder></g>
    <rect x="-60" y="-40" width="220" height="140" fill="url(#ds-vignette)" pointer-events="none"/></svg>${plan.keller
      ? '<div class="ds-ebenen" role="group" aria-label="Geschoss"><button type="button" class="knopf leise klein" data-ebene="eg" aria-pressed="true">EG</button><button type="button" class="knopf leise klein" data-ebene="keller" aria-pressed="false">Keller</button></div>'
      : ''}`;
  el.addEventListener('click', (ev) => {
    const k = (ev.target as HTMLElement).closest<HTMLElement>('[data-ebene]');
    if (!k) return;
    el.classList.toggle('ds-unten', k.dataset.ebene === 'keller');
    for (const b of el.querySelectorAll('[data-ebene]')) b.setAttribute('aria-pressed', String(b === k));
  });
  const svg = el.querySelector('svg')!;
  const teil = (n: string) => svg.querySelector<SVGGElement>(`[data-${n}]`)!;
  const knoten = new Map<string, { figur: SVGGElement; schild: SVGGElement }>();
  const neu = () => document.createElementNS('http://www.w3.org/2000/svg', 'g');
  /** nur bei Änderung neu setzen, sonst beginnen die Animationen bei jedem Takt von vorn */
  const setze = (e: SVGElement, html: string) => {
    if (e.dataset.stand === html) return;
    e.dataset.stand = html;
    e.innerHTML = html;
  };

  return (z) => {
    setze(teil('fahrzeuge'), z.fahrzeuge.map((f, i) => {
      if (!f.vorOrt) return '';
      const [x, y] = plan.stellplaetze[i % plan.stellplaetze.length];
      return `<g transform="translate(${x} ${y})">${fahrzeugBild(f.typ)}<g class="ds-schild" transform="translate(0 6)"><rect x="-5.5" y="-1.6" width="11" height="2.3" rx=".6" stroke="#ef4444"/><text y="0">${esc(fahrzeugName(z, f))}</text></g></g>`;
    }).join('') + z.externe.filter((e) => e.vorOrt).map((e, i) => `<g transform="translate(${88 - i * 13} 57)">${fahrzeugBild(e.typ)}</g>`).join(''));

    const l = lage(z);
    setze(teil('effekte'), plan.effekte.filter((e) => !e.sichtbarWenn || pruefe(e.sichtbarWenn, l)).map(effekt).join(''));
    const [hx, hy] = plan.punkte[z.standort];
    setze(teil('hier'), `<g transform="translate(${hx} ${hy})">${kreis(0, 0, 2.6, 'none', 'class="ds-hier"')}${kreis(0, 0, 0.6, '#fff')}</g>`);

    const s = szene(z);
    setze(teil('schlaeuche'), s.schlaeuche.map((h) => {
      // Schlauch leicht geschlängelt und neben dem Laufweg
      const punkte = h.weg.map(([x, y]) => `${(x + (h.art === 'angriff' ? 0.8 : -0.8)).toFixed(1)},${(y + 0.9).toFixed(1)}`).join(' ');
      const linie = (farbe: string, breite: number, mehr = '') => `<polyline points="${punkte}" fill="none" stroke="${farbe}" stroke-width="${breite}" stroke-linejoin="round" stroke-linecap="round" ${mehr}/>`;
      return linie('#111', h.art === 'angriff' ? 0.9 : 1.3) + linie(h.art === 'angriff' ? '#ef4444' : '#e5e7eb', h.art === 'angriff' ? 0.5 : 0.8);
    }).join(''));

    svg.classList.toggle('ds-innen', s.figuren.some((f) => f.art === 'trupp' && f.innen));
    const da = new Set<string>();
    const orte: Ort[] = [];
    const schilder: { x: number; y: number; b: number }[] = [];
    for (const f of s.figuren) {
      da.add(f.id);
      let k = knoten.get(f.id);
      if (!k) {
        k = { figur: neu(), schild: neu() };
        k.figur.setAttribute('class', 'ds-figur');
        k.schild.setAttribute('class', 'ds-figur');
        teil('figuren').append(k.figur);
        teil('schilder').append(k.schild);
        knoten.set(f.id, k);
      }
      // Figuren nebeneinander, Schilder übereinander, bis nichts mehr überlappt
      let [x] = f.ort;
      const y = f.ort[1];
      while (orte.some(([ox, oy]) => Math.abs(ox - x) < 5 && Math.abs(oy - y) < 3)) x += 5.5;
      orte.push([x, y]);
      const b = schildBreite(f.text);
      // zuerst über, sonst unter der Figur, erst dann weiter oben
      const frei = (py: number) => !schilder.some((o) => Math.abs(o.x - x) < (o.b + b) / 2 && Math.abs(o.y - py) < 3.2);
      const sy = [y - 4.6, y + 4.4, y - 7.9, y + 7.7, y - 11.2].find(frei) ?? y - 4.6;
      schilder.push({ x, y: sy, b });
      k.figur.style.transform = k.schild.style.transform = `translate(${x}px, ${y}px)`;
      k.figur.classList.toggle('ds-laeuft', !!f.laeuft);
      // für die Anzeige des jeweils anderen Geschosses
      for (const e of [k.figur, k.schild]) {
        e.classList.toggle('ds-im-keller', !!f.keller);
        e.classList.toggle('ds-im-eg', !f.keller && f.innen);
      }
      setze(k.figur, figurBild(f));
      setze(k.schild, schild(f, sy - y));
    }
    for (const [id, k] of knoten) if (!da.has(id)) {
      k.figur.remove();
      k.schild.remove();
      knoten.delete(id);
    }
  };
}
