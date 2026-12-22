# Einsatz 3: Verkehrsunfall, Person eingeklemmt

## Ziel
Drittes Szenario `vu-landstrasse` als erster Einsatz mit technischer Hilfeleistung (THL).

- Alarm: `TH Y – Verkehrsunfall, Person eingeklemmt`
- Lage: PKW gegen Baum auf der Landstraße, Dämmerung
- Nicht-Ziele: neue Regel- oder Aktionstypen, weitere Fahrzeugtypen (RW), Änderungen an den beiden Bränden.

## Standorte
| ID | Name | Erreichbar von | Inhalt |
|---|---|---|---|
| anfahrt | Anfahrt (Start) | Fahrerseite, Beifahrerseite | Gesamtlage, Verkehr, Ersthelfer |
| fahrerseite | Fahrerseite | Anfahrt, Beifahrerseite | eingeklemmter Fahrer, deformierte Tür |
| beifahrerseite | Beifahrerseite | Anfahrt, Fahrerseite, Graben | offene Beifahrertür, Kindersitz (leer) |
| graben | Straßengraben | Beifahrerseite | verletzte Person |

## Personen
| ID | Art | Start | Hinweis |
|---|---|---|---|
| ersthelfer | Zeuge | sichtbar | „Da saßen zwei drin“ |
| fahrer | Betroffener | sichtbar | eingeklemmt |
| beifahrer | Betroffener | sichtbar (nur im Graben) | durch Erkundung oder Aktion „Umfeld absuchen“; Rettung mit `rettung_beifahrer` |

## Aktionen
| ID | Auftrag | Mittel | Voraussetzung |
|---|---|---|---|
| absichern | Verkehrsabsicherung | verkehrssicherung | – |
| brandschutz | Brandschutz sicherstellen | c-rohr | – |
| umfeld | Umfeld absuchen | wbk (optional) | – |
| unterbauen | Fahrzeug sichern | unterbaumaterial | – |
| batterie | Batterie abklemmen | – | unterbauen |
| erstoeffnung | Zugang zum Patienten | – | unterbauen |
| rettung_beifahrer | Menschenrettung | – | – |
| rettung | Technische Rettung (Wege: Tür, Dach) | rettungssatz | unterbauen, erstoeffnung |
| betriebsstoffe | Betriebsstoffe binden | oelbindemittel | – |
| ausleuchten | Einsatzstelle ausleuchten | stromerzeuger | – |

`brandschutz` erhält kein `wasser: verbrauch`, weil am Rohr ohne Brand kein Wasser fließt. `loeschen` (Entstehungsbrand) erhält es.

## Würfel
| ID | Werte | Wirkung |
|---|---|---|
| patient | stabil, kritisch | stabil: schonende Rettung (Dach); kritisch: Regel verschlechtert früh, sofortige Rettung (Tür) |
| antrieb | verbrenner, elektro | Hinweis am Fahrzeug, Text und Ziel der Aktion `batterie` |
| brand | nein, entstehung | Rauch aus dem Motorraum, Aktion `loeschen`; ohne Brandschutz wird daraus ein Fahrzeugbrand |
| rtw | normal, spät | Eintreffzeit |

## Regeln
- Keine Absicherung nach 3 min: Meldung „Beinahe-Unfall“.
- Kein Brandschutz nach 5 min: Meldung bzw. bei `entstehung` Feuerstufe +1.
- Fahrer nicht betreut bzw. nicht gerettet: Zustand steigt (bei `kritisch` früher).
- Beifahrer nicht gefunden nach 8 min: Zustand steigt.
- Rettung ohne `batterie`: Meldung „Airbag-Gefahr“.

Ende: beide Betroffenen an den Rettungsdienst übergeben, Fahrzeugbrand aus.

## Kräfte
Rettungsdienst: 2 RTW (ein zweiter Verletzter). Notarzt entfällt, da nicht im Modell. Drehleiter wird nicht mitalarmiert.

## Daten und Code
- `data/fahrzeuge.json`: neue Mittel `rettungssatz`, `unterbaumaterial`, `stromerzeuger`, `verkehrssicherung`, `oelbindemittel`. Bestückung: HLF 20 alle; LF 20 alle außer `rettungssatz`; TSF, TSF-W nur `verkehrssicherung`. Mengen mit `unsicher: true`.
- Ohne HLF 20 ist die Rettung erst nach Nachalarm möglich. Das ist gewollt.
- `szenario.json`: Bereich `pkw` (feuer, rauch), Lageplan mit Landstraße, Baum, PKW, Graben.
- Code: Änderungen nur, wenn `npm run pruefen` oder Tests das Szenario nicht zulassen.

## Bilder
4 Panoramen (2:1) nach Prompts in `docs/prompts/panoramen-vu.md`, bis dahin Platzhalter. Overlays `rauch`, `feuer` wie in den anderen Szenarien.

## Prüfung
`npm run pruefen`, `npm test` mit neuem Test `vu.test.ts`: Standardablauf erreicht das Ende, Rettung ohne Unterbauen wird abgelehnt, Würfelwert `entstehung` eskaliert ohne Brandschutz.

Die Betreuung des Patienten läuft über den vorhandenen Betreuungsbefehl.
