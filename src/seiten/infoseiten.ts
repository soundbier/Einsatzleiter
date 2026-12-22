// Fußzeile und feste Textseiten: Über/Anleitung, Impressum, Datenschutz.
import { routeHref } from '../router.ts';
import { MELDEN_URL } from '../shared/fehler.ts';

const extern = (url: string, text: string) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${text}</a>`;

export const fusszeile = (): string => `<footer class="fuss">
  <p>Privates, nicht kommerzielles Übungsprojekt. Kein offizielles Angebot der NABK, ersetzt keine Ausbildung.</p>
  <nav aria-label="Informationen">
    <a href="${routeHref('ueber')}">Über und Anleitung</a>
    <a href="${routeHref('impressum')}">Impressum</a>
    <a href="${routeHref('datenschutz')}">Datenschutz</a>
    ${extern(MELDEN_URL, 'Fehler melden')}
  </nav>
  <p>Version ${__VERSION__}</p>
</footer>`;

export const UEBER = `
<h2>Über und Anleitung</h2>
<p>Der Einsatzleiter-Trainer ist ein privates Übungsprojekt für angehende und aktive Gruppenführer der Feuerwehr. Er ist kostenlos, werbefrei und braucht keine Anmeldung.</p>

<h3>Fragen</h3>
<p>Beantworte Fragen aus GF I und GF II. Was du falsch beantwortest, kommt öfter dran; was sitzt, seltener. Mit dem Filter wählst du Lehrgang und Themen.</p>

<h3>Prüfung</h3>
<p>Du wählst Lehrgang, Anzahl und Zeitlimit. Die Auflösung kommt erst am Ende, aufgeteilt nach Kategorien.</p>

<h3>Einsatz</h3>
<ol>
  <li>Stelle unter „Einsatz anpassen“ die Fahrzeuge zusammen und wähle, wie du Befehle gibst. Zum Kennenlernen eignen sich die fertigen Befehle.</li>
  <li>Löse den Alarm aus. Welche Lage dich erwartet, erfährst du erst dann.</li>
  <li>Erkunde die Einsatzstelle: Ziehen zum Umsehen, Wegmarken zum Weitergehen, Personen ansprechen, Auffälliges untersuchen.</li>
  <li>Gib Befehle, melde an die Leitstelle und fordere bei Bedarf Kräfte nach. Mit der Denkpause hältst du die Zeit an.</li>
  <li>Am Ende zeigt die Auswertung, was gut lief und was fehlte.</li>
</ol>

<h3>Lernstand</h3>
<p>Dein Lernstand liegt nur in diesem Browser. Sichere ihn auf der Startseite in eine Datei, wenn du das Gerät wechselst oder Browserdaten löschst.</p>

<h3>Haftungshinweis</h3>
<p>Dies ist kein offizielles Angebot der NABK oder einer Feuerwehr. Die Inhalte dienen nur der Übung und ersetzen keine Ausbildung. Im Einsatz gelten die Feuerwehr-Dienstvorschriften, die Vorgaben deines Landes und deiner Feuerwehr. Die Inhalte können Fehler enthalten oder veraltet sein; eine Gewähr gibt es nicht.</p>

<h3>Quellen und Lizenzen</h3>
<ul>
  <li>Fragen: auf Grundlage der NABK-Lernunterlagen GF I und GF II. Quelle und Stand stehen bei jeder Frage im Fragenmodus.</li>
  <li>360°-Ansicht: Photo Sphere Viewer und three.js, <a href="/lizenzen.txt" target="_blank">Lizenztexte</a></li>
  <li>Icons: Lucide, <a href="/lizenz-lucide.txt" target="_blank">Lizenztext</a></li>
</ul>

<h3>Fehler melden</h3>
<p>Fehler und Vorschläge kannst du ${extern(MELDEN_URL, 'auf GitHub')} melden. Dafür brauchst du ein GitHub-Konto. Beiträge dort sind öffentlich, schreibe also nichts Persönliches hinein.</p>`;

export const IMPRESSUM = `
<h2>Impressum</h2>
<p><b>Auf dieser Seite stehen bewusst kein Name und keine Anschrift.</b></p>

<h3>Warum hier keine persönlichen Daten stehen</h3>
<p>Der Einsatzleiter-Trainer ist ein privates Hobbyprojekt. Die Impressumspflicht nach § 5 des Digitale-Dienste-Gesetzes (DDG) gilt für geschäftsmäßige, in der Regel gegen Entgelt angebotene digitale Dienste. Dieses Angebot</p>
<ul>
  <li>ist kostenlos und verfolgt keine Gewinnabsicht,</li>
  <li>enthält keine Werbung, keine Affiliate-Links und keine Spendenaufrufe,</li>
  <li>verkauft nichts und bewirbt keine Dienstleistungen,</li>
  <li>steht nicht im Auftrag eines Unternehmens, eines Vereins, einer Behörde oder einer Feuerwehr.</li>
</ul>
<p>Der Betreiber sieht das Angebot deshalb nicht als geschäftsmäßig an. Zum Schutz der Privatsphäre verzichtet er auf die Angabe persönlicher Daten.</p>

<h3>Kontakt</h3>
<p>Hinweise zu Fehlern, Inhalten oder Rechten nimmt der Betreiber ${extern(MELDEN_URL, 'auf GitHub')} entgegen. Beiträge dort sind öffentlich. Berechtigte Hinweise auf Rechtsverletzungen werden geprüft und betroffene Inhalte entfernt.</p>

<h3>Links</h3>
<p>Für Inhalte verlinkter Seiten sind deren Betreiber verantwortlich.</p>`;

export const DATENSCHUTZ = `
<h2>Datenschutz</h2>
<p>Kurz: Es gibt keine Konten, keine Werbung und keine Besucherstatistik. Dein Lernstand bleibt in deinem Browser.</p>

<h3>Verantwortlich</h3>
<p>Verantwortlich ist der private Betreiber dieses Projekts. Er ist ${extern(MELDEN_URL, 'über GitHub')} erreichbar. Beiträge dort sind öffentlich; schreibe bitte keine persönlichen Daten hinein. Warum hier kein Name steht, erklärt das <a href="${routeHref('impressum')}">Impressum</a>.</p>

<h3>Aufruf der Seite</h3>
<p>Die Seite liegt bei Cloudflare Pages, einem Dienst der Cloudflare, Inc., 101 Townsend St., San Francisco, CA 94107, USA. Beim Aufruf verarbeitet Cloudflare technisch nötige Daten wie IP-Adresse, Zeitpunkt, aufgerufene Datei und Angaben zu Browser und Betriebssystem. Das ist nötig, um die Seite auszuliefern und vor Angriffen zu schützen. Rechtsgrundlage ist das berechtigte Interesse an einem sicheren und zuverlässigen Betrieb (Art. 6 Abs. 1 Buchst. f DSGVO).</p>
<p>Daten können dabei in die USA gelangen. Cloudflare ist nach eigenen Angaben unter dem EU-US Data Privacy Framework zertifiziert. Wie lange Cloudflare Daten speichert, steht in der ${extern('https://www.cloudflare.com/privacypolicy/', 'Datenschutzerklärung von Cloudflare')}. Der Betreiber selbst führt keine Zugriffsprotokolle.</p>

<h3>Speicher in deinem Browser</h3>
<p>Die App setzt keine Cookies. Sie legt im lokalen Speicher (localStorage) deines Browsers ab:</p>
<ul>
  <li>Lernstand: je Frage Lernstufe, Zahl der richtigen und falschen Antworten und Zeitpunkt der letzten Antwort</li>
  <li>Ergebnisse deiner letzten Einsätze</li>
  <li>Einstellungen für Einsatz, Ton und helles oder dunkles Design</li>
</ul>
<p>Diese Daten werden nicht übertragen. Sie sind für die von dir genutzten Funktionen erforderlich, eine Einwilligung ist dafür nicht nötig (§ 25 Abs. 2 Nr. 2 TDDDG). Sie bleiben gespeichert, bis du die Websitedaten im Browser löschst. Eine Sicherungsdatei entsteht nur, wenn du sie anforderst, und wird auf deinem Gerät gespeichert.</p>

<h3>Sprachausgabe</h3>
<p>Im Einsatz kannst du Meldungen vorlesen lassen. Das ist anfangs ausgeschaltet. Die Stimme stellt dein Browser oder Betriebssystem bereit; je nach Stimme kann der Meldungstext dafür an dessen Anbieter gehen. Es sind nur Texte aus der Übung.</p>

<h3>Links zu GitHub</h3>
<p>„Fehler melden“ führt zu GitHub. Erst wenn du den Link öffnest, erhält GitHub Daten von dir. Es gilt die ${extern('https://docs.github.com/de/site-policy/privacy-policies/github-general-privacy-statement', 'Datenschutzerklärung von GitHub')}.</p>

<h3>Deine Rechte</h3>
<p>Nach der DSGVO hast du das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung und Datenübertragbarkeit. Du kannst dich außerdem bei einer Datenschutz-Aufsichtsbehörde beschweren.</p>
<p><b>Widerspruchsrecht:</b> Einer Verarbeitung auf Grundlage berechtigter Interessen kannst du aus Gründen, die sich aus deiner besonderen Situation ergeben, jederzeit widersprechen (Art. 21 DSGVO).</p>

<p class="leise">Stand: Dezember 2026</p>`;
