# Panoramen Kellerbrand (Google Gemini)

Ergebnis als `<name>.jpg` nach `data/szenarien/kellerbrand-gewerbe/bilder/`. Danach Marker-Positionen in `szenario.json` anpassen.

Ablauf:

1. Das erste Bild ist vorhanden: `data/szenarien/kellerbrand-gewerbe/bilder/hof.jpg`.
2. Je Folgebild einen neuen Chat öffnen, **immer dieses erste Bild** in voller Auflösung anhängen (nie ein anderes Folgebild, sonst summieren sich Abweichungen) und den Prompt vollständig einfügen.
3. Ergebnis neben das erste Bild legen. Weichen die unter „Keep identical“ genannten Merkmale ab, im selben Chat nachfordern: `Compare your result with the attached first image. Correct every difference in the elements listed under "Keep identical". Keep the new camera position.`

## kellerabgang

```text
The attached image is a 360° equirectangular panorama of a real place. Its horizontal centre is "straight ahead", its left and right edges are "behind the camera". Create a second panorama of the SAME place, taken a few minutes later with the same camera from a different position. Do not design a new location, and do not return the attached image unchanged or merely cropped or rotated.

Keep identical to the attached image: the L-shaped 1960s German commercial building (ground floor plus two upper floors) with red-brown clinker brick, beige ribbed metal bands and long white window strips; its left wing with loading canopy and white roller doors; its right block with the windowless brick end wall and the barred basement windows in the pale plinth; the cracked asphalt and concrete yard, the grey sliding gate, the wire mesh fence, the red hydrant and the low white industrial halls across the street. Also keep weather, time of day, light direction, colour grading and image character. Everything visible in both views must be recognisably the same object at the matching position. Only areas hidden in the attached image may be invented, in the same style.

New camera position: walk to the right block and around its right corner. Stand 3 m in front of the windowless brick end wall and look straight at it.

Visible from there (directions relative to the new viewing direction; image centre = straight ahead): an outside basement staircase with concrete side walls and grey metal railings leads down, straight ahead, to a grey steel door standing slightly ajar. The same red-brown clinker wall rises above it, with the same pale plinth. Galvanised light-well grates lie in the ground beside the stairs. The yard of the attached image and the sliding gate are behind the camera.

Differences from the attached image: the staircase was hidden around the corner. One caretaker, a man around 60 in dark blue work clothes, stands at the right railing and faces the camera. Add no other people, vehicles or buildings.

Technical: one photorealistic 360° equirectangular panorama, aspect ratio exactly 2:1, highest resolution available (4K). Camera on a tripod, 1.7 m eye height, horizon exactly horizontal in the vertical middle. Full 360° × 180°; left and right edges join seamlessly; natural equirectangular distortion. Real documentary photograph, neutral colours, sharp from front to back; not a rendering, no HDR glow, no depth-of-field blur.

Forbidden: smoke, fire, emergency vehicles, firefighters, blood, readable licence plates or brand names, watermarks, captions, borders, visible camera or tripod.
```

## rueckseite

```text
The attached image is a 360° equirectangular panorama of a real place. Its horizontal centre is "straight ahead", its left and right edges are "behind the camera". Create a second panorama of the SAME place, taken a few minutes later with the same camera from a different position. Do not design a new location, and do not return the attached image unchanged or merely cropped or rotated.

Keep identical to the attached image: the L-shaped 1960s German commercial building (ground floor plus two upper floors) with red-brown clinker brick, beige ribbed metal bands and long white window strips; its left wing with loading canopy and white roller doors; its right block with the windowless brick end wall and the barred basement windows in the pale plinth; the cracked asphalt and concrete yard, the grey sliding gate, the wire mesh fence, the red hydrant and the low white industrial halls across the street. Also keep weather, time of day, light direction, colour grading and image character. Everything visible in both views must be recognisably the same object at the matching position. Only areas hidden in the attached image may be invented, in the same style.

New camera position: walk past the far left end of the building and around it to the narrow service yard at the rear. Stand 8 m from the rear wall and look straight at it.

Visible from there (directions relative to the new viewing direction; image centre = straight ahead): the rear facade of the same building with the same brick, metal bands, window strips and number of floors. Straight ahead a second outside basement staircase with grey railings leads down to a closed steel door. Barred basement windows and light wells run along the plinth on both sides. Waste containers and stacked pallets stand to the right, the same type of wire mesh fence is behind the camera.

Differences from the attached image: the rear was hidden. The vans and the front yard are not visible; nobody is in the picture. Add no other people, vehicles or buildings.

Technical: one photorealistic 360° equirectangular panorama, aspect ratio exactly 2:1, highest resolution available (4K). Camera on a tripod, 1.7 m eye height, horizon exactly horizontal in the vertical middle. Full 360° × 180°; left and right edges join seamlessly; natural equirectangular distortion. Real documentary photograph, neutral colours, sharp from front to back; not a rendering, no HDR glow, no depth-of-field blur.

Forbidden: smoke, fire, emergency vehicles, firefighters, blood, readable licence plates or brand names, watermarks, captions, borders, visible camera or tripod.
```

## eingang

```text
The attached image is a 360° equirectangular panorama of a real place. Its horizontal centre is "straight ahead", its left and right edges are "behind the camera". Create a second panorama of the SAME place, taken a few minutes later with the same camera from a different position. Do not design a new location, and do not return the attached image unchanged or merely cropped or rotated.

Keep identical to the attached image: the L-shaped 1960s German commercial building (ground floor plus two upper floors) with red-brown clinker brick, beige ribbed metal bands and long white window strips; its left wing with loading canopy and white roller doors; its right block with the windowless brick end wall and the barred basement windows in the pale plinth; the cracked asphalt and concrete yard, the grey sliding gate, the wire mesh fence, the red hydrant and the low white industrial halls across the street. Also keep weather, time of day, light direction, colour grading and image character. The interior is not visible in the attached image: derive materials, window type, building age and the view through the glass from it.

New camera position: enter through the glass entrance door at the inner corner where the two wings meet. Stand indoors in the ground-floor stairwell, 3 m inside, with the entrance door behind the camera.

Visible from there (directions relative to the new viewing direction; image centre = straight ahead): terrazzo floor, painted walls and some of the same red-brown clinker brick. Straight ahead a closed grey steel door to the basement, to its left a red wall-mounted cabinet, to its right a grey electrical switch cabinet. Further right, stairs with a metal handrail go up. Behind the camera the glass entrance door, and through it the same yard with cracked asphalt under the same overcast sky.

Differences from the attached image: this is the interior of the same building; nobody is in the picture. Add no other people, vehicles or buildings.

Technical: one photorealistic 360° equirectangular panorama, aspect ratio exactly 2:1, highest resolution available (4K). Camera on a tripod, 1.7 m eye height, horizon exactly horizontal in the vertical middle. Full 360° × 180°; left and right edges join seamlessly; natural equirectangular distortion. Real documentary photograph, neutral colours, sharp from front to back; not a rendering, no HDR glow, no depth-of-field blur.

Forbidden: smoke, fire, emergency vehicles, firefighters, blood, readable licence plates or brand names, watermarks, captions, borders, visible camera or tripod.
```

## sammelplatz

```text
The attached image is a 360° equirectangular panorama of a real place. Its horizontal centre is "straight ahead", its left and right edges are "behind the camera". Create a second panorama of the SAME place, taken a few minutes later with the same camera from a different position. Do not design a new location, and do not return the attached image unchanged or merely cropped or rotated.

Keep identical to the attached image: the L-shaped 1960s German commercial building (ground floor plus two upper floors) with red-brown clinker brick, beige ribbed metal bands and long white window strips; its left wing with loading canopy and white roller doors; its right block with the windowless brick end wall and the barred basement windows in the pale plinth; the cracked asphalt and concrete yard, the grey sliding gate, the wire mesh fence, the red hydrant and the low white industrial halls across the street. Also keep weather, time of day, light direction, colour grading and image character. Everything visible in both views must be recognisably the same object at the matching position. Only areas hidden in the attached image may be invented, in the same style.

New camera position: walk to the yard entrance at the left and out through the sliding gate. Stand on the pavement just outside the open gate and look back into the yard at the building.

Visible from there (directions relative to the new viewing direction; image centre = straight ahead): the open sliding gate in the foreground, and behind it the same yard with the same parked vans and the whole building: left wing with canopy and roller doors, right block with the brick end wall. The street with the low white industrial halls is behind the camera.

Differences from the attached image: a green assembly point sign (four white arrows pointing to a group of people) on a post stands right of the gate. About 3 m from the camera, slightly left, one woman around 45 in dark work trousers, work shoes and a yellow high-visibility vest waits facing the camera, worried expression, correct anatomy. Add no other people, vehicles or buildings.

Technical: one photorealistic 360° equirectangular panorama, aspect ratio exactly 2:1, highest resolution available (4K). Camera on a tripod, 1.7 m eye height, horizon exactly horizontal in the vertical middle. Full 360° × 180°; left and right edges join seamlessly; natural equirectangular distortion. Real documentary photograph, neutral colours, sharp from front to back; not a rendering, no HDR glow, no depth-of-field blur.

Forbidden: smoke, fire, emergency vehicles, firefighters, blood, readable licence plates or brand names, watermarks, captions, borders, visible camera or tripod.
```
