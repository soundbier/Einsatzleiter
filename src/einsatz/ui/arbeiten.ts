// Darstellung der Tätigkeiten in der Draufsicht: Strahlrohr, Lampe, Werkzeug … und was davon an der Einsatzstelle stehen bleibt.
import type { Arbeit, Ort } from '../modell/typen.ts';

export const rechteck = (x: number, y: number, b: number, h: number, fill: string, mehr = '') => `<rect x="${x}" y="${y}" width="${b}" height="${h}" fill="${fill}" ${mehr}/>`;
export const kreis = (x: number, y: number, r: number, fill: string, mehr = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${mehr}/>`;

/** Beschriftung am Trupp, solange er arbeitet (Szenario kann sie mit `text` ersetzen) */
export const TAT: Record<Arbeit['art'], string> = {
  loeschen: 'löscht', kuehlen: 'kühlt', riegel: 'hält Riegelstellung', bereit: 'steht mit Rohr bereit', suchen: 'sucht ab', retten: 'rettet', raeumen: 'räumt Gebäude',
  hydrant: 'baut Wasserversorgung auf', absichern: 'sichert Verkehr ab', lueften: 'setzt Lüfter ein', licht: 'leuchtet aus', binden: 'streut Bindemittel',
  unterbauen: 'baut unter', rauchschutz: 'setzt Rauchvorhang', posten: 'sperrt ab', schneiden: 'arbeitet mit Rettungssatz', glas: 'öffnet Scheibe', saegen: 'sägt', strom: 'klemmt ab', funk: 'funkt',
};

export interface Ding {
  arbeit: Arbeit;
  /** Ort der Einheit (Ende des Laufwegs) */
  bei: Ort;
  /** 0–1, wie weit aufgebaut */
  anteil: number;
  /** bereits aufgestellte `orte` */
  orte: Ort[];
}

const an = ([x, y]: Ort, inhalt: string, dreh = 0) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})${dreh ? ` rotate(${dreh.toFixed(0)})` : ''}">${inhalt}</g>`;
const winkel = (a: Ort, b: Ort) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
const abstand = (a: Ort, b: Ort) => Math.hypot(b[0] - a[0], b[1] - a[1]);

const leitkegel = (blitz: boolean) => `<ellipse cx=".35" cy=".95" rx="1.2" ry=".45" fill="#000" opacity=".4"/>${rechteck(-1, 0.6, 2, 0.5, '#c2410c', 'rx=".2"')}
  <path d="M-.75.7L-.2-1.2H.2L.75.7Z" fill="#f97316" stroke="#7c2d12" stroke-width=".12"/><path d="M-.52-.1L-.37-.62H.37L.52-.1Z" fill="#fff"/>
  ${blitz ? `<g class="ds-blitz">${kreis(0, -1.5, 1.5, '#fbbf24', 'opacity=".35"')}${kreis(0, -1.5, 0.45, '#fde047')}</g>` : ''}`;

/** Was aufgebaut ist und auch nach dem Auftrag stehen bleibt. */
export function dingBild({ arbeit: a, bei, anteil, orte }: Ding): string {
  const ziel = a.ziel ?? bei;
  const dreh = winkel(bei, ziel);
  switch (a.art) {
    case 'absichern':
      return orte.map((o) => an(o, leitkegel(a.orte!.indexOf(o) % 2 === 0))).join('');
    case 'posten':
      return `<polyline points="${orte.join(' ')}" fill="none" stroke="#f8fafc" stroke-width=".5"/><polyline points="${orte.join(' ')}" fill="none" stroke="#dc2626" stroke-width=".5" stroke-dasharray="1 1"/>${orte.map((o) => an(o, kreis(0, 0, 0.45, '#1f2937', 'stroke="#f8fafc" stroke-width=".15"'))).join('')}`;
    case 'unterbauen':
      return orte.map((o) => an(o, rechteck(-0.9, -0.6, 1.8, 1.2, '#b7833f', 'stroke="#4a2f10" stroke-width=".2"') + rechteck(-0.6, -0.9, 0.5, 1.8, '#d6a35c') + rechteck(0.2, -0.9, 0.5, 1.8, '#d6a35c'))).join('');
    case 'hydrant':
      return an(ziel, rechteck(-0.25, -1.6, 0.5, 1.8, '#d4a017', 'stroke="#3f2f05" stroke-width=".12"') + rechteck(-1, -1.8, 2, 0.5, '#d4a017', 'rx=".2" stroke="#3f2f05" stroke-width=".12"'));
    case 'lueften': {
      const platz = a.orte?.[0] ?? bei;
      return an(platz, [3.2, 5.4, 7.6].map((x, i) => `<path class="ds-wehen" style="animation-delay:${i * 0.25}s" d="M${x}-1.3L${x + 1.1} 0 ${x} 1.3" fill="none" stroke="#bae6fd" stroke-width=".4" stroke-linecap="round"/>`).join('')
        + rechteck(0.4, -1.5, 1.6, 3, '#1f2937', 'rx=".3" stroke="#f59e0b" stroke-width=".3"') + rechteck(1.9, -1.2, 0.3, 2.4, '#9ca3af'), winkel(platz, ziel));
    }
    case 'licht':
      return an(bei, `<path d="M0 0L${abstand(bei, ziel) + 5}-8V8Z" fill="url(#ds-licht)"/>`
        + rechteck(-1.2, -0.9, 1.6, 1.8, '#374151', 'stroke="#05070b" stroke-width=".15"') + rechteck(0.4, -1.1, 0.5, 0.9, '#fef9c3') + rechteck(0.4, 0.2, 0.5, 0.9, '#fef9c3'), dreh);
    case 'binden':
      return an(ziel, `<g opacity="${(0.3 + 0.7 * anteil).toFixed(1)}"><ellipse rx="3.4" ry="1.7" fill="#d9c49a"/><ellipse rx="2.3" ry="1" cx=".5" cy="-.2" fill="#a88f5f"/>${[[-3.6, 0.8], [3.4, -1], [2.6, 1.5], [-2, -1.7]].map(([x, y]) => kreis(x, y, 0.35, '#d9c49a')).join('')}</g>`);
    case 'rauchschutz':
      return an(ziel, rechteck(-0.5, -2, 1, 4, '#64748b', 'stroke="#e2e8f0" stroke-width=".25"') + [-1, 0, 1].map((y) => rechteck(-0.4, y - 0.1, 0.8, 0.2, '#e2e8f0')).join(''));
    default:
      return '';
  }
}

export const leiterBild = ([a, b]: [Ort, Ort], drehleiter: boolean) => {
  const l = abstand(a, b);
  const h = drehleiter ? 0.9 : 0.6;
  return an(a, `<path d="M0 ${-h}H${l.toFixed(1)}M0 ${h}H${l.toFixed(1)}${Array.from({ length: Math.floor(l) }, (_, i) => `M${i + 0.5} ${-h}V${h}`).join('')}" stroke="#05070b" stroke-width=".7"/>
    <path d="M0 ${-h}H${l.toFixed(1)}M0 ${h}H${l.toFixed(1)}${Array.from({ length: Math.floor(l) }, (_, i) => `M${i + 0.5} ${-h}V${h}`).join('')}" stroke="${drehleiter ? '#e5e7eb' : '#fbbf24'}" stroke-width=".35"/>`, winkel(a, b));
};

/** Laufende Tätigkeit der Einheit an `ort`; `anteil` ist der Fortschritt des Auftrags, `hält` heißt: eigentlicher Auftrag erfüllt. */
export function arbeitBild(a: Arbeit, ort: Ort, anteil: number, haelt: boolean, brennt: boolean): string {
  const ziel = a.ziel ?? ort;
  const l = abstand(ort, ziel);
  const dreh = winkel(ort, ziel);
  const dampf = [0, 1, 2].map((i) => `<g transform="translate(${i - 1} 0)">${kreis(0, 0, 1.7, 'url(#ds-dampf)', `class="ds-qualm" style="animation-delay:${-i * 1.3}s"`)}</g>`).join('');
  const strahlrohr = rechteck(0.8, -0.3, 1.6, 0.6, '#facc15', 'rx=".2" stroke="#05070b" stroke-width=".15"');
  const funken = (farbe: string) => [0, 60, 120, 180, 240, 300].map((w) => `<path class="ds-funke" style="animation-delay:${-w / 400}s" transform="rotate(${w})" d="M.7 0H1.9" stroke="${farbe}" stroke-width=".3" stroke-linecap="round"/>`).join('');
  switch (a.art) {
    case 'loeschen':
    case 'kuehlen': {
      const glut = brennt && !haelt
        ? an(ziel, `<g transform="scale(${(1.1 - 0.7 * anteil).toFixed(1)})">${kreis(0, 0, 4, 'url(#ds-glut)')}<path class="ds-flamme" d="M0-2.6C1.4-1 1.7.2 1 1.2 .4 2-.4 2-1 1.2-1.7.2-.9-.8 0-2.6Z" fill="#f97316"/></g>`) : '';
      const s = haelt && a.art === 'loeschen' ? 0.55 : 1;
      return glut + an(ort, `<path d="M2.2 0L${l.toFixed(1)} ${-1.5 * s}V${1.5 * s}Z" fill="#7dd3fc" opacity=".45"/>
        <path class="ds-strahl" d="M2.2 0H${l.toFixed(1)}" stroke="#f0f9ff" stroke-width="${0.6 * s}" stroke-linecap="round" fill="none"/>${strahlrohr}
        <g transform="translate(${l.toFixed(1)} 0)">${funken('#e0f2fe')}</g>`, dreh) + an(ziel, dampf);
    }
    case 'riegel':
      return an(ort, `<path d="M2 0L${(l + 2).toFixed(1)}-4.5Q${(l + 3).toFixed(1)} 0 ${(l + 2).toFixed(1)} 4.5Z" fill="#7dd3fc" opacity=".4"/>${[-3, -1, 1, 3].map((y) => `<path class="ds-strahl" d="M2 0L${(l + 2).toFixed(1)} ${y}" stroke="#f0f9ff" stroke-width=".35" fill="none"/>`).join('')}${strahlrohr}`, dreh);
    case 'bereit':
      return an(ort, strahlrohr, dreh);
    case 'suchen':
    case 'raeumen':
      return an(ort, `<g class="ds-suche"><path d="M.5 0L8-3.2Q9 0 8 3.2Z" fill="url(#ds-licht)"/></g>`, dreh);
    case 'schneiden':
      return an(ziel, funken('#fde047')) + an(ort, `<path d="M.8 0H${Math.max(l - 1.2, 1).toFixed(1)}" stroke="#374151" stroke-width=".9"/><path class="ds-schere" d="M${Math.max(l - 1.2, 1).toFixed(1)} 0l1.6-.8M${Math.max(l - 1.2, 1).toFixed(1)} 0l1.6.8" stroke="#e5e7eb" stroke-width=".5" stroke-linecap="round"/>`, dreh);
    case 'glas':
      return an(ziel, funken('#a5f3fc'));
    case 'saegen':
      return an(ziel, funken('#e7c48a')) + an(ort, rechteck(0.5, -0.5, 1.2, 1, '#ea580c', 'rx=".2"') + rechteck(1.7, -0.2, 2, 0.4, '#d1d5db'), dreh);
    case 'strom':
      return an(ziel, '<path class="ds-blitz" d="M.4-1.8L-1 .3H0L-.4 1.8 1-.3H0Z" fill="#fde047" stroke="#713f12" stroke-width=".15"/>');
    case 'funk':
      return an(ort, [1.6, 2.5, 3.4].map((r, i) => `<path class="ds-wehen" style="animation-delay:${i * 0.25}s" d="M${r * 0.7} ${-r * 0.7}A${r} ${r} 0 0 1 ${r * 0.7} ${r * 0.7}" fill="none" stroke="#a7f3d0" stroke-width=".35"/>`).join(''));
    default:
      return '';
  }
}

export const ARBEIT_DEFS = `<radialGradient id="ds-dampf"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#e5e7eb" stop-opacity="0"/></radialGradient>
  <linearGradient id="ds-licht"><stop offset="0" stop-color="#fef9c3" stop-opacity=".75"/><stop offset="1" stop-color="#fef9c3" stop-opacity="0"/></linearGradient>`;
