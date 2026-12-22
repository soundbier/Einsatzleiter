# Einsatzleiter-Trainer – Design

Stand: Phase 4 (Ergänzungen gegenüber Phase 0 in Abschnitt 10 und 11). Dieses Dokument beschreibt Architektur, Datenschemata und Bildschirmaufbau. Es enthält keinen Produktcode; Typen sind als Schema-Skizzen notiert.

## 1. Ziele und Grenzen

- Übungs-Web-App für Gruppenführer: Führungsvorgang nach FwDV 3 (Erkunden → Beurteilen → Befehlen) und Lernen mit den NLBK-Fragenkatalogen.
- PC-Browser ab 1280 px Breite, installierbare PWA. Kein Offline-Betrieb, kein Handy-Layout.
- Statische Seite auf Cloudflare Pages. Kein Backend, kein Login, keine Datenbank. Zugangsschutz übernimmt Cloudflare Access (außerhalb dieses Repos).
- Alle Inhalte (Fragen, Fahrzeuge, Szenarien, Bilder) sind Datendateien im Repo. Neue Inhalte = neue Dateien + Push, keine Code-Änderung. Kein Szenario-Editor in der App.

## 2. Technik

| Bereich | Wahl |
|---|---|
| Build | Vite, TypeScript (strict), ES-Module |
| UI | Plain TypeScript + DOM, eigenes CSS, kein UI-Framework |
| 360° | **Photo Sphere Viewer** (`@photo-sphere-viewer/core` + `@photo-sphere-viewer/markers-plugin`) |
| Tests | Vitest |
| Routing | Hash-Routing (`#/`, `#/fragen`, `#/einsatz`) – keine Server-Rewrites nötig |
| Persistenz | `localStorage` (Lernstand, Thema, Einsatz-Einstellungen, letzte Einsätze) |
| Skripte | TypeScript, direkt mit Node ≥ 22.18 ausgeführt (Type-Stripping); Node-Typen als kleine Deklaration `scripts/node.d.ts` statt `@types/node` |

**Begründung 360°-Bibliothek:** Photo Sphere Viewer bringt equirectangulare Anzeige, anklickbare Marker an Yaw/Pitch-Positionen und Panoramawechsel fertig mit; mit reinem Three.js müssten wir genau das selbst bauen.

Hinweis: Photo Sphere Viewer setzt `three` als Peer-Abhängigkeit voraus. Das ist technisch Teil der gewählten Bibliothek, wird aber in Phase 4 vor dem Hinzufügen noch einmal zur Freigabe vorgelegt (siehe plan.md).

PWA: handgeschriebenes `public/manifest.webmanifest`, Icons 192/512 px und ein minimaler Service Worker ohne Caching (nur für die Installierbarkeit). Kein `vite-plugin-pwa`.

## 3. Verzeichnisstruktur (Zielzustand)

```
/data/
  fragen.csv                      Fragenkatalog (aus NLBK-PDFs)
  fahrzeuge.json                  genormte Fahrzeuge, Besatzung, Mittel
  szenarien/
    zimmerbrand-mfh/
      szenario.json               Szenario-Definition
      bilder/*.jpg                Panoramen (equirectangular, 2:1)
      overlays/*.png              Rauch/Feuer/Gefahr (transparent)
/quellen/nlbk/*.pdf               Original-PDFs (nur Quelle, nicht ausgeliefert)
/scripts/
  pruefe-fragen.ts                prüft data/fragen.csv
  pruefe-inhalte.ts               prüft fahrzeuge.json + alle Szenarien
/src/
  main.ts, router.ts, styles/
  shared/csv.ts                   CSV-Parser (Semikolon, Anführungszeichen, UTF-8)
  fragen/                         Laden, Validierung, Lernstand, Auswahl, UI
  einsatz/
    modell/                       Typen, Validierung, Bedingungen
    sim/                          Engine, Mannschaft, Regeln, Aufträge, Ende
    feedback/                     Auswertung aus dem Ereignisprotokoll
    ui/                           Startmenü, Alarm, Szene, Panorama, Befehl A/B, Feedback
/public/manifest.webmanifest, icons/, sw.js
/tools/blender/render_panoramen.py
/docs/design.md, plan.md
```

Daten laden: Vite `import.meta.glob('/data/szenarien/*/szenario.json')` und `import.meta.glob('/data/szenarien/**/*.{jpg,png,webp}', { query: '?url' })` finden neue Szenarien und Bilder beim Build automatisch. `fragen.csv` wird als `?raw` importiert. Cloudflare baut bei jedem Push neu – ein neues Szenario-Verzeichnis erscheint also ohne Code-Änderung.

Build-Kette: `npm run build` = `pruefen` (beide Skripte) → `tsc --noEmit` → `vite build`. Ungültige Daten lassen den Cloudflare-Build scheitern, statt eine kaputte App auszuliefern.

## 4. Modul 1: Fragenmodus

### 4.1 CSV-Schema `data/fragen.csv`

UTF-8 (ohne BOM), Trennzeichen `;`, Feldbegrenzer `"` (Pflicht, wenn ein Feld `;`, `"` oder Zeilenumbruch enthält; `"` wird als `""` verdoppelt). Erste Zeile = Kopfzeile:

```
id;lehrgang;kategorie;typ;frage;antwort_a;antwort_b;antwort_c;antwort_d;richtig;musterloesung;erklaerung;quelle;stand
```

| Spalte | Pflicht | Regel |
|---|---|---|
| id | ja | eindeutig, z. B. `GF-BRA-012` (Lehrgang-Kategorie-Nr. laut PDF) |
| lehrgang | ja | z. B. `Truppführer`, `Gruppenführer` (wörtlich aus PDF) |
| kategorie | ja | Sachgebiet laut PDF |
| typ | ja | `sc` (genau eine richtige Antwort), `mc` oder `frei` |
| frage | ja | wörtlich |
| antwort_a … antwort_d | bei `sc`/`mc`: a und b Pflicht, c/d optional; bei `frei`: leer | richtige Antworten nach der Lernunterlage, falsche Antworten eigene Formulierung: plausibel, ähnlich lang, ohne verräterische Wörter wie „nur“ oder „ausschließlich“ |
| richtig | bei `sc`/`mc` Pflicht, bei `frei` leer | Buchstaben `a`–`d`; bei `sc` genau einer, bei `mc` mehrere mit `,` (z. B. `a,c`); jeder Buchstabe muss auf eine nicht-leere Antwort zeigen |
| musterloesung | bei `frei` Pflicht, bei `sc`/`mc` optional | nach der Lernunterlage |
| erklaerung | nein | eigene Ergänzung (Warum, typischer Irrtum, Einsatzbezug), **nicht** durch `quelle` belegt; erscheint als „Praxis“ |
| quelle | ja | PDF-Dateiname + Seite, z. B. `GF_Fragenkatalog.pdf S. 4` |
| stand | ja | Stand des Katalogs laut PDF |

Prüfskript `scripts/pruefe-fragen.ts`: Spaltenzahl je Zeile, Pflichtfelder, doppelte IDs, `typ` gültig, `richtig` passt zu `typ` (siehe Tabelle). Ausgabe: Liste der Fehler mit Zeilennummer, Exit-Code 1 bei Fehlern. Dieselbe Validierungsfunktion nutzt die App beim Laden (ungültige Zeilen werden dann übersprungen und in der Konsole gemeldet).

PDF-Umwandlung: einmalig durch mich (Claude) mit `pdftotext -layout` im Container plus Durchsicht; die falschen Antworten wurden danach neu formuliert und Erklärungen ergänzt. Das Werkzeug ist keine Repo-Abhängigkeit. `data/fragen.csv` enthält den Katalog aus den NABK-Lernunterlagen GF I und GF II (199 Fragen).

### 4.2 Lernstand und Auswahl

- `localStorage`-Schlüssel `elt.lernstand.v1`: `{ [id]: { fach: 1..5, richtig: n, falsch: n, zuletzt: ISO-Zeit } }`.
- Leitner-Fächer: neu = Fach 1; richtig/gewusst → Fach + 1 (max. 5); falsch/nicht gewusst → Fach 1.
- Auswahl: gewichteter Zufall über die gefilterten Fragen, Gewicht = 2^(5 − Fach) → Fach 1 kommt 16-mal häufiger als Fach 5. Die zuletzt gezeigte Frage wird nicht direkt wiederholt.
- Filter: Lehrgang (Mehrfachauswahl, Werte aus den Daten) und Kategorie (Mehrfachauswahl, abhängig vom Lehrgang).

### 4.3 Bedienung

- Die Antworten erscheinen bei jeder Frage in neuer Reihenfolge (`mitGemischtenAntworten`), in der Prüfung einmal je Durchgang. Der Buchstabe aus der CSV bleibt die interne Kennung, angezeigt wird die Position. Antworten und Musterlösungen dürfen deshalb nicht auf Buchstaben oder Reihenfolge verweisen.
- `sc` bzw. `mc` mit genau einer richtigen Antwort: Klick auf eine Antwort löst sofort auf (grün/rot, richtige Antwort markiert, ggf. Musterlösung).
- `mc` mit mehreren richtigen Antworten: Hinweis „Mehrere Antworten richtig“, Kästchen ankreuzen, „Prüfen“. Richtig nur bei exakt passender Menge.
- `frei`: Karteikarte – Frage → „Antwort aufdecken“ → Musterlösung → „gewusst“ / „nicht gewusst“.
- Danach „Nächste Frage“. Anzeige: Quelle und Stand klein unter der Frage.

## 5. Modul 2: Einsatzmodus

### 5.1 Ablauf

```
Startmenü ──► Alarm ──► Szene (laufender Einsatz) ──► Feedback
 Fahrzeug     Stichwort,   Erkunden, Befehlen,          Auswertung,
 Modus A/B    Meldebild    Echtzeit-Simulation          „Neuer Einsatz“
```

- Szenario-Wahl: Die App wählt zufällig ein Szenario aus `data/szenarien/` (der Spieler soll das Lagebild nicht vorab kennen), auf Wunsch nur Brand oder Technische Hilfe (Stichwort beginnt mit „TH“). Das zuletzt gespielte kommt nur wieder, wenn es kein anderes passendes gibt.
- Spielzeit t = 0 ist das Eintreffen des eigenen Fahrzeugs an der Einsatzstelle. Zeit läuft 1:1 zur Echtzeit.
- Der Spieler ist der Fahrzeugführer des gewählten Fahrzeugs. Er gehört nicht zum Mannschafts-Pool.

### 5.2 Architektur der Simulation

Reine, deterministische Funktionen ohne DOM – dadurch mit Vitest testbar:

```
starte(szenario, fahrzeuge, wahl)                 → Zustand
schritt(zustand, dtSek)                           → Zustand  (+ neue Ereignisse im Protokoll)
befehl(zustand, befehl)                           → Zustand  (+ Rückmeldung)
setzeDenkpause(zustand, an: boolean)              → Zustand
istBeendet(zustand)                               → boolean
auswerten(zustand)                                → Feedback
```

Die UI ruft `schritt` alle 250 ms mit der gemessenen Echtzeit-Differenz auf und rendert neu. Tests rufen `schritt` mit festen dt-Werten auf.

**Zustand (Skizze):**

```
Zustand {
  zeit: number                    // Spielzeit in s, läuft immer
  verschlechterungszeit: number   // läuft nur ohne Denkpause
  denkpause: { aktiv, seit } ; denkpausen: [{ von, bis }]
  standort: punktId               // aktueller Erkundungspunkt
  fahrzeuge: [{ instanzId, typ, eintreffen, vorOrt }]
  mannschaft: [{ id, fahrzeugInstanz, rolle, aufgabe }]
     aufgabe = { art: "frei" }
             | { art: "betreuung", personId }
             | { art: "einsatz", auftragId }      // Trupp oder Einzelperson im Auftrag
  mittel: { [mittelId]: { gesamt, gebunden } }   // Summe aller Fahrzeuge vor Ort
  personen: [{ id, status, zustand, betreut, gefundenUm, gerettetUm, uebergebenUm }]
     status = verborgen | sichtbar | gefunden | gerettet | uebergeben
  bereiche: [{ id, feuer: 0..3, rauch: 0..3, gelueftet: boolean }]
  auftraege: [{ id, aktionId, einheit: personId[], mittel, weg, start, ende, status }]
  regeln: [{ id, akkumuliert: s, ausgeloest: boolean }]
  externe: [{ id, typ, eintreffen, vorOrt, kapazitaet }]   // Rettungsdienst
  protokoll: Ereignis[]           // Befehle, Rückmeldungen, Verschlechterungen, Eintreffen
  beendet: null | { grund: "endbedingung" | "abbruch", um }
}
```

**Mannschafts-Pool:** Jede Person hat genau eine `aufgabe`. Ein Trupp braucht 2 Personen mit `frei`. Wer in Betreuung gebunden ist, fehlt für Trupps. Einheiten:
- Standard-Trupps nach Sitzplatz (z. B. Angriffstrupp = Angriffstruppführer + Angriffstruppmann) – wählbar nur, wenn beide frei sind.
- „Trupp bilden“: zwei beliebige freie Personen.
- Truppweises Vorgehen ist die Regel. Einzelperson nur für Betreuung/Befragung und Aufgaben mit `einheit: "person"`; diese kann auch ein Trupp übernehmen (Modus B wählt einen freien Trupp, sonst eine Person).

**Verschlechterungsregeln:** Jede Regel hat eine Bedingung `wenn` und eine Schwelle `nachSekunden`. Solange `wenn` wahr ist und keine Denkpause läuft, wächst ihr Akkumulator mit dt. Erreicht er die Schwelle, wird die Regel genau einmal ausgelöst, ihre `wirkungen` werden angewendet und mit `grund` protokolliert. Damit lassen sich „zu spät“ (Bedingung von Anfang an wahr, z. B. „Person nicht gerettet“) und „falsch“ (Bedingung erst durch einen Befehl wahr, z. B. „Wohnungstür offen und kein Rohr vor“) einheitlich abbilden.

**Denkpause:** setzt nur das Wachstum von `verschlechterungszeit` und aller Regel-Akkumulatoren aus. Spielzeit, Auftragsfortschritt und Eintreffen von Fahrzeugen laufen weiter. Jede Pause wird als Intervall protokolliert.

**Aufträge:** Ein Befehl wird gegen die `aktionen` des Szenarios aufgelöst. Ablauf: Prüfung (Einheit frei, Mittel verfügbar, `voraussetzung` erfüllt) → bei Fehler Rückmeldung, nichts passiert, Protokoll → sonst Einheit und Mittel binden, Auftrag läuft `dauer` Sekunden (abhängig vom Weg) → `wirkungen` anwenden, Rückmeldung → Einheit bleibt gebunden oder wird frei (`nachEnde`). Über „Einheit zurückziehen“ wird ein laufender Auftrag ohne Wirkung abgebrochen und die Einheit frei.

Fest eingebaute Aufträge (für jedes Szenario gleich, deshalb Code):
- **Betreuung/Befragung**: 1 freie Person ↔ 1 Person mit `betreubar: true`. Setzt `betreut`. Endet bei Übergabe an den Rettungsdienst oder durch Zurückziehen.
- **Übergabe an Rettungsdienst**: Person mit Status `gerettet`, Rettungsdienst vor Ort mit freier Kapazität → Status `uebergeben`, Betreuer wird frei.
- **Nachalarmierung**: Fahrzeugtyp aus `fahrzeuge.json` → trifft nach der im Szenario festgelegten Zeit ein. Bei Eintreffen kommen seine Mannschaft (ohne dessen Führer) und seine Mittel in den Pool.
- **Einheit zurückziehen**: siehe oben.

Alle anderen Aufträge (Menschenrettung, Brandbekämpfung, Wasserversorgung, Lüftung, …) sind Szenario-Daten.

**Endbedingungen:** Bedingung `ende` im Szenario, nach jedem Schritt geprüft. Optional `maxSpielzeit` (Ende mit Grund „Zeit abgelaufen“). Zusätzlich Knopf „Übung beenden“ (Ende mit Grund „abgebrochen“), damit man jederzeit zum Feedback kommt.

### 5.3 Befehlsmodi

**Modus A – geführtes Befehlsmenü** (Befehlsschema FwDV 3), fünf Schritte nacheinander, jeder mit „ohne Angabe“ außer Einheit und Auftrag:

1. Einheit: Standard-Trupp / Trupp bilden / Einzelperson
2. Auftrag: Auftragsarten aus den Szenario-Aktionen + eingebaute
3. Mittel: Mehrfachauswahl aus `mittel.optionen` der passenden Aktionen
4. Ziel: Ziele der Aktionen mit diesem Auftrag
5. Weg: Wege der gewählten Aktion
→ Vorschau als Befehlssatz („Angriffstrupp zur Menschenrettung mit PA und C-Rohr in die Wohnung 2. OG links über den Treppenraum – vor!“) → „Befehl geben“.

Unvollständigkeit (wird protokolliert und im Feedback gezeigt):
- Ziel fehlt oder erforderliches Mittel fehlt → Rückfrage der Einheit, Befehl wird **nicht** ausgeführt.
- Weg fehlt → Standardweg der Aktion wird genommen, Befehl wird ausgeführt.
- Nicht erforderliche Mittel fehlen nicht – sie sind optional.

**Modus B – Aktionsknöpfe:** Je Aktion ein Knopf mit dem Text `knopf`. Die App nimmt `standardEinheit` (sonst zwei beliebige freie Personen), die erforderlichen Mittel und den Standardweg. Eingebaute Aufträge erscheinen als Knöpfe am Personen-Marker bzw. in der Nachalarm-Liste.

### 5.4 Bedingungssprache (JSON)

Wird in `voraussetzung`, Regeln (`wenn`) und `ende` verwendet:

```
{ "alle":  [B, …] }                          alle wahr
{ "eine":  [B, …] }                          mindestens eine wahr
{ "nicht": B }
{ "person": "p1", "status": "uebergeben" }   Status ≥ angegebener (Reihenfolge: verborgen < sichtbar < gefunden < gerettet < uebergeben)
{ "person": "p1", "betreut": true }
{ "person": "p1", "zustandMindestens": "kritisch" }
{ "person": "p1", "aktiv": true }               Person gehört zur Lage (siehe Abschnitt 12)
{ "bereich": "whg", "feuerHoechstens": 0 }
{ "bereich": "whg", "rauchMindestens": 2 }
{ "bereich": "whg", "gelueftet": true }
{ "aktionLaeuft": "brandbek_whg" }
{ "aktionLaeuft": "brandbek_whg", "ueber": "treppenraum" }   nur wenn über diesen Weg
{ "aktionErledigt": "wasser_hydrant" }
{ "fahrzeugVorOrt": "DLK 23/12" }
{ "rettungsdienstVorOrt": true }
{ "alleBetroffenen": "uebergeben" }          alle Personen mit art "betroffener"
```

**Wirkungen:**

```
{ "person": "p1", "status": "gefunden" | "gerettet" | "sichtbar" }
{ "person": "p1", "zustand": "kritisch" }
{ "person": "p1", "zustandStufe": +1 }
{ "person": "p1", "aktiv": true }               Person kommt zur Lage hinzu (z. B. bei Ausbreitung)
{ "bereich": "whg", "feuer": 0 }   { "bereich": "flur", "rauchStufe": +1 }
{ "bereich": "whg", "gelueftet": true }
{ "meldung": "Text für das Funk-/Meldungsprotokoll" }
```

## 6. Datenschemata

Die TypeScript-Typen in `src/einsatz/modell/` sind maßgeblich. Daneben gibt es eine handgeschriebene Validierungsfunktion (keine Zusatzbibliothek), die eine Fehlerliste mit Pfadangabe liefert (z. B. `aktionen[3].wege[0].dauer: Zahl > 0 erwartet`). Sie läuft im Prüfskript beim Build und in Tests. Zusätzlich querprüft sie Referenzen (jede `punktId`, `personId`, `bereichId`, `aktionId`, `mittelId`, Fahrzeugtyp und Bild muss existieren; Erkundungspunkte müssen vom Startpunkt aus erreichbar sein).

### 6.1 `data/fahrzeuge.json`

```jsonc
{
  "schemaVersion": 1,
  "rollen": {                       // Kurzzeichen → Anzeigename
    "GF": "Gruppenführer", "StF": "Staffelführer", "FF": "Fahrzeugführer",
    "Ma": "Maschinist", "Me": "Melder",
    "ATF": "Angriffstruppführer", "ATM": "Angriffstruppmann",
    "WTF": "Wassertruppführer",   "WTM": "Wassertruppmann",
    "STF": "Schlauchtruppführer", "STM": "Schlauchtruppmann",
    "TM": "Truppmann", "FüAss": "Führungsassistent"
  },
  "mittel": { "pa": "Pressluftatmer", "c-rohr": "C-Rohr", "wbk": "Wärmebildkamera",
              "luefter": "Überdrucklüfter", "steckleiter": "Steckleiter", "fluchthaube": "Fluchthaube" },
  "fahrzeuge": [
    {
      "typ": "LF 20",
      "name": "Löschgruppenfahrzeug 20",
      "norm": "DIN 14530-…",                    // in Phase 3 recherchiert
      "eigenesFahrzeugWaehlbar": true,
      "besatzung": { "fuehrer": 1, "mannschaft": 8, "unsicher": false },
      "fuehrerRolle": "GF",
      "rollen": ["Ma","Me","ATF","ATM","WTF","WTM","STF","STM"],
      "trupps": { "angriffstrupp": ["ATF","ATM"], "wassertrupp": ["WTF","WTM"], "schlauchtrupp": ["STF","STM"] },
      "mittel": [ { "id": "pa", "anzahl": 4, "unsicher": true } ],
      "wassertank": { "liter": 2000, "unsicher": true }
    }
  ]
}
```

Regeln: Die Länge von `rollen` muss `besatzung.mannschaft` entsprechen. Jeder Wert, der nicht eindeutig aus der Norm belegt ist, bekommt `"unsicher": true` (auf der Ebene des Werts). Kein Wert wird geraten: Ist eine Zahl nicht belegbar, steht sie trotzdem als Vorgabe drin (nur bei der vorgegebenen Besatzung) und ist markiert; bei Mitteln ohne Beleg wird der Eintrag weggelassen oder markiert.

Vorgegebene Besatzungen (in Phase 3 gegen die jeweilige DIN-Norm zu prüfen): TSF 1/5, TSF-W 1/5, LF 20 1/8, HLF 20 1/8, TLF 3000 1/2, ELW 1 1/2, MTW 1/8. Bekannte Prüfpunkte: MTW ist kein Fahrzeug der Reihe DIN 14530; ob eine Feuerwehr-Norm eine Besatzung festlegt, ist zu klären – sonst `unsicher`.

Für die Nachalarmierung enthält die Liste zusätzlich zu den 7 wählbaren Fahrzeugen die Drehleiter **DLK 23/12** (DIN EN 14043), da sie für das MVP-Szenario (2. Rettungsweg) gebraucht wird. Weitere Fahrzeuge können später ohne Code-Änderung ergänzt werden.

### 6.2 `data/szenarien/<id>/szenario.json`

```jsonc
{
  "schemaVersion": 1,
  "id": "zimmerbrand-mfh",
  "titel": "Zimmerbrand, Mehrfamilienhaus, Personen vermisst",
  "alarm": {
    "stichwort": "F2 Y – Zimmerbrand, Menschenleben in Gefahr",
    "meldebild": "Rauch aus Fenster 2. OG, Anrufer meldet Bewohner vermisst",
    "kalteLage": [{ "titel": "Wetter", "text": "4 °C, trocken" }],
    "adresse": "Musterstraße 12"
  },
  "maxSpielzeit": 3600,
  "zustaende": ["unverletzt", "leicht", "schwer", "kritisch"],   // geordnete Skala

  "punkte": [
    {
      "id": "vorne", "name": "Gebäudevorderseite", "bild": "bilder/vorne.jpg",
      "start": true, "blick": { "yaw": 0, "pitch": 0 },
      "verbindungen": [ { "ziel": "eingang", "yaw": 0.4, "pitch": -0.1, "label": "Zum Hauseingang" } ]
    }
  ],

  "bereiche": [ { "id": "whg", "name": "Wohnung 2. OG links", "feuer": 2, "rauch": 3, "gelueftet": false } ],

  "overlays": [
    { "punkt": "vorne", "art": "rauch", "bild": "overlays/rauch.png",
      "yaw": 0.2, "pitch": 0.3, "breite": 300, "hoehe": 200,
      "sichtbarWenn": { "bereich": "whg", "rauchMindestens": 1 } }
  ],

  "personen": [
    {
      "id": "p1", "name": "Anruferin", "art": "zeuge",
      "status": "sichtbar", "zustand": "unverletzt", "betreubar": true,
      "marker": { "punkt": "vorne", "yaw": -0.5, "pitch": -0.05 },
      "aussagen": [
        { "text": "Im 2. OG links wohnt Frau K. mit ihrem Sohn.", "wichtig": true },
        { "text": "Das passiert hier ständig, die Hausverwaltung tut nichts.", "wichtig": false }
      ]
    },
    {
      "id": "p2", "name": "Kind (vermisst)", "art": "betroffener",
      "status": "verborgen", "zustand": "leicht", "betreubar": true,
      "markerNachRettung": { "punkt": "vorne", "yaw": -0.8, "pitch": -0.1 },
      "aussagen": [ { "text": "…", "wichtig": true } ]
    }
  ],

  "aktionen": [
    {
      "id": "mr_whg",
      "auftrag": "Menschenrettung",
      "ziel": "Wohnung 2. OG links",
      "einheit": "trupp",
      "standardEinheit": "angriffstrupp",
      "mittel": { "erforderlich": ["pa"], "optionen": ["pa", "c-rohr", "wbk", "fluchthaube"] },
      "wege": [
        { "id": "treppenraum", "label": "über den Treppenraum", "dauer": 180 },
        { "id": "steckleiter", "label": "über die Steckleiter", "dauer": 240, "erforderlich": ["pa", "steckleiter"] },
        {
          "id": "dlk", "label": "über die Drehleiter", "dauer": 300,
          "voraussetzung": { "fahrzeugVorOrt": "DLK 23/12" }, "rueckmeldungWennNicht": "Ohne Drehleiter geht das nicht.",
          "zusatzkraefte": [ { "fahrzeug": "DLK 23/12", "rolle": "Ma", "aufgabe": "Drehleiter bedienen" } ],
          "rueckmeldung": "Kind über die Drehleiter gerettet.",
          "knopf": "Menschenrettung Wohnung 2. OG über Drehleiter"
        }
      ],
      "standardWeg": "treppenraum",
      "voraussetzung": null,
      "rueckmeldungWennNicht": null,
      "wirkungen": [ { "person": "p2", "status": "gerettet" } ],
      "rueckmeldung": "Kind gefunden und ins Freie gebracht.",
      "nachEnde": "frei",
      "knopf": "Angriffstrupp: Menschenrettung Wohnung 2. OG"
    }
  ],

`sicherheitstrupp: { ziel, punkt }` nennt den Bereitstellungsort des Sicherheitstrupps (Pflicht, sobald ein Innenangriff möglich ist; fehlt er, gibt es den Befehl nicht, z. B. beim Verkehrsunfall). Der `rueckmeldung` stellt die Simulation die eingesetzte Einheit voran.

Wege können die Angaben der Aktion je Weg ergänzen oder ersetzen (alle optional): `erforderlich` (ersetzt `mittel.erforderlich`), `voraussetzung` + `rueckmeldungWennNicht` (zusätzlich zur Aktion), `innenangriff` (ersetzt den Wert der Aktion), `zusatzkraefte` (werden beim Befehl automatisch mitgebunden, z. B. Maschinist der DLK; ist keiner frei, wird abgelehnt), `rueckmeldung` (ersetzt die der Aktion), `markerNachRettung` (wo über diesen Weg Gerettete danach stehen) und `knopf` (eigener Aktionsknopf in Modus B). Ohne Wegangabe in Modus A nimmt die Einheit den Standardweg, sonst den ersten Weg, der mit den genannten Mitteln und der Lage machbar ist.

  "regeln": [
    {
      "id": "r_p2_schwer",
      "wenn": { "nicht": { "person": "p2", "status": "gerettet" } },
      "nachSekunden": 300,
      "wirkungen": [ { "person": "p2", "zustand": "schwer" } ],
      "grund": "Kind nach 5 min noch nicht gerettet – Rauchgasvergiftung verschlimmert sich."
    }
  ],

  "kraefte": {
    "alarmiert": [ { "typ": "DLK 23/12", "eintreffen": 420 } ],
    "nachalarm": { "standard": 900, "je": { "LF 20": 600, "DLK 23/12": 480 } },
    "rettungsdienst": [ { "id": "rtw1", "typ": "RTW", "eintreffen": 300, "kapazitaet": 1 } ],
    "rettungsdienstNachalarm": { "eintreffen": 600, "kapazitaet": 1 }
  },

  "ende": {
    "alle": [
      { "alleBetroffenen": "uebergeben" },
      { "bereich": "whg", "feuerHoechstens": 0 },
      { "bereich": "whg", "gelueftet": true }
    ]
  }
}
```

Konventionen: Winkel in Radiant (wie Photo Sphere Viewer), Zeiten in Sekunden Spielzeit, Bildpfade relativ zum Szenario-Ordner. Panoramen equirectangular im Seitenverhältnis 2:1 (Platzhalter 4096 × 2048, JPEG).

### 6.3 Ereignisprotokoll (Grundlage für das Feedback)

```
Ereignis = { t, art, … }
  art: befehl        { modus, einheit, auftrag, mittel, ziel, weg, fehlend: string[], ausgefuehrt }
       rueckmeldung  { text }
       verschlechterung { regelId, grund, wirkungen }
       eintreffen    { fahrzeug | rettungsdienst }
       personStatus  { personId, status }
       denkpause     { an: boolean }
       ende          { grund }
```

### 6.4 Feedback-Inhalt

- Personen: je Person Status (gefunden / gerettet / übergeben / nicht gefunden) mit Zeitpunkt und Endzustand.
- Verschlechterungen: ausgelöste Regeln mit Zeitpunkt und `grund`.
- Zeitstrahl: alle Befehle und Rückmeldungen in zeitlicher Reihenfolge, Denkpausen als markierte Abschnitte.
- Denkpausen-Zeit gesamt und Anzahl.
- Nur Modus A: Liste unvollständiger Befehle mit fehlenden Elementen.

## 7. Bildschirmaufbau (Textskizzen, 1280 × 800)

### 7.1 Startseite

Zwei Karten: links **Einsatz** (gespeicherte Ausrückeordnung, „Alarm auslösen“ startet über `#/alarm` sofort damit, „Einsatz anpassen“ öffnet `#/einsatz`, darunter die letzten drei Einsätze), rechts **Fragen** (Lernstand in vier Stufen: Sitzt = Fach 4–5, Im Aufbau = Fach 2–3, Wiederholen = beantwortet in Fach 1, Neu = nie beantwortet).

### 7.2 Fragenmodus

```
┌──────────────────────────────────────────────────────────────────┐
│ ← Start   Fragenmodus                                            │
├────────────────┬─────────────────────────────────────────────────┤
│ Lehrgang       │  Gruppenführer · Brandschutz          Fach 2/5  │
│ [x] Truppführer│                                                 │
│ [x] Gruppenf.  │  Welche Aufgaben hat der Wassertrupp …?         │
│                │                                                 │
│ Kategorie      │  ( A ) Antworttext …                            │
│ [x] Brandschutz│  ( B ) Antworttext …                            │
│ [ ] Recht      │  ( C ) Antworttext …                            │
│ [ ] …          │  ( D ) Antworttext …                            │
│                │                                                 │
│ 132 Fragen     │  ── nach Auflösung: grün/rot, Musterlösung ──   │
│ davon 18 in    │                              [Nächste Frage →]  │
│ Fach 1         │  Quelle: GF_Katalog.pdf S. 4 · Stand 2024       │
└────────────────┴─────────────────────────────────────────────────┘
Karteikarte (frei): Frage → [Antwort aufdecken] → Musterlösung → [gewusst] [nicht gewusst]
```

### 7.3 Einsatz – Startmenü und Alarm

**Neuer Einsatz** (`ui/startmenue.ts`): links die Ausrückeordnung mit Vorlagen (Staffel, Gruppe, Löschzug), der Fahrzeugfolge (Platz 1 = eigenes Fahrzeug, umsortierbar), Summe aus Stärke und Löschwasser sowie allen Typen zum Hinzufügen; rechts Einsatzart, Befehlsmodus, Löschwasser und „Alarm auslösen“. Jede Änderung wird unter `elt.einstellungen.v1` gespeichert, beendete Einsätze unter `elt.einsaetze.v1` (höchstens 20).

```
┌──────────────────────────────────────────────────────────────────┐
│                         ALARM                                    │
│        F2 Y – Zimmerbrand, Menschenleben in Gefahr               │
│        Musterstraße 12                                           │
│        Rauch aus Fenster 2. OG, Bewohner vermisst                │
│        Mitalarmiert: DLK 23/12, RTW                              │
│                                              [Ausrücken]         │
└──────────────────────────────────────────────────────────────────┘
```

### 7.4 Einsatz – Szene (laufender Einsatz)

```
┌──────────────────────────────────────────────┬───────────────────┐
│ 00:04:37  ⏸ Denkpause [aus]   Standort:      │ MANNSCHAFT        │
│ Gebäudevorderseite         [Übung beenden]   │ LF 20             │
├──────────────────────────────────────────────┤  Ma   frei         │
│                                              │  Me   Betreuung:  │
│           360°-PANORAMA                      │       Anruferin   │
│                                              │  ATF ┐ Einsatz:   │
│      ☁ Rauch-Overlay       ◉ Person          │  ATM ┘ MR Whg 2.OG│
│                                              │  WTF  frei        │
│   ➜ Zum Hauseingang        ◉ Zeuge           │  …                │
│                                              │ Mittel: PA 2/4    │
│  (Ziehen = umsehen, Pfeil = Punkt wechseln,  ├───────────────────┤
│   Marker = Person ansprechen)                │ BEFEHL            │
│                                              │ Modus A: Schritt- │
│ ┌─ Person-Popup ─────────────────┐           │ folge 1–5 mit     │
│ │ Anruferin: „Im 2. OG links …“  │           │ Befehlsvorschau   │
│ │ [Betreuung zuweisen] [Übergabe]│           │ Modus B: Knöpfe   │
│ └────────────────────────────────┘           ├───────────────────┤
│                                              │ [Nachalarmieren ▾]│
├──────────────────────────────────────────────┤ Anfahrt: DLK 1:23 │
│ MELDUNGEN  04:12 ATF: Vorgehen über Treppen- │                   │
│            raum … 03:50 RTW eingetroffen …   │                   │
└──────────────────────────────────────────────┴───────────────────┘
 Panorama ≈ 70 % Breite, Seitenleiste ≈ 30 % (min. 360 px)
```

### 7.5 Feedback

```
┌──────────────────────────────────────────────────────────────────┐
│ Einsatzende – Zimmerbrand MFH        Dauer 23:41  Grund: erfüllt │
├───────────────────────────────┬──────────────────────────────────┤
│ PERSONEN                      │ VERSCHLECHTERUNGEN               │
│ Kind   gerettet 06:10,        │ 05:00 Kind → schwer: „nach 5 min │
│        übergeben 08:02 schwer │       noch nicht gerettet …“     │
│ Mutter gerettet 04:30 …       │ 07:30 Rauch Treppenraum +1: …    │
├───────────────────────────────┴──────────────────────────────────┤
│ ZEITSTRAHL  |──B──B──R──▒▒▒──B──V──R──B──|                       │
│  B = Befehl, R = Rückmeldung, V = Verschlechterung, ▒ = Denkpause│
│  (Liste darunter mit allen Einträgen)                            │
├──────────────────────────────────────────────────────────────────┤
│ Denkpausen: 3×, gesamt 02:15                                     │
│ Unvollständige Befehle (nur Modus A): 2                          │
│  03:12 „Wassertrupp Brandbekämpfung …“ – fehlt: Weg              │
│                                     [Neuer Einsatz] [Startseite] │
└──────────────────────────────────────────────────────────────────┘
```

## 8. MVP-Szenario „Zimmerbrand, Mehrfamilienhaus, Personen vermisst“ (Grobentwurf)

- Punkte: Gebäudevorderseite (Start), Hauseingang, Treppenraum EG, Gebäuderückseite.
- Bereiche: Wohnung 2. OG links (Feuer 2, Rauch 3), Treppenraum (Rauch 1).
- Personen: Anruferin (Zeugin, wichtig), Nachbar (unwichtige Aussagen), vermisste Mutter und Kind (verborgen), verletzte Person am Fenster 3. OG (sichtbar, wartet auf DLK/Rettung).
- Aktionen: Wasserversorgung (Hydrant), Menschenrettung Wohnung, Brandbekämpfung Wohnung, Rauchschutz Wohnungstür, Überdrucklüftung, Menschenrettung über DLK.
- Regeln: Zustand der Vermissten verschlechtert sich mit der Zeit; Rauch im Treppenraum steigt, wenn Wohnungstür ohne Rohr geöffnet wird; Feuer breitet sich ohne Brandbekämpfung aus.
- Ende: alle Personen übergeben, Feuer aus, Wohnung gelüftet.
- Alle Texte und Zeiten sind fiktive Übungsinhalte und werden in Phase 4 als Datei ausgearbeitet.

## 9. Blender-Werkzeug

`tools/blender/render_panoramen.py` (Blender ≥ 4.0, Cycles): rendert für jedes Empty mit dem Namenspräfix `EP_` ein equirectangulares Panorama (Kamera an der Empty-Position, Panorama-Typ Equirectangular, 4096 × 2048) nach `//panoramen/<id>.jpg`. Aufruf: `blender datei.blend --background --python tools/blender/render_panoramen.py`. Die Bilder werden dann in den Szenario-Ordner kopiert und in `szenario.json` referenziert.

## 10. Ergänzungen aus Phase 3

- **Erkundung im Kern:** Befehle `gehe` (nur über `verbindungen`) `ansprechen` (nur Personen am aktuellen Standort) und `untersuchen` (nur sichtbare Hinweise am Standort). Ereignisse `erkundung`, `ansprechen` und `untersuchen`. Das Feedback wertet besuchte/nicht besuchte Punkte, angesprochene Personen, gehörte wichtige Aussagen sowie untersuchte und übersehene wichtige Hinweise aus.
- **Hinweise** (optional, `hinweise` in szenario.json): `{ id, punkt, yaw, pitch, name, befund, wichtig, sichtbarWenn?, fragen? }`, mit `nurWenn` je Würfel. `fragen` (IDs aus `fragen.csv`) werden vorgeschlagen, wenn ein wichtiger Hinweis nicht untersucht wurde.
- **Textfelder für die Text-UI:** `punkte[].beschreibung` (Lagebeschreibung, später Alternativtext) und `overlays[].text`. `bild` ist bis Phase 4 optional (fehlende Angabe = Hinweis, angegebene aber fehlende Datei = Fehler).
- **Mittel:** `fahrzeuge.json` hat `mittelJePerson` (z. B. `pa`: ein Gerät pro Truppmitglied, sonst 1 je Auftrag). Neues Mittel `rauchschutzvorhang`, Rollen-Kürzel `TF` (Truppführer, TLF 3000).
- **Bedingungen/Wirkungen erweitert:** `feuerMindestens`, `rauchHoechstens`; Wirkungen `feuerStufe`, `rauch`. Personen-Status steigt nur, er fällt nie zurück.
- **Auftragsstatus:** `laeuft` → `haelt` (fertig, Einheit bleibt bei `nachEnde: "gebunden"`) bzw. `erledigt`; Zurückziehen → `abgebrochen` (laufend) oder `erledigt` (haltend). `aktionLaeuft` gilt für `laeuft` und `haelt`, `aktionErledigt` für `haelt` und `erledigt`.
- **Reihenfolge in `schritt`:** Eintreffen → fertige Aufträge (Wirkungen) → Regeln (nur ohne Denkpause) → Endprüfung.
- **Zurückziehen** wirkt über ein Mannschaftsmitglied: beendet dessen Betreuung bzw. den ganzen Auftrag seiner Einheit. Nachalarm Rettungsdienst ist ein eigener Befehl (`nachalarmRettungsdienst`).
- **Normen:** HLF 20 ist DIN 14530-27 (nicht -26); ELW 1 nach DIN SPEC 14507-2 (Besatzung „mindestens Trupp“), MTW ohne DIN-Norm.


## 11. Ergänzungen aus Phase 4

- **Bildvarianten:** `punkte[].varianten` (optional) ersetzt `bild` und ggf. `beschreibung`, solange `wenn` gilt (erster Treffer). Am selben Standort bleiben Blickrichtung und Zoom beim Wechsel erhalten.
- **Optionale Standorte:** `punkte[].optional: true` – ein nicht besuchter Standort gilt im Feedback nicht als versäumt, ein besuchter erscheint unter „Bereiche“. Wichtige Hinweise und Personen gehören an Pflicht-Standorte, da sie unabhängig davon gewertet werden.
- **Bilder Pflicht:** `punkte[].bild` und `overlays[].bild` müssen angegeben sein und existieren. Verbindungen brauchen `yaw`/`pitch`, Overlays `breite`/`hoehe`.
- **Overlays** sind Bild-Ebenen auf der Kugel (`imageLayer`): `breite`/`hoehe` in Pixeln des Panoramabilds (bezogen auf 4096 × 2048), zentriert auf `yaw`/`pitch`. Sie drehen und zoomen mit dem Panorama.
- **Panorama-Modul** `src/einsatz/ui/panorama.ts` wird beim Ausrücken nachgeladen (eigener Chunk mit `three`). `szene-marker.ts` berechnet die Marker als reine Funktion (Wege, Personen am Standort, sichtbare Overlays).
- **Bedienung:** Wegpfeil anklicken = Punkt wechseln; Person anklicken = ansprechen und Popup mit Aussagen sowie „Betreuung zuweisen“/„Übergabe“ öffnen. Die Lagebeschreibung bleibt als aufklappbarer Text unter dem Panorama (Alternativtext).
- **Ohne WebGL** fällt die Szene auf die Text-Erkundung aus Phase 3 zurück.
- **`three`** ist in Photo Sphere Viewer 5.15 eine reguläre Abhängigkeit von `@photo-sphere-viewer/core` und wird nicht separat in `package.json` geführt.

## 12. Würfel und wachsende Lagen

Spezifikation: `docs/superpowers/specs/2026-12-19-zufall-und-ausbreitung-design.md`.

- **Rohform:** `szenario.json` darf einen Block `wuerfel` enthalten: `[{ id, werte: [{ id, gewicht?, beschreibung?, texte? }] }]`. Der erste Wert jedes Würfels ist die Grundlage (heutige Lage). `texte` liefert Platzhalter; alle Werte eines Würfels nennen dieselben Namen.
- **`nurWenn`** an Listenelementen: `{ "würfel": "wert" | ["wert", …] }`, alle Würfel müssen passen. Nicht passende Elemente entfallen. Gleiche IDs sind erlaubt, wenn sie sich gegenseitig ausschließen.
- **`$je`** für beliebige Werte: `{ "$je": "würfel", "<wert>": …, … }`, jeder Wert muss vorkommen.
- **`{NAME}`** in Zeichenketten (auch in `beschreibung`) wird durch den Text des gewürfelten Werts ersetzt; `{{`/`}}` für geschweifte Klammern.
- **Auflösen** (`src/einsatz/modell/aufloesen.ts`): beim Alarm wird gewürfelt und ein normales `Szenario` erzeugt; Simulation und Oberfläche kennen keine Würfel. Der Zustand trägt `wurf` (Ergebnis und Ausgangslage).
- **Prüfung:** `pruefeSzenarioRoh` prüft Würfelangaben und jede Kombination (höchstens 5000) mit `pruefeSzenario`; Fehler einer Kombination beginnen mit `[würfel=wert, …]`.
- **Personen mit `aktiv: false`** gehören erst zur Lage, wenn eine Regel `{ "person": "x", "aktiv": true }` wirkt (z. B. Bewohner der Wohnung darüber bei Ausbreitung). Vorher keine Marker, keine Befehle, nicht in `alleBetroffenen` und nicht im Feedback.
- **Feedback:** Karte „Ausgangslage diesmal“ mit den Beschreibungen der gewürfelten Werte; Knopf „Gleiche Lage nochmal“ startet mit demselben Würfelergebnis.

## 13. Löschwasser realistisch

Spezifikation: `docs/superpowers/specs/2026-12-19-loeschwasser-design.md`.

- **Schalter im Startmenü** „Wasservorrat begrenzt“ (Standard an; in der Simulation `Wahl.wasser`, Standard aus).
- **`fahrzeuge.json`:** `pumpe` je Fahrzeug; `wassertank.liter` (TSF-W 750, LF 20 2000, HLF 20 1600, TLF 3000 3000); `durchfluss` je Strahlrohr in l/min (C-Rohr 130 Angriff / 60 Nachlöschen, B-Rohr 400/200).
- **Aktion `wasser`:** `"verbrauch"` (Brandbekämpfung, Kühlen) bezieht Wasser aus einer Quelle: Fahrzeug der Einheit, sonst ein versorgtes, sonst das mit dem meisten Wasser; ohne Quelle Absage. `"versorgung"` schließt nach Fertigstellung eine unbegrenzte Versorgung an (Fahrzeug der Einheit, sonst eigenes, sonst erstes mit Pumpe).
- **Leerer Tank:** Verbrauchsaufträge an diesem Fahrzeug brechen ab („Wasser weg!“), dazu eine Verschlechterung „Löschangriff ohne gesicherte Wasserversorgung abgebrochen“.
- **Anzeige:** Wasserstand je Fahrzeug in der Mannschaftskarte (`sim/wasser.ts`, `wasserAnzeige`).
- **Fahrzeugwahl:** Befehle mit `wasser` nehmen optional `fahrzeug` (instanzId): von dort wird gelöscht bzw. dorthin die Leitung gelegt; ohne Angabe gilt die Automatik oben. Eine weitere Wasserversorgung ist zu einem anderen Fahrzeug möglich.

## 14. Bewertung, Atemschutz, Meldungen, Prüfung

**Musterlösung** (`soll` im Szenario): `id`, `text`, `begruendung`, `erfuellt` (Bedingung), `bis` (Sekunden), optional `ab` (Bedingung für den Fristbeginn, sonst Einsatzbeginn) und `fragen` (IDs aus `fragen.csv`). Stand in der Auswertung: im Zeitziel, zu spät, fehlt, noch offen (Übung endete vor der Frist, zählt nicht). Die Zeitziele sind eigene Richtwerte, keine Vorgaben einer Dienstvorschrift. `musterloesung.test.ts` prüft, dass jedes Szenario lösbar und jedes Zeitziel erreichbar ist.

**Atemschutz** (`sim/atemschutz.ts`): Gerät mit 300 bar, Verbrauch 10–13 bar/min je Träger, Restdruckwarner bei 55 bar (erzwingt den Rückzug), Druckabfrage spätestens alle 10 min. Der aktuelle Druck ist nur nach einer Abfrage sichtbar. Der Rückzug dauert ein Drittel der Auftragszeit (20–120 s). Benutzte Geräte gehen nicht zurück in den Vorrat; derselbe Trupp darf ab 150 bar erneut vorgehen. Alle Werte sind vereinfachte Annahmen.

**Meldungen** (`lagemeldung` im Szenario): Liste aus `text`, `wahr` (Wahrheitswert oder Bedingung) und `wichtig`. Gewertet werden falsche und fehlende wichtige Aussagen, an die Leitstelle und an den Zugführer (`kraefte.zugfuehrer.eintreffen`).

**Weitere Bedingungen**: `sicherheitstruppSteht`, `lagemeldung`, `zugfuehrerVorOrt`, `uebergeben`, `nachgefordert`, `besucht`, `untersucht`.

**Prüfungsmodus** (`#/pruefung`): Lehrgang, Anzahl und Zeitlimit wählbar, keine Auflösung vor der Abgabe, Ergebnis je Kategorie. Beantwortete Fragen ändern den Lernstand, offene nicht. `#/fragen?ids=a,b` übt nur bestimmte Fragen.

**Ton**: Funkton (Web Audio, an) und Vorlesen (`speechSynthesis`, aus), gespeichert unter `elt.ton.v1`. **Sicherung**: JSON-Datei mit Lernstand, Einsätzen und Einstellungen; beim Einlesen gilt je Frage der neuere Eintrag. **PDF**: Druckansicht des Browsers.
