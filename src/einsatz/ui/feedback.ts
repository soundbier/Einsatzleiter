import { esc } from '../../shared/html.ts';
import { auswerten, mmss } from '../feedback/auswerten.ts';
import type { Ereignis, Zustand } from '../sim/index.ts';

const GRUND: Record<string, string> = { endbedingung: 'Einsatzziel erreicht', zeit: 'Zeit abgelaufen', abbruch: 'abgebrochen' };
const STATUS: Record<string, string> = { verborgen: 'nicht gefunden', sichtbar: 'nicht gerettet', gefunden: 'gefunden', gerettet: 'gerettet', uebergeben: 'übergeben' };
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
      return `<tr><td>${esc(p.name)}</td><td class="${schritte.length ? 'gut' : p.art === 'zeuge' ? '' : 'schlecht'}">${schritte.length ? schritte.join(', ') : p.art === 'zeuge' ? 'Zeuge' : STATUS[p.status]}</td><td>${esc(p.zustand)}</td></tr>`;
    })
    .join('');
  const pausen = f.denkpausen.intervalle.map((i) => `<span class="pause" style="left:${pos(i.von)};width:${pos(i.bis - i.von)}"></span>`).join('');
  const marken = f.zeitstrahl
    .filter((e) => e.art in KUERZEL)
    .map((e) => `<span class="marke ${e.art}" style="left:${pos(e.t)}" title="${mmss(e.t)} ${esc(eintragText(e))}">${KUERZEL[e.art]}</span>`)
    .join('');
  const liste = f.zeitstrahl.map((e) => `<li class="${e.art}"><span class="t">${mmss(e.t)}</span>${esc(eintragText(e))}</li>`).join('');
  const e = f.erkundung;

  return `<main class="feedback">
    <div class="fb-kopf"><h2>Einsatzende – ${esc(f.titel)}</h2><span class="meta">Dauer ${mmss(f.dauer)} · ${GRUND[f.grund ?? 'abbruch']}</span></div>
    <div class="fb-raster">
      <section><h3>Personen</h3><table>${personen}</table></section>
      <section><h3>Verschlechterungen</h3>${f.verschlechterungen.length ? `<ul>${f.verschlechterungen.map((v) => `<li><span class="t">${mmss(v.t)}</span>${esc(v.grund)}</li>`).join('')}</ul>` : '<p>Keine</p>'}</section>
      <section><h3>Erkundung</h3>
        <p>Besucht: ${esc(e.besucht.join(', '))}${e.nichtBesucht.length ? `<br />Nicht besucht: ${esc(e.nichtBesucht.join(', '))}` : ''}</p>
        <p>Angesprochen: ${esc(e.angesprochen.join(', ') || '–')}${e.nichtAngesprochen.length ? `<br />Nicht angesprochen: ${esc(e.nichtAngesprochen.join(', '))}` : ''}</p>
        <p>Wichtige Aussagen gehört: ${e.wichtigeAussagen.gehoert} von ${e.wichtigeAussagen.gesamt}</p>
      </section>
      <section><h3>Denkpausen</h3><p>${f.denkpausen.anzahl}×, gesamt ${mmss(f.denkpausen.gesamt)}</p>
        ${z.modus === 'A' ? `<h3>Unvollständige Befehle: ${f.unvollstaendig.length}</h3><ul>${f.unvollstaendig.map((u) => `<li><span class="t">${mmss(u.t)}</span>„${esc(u.text)}“ – fehlt: ${esc(u.fehlend.join(', '))}${u.ausgefuehrt ? '' : ' (nicht ausgeführt)'}</li>`).join('')}</ul>` : ''}
      </section>
    </div>
    <section class="fb-zeit"><h3>Zeitstrahl</h3>
      <div class="strahl"><div class="spur">${pausen}${marken}</div></div>
      <div class="achse mono"><span>00:00</span><span>${mmss(f.dauer)}</span></div>
      <p class="legende">B Befehl · R Rückmeldung · M Meldung · E Eintreffen · V Verschlechterung · gelb hinterlegt: Denkpause</p>
      <ol class="protokoll">${liste}</ol>
    </section>
    <div class="fb-knoepfe"><button type="button" class="knopf" data-aktion="neu">Neuer Einsatz</button> <a class="knopf leise" href="#/">Startseite</a></div>
  </main>`;
}
