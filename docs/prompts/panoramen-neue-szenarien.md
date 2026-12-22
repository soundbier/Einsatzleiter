# Panoramen der neuen Szenarien

Ergebnis als `<name>.jpg` nach `data/szenarien/<szenario>/bilder/`. Danach Marker-Positionen in `szenario.json` anpassen. Rauch und Feuer kommen als Overlay, außer bei `pkw-brand`.

Ablauf:

1. Je Szenario zuerst `strasse` ohne Anhang erzeugen, bis das Bild passt. Die vorhandenen Bilder sind Platzhalter und taugen nicht als Referenz.
2. Je Folgebild einen neuen Chat öffnen, **immer dieses erste Bild** in voller Auflösung anhängen (nie ein anderes Folgebild, sonst summieren sich Abweichungen) und den Prompt vollständig einfügen.
3. Ergebnis neben das erste Bild legen. Weichen die unter „Keep identical“ genannten Merkmale ab, im selben Chat nachfordern: `Compare your result with the attached first image. Correct every difference in the elements listed under "Keep identical". Keep the new camera position.`

## pkw-brand

Flammen und Rauch des PKW sind hier im Bild. Zu jedem Bild gehört `<name>-geloescht.jpg` (Prompt unten), auf das die App nach dem Löschen wechselt.

### strasse (erstes Bild)

```text
Technical: one photorealistic 360° equirectangular panorama, aspect ratio exactly 2:1, highest resolution available (4K). Camera on a tripod, 1.7 m eye height, horizon exactly horizontal in the vertical middle. Full 360° × 180°; left and right edges join seamlessly; natural equirectangular distortion. Real documentary photograph, neutral colours, sharp from front to back; not a rendering, no HDR glow, no depth-of-field blur.

Location: German residential street, dry spring midday.

Scene: view from the street towards one property. Left of centre a two-storey single-family house with cream facade, red tiled roof and a brown front door with three steps, clearly visible. Slightly right of centre a paved driveway with a dark red compact car, front towards the house side of the property. Directly right of the car a wooden carport, not burning. A front garden with a low hedge lies between house and driveway. One woman stands on the pavement left of centre. Neighbouring houses and trees along the street behind the camera.

Fire: the car is fully involved in fire. Bright orange-yellow flames fill the passenger compartment, burst out of all window openings and the engine bay and rise about 2 m above the roof. All windows are gone, the paint is burnt to grey and blistered black with small remnants of dark red, the tyres are burning. Dense, turbulent black smoke rises and drifts left towards the house, without hiding the front door. Soot and small debris on the paving. Flames realistically exposed for daylight.

Forbidden: fire on the carport, house or hedge, explosion, fireball, people in or near the car, emergency vehicles, firefighters, blood, readable licence plates or brand names, watermarks, captions, borders, visible camera or tripod.
```

### einfahrt

```text
The attached image is a 360° equirectangular panorama of a real place. Its horizontal centre is "straight ahead", its left and right edges are "behind the camera". Create a second panorama of the SAME place, taken a few minutes later with the same camera from a different position. Do not design a new location, and do not return the attached image unchanged or merely cropped or rotated.

Keep identical to the attached image: the two-storey single-family house (same facade colour, roof, windows, front door and steps), the paved driveway, the burning compact car (same model, parked position, orientation, burnt bodywork, flames and black smoke drifting towards the house), the wooden carport, the front garden with its hedge and trees, the street and the neighbouring houses. Also keep weather, time of day, light direction, colour grading and image character. Everything visible in both views must be recognisably the same object at the matching position. Only areas hidden in the attached image may be invented, in the same style.

New camera position: walk forward from the street into the driveway. Stand 5 m from the car and look straight at it.

Visible from there (directions relative to the new viewing direction; image centre = straight ahead): the car straight ahead, now large. The carport to the right, directly beside it. The house to the left with its front door far left. The street behind the camera.

Differences from the attached image: the woman is no longer there; nobody is in the picture. Add no other people, vehicles or buildings.

Technical: one photorealistic 360° equirectangular panorama, aspect ratio exactly 2:1, highest resolution available (4K). Camera on a tripod, 1.7 m eye height, horizon exactly horizontal in the vertical middle. Full 360° × 180°; left and right edges join seamlessly; natural equirectangular distortion. Real documentary photograph, neutral colours, sharp from front to back; not a rendering, no HDR glow, no depth-of-field blur.

Forbidden: fire on the carport, house or hedge, explosion, fireball, people in or near the car, emergency vehicles, firefighters, blood, readable licence plates or brand names, watermarks, captions, borders, visible camera or tripod.
```

### haus

```text
The attached image is a 360° equirectangular panorama of a real place. Its horizontal centre is "straight ahead", its left and right edges are "behind the camera". Create a second panorama of the SAME place, taken a few minutes later with the same camera from a different position. Do not design a new location, and do not return the attached image unchanged or merely cropped or rotated.

Keep identical to the attached image: the two-storey single-family house (same facade colour, roof, windows, front door and steps), the paved driveway, the burning compact car (same model, parked position, orientation, burnt bodywork, flames and black smoke drifting towards the house), the wooden carport, the front garden with its hedge and trees, the street and the neighbouring houses. Also keep weather, time of day, light direction, colour grading and image character. Everything visible in both views must be recognisably the same object at the matching position. Only areas hidden in the attached image may be invented, in the same style.

New camera position: walk from the street through the front garden. Stand 4 m in front of the front door and look straight at it.

Visible from there (directions relative to the new viewing direction; image centre = straight ahead): the front door with its steps straight ahead and the facade filling the view on both sides. The driveway with the car and the carport to the right, about 70° from the centre. The street behind the camera, to the right.

Differences from the attached image: the front door stands open. The woman is gone. One man sits on the steps slightly left of the door, holding his hand. Add no other people, vehicles or buildings.

Technical: one photorealistic 360° equirectangular panorama, aspect ratio exactly 2:1, highest resolution available (4K). Camera on a tripod, 1.7 m eye height, horizon exactly horizontal in the vertical middle. Full 360° × 180°; left and right edges join seamlessly; natural equirectangular distortion. Real documentary photograph, neutral colours, sharp from front to back; not a rendering, no HDR glow, no depth-of-field blur.

Forbidden: fire on the carport, house or hedge, explosion, fireball, people in or near the car, emergency vehicles, firefighters, blood, readable licence plates or brand names, watermarks, captions, borders, visible camera or tripod.
```

### `<name>-geloescht`

Neuer Chat je Bild. Anhang 1: das brennende Bild desselben Punkts. Anhang 2 (nur `einfahrt`, `haus`): `strasse-geloescht.jpg`. Das Ergebnis muss denselben Standpunkt und das Format 2:1 haben.

```text
Image 1 is a 360° equirectangular panorama showing a burning car: edit this image. Image 2, if attached, is only a reference for the appearance of the burnt-out car and the wet paving; it was taken from a different position.

Show the exact same view as image 1 a few minutes later, after the fire has been completely extinguished. This is a local edit, not a new scene. Do not use the camera position, framing or people of image 2.

Keep identical to image 1: camera position, viewing direction, horizon, perspective and framing; house, front door, windows, roof, driveway, carport, hedge, garden, trees, street and neighbouring houses; all people; weather, light, colour grading and image character. Every object, including the car, stays at exactly the same pixel position and size.

Change only: remove all flames, glow and smoke and restore what they covered. The car is a burnt-out wreck with grey, black and rust-brown bare metal, small remnants of dark red paint, no windows, burnt interior and burnt tyres. The paving around it is wet, with puddles, soot, ash and charred debris.

Forbidden: flames, embers, smoke, steam, new damage to carport, house or hedge, additional people, emergency vehicles, firefighters, equipment, readable licence plates or brand names, watermarks, captions, borders, visible camera or tripod.

Technical: photorealistic 360° equirectangular panorama, aspect ratio exactly 2:1, same resolution as image 1, full 360° × 180° including the ground directly below the camera. Left and right edges join seamlessly.
```

## unwetter-baum

### strasse (erstes Bild)

```text
Technical: one photorealistic 360° equirectangular panorama, aspect ratio exactly 2:1, highest resolution available (4K). Camera on a tripod, 1.7 m eye height, horizon exactly horizontal in the vertical middle. Full 360° × 180°; left and right edges join seamlessly; natural equirectangular distortion. Real documentary photograph, neutral colours, sharp from front to back; not a rendering, no HDR glow, no depth-of-field blur.

Location: German village street with old houses, old trees and an overhead power line, stormy rainy dusk, wet asphalt.

Scene: view along the street. Straight ahead, about 12 m away, a large uprooted beech lies across the whole road, its trunk on the dented roof of a green compact car; the driver's side of the car faces left. The crown with dense branches lies on the right side of the road. On the left a pavement with dense bushes and a standing lime tree with a deep vertical crack in its trunk. One man stands on the left at the roadside.

Forbidden: smoke, fire, emergency vehicles, firefighters, blood, readable licence plates or brand names, watermarks, captions, borders, visible camera or tripod.
```

### pkw

```text
The attached image is a 360° equirectangular panorama of a real place. Its horizontal centre is "straight ahead", its left and right edges are "behind the camera". Create a second panorama of the SAME place, taken a few minutes later with the same camera from a different position. Do not design a new location, and do not return the attached image unchanged or merely cropped or rotated.

Keep identical to the attached image: the village street with its old houses, the fallen beech (same trunk, position and direction of fall), the green compact car (same model, position, orientation and dented roof), the pavement with the cracked lime tree and dense bushes, the overhead power line and the wet road surface. Also keep weather, time of day, light direction, colour grading and image character. Everything visible in both views must be recognisably the same object at the matching position. Only areas hidden in the attached image may be invented, in the same style.

New camera position: walk forward along the street. Stand 2 m from the green car and look straight at it.

Visible from there (directions relative to the new viewing direction; image centre = straight ahead): the car straight ahead, now large, with the same trunk on its dented roof. The beech's branches to the right. The pavement with the bushes and the cracked lime tree to the left. The open street behind the camera.

Differences from the attached image: the man at the roadside is gone. One woman is visible behind the wheel, trapped, awake. Add no other people, vehicles or buildings.

Technical: one photorealistic 360° equirectangular panorama, aspect ratio exactly 2:1, highest resolution available (4K). Camera on a tripod, 1.7 m eye height, horizon exactly horizontal in the vertical middle. Full 360° × 180°; left and right edges join seamlessly; natural equirectangular distortion. Real documentary photograph, neutral colours, sharp from front to back; not a rendering, no HDR glow, no depth-of-field blur.

Forbidden: smoke, fire, emergency vehicles, firefighters, blood, readable licence plates or brand names, watermarks, captions, borders, visible camera or tripod.
```

### gehweg

```text
The attached image is a 360° equirectangular panorama of a real place. Its horizontal centre is "straight ahead", its left and right edges are "behind the camera". Create a second panorama of the SAME place, taken a few minutes later with the same camera from a different position. Do not design a new location, and do not return the attached image unchanged or merely cropped or rotated.

Keep identical to the attached image: the village street with its old houses, the fallen beech (same trunk, position and direction of fall), the green compact car (same model, position, orientation and dented roof), the pavement with the cracked lime tree and dense bushes, the overhead power line and the wet road surface. Also keep weather, time of day, light direction, colour grading and image character. Everything visible in both views must be recognisably the same object at the matching position. Only areas hidden in the attached image may be invented, in the same style.

New camera position: step onto the pavement on the left, a few metres before the fallen tree. Look along the pavement in the same direction as in the attached image.

Visible from there (directions relative to the new viewing direction; image centre = straight ahead): the cracked lime tree slightly left of centre, close, the crack clearly visible. Dense bushes beside the pavement right of the lime tree, low enough to see over. The fallen beech and the green car on the road to the right, about 60° from the centre. The open street behind the camera, to the right.

Differences from the attached image: the man at the roadside is gone; nobody is in the picture. Add no other people, vehicles or buildings.

Technical: one photorealistic 360° equirectangular panorama, aspect ratio exactly 2:1, highest resolution available (4K). Camera on a tripod, 1.7 m eye height, horizon exactly horizontal in the vertical middle. Full 360° × 180°; left and right edges join seamlessly; natural equirectangular distortion. Real documentary photograph, neutral colours, sharp from front to back; not a rendering, no HDR glow, no depth-of-field blur.

Forbidden: smoke, fire, emergency vehicles, firefighters, blood, readable licence plates or brand names, watermarks, captions, borders, visible camera or tripod.
```
