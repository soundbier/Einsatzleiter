# Mehr Erkundung im Kellerbrand

## Ziel
Im Szenario `kellerbrand-gewerbe` gibt es mehr zu entdecken (heute: 2 Standorte, 1 Person).
Nicht-Ziele: neue Aktionen, Regeln oder Fahrzeuge; das Szenario `zimmerbrand-mfh`.

## Ansätze
- A, nur anklickbare Details in den 2 Bildern: sofort machbar, keine neuen Blickwinkel.
- B, nur neue Standorte: neue Blickwinkel, braucht neue Bilder.
- C, beides (gewählt): erst A, dann B.

## Schritt 1: Details
Neuer Marker "Hinweis" (`hinweise` in szenario.json: Punkt, Position, Name, Befund, wichtig, `nurWenn`).
Anklicken zeigt den Befund; auch in der Text-Erkundung. Die Auswertung zeigt untersuchte und übersehene wichtige Hinweise.

| Standort | Hinweis | Befund | wichtig |
|---|---|---|---|
| Hof | Kellerlichtschächte | dunkler, drückender Rauch | ja |
| Hof | Überflurhydrant | frei zugänglich | nein |
| Hof | Fenster EG | je nach Würfel: Rauch / kein Rauch sichtbar | ja |
| Hof | Rolltore | geschlossen, Lieferwagen davor | nein |
| Kellerabgang | Kellertür | offen, Rauch bis zum Boden, Türblatt warm | ja |
| Kellerabgang | Warnschild (nur bei Gefahrstoff) | Gasflaschen / entzündbare Flüssigkeiten | ja |
| Kellerabgang | Gitterrost | Rauch drückt aus dem Lichtschacht | nein |

## Schritt 2: Standorte
| Standort | Erreichbar von | Inhalt |
|---|---|---|
| Gebäuderückseite | Hof, Kellerabgang | zweiter Kellerzugang (nur Hinweis, kein neuer Angriffsweg), Lichtschächte |
| Haupteingang / Treppenraum | Hof | Feuerwehrplan (Lage Keller, Gefahrstoffe), Hauptschalter, Rauch im EG |
| Sammelplatz an der Zufahrt | Hof | zweite Person: Mitarbeiterin (Zeugin) mit Angaben zum Kellergrundriss |

Die 360°-Bilder (2:1) erzeugt der Nutzer nach gelieferten Prompts; ein Standort kommt erst ins Szenario, wenn sein Bild da ist.

## Offen für die Umsetzung
Genaue Texte, Marker-Positionen, Symbol und Aussehen (vorhandenes Design-System).
