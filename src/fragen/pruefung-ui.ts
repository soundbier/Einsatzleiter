// Prüfungsmodus: Einstellungen → Fragen unter Zeitdruck ohne Auflösung → Ergebnis je Kategorie.
import katalog from '../../data/fragen.csv?raw';
import { mmss } from '../einsatz/feedback/auswerten.ts';
import { esc } from '../shared/html.ts';
import { icon } from '../shared/icons.ts';
import { speicher } from '../shared/speicher.ts';
import { schuetzeVorVerlassen } from '../shared/verlassen.ts';
import { bewerte, ladeLernstand, speichereLernstand } from './lernstand.ts';
import { istRichtig, werteAus, zieheFragen, type Antworten } from './pruefung.ts';
import { pruefeFragen, type Buchstabe, type Frage } from './validierung.ts';

const ANZAHLEN = [10, 20, 30, 50];
const ZEITEN = [0, 10, 20, 30, 45];
const VERLASSEN = 'Die laufende Prüfung geht verloren. Trotzdem verlassen?';

export function zeigePruefung(ziel: HTMLElement): () => void {
  const alle = pruefeFragen(katalog).fragen.filter((q) => q.typ !== 'frei');
  const lehrgaenge = [...new Set(alle.map((q) => q.lehrgang))].sort();
  const wahl = { anzahl: 20, minuten: 20, lehrgang: '' };
  let timer: ReturnType<typeof setInterval> | undefined;
  let taste: ((e: KeyboardEvent) => void) | undefined;

  function stoppe(): void {
    clearInterval(timer);
    if (taste) document.removeEventListener('keydown', taste);
    taste = undefined;
    schuetzeVorVerlassen(null);
  }

  function start(): void {
    stoppe();
    const segmente = (name: string, titel: string, werte: [string, string][], gewaehlt: string) =>
      `<h3 id="titel-${name}">${titel}</h3><div class="segmente" role="radiogroup" aria-labelledby="titel-${name}">${werte.map(([w, t]) => `<label><input type="radio" name="${name}" value="${esc(w)}" ${w === gewaehlt ? 'checked' : ''} /><span>${esc(t)}</span></label>`).join('')}</div>`;
    ziel.innerHTML = `<main class="pruefung"><form class="karte">
      <h2 class="frage">Prüfung starten</h2>
      <p class="leise">Fragen ohne sofortige Auflösung. Das Ergebnis siehst du am Ende je Kategorie; es zählt auch für deinen Lernstand.</p>
      ${segmente('lehrgang', 'Lehrgang', [['', 'Alle'], ...lehrgaenge.map((l): [string, string] => [l, l])], wahl.lehrgang)}
      ${segmente('anzahl', 'Anzahl Fragen', ANZAHLEN.map((n) => [String(n), String(n)]), String(wahl.anzahl))}
      ${segmente('minuten', 'Zeitlimit', ZEITEN.map((n) => [String(n), n ? `${n} min` : 'ohne']), String(wahl.minuten))}
      <button type="submit" class="knopf gross breit">Prüfung starten ${icon('pfeil')}</button>
    </form></main>`;
    ziel.querySelector('form')!.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = new FormData(e.target as HTMLFormElement);
      Object.assign(wahl, { anzahl: Number(f.get('anzahl')), minuten: Number(f.get('minuten')), lehrgang: String(f.get('lehrgang')) });
      laufe(zieheFragen(alle.filter((q) => !wahl.lehrgang || q.lehrgang === wahl.lehrgang), wahl.anzahl));
    });
  }

  function laufe(fragen: Frage[]): void {
    const antworten: Antworten = {};
    const beginn = Date.now();
    const ende = wahl.minuten ? beginn + wahl.minuten * 60_000 : null;
    let nr = 0;
    schuetzeVorVerlassen(VERLASSEN);
    ziel.innerHTML = '<main class="pruefung"><section class="karte"></section></main>';
    const karte = ziel.querySelector<HTMLElement>('.karte')!;

    const uhrText = () => mmss(Math.max(0, ende ? (ende - Date.now()) / 1000 : (Date.now() - beginn) / 1000));
    const beantwortet = () => fragen.filter((q) => antworten[q.id]?.length).length;

    function zeichne(): void {
      const q = fragen[nr];
      const mehrfach = q.richtig.length > 1;
      const gewaehlt = antworten[q.id] ?? [];
      karte.innerHTML = `
        <div class="karte-kopf"><span>Frage ${nr + 1} von ${fragen.length} · ${beantwortet()} beantwortet</span><span class="mono" data-uhr title="${ende ? 'Restzeit' : 'Verstrichene Zeit'}">${uhrText()}</span></div>
        <progress max="${fragen.length}" value="${nr + 1}" aria-label="Fortschritt"></progress>
        <h2 class="frage" tabindex="-1">${esc(q.frage)}</h2>
        ${mehrfach ? '<p class="hinweis">Mehrere Antworten richtig</p>' : ''}
        <div class="antworten">${q.antworten.map((a) => `<label class="antwort${gewaehlt.includes(a.buchstabe) ? ' gewaehlt' : ''}"><input type="${mehrfach ? 'checkbox' : 'radio'}" name="antwort" value="${a.buchstabe}" ${gewaehlt.includes(a.buchstabe) ? 'checked' : ''} /> ${esc(a.text)}</label>`).join('')}</div>
        <div class="reihe">
          <button type="button" class="knopf leise" data-schritt="-1" ${nr ? '' : 'disabled'}>Zurück</button>
          ${nr < fragen.length - 1 ? `<button type="button" class="knopf" data-schritt="1">Weiter ${icon('pfeil')}</button>` : ''}
          <button type="button" class="knopf ${nr < fragen.length - 1 ? 'leise ' : ''}abgeben" data-abgeben>${icon('flagge')}Abgeben</button>
        </div>
        <p class="quelle"><span class="tasten"><kbd>1–${q.antworten.length}</kbd> antworten · <kbd>←</kbd> <kbd>→</kbd> blättern</span></p>`;
    }
    const blaettere = (d: number) => {
      if (!fragen[nr + d]) return;
      nr += d;
      zeichne();
      karte.querySelector<HTMLElement>('.frage')!.focus();
    };
    const gibAb = () => {
      stoppe();
      ergebnis(fragen, antworten, (Date.now() - beginn) / 1000);
    };

    karte.addEventListener('change', () => {
      antworten[fragen[nr].id] = [...karte.querySelectorAll<HTMLInputElement>('.antwort input:checked')].map((i) => i.value as Buchstabe);
      for (const l of karte.querySelectorAll('.antwort')) l.classList.toggle('gewaehlt', l.querySelector('input')!.checked);
      karte.querySelector('.karte-kopf span')!.textContent = `Frage ${nr + 1} von ${fragen.length} · ${beantwortet()} beantwortet`;
    });
    karte.addEventListener('click', (e) => {
      const k = (e.target as HTMLElement).closest<HTMLElement>('button');
      if (k?.dataset.schritt) blaettere(Number(k.dataset.schritt));
      else if (k?.dataset.abgeben !== undefined) {
        const offen = fragen.length - beantwortet();
        if (!offen || window.confirm(`Noch ${offen} ${offen === 1 ? 'Frage' : 'Fragen'} offen. Trotzdem abgeben?`)) gibAb();
      }
    });
    taste = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const i = '1234'.indexOf(e.key);
      if (i >= 0) karte.querySelectorAll<HTMLInputElement>('.antwort input')[i]?.click();
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') blaettere(e.key === 'ArrowLeft' ? -1 : 1);
      else return;
      e.preventDefault();
    };
    document.addEventListener('keydown', taste);
    timer = setInterval(() => {
      if (ende && Date.now() >= ende) return gibAb();
      const uhr = karte.querySelector<HTMLElement>('[data-uhr]')!;
      uhr.textContent = uhrText();
      uhr.classList.toggle('knapp', ende !== null && ende - Date.now() < 60_000);
    }, 500);
    zeichne();
  }

  function ergebnis(fragen: Frage[], antworten: Antworten, dauer: number): void {
    const e = werteAus(fragen, antworten);
    // Unbeantwortete Fragen sagen nichts über das Wissen aus und ändern den Lernstand nicht
    speichereLernstand(speicher, fragen.filter((q) => antworten[q.id]?.length).reduce((l, q) => bewerte(l, q.id, istRichtig(q, antworten[q.id])), ladeLernstand(speicher)));
    const texte = (q: Frage, b: Buchstabe[]) => q.antworten.filter((a) => b.includes(a.buchstabe)).map((a) => a.text).join(' · ');
    ziel.innerHTML = `<main class="feedback">
      <div class="fb-kopf"><div><p class="fb-kicker">Prüfungsergebnis</p><h2>${e.richtig} von ${e.gesamt} richtig (${Math.round((e.richtig / Math.max(1, e.gesamt)) * 100)} %)</h2></div>
        <span class="ergebnis-marke">${mmss(dauer)} min${wahl.minuten ? ` von ${wahl.minuten}` : ''}${e.unbeantwortet ? ` · ${e.unbeantwortet} offen` : ''}</span></div>
      <section class="fb-karte"><h3>${icon('liste')}Nach Kategorie</h3><table>${e.kategorien.map((k) =>
        `<tr><td>${esc(k.name)}</td><td><progress max="${k.gesamt}" value="${k.richtig}" aria-hidden="true"></progress></td><td class="mono">${k.richtig}/${k.gesamt}</td></tr>`).join('')}</table></section>
      <section class="fb-karte fb-zeit"><h3>${icon('buch')}Falsch oder offen</h3>${e.falsche.length ? `<ul class="fb-liste pruefung-fehler">${e.falsche.map((q) =>
        `<li><div><b>${esc(q.frage)}</b><small>Deine Antwort: ${esc(texte(q, antworten[q.id] ?? []) || 'keine')}</small><small class="loesung">Richtig: ${esc(texte(q, q.richtig))}</small>${q.musterloesung ? `<small>${esc(q.musterloesung)}</small>` : ''}${q.erklaerung ? `<small>Praxis: ${esc(q.erklaerung)}</small>` : ''}</div></li>`).join('')}</ul>` : `<p class="fb-leer">${icon('haken')}Alles richtig.</p>`}</section>
      <div class="fb-knoepfe"><button type="button" class="knopf leise" data-drucken>${icon('drucken')}Als PDF speichern</button>${e.falsche.length ? `<a class="knopf leise" href="#/fragen?ids=${e.falsche.map((q) => encodeURIComponent(q.id)).join(',')}">Diese Fragen üben</a>` : ''}<button type="button" class="knopf" data-neu>Neue Prüfung ${icon('pfeil')}</button></div>
    </main>`;
    ziel.querySelector('[data-neu]')!.addEventListener('click', start);
    ziel.querySelector('[data-drucken]')!.addEventListener('click', () => window.print());
    window.scrollTo(0, 0);
  }

  start();
  return stoppe;
}
