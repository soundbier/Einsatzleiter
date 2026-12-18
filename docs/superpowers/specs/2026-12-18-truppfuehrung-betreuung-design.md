# Truppführung, Sicherungstrupp, Betreuung, Mannschaftsübersicht – Design

## Warum
Einsatzführung soll realistischer werden: Trupps erledigen den Rauchschutz mit, ein Trupp unter PA geht nur mit Sicherungstrupp vor, Betreuung wird gezielt zugewiesen (Zeugen gesammelt), die Mannschaftsübersicht bleibt bei mehreren Fahrzeugen lesbar.

## Ziele
1. **Rauchschutzvorhang mitnehmen:** Aktionen können eine `vorab`-Teilaufgabe haben (`{ mittel, aktion, dauer }`). Wählt man das Mittel mit, setzt der Trupp zuerst den Vorhang: die referenzierte Aktion (`rauchschutz`) läuft als eigener Auftrag ohne gebundene Personen und ist nach `dauer` erledigt (Wirkungen + Rückmeldung); der Hauptauftrag dauert `dauer` länger. Läuft/erledigt die Vorab-Aktion schon, wird das Mittel ignoriert (nicht gebunden). Im MVP: `mr_whg`, `brand_whg` mit Vorhang, `dauer` 45 s.
2. **Sicherungstrupp:**
   - Neuer Befehl „Sicherungstrupp stellen“ (Modus A: Auftrag „Sicherungstrupp“, Ziel Hauseingang, PA erforderlich; Modus B: Knopf, nimmt freien Schlauchtrupp, sonst Wassertrupp, sonst 2 freie). Bindet 2 PA. Höchstens ein Sicherungstrupp.
   - Mitglieder sind für normale Aufträge nicht frei, dürfen aber Aktionen mit `amEingang: true` (Lüftung) übernehmen und bleiben dabei Sicherungstrupp.
   - **Softblock:** Aktionen mit `innenangriff: true` (`mr_whg`, `brand_whg`) werden ohne Sicherungstrupp abgelehnt: „Kein Sicherungstrupp gestellt – wir gehen so nicht vor!“. Rauchschutz allein ist kein Innenangriff. Kein Übersteuern.
   - Zurückziehen des Sicherungstrupps wird abgelehnt, solange ein Innenangriff-Auftrag läuft oder hält.
3. **Betreuung:**
   - Betreuer wählbar (Auswahl im Personen-Popup/Lagetext; Vorschlag: Betreuer mit freier Sammelstellen-Kapazität, sonst Melder, sonst erster Freier).
   - Zeugen: ein Betreuer betreut bis zu 3 Zeugen („Sammelstelle“). Betroffene: 1:1, nicht mit Zeugen gemischt.
   - `Aufgabe.betreuung` hält `personIds: string[]`.
4. **Mannschaftsübersicht:** je Fahrzeug einklappbarer Block, Kopf „2. HLF 20 · 3 frei / 8“ (Ordnungszahl nur bei mehreren gleichen Typen, eigenes Fahrzeug markiert). Zeilen je Standard-Trupp (eine Zeile, wenn beide dieselbe Aufgabe haben, sonst je Person), danach Einzelrollen. Sicherungstrupp als Aufgabe sichtbar. Einklappzustand bleibt beim Neuzeichnen erhalten. Gleiche Fahrzeugbezeichnung in Truppnamen (statt „(f2)“).

## Nicht-Ziele
Keine allgemeine Auftragsfolge; keine Atemschutzüberwachung/Zeiten; keine Auswertungspunkte für Sicherungstrupp (Softblock reicht); Personen-Marker wandern nicht zur Sammelstelle.

## Ansätze (Auftragsfolge)
- **Vorhang als Mittel/Vorab-Teilaufgabe – gewählt:** praxisnah, kaum UI-Aufwand.
- Allgemeine Auftragsfolge je Trupp: flexibel, Befehlsmenü deutlich komplexer.
- Automatischer Rauchschutz: nimmt Lernziel weg.

## Dem Umsetzer überlassen
Feldnamen im Detail, CSS, Validierung der neuen Szenario-Felder.
