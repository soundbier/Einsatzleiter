# Panoramen Verkehrsunfall

Ergebnis als `<name>.jpg` nach `data/szenarien/vu-landstrasse/bilder/`. Danach Marker-Positionen in `szenario.json` anpassen.

Ablauf:

1. `anfahrt` ohne Anhang erzeugen oder das vorhandene `data/szenarien/vu-landstrasse/bilder/anfahrt.jpg` verwenden.
2. Je Folgebild einen neuen Chat öffnen, **immer dieses erste Bild** in voller Auflösung anhängen (nie ein anderes Folgebild, sonst summieren sich Abweichungen) und den Prompt vollständig einfügen.
3. Ergebnis neben das erste Bild legen. Weichen die unter „Keep identical“ genannten Merkmale ab, im selben Chat nachfordern: `Compare your result with the attached first image. Correct every difference in the elements listed under "Keep identical". Keep the new camera position.`

## anfahrt (erstes Bild)

```text
Technical: one photorealistic 360° equirectangular panorama, aspect ratio exactly 2:1, highest resolution available (4K). Camera on a tripod, 1.7 m eye height, horizon exactly horizontal in the vertical middle. Full 360° × 180°; left and right edges join seamlessly; natural equirectangular distortion. Real documentary photograph, neutral colours, sharp from front to back; not a rendering, no HDR glow, no depth-of-field blur.

Location: German two-lane country road with fields, roadside trees and a deep grassy ditch, dusk.

Scene: view along the road, about 15 m before the crash site. Slightly right of centre a dark blue left-hand-drive compact car has crashed head-on into a large tree on the right verge. The car points away from the camera, its rear towards the camera, its driver's side towards the road and its passenger side towards the ditch. Debris lies around the tree. The ditch runs along the right side behind the tree. One man stands at the left roadside, waving.

Forbidden: smoke, fire, emergency vehicles, firefighters, blood, readable licence plates or brand names, watermarks, captions, borders, visible camera or tripod.
```

## fahrerseite

```text
The attached image is a 360° equirectangular panorama of a real place. Its horizontal centre is "straight ahead", its left and right edges are "behind the camera". Create a second panorama of the SAME place, taken a few minutes later with the same camera from a different position. Do not design a new location, and do not return the attached image unchanged or merely cropped or rotated.

Keep identical to the attached image: the two-lane country road with its markings and reflector posts, the row of roadside trees, the large tree that was hit (same trunk shape), the dark blue compact car (same model, colour, position, orientation to the tree and front damage), the debris, the grassy ditch, the fields and the forest edge on the horizon. Also keep weather, time of day, light direction, colour grading and image character. Everything visible in both views must be recognisably the same object at the matching position. Only areas hidden in the attached image may be invented, in the same style.

New camera position: walk along the road to the car. Stand on the asphalt 2 m from the side of the car that faces the road and look straight at that side.

Visible from there (directions relative to the new viewing direction; image centre = straight ahead): the road-facing side of the car, now large, with its front crushed against the same tree. The field and ditch behind the car. The road runs past on both sides and behind the camera.

Differences from the attached image: the waving man is gone. The front door on this side is closed and heavily dented. One man sits trapped behind the steering wheel on this side, conscious. Fluid drips under the engine. Add no other people, vehicles or buildings.

Technical: one photorealistic 360° equirectangular panorama, aspect ratio exactly 2:1, highest resolution available (4K). Camera on a tripod, 1.7 m eye height, horizon exactly horizontal in the vertical middle. Full 360° × 180°; left and right edges join seamlessly; natural equirectangular distortion. Real documentary photograph, neutral colours, sharp from front to back; not a rendering, no HDR glow, no depth-of-field blur.

Forbidden: smoke, fire, emergency vehicles, firefighters, blood, readable licence plates or brand names, watermarks, captions, borders, visible camera or tripod.
```

## beifahrerseite

```text
The attached image is a 360° equirectangular panorama of a real place. Its horizontal centre is "straight ahead", its left and right edges are "behind the camera". Create a second panorama of the SAME place, taken a few minutes later with the same camera from a different position. Do not design a new location, and do not return the attached image unchanged or merely cropped or rotated.

Keep identical to the attached image: the two-lane country road with its markings and reflector posts, the row of roadside trees, the large tree that was hit (same trunk shape), the dark blue compact car (same model, colour, position, orientation to the tree and front damage), the debris, the grassy ditch, the fields and the forest edge on the horizon. Also keep weather, time of day, light direction, colour grading and image character. Everything visible in both views must be recognisably the same object at the matching position. Only areas hidden in the attached image may be invented, in the same style.

New camera position: walk around the car onto the grass verge. Stand 2 m from the side of the car that faces the ditch and look straight at that side, towards the road.

Visible from there (directions relative to the new viewing direction; image centre = straight ahead): the ditch-facing side of the car, now large, with its front crushed against the same tree. The road and the opposite field behind the car. The ditch beside and behind the camera; flattened grass leads from the car to the ditch on the right.

Differences from the attached image: the waving man is gone. The front door on this side is open, the seat behind it is empty, airbags are deployed, and an empty child seat is on the rear bench; nobody stands outside the car. Add no other people, vehicles or buildings.

Technical: one photorealistic 360° equirectangular panorama, aspect ratio exactly 2:1, highest resolution available (4K). Camera on a tripod, 1.7 m eye height, horizon exactly horizontal in the vertical middle. Full 360° × 180°; left and right edges join seamlessly; natural equirectangular distortion. Real documentary photograph, neutral colours, sharp from front to back; not a rendering, no HDR glow, no depth-of-field blur.

Forbidden: smoke, fire, emergency vehicles, firefighters, blood, readable licence plates or brand names, watermarks, captions, borders, visible camera or tripod.
```

## graben

```text
The attached image is a 360° equirectangular panorama of a real place. Its horizontal centre is "straight ahead", its left and right edges are "behind the camera". Create a second panorama of the SAME place, taken a few minutes later with the same camera from a different position. Do not design a new location, and do not return the attached image unchanged or merely cropped or rotated.

Keep identical to the attached image: the two-lane country road with its markings and reflector posts, the row of roadside trees, the large tree that was hit (same trunk shape), the dark blue compact car (same model, colour, position, orientation to the tree and front damage), the debris, the grassy ditch, the fields and the forest edge on the horizon. Also keep weather, time of day, light direction, colour grading and image character. Everything visible in both views must be recognisably the same object at the matching position. Only areas hidden in the attached image may be invented, in the same style.

New camera position: climb down into the grassy ditch, about 6 m from the car. Look along the ditch with the car up on the verge ahead to the left.

Visible from there (directions relative to the new viewing direction; image centre = straight ahead): the car with its ditch-facing side above the embankment ahead to the left, at the same tree, seen from slightly below. The road behind the car. The ditch continues straight ahead, the field to the right.

Differences from the attached image: the waving man is gone. The front door on the ditch-facing side is open. One woman around 35 lies in the tall grass straight ahead, 3 m from the camera, awake, holding her arm. Add no other people, vehicles or buildings.

Technical: one photorealistic 360° equirectangular panorama, aspect ratio exactly 2:1, highest resolution available (4K). Camera on a tripod, 1.7 m eye height, horizon exactly horizontal in the vertical middle. Full 360° × 180°; left and right edges join seamlessly; natural equirectangular distortion. Real documentary photograph, neutral colours, sharp from front to back; not a rendering, no HDR glow, no depth-of-field blur.

Forbidden: smoke, fire, emergency vehicles, firefighters, blood, readable licence plates or brand names, watermarks, captions, borders, visible camera or tripod.
```
