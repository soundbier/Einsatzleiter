"""Platzhalter-Panoramen für das Szenario kellerbrand-gewerbe.

Aufruf (Pillow nötig):  python3 tools/platzhalter/erzeuge_kellerbrand.py
Koordinaten wie in szenario.json (siehe erzeuge_platzhalter.py).
"""
import math
from pathlib import Path

from erzeuge_platzhalter import beschriftung, fassade, font, grund, person, rect, xy

ZIEL = Path(__file__).resolve().parents[2] / 'data/szenarien/kellerbrand-gewerbe'


def hof():
    img, d = grund(boden=(130, 130, 130))
    # Gewerbegebäude EG + 2 OG
    fassade(d, -0.7, 0.9, 0.6, 3, (175, 175, 180), [-0.5, -0.25, 0.0, 0.25, 0.5, 0.75])
    # Kellerlichtschächte unter dem Rauch-Overlay (yaw 0.1, pitch -0.2)
    for yaw in (-0.15, 0.1, 0.35):
        rect(d, yaw - 0.07, -0.16, yaw + 0.07, -0.24, fill=(30, 30, 30), outline=(90, 90, 90), width=4)
    # Weg zum Kellerabgang (yaw 0.6)
    rect(d, 0.52, -0.02, 0.68, 0.12, fill=(60, 60, 65), outline=(40, 40, 40), width=4)
    # Zufahrt hinten
    rect(d, 2.6, -0.02, math.pi, -0.35, fill=(110, 110, 110))
    rect(d, -math.pi, -0.02, -2.6, -0.35, fill=(110, 110, 110))
    # Überflurhydrant links neben der Zufahrt
    x, y = xy(-2.4, -0.08)
    d.rectangle([x - 18, y - 80, x + 18, y], fill=(200, 20, 20))
    d.ellipse([x - 22, y - 96, x + 22, y - 70], fill=(200, 20, 20))
    beschriftung(d, 'Innenhof')
    return img


def kellerabgang():
    img, d = grund(boden=(110, 105, 100))
    rect(d, -math.pi, -0.02, math.pi, 0.5, fill=(170, 170, 175))
    # Treppe abwärts mit Stahltür (yaw 0)
    rect(d, -0.25, -0.02, 0.25, -0.4, fill=(90, 85, 80))
    for i in range(6):
        p = -0.05 - i * 0.06
        rect(d, -0.22, p, 0.22, p - 0.03, fill=(120 - i * 10,) * 3)
    rect(d, -0.12, -0.35, 0.12, -0.05, fill=(70, 75, 80), outline=(40, 40, 40), width=6)
    # Geländer
    x1, y1 = xy(-0.3, 0.05)
    x2, y2 = xy(-0.3, -0.35)
    d.line([(x1, y1), (x2, y2)], fill=(60, 60, 60), width=14)
    person(d, -0.5, -0.05, (40, 70, 150))
    # Rückweg in den Hof (yaw 3.14)
    rect(d, 2.9, -0.02, math.pi, -0.3, fill=(130, 130, 130))
    rect(d, -math.pi, -0.02, -2.9, -0.3, fill=(130, 130, 130))
    beschriftung(d, 'Kellerabgang')
    return img


def main():
    (ZIEL / 'bilder').mkdir(parents=True, exist_ok=True)
    for name, f in (('hof', hof), ('kellerabgang', kellerabgang)):
        f().save(ZIEL / 'bilder' / f'{name}.jpg', quality=80, optimize=True, progressive=True)


if __name__ == '__main__':
    main()
