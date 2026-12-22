# Panoramen Verkehrsunfall

Je Bild neuer Chat, zuerst `anfahrt` erzeugen und bei den anderen anhängen. Ergebnis als `<name>.jpg` nach `data/szenarien/vu-landstrasse/bilder/`. Danach Marker-Positionen in `szenario.json` anpassen.

Jedem Prompt voranstellen:

```text
Create one photorealistic 360° equirectangular panorama in the highest resolution available (4K), aspect ratio exactly 2:1. Full-frame 360° camera on a tripod, 1.7 m eye height, horizon exactly horizontal in the middle; left and right edges join seamlessly. Real documentary photograph, dusk, neutral colours. Location: German two-lane country road with fields, roadside trees and a deep grassy ditch. A dark blue compact car has crashed head-on into a large tree. Forbidden: smoke, fire, emergency vehicles, firefighters, blood, readable licence plates or brands, watermarks, captions, visible camera.
```

## anfahrt

```text
View from the road about 15 m before the crash. The car is straight ahead. Slightly to the left a man stands at the roadside waving.
```

## fahrerseite

```text
View 2 m beside the driver's side. The driver door is heavily dented, a man sits trapped behind the wheel, conscious. Fluid drips under the engine.
```

## beifahrerseite

```text
View 2 m beside the passenger side. The passenger door is open, the seat is empty, airbags deployed, an empty child seat in the back. Flattened grass leads to the ditch on the right.
```

## graben

```text
View from inside the ditch. A woman about 35 lies in the tall grass straight ahead, awake, holding her arm. The crashed car is visible above the embankment behind the camera.
```
