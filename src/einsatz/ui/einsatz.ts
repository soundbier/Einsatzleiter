import { esc } from '../../shared/html.ts';
import { icon, type IconName } from '../../shared/icons.ts';
import { speicher } from '../../shared/speicher.ts';
import { schuetzeVorVerlassen } from '../../shared/verlassen.ts';
import { pruefe } from '../modell/bedingungen.ts';
import { aufloesen, type WuerfelErgebnis } from '../modell/aufloesen.ts';
import {
  befehl, befehlssatz, betreuerOptionen, einheitName, fahrzeugAngabe, fahrzeugName, istBeendet, istFrei, mitgliedName, personenAmStandort, hinweiseAmStandort, restAlarmierung, schritt, setzeDenkpause,
  standardTrupps, starte, ZEUGEN_JE_BETREUER, meldungsText, paAuftraege, rueckzugsdruck,
  type Befehl, type EinheitWahl, type Empfaenger, type Ereignis, type Zustand,
} from '../sim/index.ts';
import { lage } from '../sim/zustand.ts';
import { pumpenFahrzeuge, wasserAnzeige } from '../sim/wasser.ts';
import { funkton, ladeTon, schweige, speichereTon, spracheMoeglich, sprich } from '../../shared/ton.ts';
import { auswerten, mmss, sollBilanz } from '../feedback/auswerten.ts';
import { bildUrl, FAHRZEUGE, ladeSzenarien } from './daten.ts';
import { feedbackHtml } from './feedback.ts';
import { WAEHLBARE_TYPEN, zeigeStartmenue } from './startmenue.ts';
import { ladeEinstellungen, ladeVerlauf, merkeEinsatz, speichereEinstellungen, zieheSzenario } from '../vorbereitung.ts';
import type { Panorama } from './panorama.ts';
import { erstelleDraufsicht } from './draufsicht.ts';
import { szenenBild, szeneMarker, type SzeneMarker } from './szene-marker.ts';

const TAKT_MS = 250;
/** Längere Lücken (Standby, blockierter Tab) zählen nicht als Einsatzzeit */
const TAKT_MAX_S = 1;
const VERLASSEN = 'Der laufende Einsatz geht verloren. Trotzdem verlassen?';
/** Eingebauter Auftrag im Befehlsmenü (nicht aus dem Szenario) */
const SICHERUNG = 'Sicherheitstrupp';
const TRUPP_KURZ: Record<string, string> = { angriffstrupp: 'AT', wassertrupp: 'WT', schlauchtrupp: 'ST' };

interface FormA {
  einheit: string; // '' | 'trupp:<fz>:<trupp>' | 'bilden' | 'person'
  p1: string;
  p2: string;
  auftrag: string;
  mittel: string[];
  ziel: string;
  weg: string;
  /** instanzId; Löschangriff von bzw. Wasserleitung zu diesem Fahrzeug */
  fahrzeug: string;
}
const leeresFormular = (): FormA => ({ einheit: '', p1: '', p2: '', auftrag: '', mittel: [], ziel: '', weg: '', fahrzeug: '' });
const FAHRZEUG_FELD = { verbrauch: 'Löschen von', versorgung: 'Leitung zu' };

/** Überschrift einer Seitenleisten-Karte: Icon, Titel, rechts optionale Kennzahl. */
const kartenKopf = (ic: IconName, titel: string, meta = '') =>
  `<h2 class="karten-kopf">${icon(ic)}<span>${titel}</span>${meta ? `<small>${meta}</small>` : ''}</h2>`;

const option = (wert: string, text: string, gewaehlt: string, aus = false) =>
  `<option value="${esc(wert)}" ${wert === gewaehlt ? 'selected' : ''} ${aus ? 'disabled' : ''}>${esc(text)}</option>`;

/** Selektor, der ein Bedienelement nach dem Neuzeichnen wiederfindet; leer, wenn es keine Kennung hat. */
function fokusPfad(el: Element): string {
  if (el.tagName === 'SUMMARY') return `[data-fz="${CSS.escape(el.parentElement?.dataset.fz ?? '')}"] > summary`;
  if (el.tagName === 'OL') return 'ol';
  const daten = [...el.attributes].filter((a) => a.name.startsWith('data-'));
  return daten.length ? el.tagName.toLowerCase() + daten.map((a) => `[${a.name}="${CSS.escape(a.value)}"]`).join('') : '';
}

/** Baut den Einsatzmodus in `ziel` auf; `sofort` überspringt das Startmenü. Gibt eine Aufräumfunktion zurück (stoppt die Uhr). */
export function zeigeEinsatzmodus(ziel: HTMLElement, sofort = false): () => void {
  const szenarien = ladeSzenarien();
  /** zuletzt gespieltes Rohszenario, für „Gleiche Lage nochmal“ */
  let letztesRoh: unknown;
  let timer: ReturnType<typeof setInterval> | undefined;
  let panorama: Panorama | undefined;
  /** entfernt die Tastatur-Verdrahtung der Szene (Escape fürs Popup) */
  let szeneAbbauen: (() => void) | undefined;
  const stoppe = () => {
    if (timer !== undefined) clearInterval(timer);
    timer = undefined;
    panorama?.zerstoere();
    panorama = undefined;
    szeneAbbauen?.();
    szeneAbbauen = undefined;
  };

  let wahl = ladeEinstellungen(speicher, WAEHLBARE_TYPEN);

  // ---------- Startmenü ----------
  function startmenue(): void {
    stoppe();
    if (!szenarien.length) {
      ziel.innerHTML = `<main class="platzhalter"><span class="modus-icon">${icon('warnung', 20)}</span><p class="platzhalter-titel">Kein gültiges Szenario gefunden.</p><a class="knopf leise" href="#/">Startseite</a></main>`;
      return;
    }
    zeigeStartmenue(ziel, szenarien, wahl, (e) => {
      wahl = { ...e, fahrzeuge: [...e.fahrzeuge] };
      if (wahl.fahrzeuge.length) speichereEinstellungen(speicher, wahl);
    }, neuerAlarm);
  }

  const neuerAlarm = () => alarm(zieheSzenario(szenarien, wahl.art, ladeVerlauf(speicher)[0]?.szenarioId));

  // ---------- Alarm ----------
  /** Löst das Rohszenario auf (`festWerte`: gleiche Lage wie zuvor) und zeigt die Alarmierung. */
  function alarm(roh: unknown, festWerte?: WuerfelErgebnis): void {
    const { szenario: s, ergebnis, ausgangslage } = aufloesen(roh, { fest: festWerte });
    letztesRoh = roh;
    const mit = [...restAlarmierung(s.kraefte.alarmiert, wahl.fahrzeuge).map((a) => a.typ), ...s.kraefte.rettungsdienst.map((r) => r.typ)];
    ziel.innerHTML = `<main class="alarm">
      <div class="alarm-karte">
        <p class="alarm-titel">${icon('alarm')}Alarmierung</p>
        <dl>
          <dt>Stichwort</dt><dd class="stichwort">${esc(s.alarm.stichwort)}</dd>
          <dt>Einsatzort</dt><dd class="adresse">${esc(s.alarm.adresse)}</dd>
          <dt>Meldebild</dt><dd>${esc(s.alarm.meldebild)}</dd>
          ${mit.length ? `<dt>Mitalarmiert</dt><dd class="mitalarmiert">${esc(mit.join(' · '))}</dd>` : ''}
        </dl>
        ${s.alarm.kalteLage?.length ? `<h2 class="kalte-lage-titel">Kalte Lage</h2><dl>${s.alarm.kalteLage.map((e) => `<dt>${esc(e.titel)}</dt><dd>${esc(e.text)}</dd>`).join('')}</dl>` : ''}
        <button type="button" class="knopf gross breit" data-aktion="ausruecken">${icon('fahrzeug')}Ausrücken</button>
      </div>
    </main>`;
    ziel.querySelector('[data-aktion="ausruecken"]')!.addEventListener('click', () => szene(starte(s, FAHRZEUGE, { fahrzeuge: [...wahl.fahrzeuge], modus: wahl.modus, wasser: wahl.wasser }, { ergebnis, ausgangslage })));
  }

  // ---------- Szene ----------
  function szene(start: Zustand): void {
    let z = start;
    let form = leeresFormular();
    /** Modus B: Fahrzeugwahl, gilt für alle folgenden Befehle */
    const fahrzeugB = { verbrauch: '', versorgung: '' };
    let signatur = '';
    let zuletzt = performance.now();
    /** Person oder Hinweis, deren bzw. dessen Popup offen ist */
    let popup: { art: 'person' | 'hinweis'; id: string } | null = null;
    /** Panorama nicht verfügbar (z. B. kein WebGL) → Erkundung als Text */
    let nurText = false;

    const stichwort = esc(start.szenario.alarm.stichwort);
    // Reiter der Seitenleiste: bei 1280 × 800 passen Befehl, Mannschaft und Nachalarm nicht untereinander
    const reiterKnopf = (name: string, titel: string, an: boolean) =>
      `<button type="button" role="tab" id="reiter-${name}" aria-controls="panel-${name}" aria-selected="${an}" ${an ? '' : 'tabindex="-1"'} data-reiter="${name}"><span>${titel}</span><small data-reiter-zahl="${name}"></small></button>`;
    ziel.innerHTML = `<main class="szene">
      <div class="szene-kopf">
        <span class="uhr-feld" title="Einsatzzeit">${icon('uhr')}<span class="uhr" data-uhr>00:00</span></span>
        <div class="lage-kopf">
          <span class="stichwort-kopf" title="${stichwort}">${stichwort}</span>
          <span class="standort">${icon('ort')}<span data-standort></span></span>
        </div>
        <button type="button" class="umschalter" data-aktion="denkpause"></button>
        <button type="button" class="knopf leise klein" data-aktion="beenden">${icon('flagge')}Übung beenden</button>
      </div>
      <section class="pano-bereich" aria-label="Erkundung">
        <div class="pano" data-pano tabindex="-1"></div>
        <p class="pano-hilfe"><span><kbd>Ziehen</kbd> umsehen</span><span><kbd>Wegmarke</kbd> Punkt wechseln</span><span><kbd>Person</kbd> ansprechen</span><span><kbd>Auge</kbd> untersuchen</span></p>
        ${start.szenario.lageplan ? `<div class="draufsicht" data-draufsicht hidden></div>
        <button type="button" class="knopf leise klein ansicht" data-aktion="ansicht" aria-pressed="false">Draufsicht</button>` : ''}
        <div class="popup" data-popup hidden></div>
        <details class="lagetext"><summary>${icon('auge')}Lagebeschreibung</summary><div data-lagetext></div></details>
      </section>
      <section class="meldungen" data-meldungen></section>
      <aside class="seitenleiste">
        <div class="reiter" role="tablist" aria-label="Bedienung">${reiterKnopf('befehl', 'Befehl', true)}${reiterKnopf('mannschaft', 'Mannschaft', false)}${reiterKnopf('nachalarm', 'Leitstelle', false)}</div>
        <section data-mannschaft id="panel-mannschaft" role="tabpanel" aria-labelledby="reiter-mannschaft" hidden></section>
        <section class="befehl" data-befehl id="panel-befehl" role="tabpanel" aria-labelledby="reiter-befehl"></section>
        <section data-nachalarm id="panel-nachalarm" role="tabpanel" aria-labelledby="reiter-nachalarm" hidden></section>
      </aside>
    </main>`;
    const wurzel = ziel.querySelector<HTMLElement>('main.szene')!;
    const teil = (n: string) => wurzel.querySelector<HTMLElement>(`[data-${n}]`)!;
    /** Auswahlfelder außerhalb des Befehlsformulars, damit sie das Neuzeichnen überstehen */
    let nachalarmTyp = '';
    const betreuerWahl: Record<string, string> = {};
    const meldung: { an: Empfaenger; aussagen: number[] } = { an: 'leitstelle', aussagen: [] };
    const ton = ladeTon();
    /** bis hierhin sind Protokolleinträge schon vertont */
    let vertont = start.protokoll.length;
    function vertone(): void {
      const neue = z.protokoll.slice(vertont).flatMap((e) => (e.art === 'rueckmeldung' || e.art === 'meldung' ? [e.text] : []));
      vertont = z.protokoll.length;
      if (!neue.length) return;
      if (ton.ton) funkton();
      if (ton.sprache) for (const t of neue) sprich(t);
    }

    const gezeichnet = new WeakMap<HTMLElement, string>();
    /** Ersetzt den Inhalt nur bei Änderung und erhält den Tastaturfokus. */
    function setze(el: HTMLElement, html: string): void {
      if (gezeichnet.get(el) === html) return;
      gezeichnet.set(el, html);
      const aktiv = document.activeElement;
      const pfad = aktiv && aktiv !== el && el.contains(aktiv) ? fokusPfad(aktiv) : undefined;
      el.innerHTML = html;
      if (pfad === undefined) return;
      const neu = pfad ? el.querySelector<HTMLElement>(pfad) : null;
      (neu && !neu.matches(':disabled') ? neu : el.querySelector<HTMLElement>('select, button:not(:disabled), summary'))?.focus({ preventScroll: true });
    }

    // Reiter: Klick, Pfeiltasten, Pos1/Ende (WAI-ARIA-Tabs)
    const reiter = wurzel.querySelector<HTMLElement>('.reiter')!;
    const reiterKnoepfe = [...reiter.querySelectorAll<HTMLButtonElement>('[data-reiter]')];
    function zeigeReiter(name: string, fokus = false): void {
      for (const k of reiterKnoepfe) {
        const an = k.dataset.reiter === name;
        k.setAttribute('aria-selected', String(an));
        k.tabIndex = an ? 0 : -1;
        teil(k.dataset.reiter!).hidden = !an;
        if (an && fokus) k.focus();
      }
    }
    reiter.addEventListener('click', (e) => {
      const k = (e.target as HTMLElement).closest<HTMLElement>('[data-reiter]');
      if (k) zeigeReiter(k.dataset.reiter!);
    });
    reiter.addEventListener('keydown', (e) => {
      const i = reiterKnoepfe.findIndex((k) => k.getAttribute('aria-selected') === 'true');
      const ziele: Record<string, number> = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: reiterKnoepfe.length - 1 };
      const n = ziele[e.key];
      if (n === undefined) return;
      e.preventDefault();
      zeigeReiter(reiterKnoepfe[(n + reiterKnoepfe.length) % reiterKnoepfe.length].dataset.reiter!, true);
    });

    // Popup schließen (Escape oder ×) und den Fokus zum Marker zurückgeben
    function schliessePopup(): void {
      const offen = popup;
      popup = null;
      zeichnePopup();
      if (offen) (teil('pano').querySelector<HTMLElement>(`[data-marker="${offen.art}:${CSS.escape(offen.id)}"]`) ?? teil('pano')).focus();
    }
    const beiTaste = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !popup) return;
      e.preventDefault();
      schliessePopup();
    };
    document.addEventListener('keydown', beiTaste);
    schuetzeVorVerlassen(VERLASSEN);
    szeneAbbauen = () => {
      document.removeEventListener('keydown', beiTaste);
      schweige();
      schuetzeVorVerlassen(null);
    };

    const karte = start.szenario.lageplan ? erstelleDraufsicht(teil('draufsicht'), start) : undefined;

    const tue = (b: Befehl) => {
      z = befehl(z, b);
      zeichne(true);
    };

    /** Befehl aus dem Formular; nach einer Rückfrage bleiben die Angaben zum Ergänzen stehen. */
    const befiehl = (b: Befehl) => {
      const bisher = z.protokoll.length;
      z = befehl(z, b);
      if (z.protokoll.slice(bisher).some((e) => e.art === 'befehl' && e.ausgefuehrt)) form = leeresFormular();
      zeichne(true);
    };

    function personKnoepfe(id: string): string {
      const p = z.szenario.personen.find((x) => x.id === id)!;
      const st = z.personen.find((x) => x.id === id)!;
      return [
        !st.angesprochen && `<button type="button" class="knopf klein" data-ansprechen="${p.id}">Ansprechen</button>`,
        p.betreubar && !st.betreut && betreuungWahl(p.id),
        st.status === 'gerettet' && `<button type="button" class="knopf klein leise" data-uebergabe="${p.id}">An Rettungsdienst übergeben</button>`,
      ].filter(Boolean).join(' ');
    }

    function betreuungWahl(id: string): string {
      const optionen = betreuerOptionen(z, id);
      if (!optionen.length) return '<span class="leise">Keine freie Einsatzkraft für die Betreuung</span>';
      const text = (o: (typeof optionen)[number]) => (o.belegt ? `${o.name} – Sammelstelle ${o.belegt}/${ZEUGEN_JE_BETREUER}` : o.name);
      return `<span class="betreuung-wahl"><select data-betreuer-fuer="${id}" aria-label="Betreuer">${optionen.map((o) => option(o.id, text(o), betreuerWahl[id] ?? '')).join('')}</select>
        <button type="button" class="knopf klein leise" data-betreuung="${id}">Betreuen</button></span>`;
    }

    function aussagenHtml(id: string): string {
      const p = z.szenario.personen.find((x) => x.id === id)!;
      const st = z.personen.find((x) => x.id === id)!;
      return st.angesprochen ? `<ul class="aussagen">${p.aussagen.map((a) => `<li>„${esc(a.text)}“</li>`).join('')}</ul>` : '';
    }

    /** Lagebeschreibung, sichtbare Gefahren und Personen als Text (Alternativtext bzw. Ersatz ohne Panorama) */
    function lageText(mitBedienung: boolean): string {
      const s = z.szenario;
      const punkt = s.punkte.find((p) => p.id === z.standort)!;
      const l = lage(z);
      const sicht = s.overlays.filter((o) => o.punkt === punkt.id && (!o.sichtbarWenn || pruefe(o.sichtbarWenn, l)));
      const personen = personenAmStandort(z).map((p) => {
        const st = z.personen.find((x) => x.id === p.id)!;
        return `<li class="person"><strong>${esc(p.name)}</strong>${st.betreut ? ' <span class="marke-text">betreut</span>' : ''} ${mitBedienung ? personKnoepfe(p.id) : ''}${aussagenHtml(p.id)}</li>`;
      });
      const hinweise = hinweiseAmStandort(z).map((h) => {
        const befund = z.untersucht.includes(h.id);
        return `<li class="person"><strong>${esc(h.name)}</strong> ${mitBedienung && !befund ? `<button type="button" class="knopf klein" data-untersuchen="${h.id}">Untersuchen</button>` : ''}${befund ? `<p class="befund">${esc(h.befund)}</p>` : ''}</li>`;
      });
      return `<p class="lage">${esc(szenenBild(z).beschreibung)}</p>
        ${sicht.length ? `<ul class="sicht">${sicht.map((o) => `<li class="${o.art}">${esc(o.text)}</li>`).join('')}</ul>` : ''}
        ${personen.length ? `<h3>${icon('personen')}Personen</h3><ul class="personen">${personen.join('')}</ul>` : ''}
        ${hinweise.length ? `<h3>${icon('auge')}Untersuchen</h3><ul class="personen">${hinweise.join('')}</ul>` : ''}
        ${mitBedienung ? `<h3>${icon('ort')}Weitergehen</h3><div class="wege">${punkt.verbindungen.map((v) => `<button type="button" class="knopf leise" data-gehe="${v.ziel}">${icon('pfeil')}${esc(v.label)}</button>`).join('')}</div>` : ''}`;
    }

    function zeichneErkundung(): void {
      const punkt = z.szenario.punkte.find((p) => p.id === z.standort)!;
      teil('standort').textContent = punkt.name;
      if (nurText) {
        setze(teil('pano'), `<div class="erkundung"><h2>${esc(punkt.name)}</h2>${lageText(true)}</div>`);
        return;
      }
      setze(teil('lagetext'), lageText(false));
      panorama?.zeige(punkt.id, szenenBild(z).bild, punkt.blick, szeneMarker(z), (pfad) => bildUrl(z.szenario.id, pfad));
      zeichnePopup();
    }

    function zeichnePopup(): void {
      const el = teil('popup');
      const person = popup?.art === 'person' ? personenAmStandort(z).find((p) => p.id === popup!.id) : undefined;
      const hinweis = popup?.art === 'hinweis' ? hinweiseAmStandort(z).find((h) => h.id === popup!.id) : undefined;
      if (!person && !hinweis) popup = null;
      el.hidden = !popup;
      if (!popup) return;
      const inhalt = person
        ? `<strong>${esc(person.name)}</strong>${aussagenHtml(person.id)}<div class="reihe">${personKnoepfe(person.id)}</div>`
        : `<strong>${esc(hinweis!.name)}</strong><p class="befund">${esc(hinweis!.befund)}</p>`;
      setze(el, `<button type="button" class="mini schliessen" data-popup-zu title="Schließen" aria-label="Schließen">${icon('schliessen')}</button>${inhalt}`);
    }

    function waehleMarker(m: SzeneMarker, perTastatur = false): void {
      if (istBeendet(z)) return;
      if (m.art === 'weg') {
        popup = null;
        tue({ art: 'gehe', punktId: m.ziel });
        // Fokus bleibt im Panorama, damit Tab wieder zu den neuen Markern führt
        if (perTastatur) teil('pano').focus();
      } else if (m.art === 'person') {
        popup = { art: 'person', id: m.personId };
        tue({ art: 'ansprechen', personId: m.personId });
        if (perTastatur) teil('popup').querySelector<HTMLElement>('[data-popup-zu]')?.focus();
      } else if (m.art === 'hinweis') {
        popup = { art: 'hinweis', id: m.hinweisId };
        tue({ art: 'untersuchen', hinweisId: m.hinweisId });
        if (perTastatur) teil('popup').querySelector<HTMLElement>('[data-popup-zu]')?.focus();
      }
    }

    function zeichneMeldungen(): void {
      const text = (e: Ereignis) => {
        if (e.art === 'rueckmeldung' || e.art === 'meldung') return e.text;
        if (e.art === 'eintreffen') return `Eingetroffen: ${e.was}`;
        if (e.art === 'befehl') return `Befehl: ${e.text}`;
        return '';
      };
      const symbol: Partial<Record<Ereignis['art'], IconName>> = { rueckmeldung: 'funk', meldung: 'sprechen', eintreffen: 'fahrzeug', befehl: 'befehl' };
      // Rückfrage: Rückmeldung direkt nach einem nicht ausgeführten Befehl (gleiche Zeit) – wird hervorgehoben
      const rueckfragen = new Set(z.protokoll.filter((e, i) => {
        const vorher = z.protokoll[i - 1];
        return e.art === 'rueckmeldung' && vorher?.art === 'befehl' && !vorher.ausgefuehrt && vorher.t === e.t;
      }));
      const zeilen = [...z.protokoll].reverse().filter((e) => text(e)).slice(0, 40);
      const schalter = (name: 'ton' | 'sprache', titel: string, ic: IconName) =>
        `<button type="button" class="mini" data-ton="${name}" aria-pressed="${ton[name]}" title="${titel} ${ton[name] ? 'aus' : 'ein'}schalten" aria-label="${titel}">${icon(ic)}</button>`;
      setze(teil('meldungen'), `<div class="meldungen-kopf">${kartenKopf('funk', 'Funk & Meldungen', `${zeilen.length}`)}${schalter('ton', 'Funkton', 'lautsprecher')}${spracheMoeglich() ? schalter('sprache', 'Meldungen vorlesen', 'sprechen') : ''}</div><ol tabindex="0" aria-label="Meldungen, neueste zuerst">${zeilen
        .map((e) => {
          const rf = rueckfragen.has(e);
          return `<li class="${e.art}${rf ? ' rueckfrage' : ''}"><span class="t">${mmss(e.t)}</span><span class="m-icon">${icon(rf ? 'warnung' : symbol[e.art] ?? 'funk')}</span><span class="m-text">${esc(text(e))}</span></li>`;
        })
        .join('')}</ol>${z.protokoll.some((e) => e.art === 'rueckmeldung') ? '' : '<p class="meldungen-hinweis">Rückmeldungen deiner Trupps und Meldungen der Leitstelle erscheinen hier.</p>'}`);
    }

    function aufgabeText(m: Zustand['mannschaft'][number]): string {
      const sicherung = m.sicherung ? `Sicherheitstrupp ${z.szenario.sicherheitstrupp?.ziel ?? ''}` : '';
      const druck = m.pa && m.pa.druck < 300 ? ` · PA ${Math.floor(m.pa.druck / 10) * 10} bar` : '';
      if (m.aufgabe.art === 'frei') return (sicherung || 'frei') + druck;
      if (m.aufgabe.art === 'rueckzug') return `auf dem Rückweg (${mmss(Math.max(0, m.aufgabe.bis - z.zeit))})`;
      let text: string;
      if (m.aufgabe.art === 'betreuung') {
        const ps = m.aufgabe.personIds.map((id) => z.personen.find((p) => p.id === id)!);
        text = `${ps.every((p) => p.art === 'zeuge') ? 'Sammelstelle' : 'Betreuung'}: ${ps.map((p) => p.name).join(', ')}`;
      } else {
        const id = m.aufgabe.auftragId;
        const a = z.auftraege.find((x) => x.id === id)!;
        const aktion = z.szenario.aktionen.find((x) => x.id === a.aktionId)!;
        const rest = a.status === 'laeuft' ? `noch ${mmss(a.ende - z.zeit)}` : '';
        text = m.aufgabe.als
          ? `${m.aufgabe.als} (${aktion.auftrag} ${aktion.ziel}${rest ? `, ${rest}` : ''})`
          : `${aktion.auftrag} ${aktion.ziel}${rest ? ` (${rest})` : ''}`;
      }
      return sicherung ? `${text} · ${sicherung}` : text;
    }

    /** Eingeklappte Blöcke der Seitenleiste (Fahrzeug-instanzId bzw. 'mittel'); Mittel startet eingeklappt */
    const zu = new Set<string>(['mittel']);

    /** Atemschutzüberwachung: Einsatzzeit und letzter gemeldeter Druck je Trupp – der aktuelle Druck nur auf Abfrage */
    function atemschutzHtml(): string {
      const liste = paAuftraege(z);
      if (!liste.length) return '';
      return `${kartenKopf('luft', 'Atemschutzüberwachung', `${liste.length} ${liste.length === 1 ? 'Trupp' : 'Trupps'}`)}<ul class="atemschutz">${liste.map((a) => {
        const letzte = a.pa!.abfragen.at(-1);
        const aktion = z.szenario.aktionen.find((x) => x.id === a.aktionId)!;
        const weg = aktion.wege.find((w) => w.id === a.weg);
        return `<li data-pa="${a.id}"><div><b>${esc(a.einheitName)}</b><small>${esc(aktion.auftrag)} ${esc(aktion.ziel)}</small></div>
          <dl><div><dt>Einsatzzeit</dt><dd class="mono" data-pa-seit="${a.start}"></dd></div><div><dt>Letzter Druck</dt><dd class="mono">${letzte ? `${letzte.druck} bar (${mmss(letzte.t)})` : 'noch nicht abgefragt'}</dd></div><div><dt>Rückzug bei</dt><dd class="mono">${rueckzugsdruck(weg?.dauer ?? 0)} bar</dd></div></dl>
          <div class="reihe"><button type="button" class="knopf klein" data-druck="${a.id}">Druck abfragen</button><button type="button" class="knopf klein leise" data-zurueck="${a.einheit[0]}" data-von="atemschutz">Rückzug befehlen</button></div></li>`;
      }).join('')}</ul>`;
    }

    function zeichneMannschaft(): void {
      const zeile = (kurz: string, m: Zustand['mannschaft'][number], titel: string) => {
        const klasse = istFrei(m) ? 'frei' : m.aufgabe.art === 'frei' ? 'sicherung' : m.aufgabe.art;
        const zurueck = m.aufgabe.art !== 'rueckzug' && (m.aufgabe.art !== 'frei' || m.sicherung);
        return `<tr class="${klasse}"><td title="${esc(titel)}"><span class="kuerzel">${esc(kurz)}</span></td><td data-aufgabe="${m.id}">${esc(aufgabeText(m))}</td>
          <td>${zurueck ? `<button type="button" class="mini" data-zurueck="${m.id}" title="Zurückziehen" aria-label="${esc(titel)} zurückziehen">${icon('rueckgaengig')}</button>` : ''}</td></tr>`;
      };
      const bloecke = z.fahrzeuge.filter((f) => f.vorOrt).map((f) => {
        const ms = z.mannschaft.filter((m) => m.fahrzeug === f.instanzId);
        const typ = FAHRZEUGE.fahrzeuge.find((x) => x.typ === f.typ)!;
        const imTrupp = new Set<string>();
        const zeilen: string[] = [];
        for (const [trupp, rollen] of Object.entries(typ.trupps)) {
          const tm = rollen.map((r) => ms.find((m) => m.rolle === r)).filter((m) => m !== undefined);
          if (tm.length !== rollen.length) continue;
          tm.forEach((m) => imTrupp.add(m.id));
          const kurz = TRUPP_KURZ[trupp] ?? trupp.slice(0, 2).toUpperCase();
          const name = trupp.charAt(0).toUpperCase() + trupp.slice(1);
          if (tm.every((m) => aufgabeText(m) === aufgabeText(tm[0]))) zeilen.push(zeile(kurz, tm[0], name));
          else for (const m of tm) zeilen.push(zeile(m.rolle, m, `${name}: ${FAHRZEUGE.rollen[m.rolle] ?? m.rolle}`));
        }
        for (const m of ms.filter((x) => !imTrupp.has(x.id))) zeilen.push(zeile(m.rolle, m, FAHRZEUGE.rollen[m.rolle] ?? m.rolle));
        const frei = ms.filter(istFrei).length;
        return `<details class="fz-block" data-fz="${f.instanzId}" ${zu.has(f.instanzId) ? '' : 'open'}>
          <summary><span class="fz-name">${esc(fahrzeugName(z, f))}${f.eigenes ? ' <small>eigenes</small>' : ''}</span>${z.wasserModus && wasserAnzeige(z, f) ? `<span class="fz-wasser" data-wasser="${f.instanzId}">${wasserAnzeige(z, f)}</span>` : ''}<span class="fz-frei${frei ? '' : ' leer'}">${frei}/${ms.length} frei</span></summary>
          <table>${zeilen.join('')}</table></details>`;
      });
      const mittel = Object.entries(z.mittel).map(([id, m]) => {
        const frei = m.gesamt - m.gebunden;
        return `<li class="${frei ? '' : 'aus'}"><span>${esc(FAHRZEUGE.mittel[id] ?? id)}</span><b>${frei}/${m.gesamt}</b><i style="width:${(frei / Math.max(m.gesamt, 1)) * 100}%"></i></li>`;
      });
      const aufgebraucht = Object.values(z.mittel).filter((m) => m.gesamt - m.gebunden <= 0).length;
      const freiGesamt = z.mannschaft.filter(istFrei).length;
      setze(teil('mannschaft'), `${atemschutzHtml()}${kartenKopf('personen', 'Mannschaft', `${freiGesamt}/${z.mannschaft.length} frei`)}${bloecke.join('')}
        <details class="fz-block mittel-block" data-fz="mittel" ${zu.has('mittel') ? '' : 'open'}>
          <summary><span class="fz-name">${icon('geraet')}Mittel</span><span class="fz-frei${aufgebraucht ? ' leer' : ''}">${aufgebraucht ? `${aufgebraucht} aufgebraucht` : 'alle verfügbar'}</span></summary>
          <ul class="mittel">${mittel.join('') || '<li class="leise">–</li>'}</ul></details>`);
    }

    // --- Befehl Modus A ---
    function einheitAusForm(): { wahl?: EinheitWahl; name: string } {
      if (form.einheit.startsWith('trupp:')) {
        const [, fahrzeug, trupp] = form.einheit.split(':');
        const t = standardTrupps(z).find((x) => x.fahrzeug === fahrzeug && x.trupp === trupp);
        return { wahl: { art: 'trupp', fahrzeug, trupp }, name: t?.name ?? trupp };
      }
      const ids = (form.einheit === 'bilden' ? [form.p1, form.p2] : form.einheit === 'person' ? [form.p1] : []).filter(Boolean);
      return ids.length ? { wahl: { art: 'personen', ids }, name: einheitName(z, ids) } : { name: '' };
    }

    /** Mittel zum gewählten Auftrag; steht das Ziel fest, nur die dafür vorgesehenen */
    function mittelAuswahl(): string[] {
      const passend = z.szenario.aktionen.filter((a) => a.auftrag === form.auftrag && (!form.ziel || a.ziel === form.ziel));
      return [...new Set(passend.flatMap((a) => a.mittel.optionen))];
    }

    const fahrzeugOptionen = (leer: string, gewaehlt: string) => option('', leer, gewaehlt) + pumpenFahrzeuge(z).map((f) => {
      const wasser = z.wasserModus ? wasserAnzeige(z, f) : '';
      return option(f.instanzId, fahrzeugName(z, f) + (wasser ? ` (${wasser})` : ''), gewaehlt);
    }).join('');

    function zeichneBefehlA(): void {
      const aktionen = z.szenario.aktionen;
      const sicherung = form.auftrag === SICHERUNG;
      const auftraege = [...new Set(aktionen.map((a) => a.auftrag)), ...(z.szenario.sicherheitstrupp ? [SICHERUNG] : [])];
      const passend = aktionen.filter((a) => a.auftrag === form.auftrag);
      const mittel = sicherung ? ['pa'] : mittelAuswahl();
      const ziele = sicherung ? [z.szenario.sicherheitstrupp!.ziel] : passend.map((a) => a.ziel);
      const aktion = passend.find((a) => a.ziel === form.ziel);
      const freieM = z.mannschaft.filter((m) => m.aufgabe.art === 'frei');
      const personWahl = (feld: 'p1' | 'p2') => `<select data-form="${feld}">${option('', '– Person –', form[feld])}${freieM.map((m) => option(m.id, mitgliedName(z, m.id) + (m.sicherung ? ' – Sicherheitstrupp' : ''), form[feld])).join('')}</select>`;
      const wasser = (aktion ?? passend.find((a) => a.wasser))?.wasser;
      const e = einheitAusForm();
      const vorschau = e.name && form.auftrag
        ? befehlssatz(e.name, form.auftrag, form.mittel.map((m) => FAHRZEUGE.mittel[m] ?? m), form.ziel || undefined, aktion?.wege.find((w) => w.id === form.weg)?.label, fahrzeugAngabe(z, wasser, form.fahrzeug))
        : '';
      setze(teil('befehl'), `${kartenKopf('befehl', 'Befehl', 'Modus A')}
        <label><span class="nr">1</span>Einheit <select data-form="einheit">${option('', '– wählen –', form.einheit)}
          ${standardTrupps(z).map((t) => option(`trupp:${t.fahrzeug}:${t.trupp}`, t.name + (t.frei ? '' : ' (gebunden)'), form.einheit, !t.frei)).join('')}
          ${option('bilden', 'Trupp bilden …', form.einheit)}${option('person', 'Einzelperson …', form.einheit)}</select></label>
        ${form.einheit === 'bilden' ? `<div class="reihe">${personWahl('p1')}${personWahl('p2')}</div>` : form.einheit === 'person' ? personWahl('p1') : ''}
        <label><span class="nr">2</span>Auftrag <select data-form="auftrag">${option('', '– wählen –', form.auftrag)}${auftraege.map((a) => option(a, a, form.auftrag)).join('')}</select></label>
        <fieldset><legend><span class="nr">3</span>Mittel</legend>${mittel.length ? mittel.map((m) => `<label class="inline"><input type="checkbox" data-mittel="${m}" ${form.mittel.includes(m) ? 'checked' : ''} />${esc(FAHRZEUGE.mittel[m] ?? m)}</label>`).join('') : `<span class="leise">${form.auftrag ? 'keine Mittel nötig' : 'erst Auftrag wählen'}</span>`}</fieldset>
        <div class="zwei"><label><span class="nr">4</span>Ziel <select data-form="ziel">${option('', 'ohne Angabe', form.ziel)}${ziele.map((ziel) => option(ziel, ziel, form.ziel)).join('')}</select></label>
        <label><span class="nr">5</span>Weg <select data-form="weg">${option('', 'ohne Angabe', form.weg)}${(aktion?.wege ?? []).map((w) => option(w.id, w.label, form.weg)).join('')}</select></label></div>
        ${wasser ? `<label><span class="nr">6</span>${FAHRZEUG_FELD[wasser]} <select data-form="fahrzeug">${fahrzeugOptionen('ohne Angabe', form.fahrzeug)}</select></label>` : ''}
        <p class="vorschau${vorschau ? ' voll' : ''}">${icon('funk')}${vorschau ? `<span>„${esc(vorschau)}“</span>` : '<span class="leise">Befehlsvorschau – Einheit und Auftrag wählen</span>'}</p>
        <div class="befehl-fuss"><button type="button" class="knopf breit" data-aktion="befehl-a" ${e.wahl && form.auftrag ? '' : 'disabled'}>${icon('befehl')}Befehl geben</button></div>`);
    }

    function zeichneBefehlB(): void {
      const arten = (['verbrauch', 'versorgung'] as const).filter((w) => z.szenario.aktionen.some((a) => a.wasser === w));
      setze(teil('befehl'), `${kartenKopf('befehl', 'Befehl', 'Modus B')}${arten.map((w) =>
        `<label class="fz-wahl">${FAHRZEUG_FELD[w]} <select data-fahrzeug-b="${w}">${fahrzeugOptionen('automatisch', fahrzeugB[w])}</select></label>`).join('')}<div class="knopfliste">
        ${z.szenario.sicherheitstrupp ? `<button type="button" class="knopf leise" data-aktion="sicherheitstrupp" ${z.sicherheitstrupp ? 'disabled' : ''}>${z.sicherheitstrupp ? `Sicherheitstrupp steht (${esc(z.sicherheitstrupp.name)})` : `Sicherheitstrupp am ${esc(z.szenario.sicherheitstrupp.ziel)} stellen`}</button>` : ''}${z.szenario.aktionen
        .flatMap((a) => a.wege.filter((w) => w.knopf || w.id === a.standardWeg).map((w) =>
          `<button type="button" class="knopf leise" data-aktion-b="${a.id}" data-weg-b="${w.id}">${esc(w.knopf ?? a.knopf)}</button>`)).join('')}</div>`);
    }

    function zeichneNachalarm(): void {
      const anfahrt = [
        ...z.fahrzeuge.filter((f) => !f.vorOrt).map((f) => ({ was: f.typ, t: f.eintreffen })),
        ...z.externe.filter((e) => !e.vorOrt).map((e) => ({ was: e.typ, t: e.eintreffen })),
      ];
      teil('reiter-zahl="nachalarm"').innerHTML = anfahrt.length ? `${anfahrt.length}<span class="nur-sr"> auf Anfahrt</span>` : '';
      const aussagen = z.szenario.lagemeldung ?? [];
      const zf = z.zugfuehrer?.vorOrt ?? false;
      const uebergeben = z.meldungen.some((m) => m.an === 'zugfuehrer');
      if (!zf) meldung.an = 'leitstelle';
      const lagemeldung = aussagen.length ? `${kartenKopf('funk', 'Lagemeldung')}
        <form class="lagemeldung" data-lagemeldung>
          <div class="segmente" role="radiogroup" aria-label="Empfänger">
            <label><input type="radio" name="an" value="leitstelle" data-meldung-an="leitstelle" ${meldung.an === 'leitstelle' ? 'checked' : ''} /><span>Leitstelle</span></label>
            <label><input type="radio" name="an" value="zugfuehrer" data-meldung-an="zugfuehrer" ${meldung.an === 'zugfuehrer' ? 'checked' : ''} ${zf ? '' : 'disabled'} /><span>${zf ? (uebergeben ? 'Zugführer (übergeben)' : 'Zugführer') : 'Zugführer (noch nicht da)'}</span></label>
          </div>
          <fieldset><legend>Welche Aussagen treffen zu?</legend>${aussagen.map((a, i) => `<label class="inline"><input type="checkbox" data-aussage="${i}" ${meldung.aussagen.includes(i) ? 'checked' : ''} /><span>${esc(a.text)}</span></label>`).join('')}</fieldset>
          <p class="vorschau${meldung.aussagen.length ? ' voll' : ''}">${icon('funk')}<span${meldung.aussagen.length ? '' : ' class="leise"'}>${meldung.aussagen.length ? `„${esc(meldungsText(z, meldung.an, meldung.aussagen))}“` : 'Einsatzort, Maßnahmen und Nachforderungen werden ergänzt.'}</span></p>
          <button type="submit" class="knopf breit" data-melden ${meldung.aussagen.length ? '' : 'disabled'}>${icon('funk')}${meldung.an === 'zugfuehrer' ? 'An den Zugführer übergeben' : 'Lagemeldung absetzen'}</button>
        </form>` : '';
      setze(teil('nachalarm'), `${lagemeldung}${kartenKopf('alarm', 'Nachalarmieren', anfahrt.length ? `${anfahrt.length} auf Anfahrt` : '')}
        <div class="reihe"><select data-nachalarm-typ aria-label="Fahrzeugtyp">${FAHRZEUGE.fahrzeuge.map((f) => option(f.typ, f.typ, nachalarmTyp)).join('')}</select>
        <button type="button" class="knopf klein" data-aktion="nachalarm">Alarmieren</button></div>
        <button type="button" class="knopf klein leise breit" data-aktion="nachalarm-rd">${icon('alarm')}Rettungsdienst nachfordern (RTW)</button>
        ${anfahrt.length ? `<ul class="anfahrt">${anfahrt.map((a) => `<li>${icon('fahrzeug')}<span>${esc(a.was)}</span><span class="mono" data-eintreffen="${a.t}">${mmss(a.t - z.zeit)}</span></li>`).join('')}</ul>` : ''}`);
    }

    function zeichneUhr(): void {
      teil('uhr').textContent = mmss(z.zeit);
      karte?.(z);
      const k = wurzel.querySelector<HTMLElement>('[data-aktion="denkpause"]')!;
      const pause = z.denkpause.aktiv ? 'an' : 'aus';
      if (k.dataset.zustand !== pause) {
        k.dataset.zustand = pause;
        k.innerHTML = `${icon('pause')}${z.denkpause.aktiv ? 'Denkpause beenden' : 'Denkpause starten'}`;
        k.setAttribute('aria-pressed', String(z.denkpause.aktiv));
        k.title = z.denkpause.aktiv ? 'Die Lage verschlechtert sich nicht; Uhr, Aufträge und Anfahrten laufen weiter' : 'Hält die Verschlechterung der Lage an, um sie zu beurteilen; Uhr, Aufträge und Anfahrten laufen weiter';
        k.classList.toggle('an', z.denkpause.aktiv);
      }
      const pa = paAuftraege(z);
      const zahl = teil('reiter-zahl="mannschaft"');
      // Zwei Minuten vor Ablauf der Frist erinnert der Reiter an die Druckabfrage
      const faellig = pa.filter((a) => a.pa!.naechste - z.zeit < 120).map((a) => a.id);
      zahl.textContent = faellig.length ? 'Druck abfragen' : pa.length ? `${pa.length}× PA` : `${z.mannschaft.filter(istFrei).length}/${z.mannschaft.length} frei`;
      zahl.classList.toggle('faellig', faellig.length > 0);
      for (const el of wurzel.querySelectorAll<HTMLElement>('[data-pa]')) el.classList.toggle('faellig', faellig.includes(el.dataset.pa!));
      for (const el of wurzel.querySelectorAll<HTMLElement>('[data-pa-seit]')) el.textContent = mmss(z.zeit - Number(el.dataset.paSeit));
      for (const el of wurzel.querySelectorAll<HTMLElement>('[data-eintreffen]')) el.textContent = mmss(Math.max(0, Number(el.dataset.eintreffen) - z.zeit));
      for (const el of wurzel.querySelectorAll<HTMLElement>('[data-wasser]')) {
        const f = z.fahrzeuge.find((x) => x.instanzId === el.dataset.wasser);
        if (f) {
          el.textContent = wasserAnzeige(z, f);
          // „Tank leer“ ist Gefahr (rot), „kein Tank“ nur eine Eigenschaft des Fahrzeugs (neutral)
          el.classList.toggle('leer', el.textContent === 'Tank leer');
          el.classList.toggle('ohne', el.textContent === 'kein Tank');
        }
      }
      for (const el of wurzel.querySelectorAll<HTMLElement>('[data-aufgabe]')) {
        const m = z.mannschaft.find((x) => x.id === el.dataset.aufgabe);
        if (m) el.textContent = aufgabeText(m);
      }
    }

    function zeichne(alles = false): void {
      vertone();
      if (istBeendet(z)) {
        stoppe();
        const f = auswerten(z);
        const betroffene = f.personen.filter((p) => p.art !== 'zeuge');
        merkeEinsatz(speicher, {
          szenarioId: z.szenario.id, titel: f.titel, am: new Date().toISOString(), grund: f.grund ?? 'abbruch', dauer: f.dauer,
          gerettet: betroffene.filter((p) => p.gerettetUm !== null).length, betroffene: betroffene.length, soll: sollBilanz(f),
        });
        ziel.innerHTML = feedbackHtml(z);
        window.scrollTo(0, 0);
        ziel.querySelector('[data-aktion="drucken"]')!.addEventListener('click', () => window.print());
        ziel.querySelector('[data-aktion="neu"]')!.addEventListener('click', startmenue);
        ziel.querySelector('[data-aktion="nochmal"]')!.addEventListener('click', () => alarm(letztesRoh, z.wurf.ergebnis));
        return;
      }
      const neu = `${z.protokoll.length}|${z.standort}|${z.personen.map((p) => +p.angesprochen).join('')}`;
      if (alles || neu !== signatur) {
        signatur = neu;
        zeichneErkundung();
        zeichneMeldungen();
        zeichneMannschaft();
        if (z.modus === 'A') zeichneBefehlA();
        else zeichneBefehlB();
        zeichneNachalarm();
      }
      zeichneUhr();
    }

    wurzel.addEventListener('toggle', (ev) => {
      const d = ev.target as HTMLDetailsElement;
      if (!d.dataset?.fz) return;
      if (d.open) zu.delete(d.dataset.fz);
      else zu.add(d.dataset.fz);
    }, true);

    wurzel.addEventListener('change', (ev) => {
      const el = ev.target as HTMLInputElement | HTMLSelectElement;
      if (el.dataset.meldungAn) {
        meldung.an = el.dataset.meldungAn as Empfaenger;
        zeichneNachalarm();
      } else if (el.dataset.aussage) {
        const i = Number(el.dataset.aussage);
        meldung.aussagen = (el as HTMLInputElement).checked ? [...meldung.aussagen, i] : meldung.aussagen.filter((x) => x !== i);
        zeichneNachalarm();
      } else if (el.dataset.form) {
        const feld = el.dataset.form as keyof FormA;
        if (feld === 'mittel') return;
        (form[feld] as string) = el.value;
        if (feld === 'einheit') form.p1 = form.p2 = '';
        if (feld === 'auftrag') Object.assign(form, { mittel: [], ziel: '', weg: '', fahrzeug: '' });
        if (feld === 'ziel') {
          form.weg = '';
          if (form.auftrag !== SICHERUNG) form.mittel = form.mittel.filter((m) => mittelAuswahl().includes(m));
        }
        zeichneBefehlA();
      } else if (el.dataset.nachalarmTyp !== undefined) {
        nachalarmTyp = el.value;
      } else if (el.dataset.betreuerFuer) {
        betreuerWahl[el.dataset.betreuerFuer] = el.value;
      } else if (el.dataset.fahrzeugB) {
        fahrzeugB[el.dataset.fahrzeugB as keyof typeof fahrzeugB] = el.value;
      } else if (el.dataset.mittel) {
        const m = el.dataset.mittel;
        form.mittel = (el as HTMLInputElement).checked ? [...form.mittel, m] : form.mittel.filter((x) => x !== m);
        zeichneBefehlA();
      }
    });

    wurzel.addEventListener('submit', (ev) => {
      ev.preventDefault();
      if (!meldung.aussagen.length || istBeendet(z)) return;
      const b: Befehl = { art: 'meldung', an: meldung.an, aussagen: meldung.aussagen };
      meldung.aussagen = [];
      tue(b);
    });

    wurzel.addEventListener('click', (ev) => {
      const el = (ev.target as HTMLElement).closest<HTMLElement>('button');
      if (!el || istBeendet(z)) return;
      const d = el.dataset;
      if (d.popupZu !== undefined) schliessePopup();
      else if (d.ton) {
        const name = d.ton as 'ton' | 'sprache';
        ton[name] = !ton[name];
        speichereTon(ton);
        if (!ton.sprache) schweige();
        if (name === 'ton' && ton.ton) funkton();
        zeichneMeldungen();
      } else if (d.druck) tue({ art: 'druckabfrage', auftragId: d.druck });
      else if (d.aktion === 'ansicht') {
        const k = teil('draufsicht');
        k.hidden = !k.hidden;
        el.textContent = k.hidden ? 'Draufsicht' : '360°-Ansicht';
        el.setAttribute('aria-pressed', String(!k.hidden));
      } else if (d.gehe) tue({ art: 'gehe', punktId: d.gehe });
      else if (d.ansprechen) tue({ art: 'ansprechen', personId: d.ansprechen });
      else if (d.untersuchen) tue({ art: 'untersuchen', hinweisId: d.untersuchen });
      else if (d.betreuung) {
        const wahl = el.parentElement?.querySelector<HTMLSelectElement>('select[data-betreuer-fuer]');
        tue({ art: 'betreuung', personId: d.betreuung, mitglied: wahl?.value || undefined });
      } else if (d.aktion === 'sicherheitstrupp') tue({ art: 'sicherheitstrupp' });
      else if (d.uebergabe) tue({ art: 'uebergabe', personId: d.uebergabe });
      else if (d.zurueck) tue({ art: 'zurueckziehen', mitglied: d.zurueck });
      else if (d.aktionB) {
        const w = z.szenario.aktionen.find((a) => a.id === d.aktionB)?.wasser;
        tue({ art: 'aktion', aktionId: d.aktionB, wegId: d.wegB, fahrzeug: (w && fahrzeugB[w]) || undefined });
      }
      else if (d.aktion === 'denkpause') {
        z = setzeDenkpause(z, !z.denkpause.aktiv);
        zeichne();
      } else if (d.aktion === 'beenden') {
        if (window.confirm('Übung beenden und zur Auswertung?')) tue({ art: 'abbruch' });
      }
      else if (d.aktion === 'nachalarm') tue({ art: 'nachalarm', typ: wurzel.querySelector<HTMLSelectElement>('[data-nachalarm-typ]')!.value });
      else if (d.aktion === 'nachalarm-rd') tue({ art: 'nachalarmRettungsdienst' });
      else if (d.aktion === 'befehl-a') {
        const e = einheitAusForm();
        if (!e.wahl) return;
        if (form.auftrag === SICHERUNG) {
          return befiehl({ art: 'sicherheitstrupp', einheit: e.wahl, mittel: form.mittel });
        }
        const aktion = z.szenario.aktionen.find((a) => a.auftrag === form.auftrag && a.ziel === form.ziel);
        const weg = aktion?.wege.find((w) => w.id === form.weg)?.label;
        befiehl({ art: 'auftrag', einheit: e.wahl, auftrag: form.auftrag, mittel: form.mittel, ziel: form.ziel || undefined, weg, fahrzeug: form.fahrzeug || undefined });
      }
    });

    import('./panorama.ts')
      .then((m) => {
        if (!wurzel.isConnected) return; // Einsatz schon verlassen
        panorama = m.erstellePanorama(teil('pano'), waehleMarker);
      })
      .catch((e) => {
        console.warn('Panorama nicht verfügbar, Erkundung als Text:', e);
        nurText = true;
        wurzel.classList.add('nur-text');
      })
      .finally(() => {
        if (wurzel.isConnected) zeichne(true);
      });

    zeichne(true);
    timer = setInterval(() => {
      const jetzt = performance.now();
      const dt = Math.min((jetzt - zuletzt) / 1000, TAKT_MAX_S);
      zuletzt = jetzt;
      if (document.hidden) return; // im Hintergrund steht der Einsatz still
      z = schritt(z, dt);
      zeichne();
    }, TAKT_MS);
  }

  if (sofort && szenarien.length) neuerAlarm();
  else startmenue();
  return stoppe;
}
