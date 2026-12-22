// Draufsicht: Positionen der Einheiten aus den Aufträgen abgeleitet (reine Anzeige, die Simulation kennt keine Orte).
import { esc } from '../../shared/html.ts';
import type { Ort } from '../modell/typen.ts';
import { einheitName, fahrzeugName } from '../sim/mannschaft.ts';
import { personMarker, type Zustand } from '../sim/zustand.ts';

/** Laufgeschwindigkeit in Planeinheiten je Sekunde */
const TEMPO = 2;

export interface Figur {
  id: string;
  text: string;
  art: 'trupp' | 'sicherung' | 'person';
  ort: Ort;
  /** im Gebäude: Position nur angenommen */
  innen: boolean;
}

const abstand = (a: Ort, b: Ort) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const laenge = (weg: Ort[]) => weg.slice(1).reduce((s, p, i) => s + abstand(weg[i], p), 0);

/** Punkt auf dem Streckenzug nach `strecke` Einheiten. */
function entlang(weg: Ort[], strecke: number): Ort {
  for (let i = 1; i < weg.length; i++) {
    const d = abstand(weg[i - 1], weg[i]);
    if (strecke < d) {
      const t = Math.max(0, strecke) / d;
      return [weg[i - 1][0] + (weg[i][0] - weg[i - 1][0]) * t, weg[i - 1][1] + (weg[i][1] - weg[i - 1][1]) * t];
    }
    strecke -= d;
  }
  return weg[weg.length - 1];
}

export function figuren(z: Zustand): Figur[] {
  const plan = z.szenario.lageplan;
  if (!plan) return [];
  const stellplatz = (fz: string): Ort => plan.stellplaetze[z.fahrzeuge.findIndex((f) => f.instanzId === fz) % plan.stellplaetze.length];
  const innen = ([x, y]: Ort) => plan.flaechen.some((f) => f.art === 'gebaeude' && x > f.x && x < f.x + f.breite && y > f.y && y < f.y + f.hoehe);
  const figur = (id: string, text: string, art: Figur['art'], ort: Ort): Figur => ({ id, text, art, ort, innen: innen(ort) });

  // je Einheit zählt nur der jüngste Auftrag
  const trupps = new Map<string, Figur>();
  for (const a of z.auftraege) {
    if (!a.einheit.length) continue;
    const id = a.einheit.join('+');
    const ziel = plan.wege[a.aktionId];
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
    const strecke = z.zeit < zurueckAb ? Math.min(gesamt, (z.zeit - a.start) * TEMPO) : gesamt - (z.zeit - zurueckAb) * tempo;
    if (strecke <= 0 && a.status === 'erledigt') trupps.delete(id);
    else trupps.set(id, figur(id, einheitName(z, a.einheit), 'trupp', entlang(weg, strecke)));
  }

  const aus = [...trupps.values()];
  if (z.sicherungstrupp && !z.sicherungstrupp.ids.some((i) => z.mannschaft.find((m) => m.id === i)?.aufgabe.art === 'einsatz')) {
    const eingang = plan.punkte.eingang ?? plan.punkte[z.szenario.punkte.find((p) => p.start)!.id];
    aus.push(figur('sicherung', `Sicherung: ${z.sicherungstrupp.name}`, 'sicherung', eingang));
  }
  for (const p of z.szenario.personen) {
    const st = z.personen.find((x) => x.id === p.id)!;
    const punkt = personMarker(st, p)?.punkt;
    // nur, was der Gruppenführer schon weiß: gerettet oder am besuchten Standort gesehen
    if (!punkt || !st.aktiv || st.status === 'verborgen' || st.status === 'uebergeben') continue;
    if (st.status !== 'gerettet' && !z.besucht.includes(punkt)) continue;
    aus.push(figur(p.id, p.name, 'person', plan.punkte[punkt]));
  }
  return aus;
}

/** Baut die Karte in `el` auf; die zurückgegebene Funktion bewegt die Figuren. */
export function erstelleDraufsicht(el: HTMLElement, start: Zustand): (z: Zustand) => void {
  const plan = start.szenario.lageplan!;
  const text = (x: number, y: number, t: string, klasse = '') => `<text x="${x}" y="${y}" class="${klasse}">${esc(t)}</text>`;
  el.innerHTML = `<svg viewBox="0 0 100 70" role="img" aria-label="Draufsicht der Einsatzstelle">
    ${plan.flaechen.map((f) => `<rect class="${f.art}" x="${f.x}" y="${f.y}" width="${f.breite}" height="${f.hoehe}" rx="1"/>${text(f.x + 2, f.art === 'hof' ? f.y + f.hoehe - 2 : f.y + 3.5, f.text, 'flaeche-text')}`).join('')}
    <g data-rauch></g>
    ${plan.symbole.map((s) => `<circle class="symbol" cx="${s.ort[0]}" cy="${s.ort[1]}" r="1.2"/>${text(s.ort[0], s.ort[1] + 3.6, s.text)}`).join('')}
    ${start.szenario.punkte.map((p) => `<circle class="punkt" data-punkt="${p.id}" cx="${plan.punkte[p.id][0]}" cy="${plan.punkte[p.id][1]}" r="1"><title>${esc(p.name)}</title></circle>`).join('')}
    <g data-fahrzeuge></g><g data-figuren></g></svg>`;
  const teil = (n: string) => el.querySelector<SVGGElement>(`[data-${n}]`)!;
  const knoten = new Map<string, SVGGElement>();

  return (z) => {
    teil('fahrzeuge').innerHTML = z.fahrzeuge.map((f, i) => {
      if (!f.vorOrt) return '';
      const [x, y] = plan.stellplaetze[i % plan.stellplaetze.length];
      return `<rect class="fahrzeug" x="${x - 6}" y="${y - 2.5}" width="12" height="5" rx="1"/>${text(x, y + 0.8, fahrzeugName(z, f), 'auf-fahrzeug')}`;
    }).join('');
    // Rauch nur dort, wo er von außen zu sehen ist
    const rauch = (id: string) => z.bereiche.find((b) => b.id === id)?.rauch ?? 0;
    const wolke = (ort: Ort, stufe: number) => (stufe > 0 ? `<circle class="rauch" cx="${ort[0]}" cy="${ort[1]}" r="${2 + stufe * 1.5}"/>` : '');
    const g = plan.flaechen.find((f) => f.art === 'gebaeude')!;
    teil('rauch').innerHTML = [0.2, 0.5, 0.8].map((a) => wolke([g.x + g.breite * a, g.y + g.hoehe], rauch('keller'))).join('')
      + (rauch('eg') >= 2 ? wolke([g.x + g.breite / 2, g.y + g.hoehe / 2], rauch('eg') * 2) : '');
    for (const c of el.querySelectorAll<SVGCircleElement>('[data-punkt]')) c.classList.toggle('hier', c.dataset.punkt === z.standort);

    const da = new Set<string>();
    const belegt = new Map<string, number>();
    for (const f of figuren(z)) {
      da.add(f.id);
      let k = knoten.get(f.id);
      if (!k) {
        k = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        k.innerHTML = `<circle r="1.6"/><text y="-2.4">${esc(f.text)}</text>`;
        teil('figuren').append(k);
        knoten.set(f.id, k);
      }
      // Figuren am selben Ort nebeneinander, Beschriftungen übereinander
      const ort = `${Math.round(f.ort[0] / 3)}|${Math.round(f.ort[1] / 3)}`;
      const n = belegt.get(ort) ?? 0;
      belegt.set(ort, n + 1);
      k.setAttribute('class', `figur ${f.art}${f.innen ? ' innen' : ''}`);
      k.style.transform = `translate(${f.ort[0] + n * 3.5}px, ${f.ort[1]}px)`;
      k.querySelector('text')!.setAttribute('y', String(-2.4 - n * 2.4));
    }
    for (const [id, k] of knoten) if (!da.has(id)) {
      k.remove();
      knoten.delete(id);
    }
  };
}
