// Fenster „Neuer Einsatz“: Ausrückeordnung, Einsatzart, Befehlsmodus, Löschwasser.
import { esc } from '../../shared/html.ts';
import { icon } from '../../shared/icons.ts';
import { mmss } from '../feedback/auswerten.ts';
import { STAFFEL_S, type Modus } from '../sim/index.ts';
import { artVon, type Einsatzart, type Einstellungen } from '../vorbereitung.ts';
import { FAHRZEUGE } from './daten.ts';

const TYPEN = FAHRZEUGE.fahrzeuge.filter((f) => f.eigenesFahrzeugWaehlbar);
export const WAEHLBARE_TYPEN = TYPEN.map((f) => f.typ);

const VORLAGEN = [
  { name: 'Staffel', fahrzeuge: ['TSF-W'] },
  { name: 'Gruppe', fahrzeuge: ['LF 20'] },
  { name: 'Löschzug', fahrzeuge: ['HLF 20', 'DLK 23/12', 'LF 20'] },
].filter((v) => v.fahrzeuge.every((t) => WAEHLBARE_TYPEN.includes(t)));

export const ART_NAMEN: Record<Einsatzart, string> = { alle: 'Zufällig', brand: 'Brand', hilfe: 'Techn. Hilfe' };

const liter = (n: number) => `${n.toLocaleString('de-DE')} l`;
const typ = (t: string) => TYPEN.find((f) => f.typ === t)!;

function ausrueckeordnungHtml(wahl: string[], wasser: boolean): string {
  const gleich = (v: string[]) => v.length === wahl.length && v.every((t, i) => t === wahl[i]);
  const vorlagen = VORLAGEN.map((v, i) =>
    `<button type="button" data-vorlage="${i}" aria-pressed="${gleich(v.fahrzeuge)}"><b>${v.name}</b><small>${esc(v.fahrzeuge.join(' · '))}</small></button>`).join('');
  const folge = wahl.map((t, i) => {
    const f = typ(t);
    return `<li class="${i ? '' : 'eigenes'}">
      <span class="folge-nr">${i + 1}</span>
      <span class="folge-text"><b title="${esc(f.name)}">${esc(t)}</b><small>${i ? `trifft ${mmss(i * STAFFEL_S)} min nach dir ein` : 'Dein Fahrzeug'}</small></span>
      <span class="folge-staerke" title="Besatzung">${f.besatzung.fuehrer}/${f.besatzung.mannschaft}</span>
      ${i ? `<button type="button" class="mini" data-vor="${i}" title="Weiter nach vorn" aria-label="${esc(t)} an Position ${i} vorziehen">${icon('hoch')}</button>` : ''}
      <button type="button" class="mini" data-entfernen="${i}" title="Entfernen" aria-label="${esc(t)} an Position ${i + 1} entfernen">${icon('schliessen')}</button>
    </li>`;
  }).join('');
  const angebot = TYPEN.map((f) =>
    `<button type="button" data-dazu="${esc(f.typ)}" title="${esc(f.name)}" aria-label="${esc(f.typ)} hinzufügen, Besatzung ${f.besatzung.fuehrer}/${f.besatzung.mannschaft}">${icon('plus')}<b>${esc(f.typ)}</b><small>${f.besatzung.fuehrer}/${f.besatzung.mannschaft}</small></button>`).join('');
  const fuehrer = wahl.reduce((n, t) => n + typ(t).besatzung.fuehrer, 0);
  const mannschaft = wahl.reduce((n, t) => n + typ(t).besatzung.mannschaft, 0);
  const tank = wahl.reduce((n, t) => n + (typ(t).wassertank?.liter ?? 0), 0);
  return `<div class="vorlagen" role="group" aria-label="Vorlagen">${vorlagen}</div>
    ${wahl.length
      ? `<ol class="folge">${folge}</ol>
    <p class="folge-summe"><span>Stärke <b>${fuehrer}/${mannschaft} = ${fuehrer + mannschaft}</b></span>${wasser ? `<span class="${tank ? '' : 'fehlt'}">Löschwasser <b>${tank ? liter(tank) : 'keins an Bord'}</b></span>` : ''}</p>`
      : '<p class="folge-leer">Mindestens ein Fahrzeug wählen.</p>'}
    <h4>Fahrzeug hinzufügen</h4>
    <div class="angebot">${angebot}</div>`;
}

/** Zeichnet das Fenster. `beiAenderung` bei jeder Änderung, `beiAlarm` beim Auslösen. */
export function zeigeStartmenue(
  ziel: HTMLElement,
  szenarien: unknown[],
  start: Einstellungen,
  beiAenderung: (e: Einstellungen) => void,
  beiAlarm: () => void,
): void {
  const vorhanden = new Set(szenarien.map(artVon));
  const arten = (Object.keys(ART_NAMEN) as Einsatzart[]).filter((a) => a === 'alle' || vorhanden.has(a));
  const art = arten.includes(start.art) ? start.art : 'alle';
  const e: Einstellungen = { ...start, art, fahrzeuge: [...start.fahrzeuge] };
  const modus = (m: Modus, titel: string, text: string) =>
    `<label><input type="radio" name="modus" value="${m}" ${e.modus === m ? 'checked' : ''} /><span><b>${titel}</b><small>${text}</small></span></label>`;

  ziel.innerHTML = `<main class="einsatz-start"><form class="einsatz-karte">
    <div class="einsatz-karte-kopf"><h2>Neuer Einsatz</h2><p>Welche Lage dich erwartet, erfährst du erst mit dem Alarm.</p></div>
    <section class="einsatz-spalte">
      <h3>${icon('fahrzeug')}Ausrückeordnung</h3>
      <div data-ausrueckeordnung></div>
    </section>
    <section class="einsatz-spalte">
      <h3 id="titel-art">${icon('alarm')}Einsatzart</h3>
      <div class="segmente" role="radiogroup" aria-labelledby="titel-art">${arten.map((a) => `<label><input type="radio" name="art" value="${a}" ${e.art === a ? 'checked' : ''} /><span>${ART_NAMEN[a]}</span></label>`).join('')}</div>
      <h3 id="titel-modus">${icon('befehl')}Befehle geben</h3>
      <div class="wahl" role="radiogroup" aria-labelledby="titel-modus">
        ${modus('A', 'Selbst formulieren', 'Einheit, Auftrag, Mittel, Ziel und Weg zusammenstellen. Die Auswertung prüft auf Vollständigkeit.')}
        ${modus('B', 'Fertige Befehle', 'Vorformulierte Befehle anklicken. Gut zum Kennenlernen.')}
      </div>
      <h3>${icon('tropfen')}Löschwasser</h3>
      <div class="wahl">
        <label><input type="checkbox" name="wasser" ${e.wasser ? 'checked' : ''} /><span><b>Wasservorrat begrenzt</b><small>Tanks laufen leer, bis die Wasserversorgung steht. Ein C-Rohr braucht 130 l/min.</small></span></label>
      </div>
    </section>
    <div class="einsatz-fuss"><button type="submit" class="knopf gross breit" data-aktion="alarm">${icon('alarm')}Alarm auslösen</button></div>
  </form></main>`;

  const form = ziel.querySelector('form')!;
  const bereich = ziel.querySelector<HTMLElement>('[data-ausrueckeordnung]')!;
  const alarmKnopf = ziel.querySelector<HTMLButtonElement>('[data-aktion="alarm"]')!;
  const zeichne = () => {
    bereich.innerHTML = ausrueckeordnungHtml(e.fahrzeuge, e.wasser);
    alarmKnopf.disabled = !e.fahrzeuge.length;
  };
  /** Nach dem Neuzeichnen den Tastaturfokus auf das passende Element zurücksetzen. */
  const fokus = (...wahl: string[]) => {
    for (const w of wahl) {
      const el = bereich.querySelector<HTMLElement>(w);
      if (el) return el.focus();
    }
  };

  bereich.addEventListener('click', (ev) => {
    const k = (ev.target as HTMLElement).closest<HTMLButtonElement>('button');
    if (!k) return;
    const d = k.dataset;
    let ziele: string[];
    if (d.vorlage) {
      e.fahrzeuge = [...VORLAGEN[+d.vorlage].fahrzeuge];
      ziele = [`[data-vorlage="${d.vorlage}"]`];
    } else if (d.dazu) {
      e.fahrzeuge.push(d.dazu);
      ziele = [`[data-dazu="${CSS.escape(d.dazu)}"]`];
    } else if (d.vor) {
      const i = +d.vor;
      [e.fahrzeuge[i - 1], e.fahrzeuge[i]] = [e.fahrzeuge[i], e.fahrzeuge[i - 1]];
      ziele = [`[data-vor="${i - 1}"]`, `[data-entfernen="${i - 1}"]`];
    } else {
      const i = +d.entfernen!;
      e.fahrzeuge.splice(i, 1);
      ziele = [`[data-entfernen="${i}"]`, `[data-entfernen="${i - 1}"]`, '[data-dazu]'];
    }
    zeichne();
    fokus(...ziele);
    beiAenderung(e);
  });
  form.addEventListener('change', () => {
    const f = new FormData(form);
    e.modus = f.get('modus') as Modus;
    e.art = f.get('art') as Einsatzart;
    e.wasser = f.has('wasser');
    zeichne();
    beiAenderung(e);
  });
  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    if (!e.fahrzeuge.length) return;
    beiAenderung(e);
    beiAlarm();
  });
  zeichne();
}
