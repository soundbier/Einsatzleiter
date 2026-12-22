# Blender-Prompts für Claude Code

Je Einsatz ein vollständiger Prompt. Claude Code auf dem Rechner mit Blender (≥ 4.2, GPU empfohlen) im Repo-Ordner starten und den Block einfügen. Die Zielauflösung steht in jedem Prompt in der ersten Zeile: 4096 × 2048 ist der Projektstandard; für mehr Schärfe dort z. B. `8192 × 4096` eintragen (Seitenverhältnis immer 2:1).

Winkel: horizontal 0° = Bildmitte, + rechts, − links, ±180° = Bildränder; vertikal + über, − unter dem Horizont. Sie sind aus den aktuellen Bildern abgelesen.

## Zimmerbrand, Mehrfamilienhaus (`zimmerbrand-mfh`)

```text
ZIELAUFLÖSUNG: 4096 × 2048 Pixel (equirectangular, 2:1)
SZENARIO: zimmerbrand-mfh

Baue die Szene dieses Feuerwehr-Übungseinsatzes in Blender als eine zusammenhängende, maßstäbliche 3D-Szene fotorealistisch nach und rendere daraus die unten genannten 360°-Panoramen mit Cycles. Arbeite über das Blender-MCP, falls verbunden, sonst über Python-Skripte mit `blender --background`.

## Vorlagen
- Sieh dir zuerst ALLE Bilder in data/szenarien/zimmerbrand-mfh/bilder/ an. Sie geben Gebäude, Material, Licht, Stimmung und Blickrichtung vor.
- Lies data/szenarien/zimmerbrand-mfh/szenario.json (punkte, hinweise, personen, overlays, lageplan). Der Lageplan zeigt nur die ungefähre Anordnung und ist nicht maßstäblich.
- Lies tools/blender/render_panoramen.py (Kamerakonvention).
- Vorrang bei Widersprüchen: dieser Prompt, dann die Bilder, dann der Lageplan. Die Bilder sind einzeln entstanden und passen räumlich nicht exakt zusammen; bei dir ist es EINE Szene, jedes Objekt steht in allen Ansichten am selben Ort.
- Winkel unten: horizontal 0° = Bildmitte, + rechts, − links, ±180° = Bildränder; vertikal + über, − unter dem Horizont.

## Szene
Deutsche Wohnstraße im Herbst, später Nachmittag, geschlossene graue Wolkendecke, weiches schattenarmes Licht, trocken, etwas Laub am Bordstein.
- Haus Nr. 12: Nachkriegsbau um 1960, EG und drei Obergeschosse, darüber Dachgauben, etwa 18 m breit, Traufe etwa 12,5 m hoch, zwischen Nachbarhäusern in Zeile. Fassade aus rotbraunem Klinker mit senkrechten Feldern aus beigem Waschputz, weiße Kunststofffenster, teils Gardinen und Rollläden. Mittlere Achse = Treppenraum mit halbgeschossig versetzten Fenstern, darunter die Haustür mit flachem Betonvordach.
- Vorgarten mit geschnittenen Hecken beiderseits des Plattenwegs, zwei dunkle Mülltonnen rechts der Tür. Breiter Gehweg aus grauen Betonplatten, Granitbordstein, geflickter Asphalt. Beidseitig dicht geparkte Autos, Straßenbäume, gegenüber helle Altbauten mit Stuck.
- Brand: Wohnung 2. OG links (von der Straße gesehen). Fenster geborsten, innen schwarz mit schwachem Feuerschein, dunkler Rauch quillt heraus und zieht nach links oben ab, Ruß an der Fassade darüber. Rauch als echtes Volumen.

## Panoramen
1. vorne.jpg – Standort auf der Fahrbahn direkt am Bordstein, etwa 7 m vor der Fassade.
   0°/−5° Haustür; Fassade von −55° bis +53°, Dachkante in der Mitte etwa +58°; brennendes Fenster −46°/+36°; Frau um 40 (olivgrüne Jacke, Jeans) auf dem Gehweg bei +37°, etwa 2 m entfernt, zeigt aufgeregt zum Brand; Unterflurhydrant im Gehweg bei −42°/−43°; dunkler Kombi von hinten bei −88°, schwarzer Kleinwagen von vorn bei +88°; Straßenfluchten bei −92° und +90°; Bäume gegenüber bei −133° und +124°.
2. eingang.jpg – Standort unter dem Vordach, etwa 1 m vor der Haustür.
   0° offene Tür mit Blick auf Terrazzoboden, Fußmatte und Treppe nach oben; Türblatt nach innen rechts geöffnet; Klingeltableau aus Messing mit neun Namen (unlesbar) und Briefkästen im linken Seitenteil bei −48°/−7°; Hausnummer 12 bei +65°/+31°; Fahrradständer bei −119°; älterer Mann (dunkle Jacke, graue Haare) bei +126°, etwa 1,3 m entfernt, erklärt mit offener Hand; hinter der Kamera Vorgarten und Straße.
3. treppenraum.jpg – Standort im EG-Flur vor dem Treppenauge. Innenraum, Tageslicht durch Fenster und Türglas, noch rauchfrei.
   Treppe mit Terrazzostufen, grauem Stabgeländer und Holzhandlauf: Antritt bei +58°, läuft nach links oben; Kellertreppe unter der Kamera voraus nach unten; Blick durchs Treppenauge bis ins 3. OG; geschlossenes Podestfenster +42°/+22°; Haustür von innen +94°; Wohnungstüren bei −93° und ±175°; Gas- und Stromzähler −40°/−5°. Wände oben hell, unten beige Sockelfläche, schwarze Sockelleiste. Keine Person.
4. rueckseite.jpg – Standort auf dem Rasen hinter dem Haus, etwa 8 m vor der Fassade.
   Hintertür mit kleinem Vordach bei +3°; Klinkerfassade mit Balkonen links und rechts; älterer Mann am offenen Fenster im 2. OG bei −16°/+38°; Hortensie bei +24°; Wäschestangen; schmale asphaltierte Hofzufahrt bei +95° bis +125°; links Kiesweg, Holzzäune, Schuppen; ringsum helle Wohnblocks.

## Bewusst anders als die Vorlage
- Auf der Rückseite liegt die Brandwohnung RECHTS (spiegelbildlich zur Vorderseite), nicht links wie im Bild: Rauch und Ruß im 2. OG bei etwa +60°.
- Das Haus hat überall dieselbe Klinkerfassade und dieselbe Haustür, auch bei „eingang“ (dort in der Vorlage heller Putz und Natursteinrahmen).
- Jahreszeit überall Herbst, auch auf der Rückseite.
- Es brennt nur das 2. OG; das 1. OG bleibt unversehrt.

## Zusätzliche Standorte
Rendere aus derselben Szene auch diese neuen Panoramen; Bezeichnung für die App in Klammern. Es gibt keine Vorlage: Baue die dort sichtbaren Bereiche genauso detailliert aus wie den Rest. Gerendert wird nur, was oben für Feuer, Rauch und Personen erlaubt ist, soweit hier nichts anderes steht.
- uebersicht.jpg (Anfahrt Wohnstraße) – Fahrbahn, etwa 35 m vor dem Haus, Blick die Straße entlang: Rauch über den Dächern, enge Durchfahrt zwischen parkenden Autos, mögliche Aufstellfläche der Drehleiter. Keine Person.
- hofeinfahrt.jpg (Hofeinfahrt) – in der schmalen Zufahrt neben dem Haus: Engstelle, Seitenwand, Übergang von Straße zu Garten. Keine Person.
- treppenraum-2og.jpg (Treppenraum 2. OG) – Podest vor der Brandwohnung: geschlossene Wohnungstür links mit Rauchspuren am Türspalt, dünner Rauch unter der Decke, Blick nach unten und zum 3. OG. Keine Person.
- keller.jpg (Kellerflur) – Kellertreppe, Verschläge, Hausanschlüsse für Gas, Wasser und Strom. Rauchfrei, keine Person.

Zusätzlicher Zustand GELÖSCHT, gleiche Kamera, ohne Feuer und Rauch, Fenster verrußt, nasse Fassade: vorne-geloescht.jpg, rueckseite-geloescht.jpg, uebersicht-geloescht.jpg, treppenraum-2og-geloescht.jpg.

Findest du beim Bauen weitere Standorte, die für die Erkundung nützlich sind, schlage sie mir in Schritt 1 mit einer Vorschau vor.

## Fotorealismus
- 1 Blender-Einheit = 1 m, reale Maße. Keine perfekten Kanten: Bevels, leichte Unebenheiten, Schmutz, Moos, Risse, Laufspuren, Flicken.
- PBR-Material mit mindestens 2K-Texturen (Albedo, Roughness, Normal), nahe der Kamera 4K und echtes Displacement. Keine sichtbare Kachelung. Fenster als Glas mit Tiefe, Vorhängen und einfachem Innenraum.
- Vegetation, Laub und Gras als gestreute Geometrie mit durchscheinenden Blättern, keine flachen Bildtafeln im Nahbereich.
- Fahrzeuge und Menschen aus hochwertigen Modellen, nicht aus Grundkörpern. Fiktive, neutrale Fahrzeuge ohne Markenzeichen. Personen mit natürlicher Haltung, echter Kleidung und Hautshader; keine Ähnlichkeit mit realen Personen.
- Assets nur mit passender Lizenz (bevorzugt CC0, z. B. Poly Haven, ambientCG; Menschen z. B. über MPFB). Quelle und Lizenz jeder Datei in ASSETS.md festhalten. Fehlt ein Modell in brauchbarer Qualität, nenne mir genau, was ich besorgen soll, statt etwas Grobes einzubauen.
- Kein HDR-Look, keine Tiefenunschärfe, keine Bewegungsunschärfe, kein Bloom, keine Vignette. AgX, neutrale Farben, Belichtung an die Vorlagen angeglichen und für alle Bilder gleich, soweit unten nichts anderes steht.

## Kamera und Rendern
- Je Standort ein Empty `EP_<punkt>` 1,7 m über dem Boden, auf dem der Betrachter steht; seine lokale +Y-Achse zeigt auf die Bildmitte (0°). Kamera PANO / EQUIRECTANGULAR, volle 360° × 180°, Rotation (90°, 0, Z-Drehung des Empties), Horizont exakt auf halber Bildhöhe.
- Cycles auf der GPU, adaptives Sampling (Noise Threshold 0,01, bis 1024 Samples; mehr, wo es sichtbar rauscht), OpenImageDenoise mit Albedo und Normal, genug Light Bounces für Glas, Blätter und Volumen.
- Schreibe render.py nach dem Muster von render_panoramen.py mit Parametern für Auflösung, Samples und Standort. Endbilder als 16-Bit-PNG und als JPEG (sRGB, Qualität 90) in der Zielauflösung rendern, nicht hochskalieren.
- Alles außerhalb des Repos in ../blender-szenen/zimmerbrand-mfh/ ablegen (.blend, Texturen, Vorschauen, Endbilder).

## Ablauf
1. Grobmodell mit allen Standorten. Vorschau je Standort in 1024 × 512, daneben die Vorlage, falls vorhanden. Hauptobjekte dürfen höchstens etwa 5° von den genannten Winkeln abweichen, außer unter „Bewusst anders als die Vorlage“. Zeige mir die Vergleiche und warte auf meine Freigabe.
2. Assets, Material, Vegetation, Licht. Vorschau in 2048 × 1024 rendern, selbst ansehen, mit der Vorlage vergleichen und die auffälligsten künstlichen Stellen beheben. Mindestens drei solcher Runden, dann mir zeigen und auf Freigabe warten.
3. Endbilder in der Zielauflösung rendern.
4. Marker berechnen: Setze für jeden Eintrag in szenario.json mit `yaw`/`pitch` (verbindungen, hinweise, personen inkl. markerNachRettung, overlays, aktionen; auch `blick`) ein Empty an die passende Stelle der Szene. Mit v = Zielpunkt minus Kameraposition im lokalen Koordinatensystem des EP-Empties gilt yaw = atan2(v.x, v.y) und pitch = atan2(v.z, hypot(v.x, v.y)), beides in Radiant. Ergebnis als marker.json mit altem und neuem Wert.
5. Erst nach meiner Freigabe: JPEGs nach data/szenarien/zimmerbrand-mfh/bilder/ kopieren (gleiche Dateinamen), neue Werte in szenario.json eintragen, `npm run pruefen` ausführen.
6. Zusätzliche Standorte nur nach eigener Freigabe einbauen: je Standort ein Eintrag in `punkte` mit `"optional": true` (id, name, bild, beschreibung, blick, verbindungen mit yaw/pitch in beide Richtungen, passend zu den Laufwegen) und in `lageplan.punkte`; vorhandene Overlays (Feuer, Rauch) für die neuen Standorte ergänzen, wo sie sichtbar wären. Zusätzliche Zustände nach dem Löschen über `varianten` (Muster: pkw-brand), ausgewürfelte über `$je` (docs/design.md, Abschnitt 12). Danach `npm run pruefen` und `npm test`.

## Abnahme jedes Endbilds
- Größe exakt Zielauflösung; Bild um die halbe Breite verschoben zeigt keine Naht; Zenit und Boden ohne Fehler.
- Gebäude, Fahrzeuge und Personen sind in allen Ansichten dieselben und stehen am selben Ort.
- Nichts schwebt oder durchdringt sich, keine sichtbaren Kachelmuster, kein Rauschen, keine Denoiser-Schlieren.
- Nicht im Bild: Einsatzfahrzeuge, Feuerwehrleute, Blut, lesbare Kennzeichen, Markennamen, Wasserzeichen, Kamera oder Stativ und deren Schatten.
```

## Kellerbrand, Gewerbeeinheit (`kellerbrand-gewerbe`)

```text
ZIELAUFLÖSUNG: 4096 × 2048 Pixel (equirectangular, 2:1)
SZENARIO: kellerbrand-gewerbe

Baue die Szene dieses Feuerwehr-Übungseinsatzes in Blender als eine zusammenhängende, maßstäbliche 3D-Szene fotorealistisch nach und rendere daraus die unten genannten 360°-Panoramen mit Cycles. Arbeite über das Blender-MCP, falls verbunden, sonst über Python-Skripte mit `blender --background`.

## Vorlagen
- Sieh dir zuerst ALLE Bilder in data/szenarien/kellerbrand-gewerbe/bilder/ an. Sie geben Gebäude, Material, Licht, Stimmung und Blickrichtung vor.
- Lies data/szenarien/kellerbrand-gewerbe/szenario.json (punkte, hinweise, personen, overlays, lageplan). Der Lageplan zeigt nur die ungefähre Anordnung und ist nicht maßstäblich.
- Lies tools/blender/render_panoramen.py (Kamerakonvention).
- Vorrang bei Widersprüchen: dieser Prompt, dann die Bilder, dann der Lageplan. Die Bilder sind einzeln entstanden und passen räumlich nicht exakt zusammen; bei dir ist es EINE Szene, jedes Objekt steht in allen Ansichten am selben Ort.
- Winkel unten: horizontal 0° = Bildmitte, + rechts, − links, ±180° = Bildränder; vertikal + über, − unter dem Horizont.

## Szene
Deutsches Gewerbegebiet im Herbst, Nachmittag, geschlossene helle Wolkendecke, weiches Licht, trocken.
- Gebäude um 1965 in L-Form, EG und zwei Obergeschosse, Flachdach, etwa 11 m hoch. Rotbrauner Klinker, umlaufende Bänder aus beigem Trapezblech, lange weiße Fensterbänder, heller Putzsockel mit vergitterten Kellerfenstern und Lichtschächten unter Gitterrosten.
- Flügel A (lang, zum Hof): fünf weiße Rolltore unter einem durchgehenden Vordach, am fernen Ende ein Klinkerturm. Flügel B (kurz, vorspringend): fensterlose Klinker-Giebelwand. Im Winkel der verglaste Haupteingang mit Glasbausteinen darüber.
- Hof aus rissigem, geflicktem Asphalt und Betonflächen. Graues Schiebetor, Stabgitterzaun, roter Überflurhydrant neben der Zufahrt, gegenüber der Straße niedrige weiße Hallen.
- An der Rückwand von Flügel A zwei Kellerabgänge, etwa 20 m auseinander, dazwischen Lichtschächte.
- KEIN Rauch und KEIN Feuer rendern: Beides blendet die App als Overlay ein. An den Lichtschächten nur leichte Rußspuren.

## Panoramen
1. hof.jpg – Standort in der Hofmitte, Blick auf Flügel A.
   Rolltore von −52° bis +17°; zwei weiße Transporter bei −51° und −37°, geparkte Pkw bei −67°; Haupteingang +29°/−3°; Fensterfront von Flügel B von +35° bis +101°, davor Lichtschächte bei +45° und +78° (−14° bis −22°); Giebelwand von +101° bis +143°; Kanaldeckel −85°/−21°; Schiebetor von −160° bis −100°, Hydrant −163°/−14°; Straße und Hallen hinter der Kamera. Keine Person.
2. kellerabgang.jpg – Standort auf der obersten Stufe des östlichen Kellerabgangs.
   Betontreppe mit bemoosten Wangen führt geradeaus nach unten; graue Stahltür 0°/−34°, halb offen, dahinter dunkel; verzinkte Geländer links und rechts; Hausmeister um 60 (blaue Arbeitskleidung) am rechten Geländer bei +45°, zeigt zur Tür; Gitterroste bei ±160°/−53°; Paletten bei −74°; weißer Transporter bei −149°.
3. rueckseite.jpg – Standort auf dem Wirtschaftsweg vor dem zweiten (westlichen) Kellerabgang.
   Kurze Treppe mit Geländern, geschlossene verwitterte Stahltür 0°/−24°; Lichtschächte bei −56°, −35°, +35°, +54°; Klinkerturm mit Außentreppe bei +70°; Müllcontainer (grau, grün) bei +104° bis +124°, gestapelte Paletten bei +145°; Wirtschaftsweg nach links bei −93°; Zaun und Hallen hinter der Kamera. Pfützen und Schotterfläche rechts. Keine Person.
4. eingang.jpg – Standort im Treppenraum-Foyer hinter dem Haupteingang. Innenraum, Tageslicht, Leuchtstofflampen an der Decke.
   Graue Stahltür zum Keller 0°/−8°, geschlossen; roter Wandkasten −45°/−2°; Flur mit Fenster und Heizkörper bei −122°; grauer Schaltschrank mit Warnzeichen +37°/+1°; Terrazzotreppe mit Stahlgeländer nach oben bei +101°, Podestfenster +90°/+29°; Glastür zum Hof bei ±180°. Vergilbter Putz, Terrazzoboden, schwarze Sockelleiste, Klinkerpfeiler. Keine Person.
5. sammelplatz.jpg – Standort auf der Straße vor der Zufahrt, Blick in den Hof.
   Offenes Schiebetor von −106° bis −52°, Durchfahrt bis +23°; Mitarbeiterin um 40 (gelbe Warnweste, dunkle Arbeitskleidung) bei −30°, etwa 2,5 m entfernt, Arme verschränkt; grünes Sammelplatzschild nach ISO 7010 E007 an einem Pfosten bei +50°/+32°; Gebäude von −82° bis +89°; Straße nach links bei −125°; Hallen bei +155°.

## Bewusst anders als die Vorlage
- Der Kellerabgang gehört zum Klinkergebäude: gleiche Rückfassade wie bei „rueckseite“, nur EG und zwei Obergeschosse (in der Vorlage fünf Reihen Fenster und grauer Waschbeton), dazu der Asphalt- und Betonbelag der übrigen Bilder.
- Der Blick durch die Glastür bei „eingang“ zeigt den echten Hof der Szene.

## Zusätzliche Standorte
Rendere aus derselben Szene auch diese neuen Panoramen; Bezeichnung für die App in Klammern. Es gibt keine Vorlage: Baue die dort sichtbaren Bereiche genauso detailliert aus wie den Rest. Gerendert wird nur, was oben für Feuer, Rauch und Personen erlaubt ist, soweit hier nichts anderes steht.
- strasse.jpg (Industrieweg) – Straße etwa 40 m vor der Zufahrt: Gesamtansicht, Zufahrt, Hydrant, Aufstellflächen. Keine Person.
- giebel.jpg (Giebelseite Flügel B) – Umfahrung an der fensterlosen Giebelwand: Weg vom Hof zur Rückseite, Lichtschächte beider Fassaden an den Ecken. Keine Person.
- rolltore.jpg (Unter dem Vordach) – vor den Rolltoren, eins halb offen mit Blick in die Garage: Werkbank, Regale, Fahrzeug, Durchgang zum Treppenraum. Keine Person.
- treppenraum-1og.jpg (Treppenraum 1. OG) – Podest mit Bürotür und Glasbausteinfenster, Blick nach unten ins Foyer. Rauchfrei, keine Person.
- kellerflur.jpg (Kellergang) – Fuß der Kellertreppe hinter der Stahltür: niedriger Gang mit Rohrleitungen, Türen zu Lager, Werkstatt und Heizraum. Leichter Rußbelag, kein Rauch, keine Person, keine Gefahrstoffe.

Findest du beim Bauen weitere Standorte, die für die Erkundung nützlich sind, schlage sie mir in Schritt 1 mit einer Vorschau vor.

## Fotorealismus
- 1 Blender-Einheit = 1 m, reale Maße. Keine perfekten Kanten: Bevels, leichte Unebenheiten, Schmutz, Moos, Risse, Laufspuren, Flicken.
- PBR-Material mit mindestens 2K-Texturen (Albedo, Roughness, Normal), nahe der Kamera 4K und echtes Displacement. Keine sichtbare Kachelung. Fenster als Glas mit Tiefe, Vorhängen und einfachem Innenraum.
- Vegetation, Laub und Gras als gestreute Geometrie mit durchscheinenden Blättern, keine flachen Bildtafeln im Nahbereich.
- Fahrzeuge und Menschen aus hochwertigen Modellen, nicht aus Grundkörpern. Fiktive, neutrale Fahrzeuge ohne Markenzeichen. Personen mit natürlicher Haltung, echter Kleidung und Hautshader; keine Ähnlichkeit mit realen Personen.
- Assets nur mit passender Lizenz (bevorzugt CC0, z. B. Poly Haven, ambientCG; Menschen z. B. über MPFB). Quelle und Lizenz jeder Datei in ASSETS.md festhalten. Fehlt ein Modell in brauchbarer Qualität, nenne mir genau, was ich besorgen soll, statt etwas Grobes einzubauen.
- Kein HDR-Look, keine Tiefenunschärfe, keine Bewegungsunschärfe, kein Bloom, keine Vignette. AgX, neutrale Farben, Belichtung an die Vorlagen angeglichen und für alle Bilder gleich, soweit unten nichts anderes steht.

## Kamera und Rendern
- Je Standort ein Empty `EP_<punkt>` 1,7 m über dem Boden, auf dem der Betrachter steht; seine lokale +Y-Achse zeigt auf die Bildmitte (0°). Kamera PANO / EQUIRECTANGULAR, volle 360° × 180°, Rotation (90°, 0, Z-Drehung des Empties), Horizont exakt auf halber Bildhöhe.
- Cycles auf der GPU, adaptives Sampling (Noise Threshold 0,01, bis 1024 Samples; mehr, wo es sichtbar rauscht), OpenImageDenoise mit Albedo und Normal, genug Light Bounces für Glas, Blätter und Volumen.
- Schreibe render.py nach dem Muster von render_panoramen.py mit Parametern für Auflösung, Samples und Standort. Endbilder als 16-Bit-PNG und als JPEG (sRGB, Qualität 90) in der Zielauflösung rendern, nicht hochskalieren.
- Alles außerhalb des Repos in ../blender-szenen/kellerbrand-gewerbe/ ablegen (.blend, Texturen, Vorschauen, Endbilder).

## Ablauf
1. Grobmodell mit allen Standorten. Vorschau je Standort in 1024 × 512, daneben die Vorlage, falls vorhanden. Hauptobjekte dürfen höchstens etwa 5° von den genannten Winkeln abweichen, außer unter „Bewusst anders als die Vorlage“. Zeige mir die Vergleiche und warte auf meine Freigabe.
2. Assets, Material, Vegetation, Licht. Vorschau in 2048 × 1024 rendern, selbst ansehen, mit der Vorlage vergleichen und die auffälligsten künstlichen Stellen beheben. Mindestens drei solcher Runden, dann mir zeigen und auf Freigabe warten.
3. Endbilder in der Zielauflösung rendern.
4. Marker berechnen: Setze für jeden Eintrag in szenario.json mit `yaw`/`pitch` (verbindungen, hinweise, personen inkl. markerNachRettung, overlays, aktionen; auch `blick`) ein Empty an die passende Stelle der Szene. Mit v = Zielpunkt minus Kameraposition im lokalen Koordinatensystem des EP-Empties gilt yaw = atan2(v.x, v.y) und pitch = atan2(v.z, hypot(v.x, v.y)), beides in Radiant. Ergebnis als marker.json mit altem und neuem Wert.
5. Erst nach meiner Freigabe: JPEGs nach data/szenarien/kellerbrand-gewerbe/bilder/ kopieren (gleiche Dateinamen), neue Werte in szenario.json eintragen, `npm run pruefen` ausführen.
6. Zusätzliche Standorte nur nach eigener Freigabe einbauen: je Standort ein Eintrag in `punkte` mit `"optional": true` (id, name, bild, beschreibung, blick, verbindungen mit yaw/pitch in beide Richtungen, passend zu den Laufwegen) und in `lageplan.punkte`; vorhandene Overlays (Feuer, Rauch) für die neuen Standorte ergänzen, wo sie sichtbar wären. Zusätzliche Zustände nach dem Löschen über `varianten` (Muster: pkw-brand), ausgewürfelte über `$je` (docs/design.md, Abschnitt 12). Danach `npm run pruefen` und `npm test`.

## Abnahme jedes Endbilds
- Größe exakt Zielauflösung; Bild um die halbe Breite verschoben zeigt keine Naht; Zenit und Boden ohne Fehler.
- Gebäude, Fahrzeuge und Personen sind in allen Ansichten dieselben und stehen am selben Ort.
- Nichts schwebt oder durchdringt sich, keine sichtbaren Kachelmuster, kein Rauschen, keine Denoiser-Schlieren.
- Nicht im Bild: Einsatzfahrzeuge, Feuerwehrleute, Blut, lesbare Kennzeichen, Markennamen, Wasserzeichen, Kamera oder Stativ und deren Schatten.
```

## Verkehrsunfall, Person eingeklemmt (`vu-landstrasse`)

```text
ZIELAUFLÖSUNG: 4096 × 2048 Pixel (equirectangular, 2:1)
SZENARIO: vu-landstrasse

Baue die Szene dieses Feuerwehr-Übungseinsatzes in Blender als eine zusammenhängende, maßstäbliche 3D-Szene fotorealistisch nach und rendere daraus die unten genannten 360°-Panoramen mit Cycles. Arbeite über das Blender-MCP, falls verbunden, sonst über Python-Skripte mit `blender --background`.

## Vorlagen
- Sieh dir zuerst ALLE Bilder in data/szenarien/vu-landstrasse/bilder/ an. Sie geben Gebäude, Material, Licht, Stimmung und Blickrichtung vor.
- Lies data/szenarien/vu-landstrasse/szenario.json (punkte, hinweise, personen, overlays, lageplan). Der Lageplan zeigt nur die ungefähre Anordnung und ist nicht maßstäblich.
- Lies tools/blender/render_panoramen.py (Kamerakonvention).
- Vorrang bei Widersprüchen: dieser Prompt, dann die Bilder, dann der Lageplan. Die Bilder sind einzeln entstanden und passen räumlich nicht exakt zusammen; bei dir ist es EINE Szene, jedes Objekt steht in allen Ansichten am selben Ort.
- Winkel unten: horizontal 0° = Bildmitte, + rechts, − links, ±180° = Bildränder; vertikal + über, − unter dem Horizont.

## Szene
Norddeutsche Landstraße im Frühherbst, Dämmerung am Morgen: blaugraue aufgelockerte Wolken, schmaler blassrosa Streifen am Horizont, kühles schwaches Licht ohne harte Schatten, dünner Bodennebel über den fernen Feldern.
- Gerade zweispurige Straße, etwa 6,5 m breit, dunkler rissiger, leicht feuchter Asphalt, weiße Randlinien, unterbrochene Mittellinie, Leitpfosten. Beidseitig große alte Eichen im Abstand von etwa 15 m, Grasstreifen, Gräben (rechts tief, steile Grasböschung), abgeerntete und grüne Felder, Waldrand am Horizont.
- Unfallwagen: dunkelblauer fünftüriger Kleinwagen (um 2005), Linkslenker. Er fuhr von der Kamera weg auf der rechten Spur und ist schräg nach rechts frontal gegen eine dicke Eiche am rechten Fahrbahnrand geprallt. Front etwa 40 cm eingedrückt, Haube gestaucht und aufgefaltet, Frontscheibe gerissen, Frontairbags ausgelöst, Rinde am Stamm abgeplatzt.
- Die Fahrerseite (links) zeigt zur Straße, die Beifahrerseite (rechts) zum Graben. Kunststoffteile, Glassplitter und Rindenstücke um den Baum; dunkle Flüssigkeit läuft unter dem Motorraum auf den Asphalt. Leerer Kindersitz auf der Rückbank.
- Antriebsart nicht erkennbar machen: kein Auspuff, keine Tank- oder Ladeklappe hervorheben, keine orangen Leitungen.
- KEIN Rauch und KEIN Feuer rendern: Beides blendet die App als Overlay ein.

## Panoramen
1. anfahrt.jpg – Standort auf der Fahrbahn, etwa 8 m vor dem Wagen, Blick entlang der Straße.
   Straßenflucht −16° und ±178°; Wagen von schräg hinten links bei +10° bis +30°, Nase am Baum bei +35°; Krone reicht über die Kamera; Ersthelfer (dunkle Jacke, Jeans) am linken Fahrbahnrand bei −45°, etwa 5 m entfernt, winkt mit erhobenem Arm; Leitpfosten bei −129° und +139°; Gräben und Felder beidseitig.
2. fahrerseite.jpg – Standort auf dem Asphalt, etwa 2,5 m neben der Fahrertür, Blick quer auf den Wagen.
   Wagen groß von etwa −50° bis +35°, Front und Baum links; Fahrertür geschlossen und verbeult; Fahrer (Mann um 45) sitzt bei etwa −5° am Steuer, wach, schmerzverzerrt, durch das Seitenfenster klar sichtbar; Flüssigkeitslache vorn am Wagen bei etwa −45°/−50°; Straßenfluchten links und rechts; hinter der Kamera Gegenspur und Feld.
3. beifahrerseite.jpg – Standort auf dem Grasstreifen zum Graben, etwa 2,5 m neben dem Wagen, Blick zur Straße.
   Wagen von etwa −35° bis +55°, Front und Baum rechts; Beifahrertür weit offen bei etwa +15°, Sitz leer, schlaffer Airbag; Kindersitz durch das hintere Seitenfenster sichtbar bei etwa −14°; Straße hinter dem Wagen; plattgedrücktes Gras führt von der Tür zum Graben hinter der Kamera.
4. graben.jpg – Standort unten im rechten Graben, etwa 6 m vom Wagen, Blick entlang des Grabens. Kamera 1,7 m über der Grabensohle, der Wagen erscheint leicht von unten.
   Wagen mit offener Beifahrertür und Baum oben links zwischen −80° und −20°; Frau um 35 (dunkle Jacke, Jeans) liegt im hohen Gras bei +20° bis +40°, etwa 2 m entfernt, wach, hält sich den Arm; Graben geradeaus; Feld rechts; vorne hohe Halme und Brennnesseln.

Personen über je eine Collection pro Standort schalten: Ersthelfer nur in anfahrt, Frau nur in graben; der Fahrer sitzt in allen Bildern im Wagen, die Beifahrertür steht in allen offen.

## Bewusst anders als die Vorlage
- In den Vorlagen zeigt der Wagen mit der Front zur Kamera, dadurch ist die Seite zur Straße die Beifahrerseite. Hier ist er umgedreht wie oben beschrieben, damit der Fahrer tatsächlich zur Straße hin sitzt. In fahrerseite und beifahrerseite liegt der Baum deshalb seitenverkehrt zur Vorlage.

## Zusätzliche Standorte
Rendere aus derselben Szene auch diese neuen Panoramen; Bezeichnung für die App in Klammern. Es gibt keine Vorlage: Baue die dort sichtbaren Bereiche genauso detailliert aus wie den Rest. Gerendert wird nur, was oben für Feuer, Rauch und Personen erlaubt ist, soweit hier nichts anderes steht.
- weitblick.jpg (Straße, 60 m vor der Unfallstelle) – rechte Spur, Blick zur Unfallstelle: Platz für Absicherung und Fahrzeugaufstellung. Keine Person.
- gegenrichtung.jpg (Hinter der Unfallstelle) – Fahrbahn etwa 15 m hinter dem Baum, Blick zurück: eingedrückte Front von schräg vorn, Trümmerfeld. Keine Person.
- fahrzeugfront.jpg (Fahrzeugfront am Baum) – Grasstreifen etwa 1,5 m neben Baum und Motorraum: gestauchte Haube, Verformung bis zum Fußraum, auslaufende Flüssigkeit. Fahrer hinter der gerissenen Scheibe sichtbar.
- heck.jpg (Fahrzeugheck) – etwa 2 m hinter dem Wagen: geschlossene Heckklappe, Kindersitz durch die Heckscheibe, Blick auf beide Fahrzeugseiten. Außer dem Fahrer keine Person.
- feld.jpg (Feldrand) – jenseits des rechten Grabens, Blick zurück zur Unfallstelle: Überblick über Böschung und Zugangswege. Die Frau im Graben ist hier sichtbar.

Findest du beim Bauen weitere Standorte, die für die Erkundung nützlich sind, schlage sie mir in Schritt 1 mit einer Vorschau vor.

## Fotorealismus
- 1 Blender-Einheit = 1 m, reale Maße. Keine perfekten Kanten: Bevels, leichte Unebenheiten, Schmutz, Moos, Risse, Laufspuren, Flicken.
- PBR-Material mit mindestens 2K-Texturen (Albedo, Roughness, Normal), nahe der Kamera 4K und echtes Displacement. Keine sichtbare Kachelung. Fenster als Glas mit Tiefe, Vorhängen und einfachem Innenraum.
- Vegetation, Laub und Gras als gestreute Geometrie mit durchscheinenden Blättern, keine flachen Bildtafeln im Nahbereich.
- Fahrzeuge und Menschen aus hochwertigen Modellen, nicht aus Grundkörpern. Fiktive, neutrale Fahrzeuge ohne Markenzeichen. Personen mit natürlicher Haltung, echter Kleidung und Hautshader; keine Ähnlichkeit mit realen Personen.
- Assets nur mit passender Lizenz (bevorzugt CC0, z. B. Poly Haven, ambientCG; Menschen z. B. über MPFB). Quelle und Lizenz jeder Datei in ASSETS.md festhalten. Fehlt ein Modell in brauchbarer Qualität, nenne mir genau, was ich besorgen soll, statt etwas Grobes einzubauen.
- Kein HDR-Look, keine Tiefenunschärfe, keine Bewegungsunschärfe, kein Bloom, keine Vignette. AgX, neutrale Farben, Belichtung an die Vorlagen angeglichen und für alle Bilder gleich, soweit unten nichts anderes steht.

## Kamera und Rendern
- Je Standort ein Empty `EP_<punkt>` 1,7 m über dem Boden, auf dem der Betrachter steht; seine lokale +Y-Achse zeigt auf die Bildmitte (0°). Kamera PANO / EQUIRECTANGULAR, volle 360° × 180°, Rotation (90°, 0, Z-Drehung des Empties), Horizont exakt auf halber Bildhöhe.
- Cycles auf der GPU, adaptives Sampling (Noise Threshold 0,01, bis 1024 Samples; mehr, wo es sichtbar rauscht), OpenImageDenoise mit Albedo und Normal, genug Light Bounces für Glas, Blätter und Volumen.
- Schreibe render.py nach dem Muster von render_panoramen.py mit Parametern für Auflösung, Samples und Standort. Endbilder als 16-Bit-PNG und als JPEG (sRGB, Qualität 90) in der Zielauflösung rendern, nicht hochskalieren.
- Alles außerhalb des Repos in ../blender-szenen/vu-landstrasse/ ablegen (.blend, Texturen, Vorschauen, Endbilder).

## Ablauf
1. Grobmodell mit allen Standorten. Vorschau je Standort in 1024 × 512, daneben die Vorlage, falls vorhanden. Hauptobjekte dürfen höchstens etwa 5° von den genannten Winkeln abweichen, außer unter „Bewusst anders als die Vorlage“. Zeige mir die Vergleiche und warte auf meine Freigabe.
2. Assets, Material, Vegetation, Licht. Vorschau in 2048 × 1024 rendern, selbst ansehen, mit der Vorlage vergleichen und die auffälligsten künstlichen Stellen beheben. Mindestens drei solcher Runden, dann mir zeigen und auf Freigabe warten.
3. Endbilder in der Zielauflösung rendern.
4. Marker berechnen: Setze für jeden Eintrag in szenario.json mit `yaw`/`pitch` (verbindungen, hinweise, personen inkl. markerNachRettung, overlays, aktionen; auch `blick`) ein Empty an die passende Stelle der Szene. Mit v = Zielpunkt minus Kameraposition im lokalen Koordinatensystem des EP-Empties gilt yaw = atan2(v.x, v.y) und pitch = atan2(v.z, hypot(v.x, v.y)), beides in Radiant. Ergebnis als marker.json mit altem und neuem Wert.
5. Erst nach meiner Freigabe: JPEGs nach data/szenarien/vu-landstrasse/bilder/ kopieren (gleiche Dateinamen), neue Werte in szenario.json eintragen, `npm run pruefen` ausführen.
6. Zusätzliche Standorte nur nach eigener Freigabe einbauen: je Standort ein Eintrag in `punkte` mit `"optional": true` (id, name, bild, beschreibung, blick, verbindungen mit yaw/pitch in beide Richtungen, passend zu den Laufwegen) und in `lageplan.punkte`; vorhandene Overlays (Feuer, Rauch) für die neuen Standorte ergänzen, wo sie sichtbar wären. Zusätzliche Zustände nach dem Löschen über `varianten` (Muster: pkw-brand), ausgewürfelte über `$je` (docs/design.md, Abschnitt 12). Danach `npm run pruefen` und `npm test`.

## Abnahme jedes Endbilds
- Größe exakt Zielauflösung; Bild um die halbe Breite verschoben zeigt keine Naht; Zenit und Boden ohne Fehler.
- Gebäude, Fahrzeuge und Personen sind in allen Ansichten dieselben und stehen am selben Ort.
- Nichts schwebt oder durchdringt sich, keine sichtbaren Kachelmuster, kein Rauschen, keine Denoiser-Schlieren.
- Nicht im Bild: Einsatzfahrzeuge, Feuerwehrleute, Blut, lesbare Kennzeichen, Markennamen, Wasserzeichen, Kamera oder Stativ und deren Schatten.
```

## PKW-Brand am Carport (`pkw-brand`)

```text
ZIELAUFLÖSUNG: 4096 × 2048 Pixel (equirectangular, 2:1)
SZENARIO: pkw-brand

Baue die Szene dieses Feuerwehr-Übungseinsatzes in Blender als eine zusammenhängende, maßstäbliche 3D-Szene fotorealistisch nach und rendere daraus die unten genannten 360°-Panoramen mit Cycles. Arbeite über das Blender-MCP, falls verbunden, sonst über Python-Skripte mit `blender --background`.

## Vorlagen
- Sieh dir zuerst ALLE Bilder in data/szenarien/pkw-brand/bilder/ an. Sie geben Gebäude, Material, Licht, Stimmung und Blickrichtung vor.
- Lies data/szenarien/pkw-brand/szenario.json (punkte, hinweise, personen, overlays, lageplan). Der Lageplan zeigt nur die ungefähre Anordnung und ist nicht maßstäblich.
- Lies tools/blender/render_panoramen.py (Kamerakonvention).
- Vorrang bei Widersprüchen: dieser Prompt, dann die Bilder, dann der Lageplan. Die Bilder sind einzeln entstanden und passen räumlich nicht exakt zusammen; bei dir ist es EINE Szene, jedes Objekt steht in allen Ansichten am selben Ort.
- Winkel unten: horizontal 0° = Bildmitte, + rechts, − links, ±180° = Bildränder; vertikal + über, − unter dem Horizont.

## Szene
Ruhige deutsche Einfamilienhaus-Straße im Frühling, mittags, 16 °C, heller Himmel mit dünner Bewölkung, weiche Schatten, trocken, frisches Laub.
- Wohnhaus der 1960er: cremefarbener Rauputz, beiger Sockel, rotes Ziegeldach mit Zwerchgiebel links, gemauerter Schornstein, weiße Fenster, Haustür aus Holz mit drei Granitstufen und schmalem Handlauf, weißer Briefkasten, Wandlampe. Zwei Fenster im Giebel des Obergeschosses, das linke gekippt.
- Vorgarten mit Frühlingsblumen, niedrige Buchsbaumhecke, gepflasterter Weg zur Tür. Rechts vom Haus die Einfahrt aus grauem Doppel-T-Verbundpflaster, daneben, etwa 2 m vom Pkw, ein Carport aus braunem Holz mit Flachdach und Bretter-Rückwand (leer, unbeschädigt). Hecke hinter der Einfahrt.
- Asphaltgehweg, Granitbordstein, Asphaltstraße, Straßenlaternen, geparkte Autos in der Ferne, ähnliche Häuser. An der Laterne rechts ein Hydrantenschild (weiß, roter Rand, Zahlen unlesbar).
- Brandfahrzeug: dunkelroter dreitüriger Kleinwagen der 1990er in der Einfahrt, Front zur Straße. Kein Tankdeckel und keine Ladeklappe erkennbar (Antrieb ist in der App ausgewürfelt).

Zwei Zustände über Collections, sonst ist alles identisch (Kamera, Licht, Personen, Pflanzen, Seeds):
- BRAND: Vollbrand. Flammen aus Innenraum, Fenstern und an den Vorderrädern, Lack an Dach, Türen und Haube grau-weiß-braun verbrannt, unten rote Reste, Scheiben geborsten, Trümmer am Boden. Dichter schwarzer Rauch steigt auf und neigt sich leicht zum Wohnhaus. Feuer und Rauch als Mantaflow-Simulation oder hochwertige VDBs mit Blackbody-Shader; das Feuer beleuchtet Pflaster, Carport und Lack. Flammen nicht überstrahlt, mit erkennbarer Struktur.
- GELÖSCHT: Dasselbe Wrack an derselben Stelle, ausgebrannt, ohne Flammen, Glut, Rauch oder Dampf. Rostbraunes und graues Blech, verkohlter Innenraum, geschmolzene Reifen. Pflaster nass mit Pfützen, Ruß, Asche, Schaumresten; Wasser läuft über den Gehweg zum Rinnstein.

## Panoramen (3 Standorte × 2 Zustände = 6 Bilder)
1. strasse.jpg / strasse-geloescht.jpg – Standort auf der Fahrbahn direkt am Bordstein, Blick zwischen Haus und Einfahrt.
   Haus von −80° bis −4°, Haustür −35°; Pkw schräg von vorn bei +42°/−15°; Carport von +44° bis +100°; Hydrantenschild bei +115°/+6°; Nachbarin um 60 (braune Jacke) auf dem Gehweg bei −106°, etwa 6 m entfernt, blickt zum Feuer; Straßenfluchten bei −118° und +125°.
2. einfahrt.jpg / einfahrt-geloescht.jpg – Standort auf dem Gehweg vor der Einfahrt, etwa 4 m vor dem Pkw.
   Pkw von vorn bei +18°/−23°; Haus von −92° bis −19°; Carport von +25° bis +99°. Keine Person.
3. haus.jpg / haus-geloescht.jpg – Standort auf dem Gartenweg, etwa 5 m vor der Haustür.
   Offene Haustür 0° mit Blick in den Flur; Mann um 55 (graubraune Jacke) sitzt auf den Stufen bei −10°/−14° und hält sich die Hand; gekipptes Giebelfenster −43°/+36°; Pkw von der Seite bei +90°/−12°, dahinter Carport; Hecken links und rechts des Wegs.

Personen über je eine Collection pro Standort schalten: Nachbarin nur in strasse, Mann nur in haus. Bei allen anderen Bildern ausgeblendet.

## Bewusst anders als die Vorlage
- Die Haustür steht in allen Bildern offen.
- Jedes Bildpaar hat exakt dieselbe Kamera (in der Vorlage ist einfahrt-geloescht versetzt, in haus-geloescht fehlt die rechte Hecke). Prüfe das, indem du die Bildpaare überlagerst: Außerhalb von Fahrzeug, Rauch, Feuerschein und nassem Boden darf es keinen Unterschied geben.

## Zusätzliche Standorte
Rendere aus derselben Szene auch diese neuen Panoramen; Bezeichnung für die App in Klammern. Es gibt keine Vorlage: Baue die dort sichtbaren Bereiche genauso detailliert aus wie den Rest. Gerendert wird nur, was oben für Feuer, Rauch und Personen erlaubt ist, soweit hier nichts anderes steht.
Jeweils in beiden Zuständen (BRAND und GELÖSCHT, Dateiname mit -geloescht):
- anfahrt.jpg (Anfahrt Gartenweg) – Fahrbahn etwa 40 m vor dem Grundstück: Rauchsäule über den Häusern, Straßenbreite, Unterflurhydrant im Vordergrund. Keine Person.
- carport.jpg (Unter dem Carport) – unter der Dachkante an der vom Feuer abgewandten Seite: Holzbalken, Abstand zum Pkw, Blick zum Wohnhaus. Holz nur leicht angerußt. Keine Person.
- fahrzeugheck.jpg (Hinter dem PKW) – hinteres Ende der Einfahrt, etwa 4 m hinter dem Pkw: Heck, Hauswand mit Seitenfenstern, Straße im Hintergrund. Keine Person.
- garten.jpg (Garten hinter dem Haus) – Terrassentür, Obergeschossfenster, Gartenweg zur Einfahrt; bei BRAND zieht Rauch über das Dach. Keine Person.
- flur.jpg (Hausflur) – direkt hinter der Haustür: Garderobe, Treppe ins Obergeschoss, Blick durch die offene Tür nach draußen. Rauchfrei, keine Person.

Findest du beim Bauen weitere Standorte, die für die Erkundung nützlich sind, schlage sie mir in Schritt 1 mit einer Vorschau vor.

## Fotorealismus
- 1 Blender-Einheit = 1 m, reale Maße. Keine perfekten Kanten: Bevels, leichte Unebenheiten, Schmutz, Moos, Risse, Laufspuren, Flicken.
- PBR-Material mit mindestens 2K-Texturen (Albedo, Roughness, Normal), nahe der Kamera 4K und echtes Displacement. Keine sichtbare Kachelung. Fenster als Glas mit Tiefe, Vorhängen und einfachem Innenraum.
- Vegetation, Laub und Gras als gestreute Geometrie mit durchscheinenden Blättern, keine flachen Bildtafeln im Nahbereich.
- Fahrzeuge und Menschen aus hochwertigen Modellen, nicht aus Grundkörpern. Fiktive, neutrale Fahrzeuge ohne Markenzeichen. Personen mit natürlicher Haltung, echter Kleidung und Hautshader; keine Ähnlichkeit mit realen Personen.
- Assets nur mit passender Lizenz (bevorzugt CC0, z. B. Poly Haven, ambientCG; Menschen z. B. über MPFB). Quelle und Lizenz jeder Datei in ASSETS.md festhalten. Fehlt ein Modell in brauchbarer Qualität, nenne mir genau, was ich besorgen soll, statt etwas Grobes einzubauen.
- Kein HDR-Look, keine Tiefenunschärfe, keine Bewegungsunschärfe, kein Bloom, keine Vignette. AgX, neutrale Farben, Belichtung an die Vorlagen angeglichen und für alle Bilder gleich, soweit unten nichts anderes steht.

## Kamera und Rendern
- Je Standort ein Empty `EP_<punkt>` 1,7 m über dem Boden, auf dem der Betrachter steht; seine lokale +Y-Achse zeigt auf die Bildmitte (0°). Kamera PANO / EQUIRECTANGULAR, volle 360° × 180°, Rotation (90°, 0, Z-Drehung des Empties), Horizont exakt auf halber Bildhöhe.
- Cycles auf der GPU, adaptives Sampling (Noise Threshold 0,01, bis 1024 Samples; mehr, wo es sichtbar rauscht), OpenImageDenoise mit Albedo und Normal, genug Light Bounces für Glas, Blätter und Volumen.
- Schreibe render.py nach dem Muster von render_panoramen.py mit Parametern für Auflösung, Samples und Standort. Endbilder als 16-Bit-PNG und als JPEG (sRGB, Qualität 90) in der Zielauflösung rendern, nicht hochskalieren.
- Alles außerhalb des Repos in ../blender-szenen/pkw-brand/ ablegen (.blend, Texturen, Vorschauen, Endbilder).

## Ablauf
1. Grobmodell mit allen Standorten. Vorschau je Standort in 1024 × 512, daneben die Vorlage, falls vorhanden. Hauptobjekte dürfen höchstens etwa 5° von den genannten Winkeln abweichen, außer unter „Bewusst anders als die Vorlage“. Zeige mir die Vergleiche und warte auf meine Freigabe.
2. Assets, Material, Vegetation, Licht. Vorschau in 2048 × 1024 rendern, selbst ansehen, mit der Vorlage vergleichen und die auffälligsten künstlichen Stellen beheben. Mindestens drei solcher Runden, dann mir zeigen und auf Freigabe warten.
3. Endbilder in der Zielauflösung rendern.
4. Marker berechnen: Setze für jeden Eintrag in szenario.json mit `yaw`/`pitch` (verbindungen, hinweise, personen inkl. markerNachRettung, overlays, aktionen; auch `blick`) ein Empty an die passende Stelle der Szene. Mit v = Zielpunkt minus Kameraposition im lokalen Koordinatensystem des EP-Empties gilt yaw = atan2(v.x, v.y) und pitch = atan2(v.z, hypot(v.x, v.y)), beides in Radiant. Ergebnis als marker.json mit altem und neuem Wert.
5. Erst nach meiner Freigabe: JPEGs nach data/szenarien/pkw-brand/bilder/ kopieren (gleiche Dateinamen), neue Werte in szenario.json eintragen, `npm run pruefen` ausführen.
6. Zusätzliche Standorte nur nach eigener Freigabe einbauen: je Standort ein Eintrag in `punkte` mit `"optional": true` (id, name, bild, beschreibung, blick, verbindungen mit yaw/pitch in beide Richtungen, passend zu den Laufwegen) und in `lageplan.punkte`; vorhandene Overlays (Feuer, Rauch) für die neuen Standorte ergänzen, wo sie sichtbar wären. Zusätzliche Zustände nach dem Löschen über `varianten` (Muster: pkw-brand), ausgewürfelte über `$je` (docs/design.md, Abschnitt 12). Danach `npm run pruefen` und `npm test`.

## Abnahme jedes Endbilds
- Größe exakt Zielauflösung; Bild um die halbe Breite verschoben zeigt keine Naht; Zenit und Boden ohne Fehler.
- Gebäude, Fahrzeuge und Personen sind in allen Ansichten dieselben und stehen am selben Ort.
- Nichts schwebt oder durchdringt sich, keine sichtbaren Kachelmuster, kein Rauschen, keine Denoiser-Schlieren.
- Nicht im Bild: Einsatzfahrzeuge, Feuerwehrleute, Blut, lesbare Kennzeichen, Markennamen, Wasserzeichen, Kamera oder Stativ und deren Schatten.
```

## Sturm: Baum auf PKW (`unwetter-baum`)

```text
ZIELAUFLÖSUNG: 4096 × 2048 Pixel (equirectangular, 2:1)
SZENARIO: unwetter-baum

Baue die Szene dieses Feuerwehr-Übungseinsatzes in Blender als eine zusammenhängende, maßstäbliche 3D-Szene fotorealistisch nach und rendere daraus die unten genannten 360°-Panoramen mit Cycles. Arbeite über das Blender-MCP, falls verbunden, sonst über Python-Skripte mit `blender --background`.

## Vorlagen
- Sieh dir zuerst ALLE Bilder in data/szenarien/unwetter-baum/bilder/ an. Sie geben Gebäude, Material, Licht, Stimmung und Blickrichtung vor.
- Lies data/szenarien/unwetter-baum/szenario.json (punkte, hinweise, personen, overlays, lageplan). Der Lageplan zeigt nur die ungefähre Anordnung und ist nicht maßstäblich.
- Lies tools/blender/render_panoramen.py (Kamerakonvention).
- Vorrang bei Widersprüchen: dieser Prompt, dann die Bilder, dann der Lageplan. Die Bilder sind einzeln entstanden und passen räumlich nicht exakt zusammen; bei dir ist es EINE Szene, jedes Objekt steht in allen Ansichten am selben Ort.
- Winkel unten: horizontal 0° = Bildmitte, + rechts, − links, ±180° = Bildränder; vertikal + über, − unter dem Horizont.

## Szene
Alte Ortsstraße an einem Sturmabend im Herbst, blaue Stunde kurz nach Sonnenuntergang: dramatische dunkle blaugraue Wolken, kühles Restlicht, dazu warmes Licht aus einzelnen Fenstern und einer Straßenlaterne. Alles regennass, Asphalt spiegelt Himmel und Laterne, Pfützen, verstreute Blätter und Zweige. Kein sichtbarer Regen vor der Linse; Baumkronen einseitig vom Wind gebogen, aber scharf.
- Bruchsteinhäuser und verputzte Häuser mit Schieferdächern und Gauben, dunkler Asphalt, Gehweg mit Granitbordstein, linke Straßenseite mit dichtem Gebüsch.
- Umgestürzte Buche: Wurzelteller mit Erde am linken Straßenrand, Stamm etwa 70 cm dick, glatt und grünlich, liegt quer über der Straße; die große belaubte Krone füllt die rechte Fahrbahnseite.
- Pkw: dunkelgrüner fünftüriger Kleinwagen (1990er), Linkslenker, quer zur Kamera, Front nach links. Der Stamm liegt AUF dem Dach und hat es über den Vordersitzen tief eingedrückt; Dachsäulen geknickt, Frontscheibe zerborsten, Seitenscheiben gesprungen, Karosserie eingefedert.
- Freileitung an einem Holzmast mit Laterne rechts, die Leitung hängt unbeschädigt über der Krone und berührt weder Äste noch Pkw.
- Angeschlagene Linde links am Gehweg: dicker stehender Stamm mit langem, frisch aufgerissenem hellem Holzspalt, Krone noch belaubt.

## Panoramen
1. strasse.jpg – Standort auf der Fahrbahn, etwa 7 m vor dem Pkw, Blick die Straße entlang über das Hindernis.
   Pkw von −18° bis +31° (Mitte +7°/−14°); Wurzelteller bei −34°; Krone von +32° bis +155°; Mast mit leuchtender Laterne bei +117°, Spiegelung darunter; Linde bei −133° mit Spalt; Anwohner um 65 (dunkle Jacke) auf dem Gehweg bei −94°, etwa 4 m entfernt, blickt zum Pkw; Häuser mit beleuchteten Fenstern in der Ferne bei −25° bis +45°.
2. pkw.jpg – Standort auf der Fahrbahn, etwa 3 m neben der Fahrerseite.
   Pkw von −46° bis +36°; Fahrerin um 35 auf dem Fahrersitz, durch das vordere Seitenfenster bei etwa −15°/−13° klar sichtbar, wach, vom Dach zur Seite gedrückt; Wurzelteller bei −60°; Stamm auf dem Dach; Krone rechts bis +150°; Mast bei +119°; Linde bei −163°. Keine Person außerhalb des Wagens.
3. gehweg.jpg – Standort auf dem Gehweg vor dem Gebüsch, unter der Linde.
   Lindenstamm groß bei −73° mit Spalt bis in die Krone, Äste über der Kamera; dichtes Gebüsch von −60° bis +10°; Wurzelteller bei +25°; Pkw unter dem Stamm bei +62°/−15°; Krone von +75° bis +165°; Mast bei +140°; Steingiebel bei −122°; nasses Laub am Boden. Keine Person und kein Fahrrad.

Der Anwohner erscheint nur in strasse (eigene Collection), die Fahrerin sitzt in allen Bildern im Wagen.

## Bewusst anders als die Vorlage
- Die Fahrerin sitzt vorne links am Steuer (in der Vorlage auf der Rückbank).
- Der Stamm liegt sichtbar auf dem Dach (in der Vorlage teils dahinter).

## Zusätzliche Standorte
Rendere aus derselben Szene auch diese neuen Panoramen; Bezeichnung für die App in Klammern. Es gibt keine Vorlage: Baue die dort sichtbaren Bereiche genauso detailliert aus wie den Rest. Gerendert wird nur, was oben für Feuer, Rauch und Personen erlaubt ist, soweit hier nichts anderes steht.
- anfahrt.jpg (Anfahrt Waldstraße) – Fahrbahn etwa 40 m vor dem Baum: Hindernis, Freileitung und Linde im Überblick, Platz für Absicherung. Keine Person.
- gegenseite.jpg (Hinter dem Baum) – Fahrbahn jenseits des Stamms, Blick zurück: Beifahrerseite des Pkw, Unterseite der Krone, Zugang von dort. Außer der Fahrerin keine Person.
- fahrzeugfront.jpg (Fahrzeugfront) – etwa 2 m vor der Front beim Wurzelteller: Stamm auf dem Dach, zerborstene Frontscheibe, Fahrerin dahinter sichtbar.
- krone.jpg (Baumkrone und Mast) – am Rand der Krone unter dem Holzmast: Verlauf der Leitung, gespannte Äste. Keine Person.
- boeschung.jpg (Hinter dem Gebüsch) – Trampelpfad hinter dem Gebüsch, Blick zum Gehweg: dunkle, dichte Vegetation, Linde von hinten. Keine Person, kein Fahrrad.

Zusätzlicher Zustand STROM, gleiche Kamera: Ein Leitungsseil ist abgerissen und hängt über die Äste bis auf die Motorhaube, kein Lichtbogen, Laterne aus. Als <punkt>-strom.jpg für strasse, pkw, gehweg, anfahrt, gegenseite, fahrzeugfront und krone.

Findest du beim Bauen weitere Standorte, die für die Erkundung nützlich sind, schlage sie mir in Schritt 1 mit einer Vorschau vor.

## Fotorealismus
- 1 Blender-Einheit = 1 m, reale Maße. Keine perfekten Kanten: Bevels, leichte Unebenheiten, Schmutz, Moos, Risse, Laufspuren, Flicken.
- PBR-Material mit mindestens 2K-Texturen (Albedo, Roughness, Normal), nahe der Kamera 4K und echtes Displacement. Keine sichtbare Kachelung. Fenster als Glas mit Tiefe, Vorhängen und einfachem Innenraum.
- Vegetation, Laub und Gras als gestreute Geometrie mit durchscheinenden Blättern, keine flachen Bildtafeln im Nahbereich.
- Fahrzeuge und Menschen aus hochwertigen Modellen, nicht aus Grundkörpern. Fiktive, neutrale Fahrzeuge ohne Markenzeichen. Personen mit natürlicher Haltung, echter Kleidung und Hautshader; keine Ähnlichkeit mit realen Personen.
- Assets nur mit passender Lizenz (bevorzugt CC0, z. B. Poly Haven, ambientCG; Menschen z. B. über MPFB). Quelle und Lizenz jeder Datei in ASSETS.md festhalten. Fehlt ein Modell in brauchbarer Qualität, nenne mir genau, was ich besorgen soll, statt etwas Grobes einzubauen.
- Kein HDR-Look, keine Tiefenunschärfe, keine Bewegungsunschärfe, kein Bloom, keine Vignette. AgX, neutrale Farben, Belichtung an die Vorlagen angeglichen und für alle Bilder gleich, soweit unten nichts anderes steht.

## Kamera und Rendern
- Je Standort ein Empty `EP_<punkt>` 1,7 m über dem Boden, auf dem der Betrachter steht; seine lokale +Y-Achse zeigt auf die Bildmitte (0°). Kamera PANO / EQUIRECTANGULAR, volle 360° × 180°, Rotation (90°, 0, Z-Drehung des Empties), Horizont exakt auf halber Bildhöhe.
- Cycles auf der GPU, adaptives Sampling (Noise Threshold 0,01, bis 1024 Samples; mehr, wo es sichtbar rauscht), OpenImageDenoise mit Albedo und Normal, genug Light Bounces für Glas, Blätter und Volumen.
- Schreibe render.py nach dem Muster von render_panoramen.py mit Parametern für Auflösung, Samples und Standort. Endbilder als 16-Bit-PNG und als JPEG (sRGB, Qualität 90) in der Zielauflösung rendern, nicht hochskalieren.
- Alles außerhalb des Repos in ../blender-szenen/unwetter-baum/ ablegen (.blend, Texturen, Vorschauen, Endbilder).

## Ablauf
1. Grobmodell mit allen Standorten. Vorschau je Standort in 1024 × 512, daneben die Vorlage, falls vorhanden. Hauptobjekte dürfen höchstens etwa 5° von den genannten Winkeln abweichen, außer unter „Bewusst anders als die Vorlage“. Zeige mir die Vergleiche und warte auf meine Freigabe.
2. Assets, Material, Vegetation, Licht. Vorschau in 2048 × 1024 rendern, selbst ansehen, mit der Vorlage vergleichen und die auffälligsten künstlichen Stellen beheben. Mindestens drei solcher Runden, dann mir zeigen und auf Freigabe warten.
3. Endbilder in der Zielauflösung rendern.
4. Marker berechnen: Setze für jeden Eintrag in szenario.json mit `yaw`/`pitch` (verbindungen, hinweise, personen inkl. markerNachRettung, overlays, aktionen; auch `blick`) ein Empty an die passende Stelle der Szene. Mit v = Zielpunkt minus Kameraposition im lokalen Koordinatensystem des EP-Empties gilt yaw = atan2(v.x, v.y) und pitch = atan2(v.z, hypot(v.x, v.y)), beides in Radiant. Ergebnis als marker.json mit altem und neuem Wert.
5. Erst nach meiner Freigabe: JPEGs nach data/szenarien/unwetter-baum/bilder/ kopieren (gleiche Dateinamen), neue Werte in szenario.json eintragen, `npm run pruefen` ausführen.
6. Zusätzliche Standorte nur nach eigener Freigabe einbauen: je Standort ein Eintrag in `punkte` mit `"optional": true` (id, name, bild, beschreibung, blick, verbindungen mit yaw/pitch in beide Richtungen, passend zu den Laufwegen) und in `lageplan.punkte`; vorhandene Overlays (Feuer, Rauch) für die neuen Standorte ergänzen, wo sie sichtbar wären. Zusätzliche Zustände nach dem Löschen über `varianten` (Muster: pkw-brand), ausgewürfelte über `$je` (docs/design.md, Abschnitt 12). Danach `npm run pruefen` und `npm test`.

## Abnahme jedes Endbilds
- Größe exakt Zielauflösung; Bild um die halbe Breite verschoben zeigt keine Naht; Zenit und Boden ohne Fehler.
- Gebäude, Fahrzeuge und Personen sind in allen Ansichten dieselben und stehen am selben Ort.
- Nichts schwebt oder durchdringt sich, keine sichtbaren Kachelmuster, kein Rauschen, keine Denoiser-Schlieren.
- Nicht im Bild: Einsatzfahrzeuge, Feuerwehrleute, Blut, lesbare Kennzeichen, Markennamen, Wasserzeichen, Kamera oder Stativ und deren Schatten.
```
