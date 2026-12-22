# Panoramen der neuen Szenarien

Je Bild neuer Chat, je Szenario das erste Bild zuerst erzeugen und bei den anderen anhängen. Ergebnis als `<name>.jpg` nach `data/szenarien/<szenario>/bilder/`. Danach Marker-Positionen in `szenario.json` anpassen. Rauch und Feuer kommen als Overlay.

## pkw-brand

Jedem Prompt voranstellen:

```text
Create one photorealistic 360° equirectangular panorama in the highest resolution available (4K), aspect ratio exactly 2:1. Full-frame 360° camera on a tripod, 1.7 m eye height, horizon exactly horizontal in the middle; left and right edges join seamlessly. Real documentary photograph, neutral colours. Location: German residential street, dry spring midday. A two-storey single-family house, a driveway with a dark red compact car, a wooden carport to the right of the car. Forbidden: smoke, fire, emergency vehicles, firefighters, blood, readable licence plates or brands, watermarks, captions, visible camera.
```

### strasse

```text
View from the street. The driveway and car are slightly right of centre, the carport further right, the house to the left. A woman stands at the left.
```

### einfahrt

```text
View from the driveway 5 m from the car, straight ahead. Carport to the right, house entrance far left.
```

### haus

```text
View towards the open front door. A man sits on the steps slightly left, holding his hand. The car is visible to the right.
```

## unwetter-baum

Jedem Prompt voranstellen:

```text
Create one photorealistic 360° equirectangular panorama in the highest resolution available (4K), aspect ratio exactly 2:1. Full-frame 360° camera on a tripod, 1.7 m eye height, horizon exactly horizontal in the middle; left and right edges join seamlessly. Real documentary photograph, neutral colours. Location: German village street with old trees and an overhead power line, stormy rainy dusk. Forbidden: smoke, fire, emergency vehicles, firefighters, blood, readable licence plates or brands, watermarks, captions, visible camera.
```

### strasse

```text
A large beech has fallen across the road onto a green compact car straight ahead. A man stands on the left.
```

### pkw

```text
Close view of the car, the trunk lies on the dented roof, a woman is trapped behind the wheel, branches to the right.
```

### gehweg

```text
View from the pavement. A damaged lime tree with a deep crack slightly left, dense bushes to the right, the car far right.
```
