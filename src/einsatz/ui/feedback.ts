import { esc } from '../../shared/html.ts';
import { icon, type IconName } from '../../shared/icons.ts';
import { auswerten, mmss, sollBilanz, type SollStand } from '../feedback/auswerten.ts';
import type { Ereignis, Zustand } from '../sim/index.ts';

export const GRUND: Record<string, string> = { endbedingung: 'Einsatzziel erreicht', zeit: 'Zeit abgelaufen', abbruch: 'abgebrochen' };
const STATUS: Record<string, string> = { verborgen: 'nicht gefunden', sichtbar: 'nicht gerettet', gefunden: 'gefunden', gerettet: 'gerettet', uebergeben: 'übergeben' };
const SOLL: Record<SollStand, [string, string]> = { rechtzeitig: ['gut', 'im Zeitziel'], spaet: ['warn', 'zu spät'], fehlt: ['schlecht', 'fehlt'], offen: ['aus', 'noch offen'] };
const KUERZEL: Record<string, string> = { befehl: 'B', rueckmeldung: 'R', verschlechterung: 'V', meldung: 'M', eintreffen: 'E' };

function eintragText(e: Ereignis): string {
  switch (e.art) {
    case 'befehl': return `${e.ausgefuehrt ? 'Befehl' : 'Befehl (nicht ausgeführt)'}: ${e.text}`;
    case 'rueckmeldung': case 'meldung': return e.text;
    case 'verschlechterung': return `Verschlechterung: ${e.grund}`;
    case 'eintreffen': return `Eingetroffen: ${e.was}`;
    case 'denkpause': return e.an ? 'Denkpause an' : 'Denkpause aus';
    case 'ende': return `Ende (${GRUND[e.grund]})`;
    default: return '';
  }
}

export function feedbackHtml(z: Zustand): string {
  const f = auswerten(z);
  const dauer = Math.max(f.dauer, 1);
  const pos = (t: number) => `${(t / dauer) * 100}%`;
  const zeit = (t: number | null) => (t === null ? '' : ` ${mmss(t)}`);
  const personen = f.personen
    .map((p) => {
      const schritte = [p.gefundenUm !== null && `gefunden${zeit(p.gefundenUm)}`, p.gerettetUm !== null && `gerettet${zeit(p.gerettetUm)}`, p.uebergebenUm !== null && `übergeben${zeit(p.uebergebenUm)}`].filter(Boolean);
      return `<tr><td>${esc(p.name)}</td><td><span class="chip ${schritte.length ? 'gut' : p.art === 'zeuge' ? 'aus' : 'schlecht'}">${schritte.length ? schritte.join(' · ') : p.art === 'zeuge' ? 'Zeuge' : STATUS[p.status]}</span></td><td class="leise">${esc(p.zustand)}</td></tr>`;
    })
    .join('');
  const pausen = f.denkpausen.intervalle.map((i) => `<span class="pause" style="left:${pos(i.von)};width:${pos(i.bis - i.von)}"></span>`).join('');
  const marken = f.zeitstrahl
    .filter((e) => e.art in KUERZEL)
    .map((e) => `<span class="marke ${e.art}" style="left:${pos(e.t)}" title="${mmss(e.t)} ${esc(eintragText(e))}">${KUERZEL[e.art]}</span>`)
    .join('');
  const liste = f.zeitstrahl.map((e) => `<li class="${e.art}"><span class="t">${mmss(e.t)}</span>${esc(eintragText(e))}</li>`).join('');
  const e = f.erkundung;
  const opfer = f.personen.filter((p) => p.art !== 'zeuge');
  const gerettet = opfer.filter((p) => p.gerettetUm !== null).length;
  const punkte = e.besucht.length + e.nichtBesucht.length;
  const ton = f.grund === 'endbedingung' ? 'gut' : f.grund === 'zeit' ? 'warn' : 'schlecht';
  const kennzahl = (ic: IconName, wert: string, text: string, klasse = '') =>
    `<div class="kennzahl ${klasse}">${icon(ic)}<b>${wert}</b><span>${text}</span></div>`;
  const bilanz = sollBilanz(f);
  const musterloesung = f.soll.length
    ? `<section class="fb-karte fb-soll"><h3>${icon('haken')}Musterlösung</h3>
      <ul class="fb-liste">${f.soll.map((s) => `<li><span class="t" title="Zeitziel">bis ${mmss(s.ziel)}</span><span class="soll-text">${esc(s.text)}<small>${esc(s.begruendung)}</small></span><span class="chip ${SOLL[s.stand][0]}">${SOLL[s.stand][1]}${s.um === null ? '' : ` · ${mmss(s.um)}`}</span></li>`).join('')}</ul>
      <p class="leise fb-fuss">Zeitziele sind Richtwerte für die Übung, keine Vorgaben aus einer Dienstvorschrift.</p></section>`
    : '';
  const as = f.atemschutz;
  const atemschutz = as.trupps
    ? `<section class="fb-karte"><h3>${icon('luft')}Atemschutzüberwachung</h3><p class="fb-label">${as.trupps} ${as.trupps === 1 ? 'Auftrag' : 'Aufträge'} unter Atemschutz · ${as.abfragen} Druckabfragen</p>
      ${as.versaeumt.length || as.warnungen.length
        ? `<ul class="fb-liste">${[...as.versaeumt.map((x) => ({ ...x, text: 'Druckabfrage nach 10 min versäumt' })), ...as.warnungen.map((x) => ({ ...x, text: 'Rückzug zu spät – Restdruckwarner hat angesprochen' }))].sort((a, b) => a.t - b.t).map((x) => `<li class="schlecht"><span class="t">${mmss(x.t)}</span>${esc(x.name)}: ${x.text}</li>`).join('')}</ul>`
        : `<p class="fb-leer">${icon('haken')}Keine versäumte Abfrage, kein Restdruckwarner.</p>`}</section>`
    : '';
  const meldungen = z.szenario.lagemeldung
    ? `<section class="fb-karte"><h3>${icon('funk')}Lagemeldung und Übergabe</h3>${f.meldungen.length
      ? `<ul class="fb-liste">${f.meldungen.map((m) => `<li><span class="t">${mmss(m.t)}</span><span>${m.an === 'leitstelle' ? 'An die Leitstelle' : 'Übergabe an den Zugführer'}${m.falsch.length || m.fehlend.length ? '' : ' <span class="chip gut">vollständig</span>'}${m.falsch.length ? `<small class="fehler">falsch: ${esc(m.falsch.join('; '))}</small>` : ''}${m.fehlend.length ? `<small>es fehlte: ${esc(m.fehlend.join('; '))}</small>` : ''}</span></li>`).join('')}</ul>`
      : '<p class="leise">Keine Lagemeldung abgegeben.</p>'}</section>`
    : '';
  const ids = [...new Set(f.fragen.flatMap((x) => x.ids))];
  const fragen = ids.length
    ? `<section class="fb-karte fb-fragen"><h3>${icon('buch')}Passende Fragen</h3><ul class="fb-liste">${f.fragen.map((x) => `<li><span>${esc(x.grund)}</span><a href="#/fragen?ids=${x.ids.join(',')}">${x.ids.length === 1 ? '1 Frage' : `${x.ids.length} Fragen`}</a></li>`).join('')}</ul>
      <a class="knopf klein" href="#/fragen?ids=${ids.join(',')}">Alle ${ids.length} Fragen üben ${icon('pfeil')}</a></section>`
    : '';
  const chips = (namen: string[], klasse: string) => namen.map((n) => `<span class="chip ${klasse}">${esc(n)}</span>`).join('');

  return `<main class="feedback">
    <div class="fb-kopf">
      <div><p class="fb-kicker">Einsatzende</p><h2>${esc(f.titel)}</h2></div>
      <span class="ergebnis-marke ${ton}">${GRUND[f.grund ?? 'abbruch']}</span>
    </div>
    ${f.ausgangslage.length ? `<section class="fb-karte fb-ausgangslage"><h3>${icon('alarm')}Ausgangslage diesmal</h3><ul class="fb-liste">${f.ausgangslage.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></section>` : ''}
    <div class="kennzahlen">
      ${kennzahl('uhr', mmss(f.dauer), 'Einsatzdauer')}
      ${kennzahl('personen', `${gerettet}/${opfer.length}`, 'Personen gerettet', gerettet === opfer.length ? 'gut' : 'schlecht')}
      ${kennzahl('warnung', String(f.verschlechterungen.length), 'Verschlechterungen', f.verschlechterungen.length ? 'schlecht' : 'gut')}
      ${bilanz.gesamt ? kennzahl('haken', `${bilanz.erreicht}/${bilanz.gesamt}`, 'Maßnahmen im Zeitziel', bilanz.erreicht === bilanz.gesamt ? 'gut' : '') : ''}
      ${kennzahl('sprechen', `${e.wichtigeAussagen.gehoert}/${e.wichtigeAussagen.gesamt}`, 'Wichtige Aussagen')}
      ${kennzahl('ort', `${e.besucht.length}/${punkte}`, 'Bereiche erkundet')}
      ${kennzahl('pause', `${f.denkpausen.anzahl}×`, `Denkpause · ${mmss(f.denkpausen.gesamt)}`)}
    </div>
    ${musterloesung}
    <div class="fb-raster">
      <section class="fb-karte"><h3>${icon('personen')}Personen</h3><table>${personen}</table></section>
      <section class="fb-karte"><h3>${icon('warnung')}Verschlechterungen</h3>${f.verschlechterungen.length ? `<ul class="fb-liste">${f.verschlechterungen.map((v) => `<li class="schlecht"><span class="t">${mmss(v.t)}</span>${esc(v.grund)}</li>`).join('')}</ul>` : `<p class="fb-leer">${icon('haken')}Keine – die Lage hat sich nicht verschlechtert.</p>`}</section>
      <section class="fb-karte"><h3>${icon('auge')}Erkundung</h3>
        <p class="fb-label">Bereiche</p><div class="chips">${chips(e.besucht, 'gut')}${chips(e.nichtBesucht, 'aus')}</div>
        <p class="fb-label">Personen angesprochen</p><div class="chips">${chips(e.angesprochen, 'gut')}${chips(e.nichtAngesprochen, 'aus')}${e.angesprochen.length + e.nichtAngesprochen.length ? '' : '<span class="leise">–</span>'}</div>
        <p class="fb-label">Untersucht</p><div class="chips">${chips(e.hinweise.untersucht, 'gut')}${chips(e.hinweise.uebersehen, 'aus')}${e.hinweise.untersucht.length + e.hinweise.uebersehen.length ? '' : '<span class="leise">–</span>'}</div>
      </section>
      <section class="fb-karte"><h3>${icon('befehl')}Befehle</h3>
        ${z.modus === 'A'
          ? (!z.protokoll.some((e) => e.art === 'befehl')
            ? '<p class="leise">Keine Befehle gegeben.</p>'
            : f.unvollstaendig.length
            ? `<p class="fb-label">Unvollständig: ${f.unvollstaendig.length}</p><ul class="fb-liste">${f.unvollstaendig.map((u) => `<li><span class="t">${mmss(u.t)}</span><span>„${esc(u.text)}“<small>fehlt: ${esc(u.fehlend.join(', '))}${u.ausgefuehrt ? '' : ' · nicht ausgeführt'}</small></span></li>`).join('')}</ul>`
            : `<p class="fb-leer">${icon('haken')}Alle Befehle vollständig.</p>`)
          : '<p class="leise">Modus B – Befehle werden nicht auf Vollständigkeit geprüft.</p>'}
      </section>
      ${atemschutz}${meldungen}
    </div>
    ${fragen}
    <section class="fb-karte fb-zeit"><h3>${icon('liste')}Zeitstrahl</h3>
      <div class="strahl"><div class="spur">${pausen}${marken}</div></div>
      <div class="achse mono"><span>00:00</span><span>${mmss(f.dauer)}</span></div>
      <p class="legende"><span><i class="befehl"></i>Befehl</span><span><i class="rueckmeldung"></i>Rückmeldung</span><span><i class="meldung"></i>Meldung</span><span><i class="eintreffen"></i>Eintreffen</span><span><i class="verschlechterung"></i>Verschlechterung</span><span><i class="pause"></i>Denkpause</span></p>
      <ol class="protokoll" tabindex="0" aria-label="Protokoll">${liste}</ol>
    </section>
    <div class="fb-knoepfe"><a class="knopf leise" href="#/">Startseite</a><button type="button" class="knopf leise" data-aktion="drucken">${icon('drucken')}Als PDF speichern</button><button type="button" class="knopf leise" data-aktion="nochmal">Gleiche Lage nochmal</button><button type="button" class="knopf" data-aktion="neu">Neuer Einsatz ${icon('pfeil')}</button></div>
  </main>`;
}
