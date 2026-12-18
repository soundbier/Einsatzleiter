"""Rendert für jedes Empty mit Namenspräfix ``EP_`` ein equirectangulares Panorama.

Aufruf (Blender >= 4.0):
    blender szene.blend --background --python tools/blender/render_panoramen.py

Ergebnis: ``//panoramen/<id>.jpg`` (neben der .blend-Datei), 4096 x 2048, wobei ``<id>``
der Empty-Name ohne ``EP_`` ist (``EP_vorne`` -> ``panoramen/vorne.jpg``). Die Bilder
anschließend nach ``data/szenarien/<szenario>/bilder/`` kopieren und in szenario.json als
``"bild": "bilder/<id>.jpg"`` eintragen.

Blickrichtung: Bildmitte (yaw 0) zeigt entlang der lokalen +Y-Achse des Empties; die
Z-Drehung des Empties dreht damit die Blickrichtung. Die Kamerahöhe ist die Höhe des
Empties (Augenhöhe etwa 1,7 m).
"""
import math
import os

import bpy

BREITE, HOEHE = 4096, 2048
PRAEFIX = 'EP_'


def panorama_kamera(szene):
    daten = bpy.data.cameras.new('EP_Kamera')
    daten.type = 'PANO'
    if hasattr(daten, 'panorama_type'):  # Blender >= 4.0
        daten.panorama_type = 'EQUIRECTANGULAR'
    else:  # ältere Versionen: Einstellung liegt bei Cycles
        daten.cycles.panorama_type = 'EQUIRECTANGULAR'
    kamera = bpy.data.objects.new('EP_Kamera', daten)
    szene.collection.objects.link(kamera)
    return kamera


def main():
    szene = bpy.context.scene
    punkte = sorted((o for o in szene.objects if o.type == 'EMPTY' and o.name.startswith(PRAEFIX)), key=lambda o: o.name)
    if not punkte:
        raise SystemExit(f'Keine Empties mit Präfix {PRAEFIX} gefunden.')

    szene.render.engine = 'CYCLES'
    szene.render.resolution_x = BREITE
    szene.render.resolution_y = HOEHE
    szene.render.resolution_percentage = 100
    szene.render.image_settings.file_format = 'JPEG'
    szene.render.image_settings.quality = 85

    kamera = panorama_kamera(szene)
    alte_kamera = szene.camera
    szene.camera = kamera
    ziel = bpy.path.abspath('//panoramen')
    os.makedirs(ziel, exist_ok=True)
    try:
        for empty in punkte:
            pid = empty.name[len(PRAEFIX):]
            kamera.location = empty.matrix_world.translation
            # Kamera blickt standardmäßig entlang -Z; um 90° kippen = horizontal entlang +Y,
            # dann um die Z-Drehung des Empties drehen.
            kamera.rotation_euler = (math.pi / 2, 0.0, empty.matrix_world.to_euler('XYZ').z)
            szene.render.filepath = os.path.join(ziel, f'{pid}.jpg')
            print(f'Rendere {pid} …')
            bpy.ops.render.render(write_still=True)
    finally:
        szene.camera = alte_kamera
        bpy.data.objects.remove(kamera, do_unlink=True)
    print(f'{len(punkte)} Panorama(s) nach {ziel} geschrieben.')


if __name__ == '__main__':
    main()
