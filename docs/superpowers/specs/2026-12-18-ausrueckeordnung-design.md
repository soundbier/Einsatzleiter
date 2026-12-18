# Eigene Ausrückeordnung im Einsatzmodus – Design

## Warum
Spielende sollen ihre reale Wehr abbilden: Dorfwehr mit einem TSF-W oder größere Wehr, bei der MTW (voll besetzt), DLK oder ein Löschzug schon im ersten Alarm mitfahren. Bisher ist genau ein eigenes Fahrzeug wählbar.

## Ziele
- Mehrere eigene Fahrzeuge (auch mehrfach desselben Typs) im Startmenü wählbar.
- Erstes gewähltes Fahrzeug = Fahrzeug des Spielers (Führer, `eigenes: true`, Eintreffen 0 s).
- Weitere eigene Fahrzeuge treffen gestaffelt ein: +90 s je Fahrzeug in Wahlreihenfolge.
- DLK 23/12 wird wählbar.
- Vom Szenario mitalarmierte Kräfte desselben Typs entfallen je selbst gewähltem Fahrzeug (keine doppelte DLK).
- Anzeige der Gesamtstärke (Führer/Mannschaft/Summe).

## Nicht-Ziele
- Keine frei einstellbaren Eintreffzeiten pro Fahrzeug.
- Keine Speicherung von Ausrückeordnungen über Sitzungen hinaus (nur im Menü-Zustand).
- Keine Änderung an Nachalarmierung, Szenarien oder Auswertung.

## Ansätze
- (a) Alle gleichzeitig vor Ort – einfach, nimmt aber den Druck der ersten Minuten.
- **(b) Gestaffelt, fester Abstand – gewählt**: realistisch, ohne Zusatzbedienung.
- (c) Eintreffzeit je Fahrzeug einstellbar – flexibel, Menü wird umständlich.

## Umsetzung (Entscheidungen)
- `Wahl.fahrzeug: string` → `Wahl.fahrzeuge: string[]` (Reihenfolge = Wahlreihenfolge, mind. 1).
- `starte()`: f1 = `fahrzeuge[0]` wie bisher; `fahrzeuge[i]` mit Eintreffen `i * 90` s, `eigenes: false` (Führer wie bei Fremdfahrzeugen nicht im Pool, Trupps heißen „Angriffstrupp MTW“). Szenario-`alarmiert` wird um passende Typen gekürzt (je gewähltem Fahrzeug ein Eintrag).
- Startmenü: je wählbarem Typ eine Zeile mit − Anzahl +; „+“ hängt an, „−“ entfernt das letzte Vorkommen des Typs. Darunter die Reihenfolge („1. LF 20 (du) · 2. MTW +1:30 …“) und die Stärke. „Alarm auslösen“ nur aktiv bei ≥ 1 Fahrzeug. Vorbelegung: `['LF 20']`.
- Alarmkarte zeigt unter „Mitalarmiert“ nur die verbleibenden Szenario-Kräfte.

## Dem Umsetzer überlassen
Layout/CSS der Zählerzeilen, Konstantenname für den Staffelabstand.
