"""Platzhalter-Panoramen für das Szenario vu-landstrasse.

Aufruf (Pillow nötig):  python3 tools/platzhalter/erzeuge_vu.py
Achtung: überschreibt die echten Panoramen in bilder/.
"""
import math
from pathlib import Path

from erzeuge_platzhalter import beschriftung, grund, person, rect, xy

ZIEL = Path(__file__).resolve().parents[2] / 'data/szenarien/vu-landstrasse'


def landschaft():
    img, d = grund(boden=(85, 110, 70))
    rect(d, -math.pi, -0.25, math.pi, -0.75, fill=(75, 78, 84))
    return img, d


def baum(d, yaw):
    rect(d, yaw - 0.05, 0.35, yaw + 0.05, -0.2, fill=(90, 60, 35))
    x, y = xy(yaw, 0.45)
    d.ellipse([x - 160, y - 130, x + 160, y + 100], fill=(45, 90, 45))


def pkw(d, yaw, breite):
    rect(d, yaw - breite, 0.0, yaw + breite, -0.2, fill=(60, 90, 140), outline=(20, 30, 50), width=8)
    rect(d, yaw - breite / 2, 0.11, yaw + breite / 2, 0.0, fill=(150, 190, 215), outline=(20, 30, 50), width=8)
    for s in (-0.7, 0.7):
        x, y = xy(yaw + s * breite, -0.2)
        d.ellipse([x - 40, y - 40, x + 40, y + 40], fill=(20, 20, 20))


def anfahrt():
    img, d = landschaft()
    baum(d, 0.25)
    pkw(d, 0.0, 0.22)
    person(d, -0.6, -0.05, (200, 120, 40))
    beschriftung(d, 'Anfahrt')
    return img


def fahrerseite():
    img, d = landschaft()
    baum(d, 0.75)
    pkw(d, 0.0, 0.6)
    person(d, -0.1, 0.02, (80, 80, 90))
    beschriftung(d, 'Fahrerseite')
    return img


def beifahrerseite():
    img, d = landschaft()
    baum(d, -0.75)
    pkw(d, 0.0, 0.6)
    rect(d, 1.2, -0.05, 1.9, -0.2, fill=(60, 55, 40))
    beschriftung(d, 'Beifahrerseite')
    return img


def graben():
    img, d = landschaft()
    rect(d, -0.9, -0.12, 0.9, -0.5, fill=(60, 55, 40))
    person(d, 0.0, -0.22, (150, 40, 40))
    beschriftung(d, 'Straßengraben')
    return img


def main():
    (ZIEL / 'bilder').mkdir(parents=True, exist_ok=True)
    for f in (anfahrt, fahrerseite, beifahrerseite, graben):
        f().save(ZIEL / 'bilder' / f'{f.__name__}.jpg', quality=80, optimize=True, progressive=True)


if __name__ == '__main__':
    main()
