# Zufall im Szenario und wachsende Lagen – Design

Stand: 2026-12-19. Gilt für die zwei vorhandenen Szenarien `zimmerbrand-mfh` und `kellerbrand-gewerbe`.

## 1. Absicht

Wer ein Szenario einmal gespielt hat, kennt es heute auswendig: Brandort, Personen und Eintreffzeiten sind immer gleich. Künftig wird jeder Durchlauf beim Start ausgewürfelt. Außerdem kann die Lage größer werden: Sie ist von Anfang an größer, weil es so gewürfelt wurde, oder sie wächst während des Einsatzes, weil der Spieler Fehler macht (z. B. greift das Feuer auf die Wohnung darüber über).

## 2. Ziele, Nicht-Ziele, Anti-Ziele

**Ziele**
- Jedes Szenario beschreibt in seiner `szenario.json`, was ausgewürfelt wird. Beim Start wird gewürfelt und daraus ein ganz normales, festes Szenario erzeugt.
- Eine Lage, die schon zu Beginn größer ist, wird gewürfelt. Eine Ausbreitung während des Einsatzes kommt über Regeln, ausgelöst durch Fehler oder zu langes Warten.
- Aussagen, Beschreibungen und Meldungen passen immer zum Würfelergebnis.
- Das Feedback nennt die gewürfelte Ausgangslage. Bewertet wird nur, was der Spieler daraus gemacht hat.
- Der Build prüft jede mögliche Würfelkombination.

**Nicht-Ziele**
- Keine neuen Szenarien und keine neuen Szenario-Dateien als Abwandlung.
- Keine Ausbreitung zu einem zufälligen Zeitpunkt unabhängig vom Spieler: Während des Einsatzes wächst die Lage nur durch Regeln, die auf den Spieler reagieren.
- Keine Würfelauswahl durch den Spieler im Startmenü.

**Anti-Ziele** (wäre ein Fehlschlag, selbst wenn es technisch läuft)
- Widersprüchliche Lage, z. B. sagt die Anruferin „zwei vermisst“, aber es gibt nur eine Person, oder ein Overlay zeigt ein Fenster, das nicht brennt.
- Eine Würfelkombination, die sich nicht beenden lässt (Endbedingung unerreichbar).
- Eine Lage, die schon zu Beginn größer ist, erscheint im Feedback als Fehler des Spielers.
- Szenarien ohne `wuerfel` verhalten sich anders als heute.

## 3. Rahmen

- Grundsatz aus `docs/design.md`: Inhalte sind Daten. Die Würfel stehen in `szenario.json`, nicht im Code.
- Die Simulation bleibt rein und deterministisch. Gewürfelt wird nur beim Auflösen, mit einer übergebbaren Zufallsfunktion (für Tests).
- Keine neuen Abhängigkeiten.
- Bestehende Tests (`mvp.test.ts` u. a.) laufen weiter: Der erste Wert jedes Würfels entspricht der heutigen Lage.

## 4. Ansätze (entschieden: 1)

1. **Beim Start in ein festes Szenario auflösen** – gewählt. Der Block `wuerfel` und die Markierungen an den Elementen werden vor `starte` aufgelöst. Simulation, Oberfläche und Prüfung arbeiten weiter auf dem bekannten `Szenario`-Typ. Nachteil: Die Szenario-Datei wird länger.
2. **Grundszenario mit Änderungs-Paketen je Würfelwert.** Verworfen: Würfel, die zusammenwirken (Aussage hängt von Brandort und Vermissten ab), bräuchten Pakete für Kombinationen.
3. **Würfelwerte zur Laufzeit in der Bedingungssprache.** Verworfen: Simulation, Oberfläche und Prüfung müssten an vielen Stellen angepasst werden, ohne einen Vorteil gegenüber Ansatz 1.

## 5. Datenformat

### 5.1 Block `wuerfel`

```jsonc
"wuerfel": [
  {
    "id": "brandwohnung",
    "werte": [
      { "id": "2og_links",  "gewicht": 3, "beschreibung": "Brand in der Wohnung 2. OG links",
        "texte": { "BRANDWHG": "Wohnung 2. OG links", "BRANDGESCHOSS": "2. OG", "WHG_DARUEBER": "Wohnung 3. OG links" } },
      { "id": "1og_rechts", "gewicht": 2, "beschreibung": "Brand in der Wohnung 1. OG rechts",
        "texte": { "BRANDWHG": "Wohnung 1. OG rechts", "BRANDGESCHOSS": "1. OG", "WHG_DARUEBER": "Wohnung 2. OG rechts" } }
    ]
  }
]
```

- `gewicht`: optional, Standard 1. Die Wahrscheinlichkeit eines Werts ist sein Gewicht geteilt durch die Summe der Gewichte.
- `beschreibung`: optional. Erscheint im Feedback unter „Ausgangslage“. Fehlt sie, wird der Wert dort nicht genannt.
- `texte`: optional, Platzhalter für Zeichenketten (5.4). Jeder Wert eines Würfels muss dieselben Platzhalter-Namen liefern.
- Der **erste Wert** jedes Würfels ist die heutige Lage („Grundlage“).

### 5.2 `nurWenn` an Listenelementen

Jedes Objekt in einer beliebigen Liste des Szenarios (Personen, Bereiche, Overlays, Aussagen, Aktionen, Wege, Regeln, Wirkungen, `kraefte.alarmiert`, `rettungsdienst`, Verbindungen, Bedingungslisten in `alle`/`eine` …) darf `nurWenn` tragen:

```jsonc
{ "nurWenn": { "brandwohnung": "1og_rechts", "vermisste": ["eins", "zwei"] }, … }
```

- Alle genannten Würfel müssen passen (UND), ein Array nennt erlaubte Werte (ODER).
- Passt es nicht, entfällt das Element. Passt es, bleibt es ohne `nurWenn`.
- Gleiche `id` darf mehrfach vorkommen, wenn sich die Elemente gegenseitig ausschließen. Nach dem Auflösen müssen IDs eindeutig sein (prüft die bestehende Validierung). So bleiben Verweise stabil: Die Person `kind` existiert in jeder Variante, nur ihr Marker oder ihre Aussagen unterscheiden sich.

### 5.3 `$je` für beliebige Werte

Für Einzelwerte, die keine Listenelemente sind (Zahlen, Objekte, ganze Texte):

```jsonc
"nachalarm": { "standard": 900, "je": { "LF 20": 600, "DLK 23/12": { "$je": "dlk", "frueh": 480, "spaet": 480, "keine": 1200 } } }
```

- Objekt mit genau dem Schlüssel `$je` (Würfel-ID) und einem Schlüssel je Wert dieses Würfels. Es wird durch den Eintrag des gewürfelten Werts ersetzt.
- Jeder Wert des Würfels muss vorkommen (prüft die Validierung). Verschachtelung ist erlaubt.

### 5.4 Platzhalter in Texten

In jeder Zeichenkette wird `{NAME}` durch den Text aus `texte` des gewürfelten Werts ersetzt, z. B. `"Rauch aus dem Fenster {BRANDGESCHOSS}"`. Ein unbekannter Platzhalter ist ein Validierungsfehler. Geschweifte Klammern kommen in den heutigen Texten nicht vor; sonst Escape `{{`.

### 5.5 Reihenfolge beim Auflösen

1. Würfeln (oder feste Werte aus dem Aufrufer übernehmen).
2. Baum durchlaufen: `$je` ersetzen → Listenelemente nach `nurWenn` filtern → Platzhalter ersetzen.
3. `wuerfel` entfernen; Ergebnis ist ein `Szenario` ohne Würfelangaben.

Funktion (Skizze): `aufloesen(roh, { zufall?: () => number, fest?: Record<string,string> }) → { szenario, ergebnis: { wuerfelId: wertId }, ausgangslage: string[] }`.

### 5.6 Personen, die erst bei einer Ausbreitung zur Lage gehören

Bewohner der Wohnung darüber dürfen das Ende nicht blockieren, wenn sich das Feuer nie ausbreitet. Neu:

- Feld `aktiv` an `personen[]` (optional, Standard `true`).
- Wirkung `{ "person": "x", "aktiv": true }`, Bedingung `{ "person": "x", "aktiv": true }`.
- Inaktive Personen: keine Marker, nicht in `alleBetroffenen`, nicht im Feedback, keine Befehle auf sie möglich. Regeln, die sich auf sie beziehen, nehmen `{ "person": "x", "aktiv": true }` in ihr `wenn` auf.

Bereiche, die erst bei einer Ausbreitung brennen, beginnen einfach mit Feuer 0 und Rauch 0. Die Endbedingung nennt sie mit `feuerHoechstens: 0`. Das ist automatisch erfüllt, solange sie nie gebrannt haben.

## 6. Ablauf in der App

- `einsatz.ts` wählt wie heute ein Szenario zufällig, ruft `aufloesen` auf und übergibt das Ergebnis an `starte`. Der Zustand bekommt `ausgangslage: string[]` (Beschreibungen der gewürfelten Werte) und `wuerfel: Record<string,string>`.
- Alarm-Bildschirm: Stichwort, Meldebild und Adresse kommen aus dem aufgelösten Szenario (Platzhalter erlaubt).
- Feedback: neuer Kasten „Ausgangslage“ oben mit den Beschreibungen. Die Liste der Verschlechterungen bleibt. Weil eine größere Anfangslage keine Regel ist, taucht sie dort nicht auf.
- Knopf „Gleiche Lage nochmal“ im Feedback (startet mit `fest` = letztes Ergebnis) neben „Neuer Einsatz“. *Mein Vorschlag, damit man nach dem Feedback dieselbe Lage besser lösen kann.*

## 7. Prüfung beim Build

`pruefe-inhalte.ts` und die Validierung:
- Rohform: `wuerfel` gültig (IDs eindeutig, mindestens 2 Werte, Gewichte > 0, gleiche Platzhalter-Namen je Würfel), `nurWenn` und `$je` nennen nur vorhandene Würfel und Werte, `$je` deckt alle Werte ab.
- Jede Kombination (kartesisches Produkt) wird aufgelöst und mit der bestehenden Validierung geprüft. Fehlermeldungen nennen die Kombination, z. B. `[brandwohnung=1og_rechts, dlk=keine] aktionen[4].wege[2]: …`. Mehr als 5000 Kombinationen = Fehler (Schutz vor Explosion).
- Zusätzlich je Kombination: keine verbliebenen `{…}`-Platzhalter und keine `nurWenn`/`$je`-Reste.

## 8. Inhalt: Zimmerbrand MFH

Der erste Wert ist jeweils die heutige Lage.

| Würfel | Werte (Gewicht) | Wirkt auf |
|---|---|---|
| `brandwohnung` | `2og_links` (3), `1og_rechts` (2) | Bereich `whg` (Name), Overlays am Punkt „vorne“, alle Texte über Platzhalter, Wohnung darüber |
| `anfang` | `eine_wohnung` (3), `nachbar_brennt` (1) | Bereich `whg_nachbar`: Feuer 0/Rauch 0 bzw. Feuer 1/Rauch 2; Overlay; Aktion `brand_nachbar` |
| `vermisste` | `zwei` (Mutter + Kind, 1), `eins` (nur Kind, 1) | Person `mutter` nur bei `zwei`; Aussagen der Anruferin |
| `fundort` | `flur`, `kinderzimmer`, `bad` | Dauer der Menschenrettung (z. B. 120/180/240 s), Rückmeldung, Hinweis der Anruferin |
| `fenster` | `da` (3), `nicht_da` (2) | Person `fenster`, Overlay, Aktion `mr_3og`, Regeln dazu |
| `dlk` | `normal` 420 s, `frueh` 300 s, `keine` | `kraefte.alarmiert`; bei `keine` Nachalarm DLK 1200 s und Meldung „DLK in der Werkstatt“ |
| `rtw` | `normal` 300 s, `frueh` 240 s, `spaet` 480 s | `kraefte.rettungsdienst` |
| `hydrant` | `ok` (7), `zugeparkt` (3) | Lagebeschreibung „vorne“; Aktion `wasser_hydrant` mit längerer Dauer über den nächsten Hydranten |

**Wachsen durch Fehler** (Regeln):
- `r_ueberschlag`: Ist `whg` auf Feuer 3 und läuft 240 s keine Brandbekämpfung, bekommt `whg_darueber` Feuer 1 und Rauch 2. Die Person `oben` wird aktiv, dazu kommt die Meldung „Bewohnerin aus der {WHG_DARUEBER} ruft um Hilfe“.
- `r_rauch_darueber`: Ist der Treppenraum 120 s auf Rauch 3, bekommt `whg_darueber` Rauch 2 und `oben` wird aktiv.
- `r_nachbar_ausbreitung` (nur bei `nachbar_brennt`): Ohne Brandbekämpfung in der Nachbarwohnung steigt dort nach 480 s die Feuerstufe.
- Regeln und Aktionen zu `mutter` bzw. `fenster` tragen dasselbe `nurWenn` wie die Person.
- Neue Aktionen: `brand_darueber`, `mr_darueber` (Voraussetzung: `oben` aktiv), `brand_nachbar`.
- `ende` ergänzt um `whg_nachbar` und `whg_darueber` mit `feuerHoechstens: 0`.

## 9. Inhalt: Kellerbrand Gewerbe

| Würfel | Werte (Gewicht) | Wirkt auf |
|---|---|---|
| `vermisst` | `ja` (7), `nein` (3) | Person `mitarbeiter` nur bei `ja`; Aussagen des Hausmeisters („alle draußen“ bzw. „Herr S. ist noch unten“) |
| `fundort` | `lager`, `werkstatt`, `heizraum` | Dauer und Rückmeldung von `mr_keller` |
| `gefahrstoff` | `keiner` (2), `gasflaschen` (1), `loesemittel` (1) | Aussage des Hausmeisters nur auf Nachfrage (Aussage `wichtig: true`), Gefahr-Overlay am Kellerabgang, Regeln, Aktion `kuehlen` |
| `eg_rauch` | `leicht` (Rauch 1), `stark` (Rauch 2) | Bereich `eg` |
| `hlf` | `normal` 180 s, `spaet` 300 s | `kraefte.alarmiert` |

**Wachsen durch Fehler** (Regeln):
- `r_ins_eg`: Ist `keller` auf Feuer 3 und läuft 300 s keine Brandbekämpfung, bekommt `eg` Feuer 1 und Rauch 3, dazu eine Meldung. Neue Aktion `brand_eg`; `ende` ergänzt um `eg` mit `feuerHoechstens: 0`.
- `r_gasflaschen` (nur `gasflaschen`): Ist der Keller auf Feuer 2 oder mehr und läuft 240 s kein Auftrag `kuehlen`, steigen Feuer und Rauch im Keller um eine Stufe, dazu die Meldung „Gasflasche abgeblasen / Stichflamme“.
- `r_loesemittel` (nur `loesemittel`): Die Ausbreitung im Keller kommt schon nach 240 s statt nach 480 s (eigene Regel statt `r_ausbreitung`, per `nurWenn`).

## 10. Bilder

- Zimmerbrand: Das Platzhalter-Panorama „vorne“ braucht Fenster für 1. OG rechts, 1. OG links, 2. OG rechts und 3. OG links an festen Positionen, damit Overlays (Rauch, Feuer) für jede Brandwohnung und Ausbreitung passen. `tools/platzhalter/erzeuge_platzhalter.py` wird erweitert und die Bilder werden neu erzeugt. **Die vorhandenen Platzhalterbilder werden dabei überschrieben (vorher fragen, siehe plan.md).**
- Kellerbrand: Für die Gasflaschen wird das vorhandene `overlays/gefahr.png` am Kellerabgang genutzt. Neue Bilder sind nicht nötig.

## 11. Tests

- `aufloesen`: `nurWenn` (UND/ODER), `$je`, Platzhalter, Gewichtung über eine feste Zufallsfunktion, `fest` überschreibt, Szenario ohne `wuerfel` bleibt unverändert.
- Validierung: kaputte Würfelangaben (unbekannter Würfel, fehlender `$je`-Wert, unbekannter Platzhalter, doppelte ID nach Auflösen) werden mit Kombination gemeldet.
- `aktiv`: inaktive Person blockiert `alleBetroffenen` nicht, erscheint nicht im Feedback, wird durch Wirkung aktiv.
- Durchspiel-Tests: Die bestehenden laufen mit `fest` = Grundlage. Neu: je Szenario eine größere Kombination (Zimmerbrand: `1og_rechts`, `nachbar_brennt`, `dlk=keine`; Kellerbrand: `gasflaschen`) bis zum Ende, und je Szenario ein Test, in dem durch Warten die Ausbreitung ausgelöst und danach trotzdem das Ende erreicht wird.
- Build-Prüfung aller Kombinationen beider Szenarien ist Teil von `npm run pruefen`.

## 12. Dem Entwickler überlassen

- Genaue Zeiten, Texte und Aussagen innerhalb der Tabellen (fiktive Übungsinhalte), Yaw/Pitch-Positionen der neuen Fenster und Overlays.
- Wo im Code `aufloesen` liegt (Vorschlag: `src/einsatz/modell/aufloesen.ts`) und wie die Typen für die Rohform aussehen.
- Darstellung des Kastens „Ausgangslage“ im bestehenden Feedback-Layout.
- Ergänzung von `docs/design.md` (neuer Abschnitt 12) nach Umsetzung.
