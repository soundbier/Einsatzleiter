"""Platzhalter-Panoramen und Overlays für pkw-brand, bma-seniorenheim, gefahrgut-spedition und unwetter-baum.

Aufruf (Pillow nötig):  python3 tools/platzhalter/erzeuge_szenarien.py [--ueberschreiben]
Vorhandene Bilder bleiben ohne --ueberschreiben stehen, damit echte Panoramen nicht verloren gehen.
"""
import math
import random
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

from erzeuge_platzhalter import beschriftung, fenster, grund, person, rect, xy

DATEN = Path(__file__).resolve().parents[2] / 'data/szenarien'
GRAU = (78, 80, 84)


def ellipse(d, yaw, pitch, b, h, farbe):
    x1, y1 = xy(yaw - b / 2, pitch + h / 2)
    x2, y2 = xy(yaw + b / 2, pitch - h / 2)
    d.ellipse([x1, y1, x2, y2], fill=farbe)


def baum(d, yaw, groesse=1.0, farbe=(52, 88, 48)):
    rect(d, yaw - 0.03 * groesse, 0.2 * groesse, yaw + 0.03 * groesse, -0.12 * groesse, fill=(84, 62, 42))
    zufall = random.Random(int(yaw * 100))
    for _ in range(14):
        t = zufall.randint(-14, 14)
        ellipse(d, yaw + zufall.uniform(-0.13, 0.13) * groesse, (0.36 + zufall.uniform(-0.12, 0.12)) * groesse, 0.2 * groesse, 0.18 * groesse, tuple(c + t for c in farbe))


def pkw(d, yaw, b, farbe, unten=-0.24):
    h = b * 0.42
    rect(d, yaw - b * 0.32, unten + h * 1.75, yaw + b * 0.3, unten + h, fill=(120, 150, 170), outline=farbe, width=14)
    rect(d, yaw - b / 2, unten + h * 1.05, yaw + b / 2, unten + h * 0.3, fill=farbe)
    for s in (-0.3, 0.3):
        ellipse(d, yaw + s * b, unten + h * 0.28, h * 0.62, h * 0.62, (22, 22, 24))
        ellipse(d, yaw + s * b, unten + h * 0.28, h * 0.3, h * 0.3, (150, 150, 150))


def haus(d, yaw1, yaw2, oben, farbe, geschosse=2, dach=(120, 62, 48)):
    breite = yaw2 - yaw1
    if dach:
        d.polygon([xy(yaw1 - 0.05, oben), xy(yaw1 + breite * 0.2, oben + 0.2), xy(yaw2 - breite * 0.2, oben + 0.2), xy(yaw2 + 0.05, oben)], fill=dach)
    rect(d, yaw1, oben, yaw2, -0.14, fill=farbe)
    n = max(2, round(breite / 0.3))
    for g in range(geschosse):
        for i in range(n):
            fenster(d, yaw1 + breite * (i + 0.5) / n, -0.14 + (oben + 0.14) * (g + 0.62) / geschosse, b=0.1, h=min(0.13, (oben + 0.14) / geschosse * 0.5))


def strasse(boden=(92, 112, 74), hoehe=(-0.14, -0.6)):
    img, d = grund(boden=boden)
    rect(d, -math.pi, hoehe[0], math.pi, hoehe[1], fill=GRAU)
    for i in range(16):
        yaw = -math.pi + i * math.pi / 8
        rect(d, yaw, -0.34, yaw + 0.2, -0.355, fill=(215, 215, 210))
    return img, d


def innen(wand, boden):
    img, d = grund(himmel=False, boden=boden)
    rect(d, -math.pi, 0.55, math.pi, -0.35, fill=wand)
    rect(d, -math.pi, 0.57, math.pi, 0.55, fill=(150, 150, 150))
    rect(d, -math.pi, -0.33, math.pi, -0.36, fill=(110, 100, 90))
    for yaw in (-2.2, -0.7, 0.8, 2.3):
        rect(d, yaw - 0.2, 0.9, yaw + 0.2, 0.75, fill=(240, 240, 225))
    return img, d


def tuer(d, yaw, b, farbe, oben=0.25):
    rect(d, yaw - b / 2, oben, yaw + b / 2, -0.35, fill=farbe, outline=(60, 60, 60), width=10)
    ellipse(d, yaw + b * 0.36, -0.06, 0.02, 0.02, (200, 200, 200))


# ---------- pkw-brand ----------

def pkw_strasse(d):
    haus(d, -1.15, -0.2, 0.28, (214, 202, 178))
    tuer(d, -0.75, 0.13, (92, 58, 40), 0.08)
    rect(d, 0.12, -0.12, 0.62, -0.5, fill=(118, 116, 112))
    rect(d, 0.7, 0.16, 1.15, 0.12, fill=(110, 74, 44))
    for y in (0.72, 1.12):
        rect(d, y - 0.015, 0.14, y + 0.015, -0.18, fill=(120, 80, 48))
    pkw(d, 0.35, 0.36, (110, 40, 38))
    for y in (-2.6, -1.6, 1.7, 2.4):
        baum(d, y, 0.8)
    person(d, -0.3, -0.12, (60, 90, 130))


def pkw_einfahrt(d):
    rect(d, -0.7, -0.12, 0.8, -0.9, fill=(118, 116, 112))
    haus(d, -2.1, -0.8, 0.42, (214, 202, 178))
    rect(d, 0.75, 0.34, 1.5, 0.27, fill=(110, 74, 44))
    for y in (0.78, 1.46):
        rect(d, y - 0.02, 0.28, y + 0.02, -0.25, fill=(120, 80, 48))
    pkw(d, 0.0, 0.8, (110, 40, 38), -0.4)
    for y in (2.1, 2.7):
        baum(d, y, 0.9)


def pkw_haus(d):
    haus(d, -1.3, 0.6, 0.62, (214, 202, 178))
    tuer(d, 0.0, 0.3, (92, 58, 40), 0.16)
    rect(d, -0.4, -0.33, 0.35, -0.45, fill=(150, 148, 142))
    person(d, -0.25, -0.2, (120, 70, 50))
    pkw(d, 1.2, 0.36, (110, 40, 38))
    for y in (-2.4, 2.0):
        baum(d, y, 0.9)


# ---------- bma-seniorenheim ----------

def bma_eingang(d):
    haus(d, -1.7, 1.7, 0.5, (222, 212, 196), 3, None)
    rect(d, -0.35, 0.1, 0.35, 0.05, fill=(90, 96, 104))
    tuer(d, 0.0, 0.42, (120, 160, 180), 0.04)
    rect(d, 0.29, -0.06, 0.37, -0.16, fill=(180, 40, 40))
    ellipse(d, 0.45, 0.12, 0.05, 0.05, (255, 170, 30))
    for y in (-2.4, 2.4):
        baum(d, y, 1.0)


def bma_foyer(d):
    rect(d, -0.38, 0.2, -0.04, -0.14, fill=(196, 40, 40), outline=(90, 20, 20), width=8)
    rect(d, -0.33, 0.14, -0.1, 0.04, fill=(30, 50, 40))
    for i in range(6):
        ellipse(d, -0.32 + i * 0.04, -0.04, 0.02, 0.02, (255, 80, 60) if i == 3 else (90, 200, 90))
    rect(d, 0.1, 0.08, 0.34, -0.2, fill=(236, 226, 160), outline=(120, 100, 40), width=6)
    for i in range(6):
        rect(d, 0.7 + i * 0.07, -0.33 + i * 0.09, 1.25, -0.33 + (i + 1) * 0.09, fill=tuple(c - i * 8 for c in (168, 160, 150)))
    tuer(d, 3.0, 0.4, (120, 160, 180))
    person(d, -0.75, -0.05, (90, 150, 160))


def bma_flur(d):
    tuer(d, 0.0, 0.75, (150, 176, 186), 0.38)
    rect(d, -0.005, 0.38, 0.005, -0.35, fill=(70, 70, 70))
    tuer(d, 0.18, 0.12, (150, 112, 74), 0.12)
    ellipse(d, 0.18, 0.2, 0.03, 0.02, (230, 40, 40))
    rect(d, -0.95, 0.12, -0.7, -0.12, fill=(196, 40, 40))
    for i in range(6):
        rect(d, 2.5, -0.33 - i * 0.07, 3.1, -0.33 - (i + 1) * 0.07, fill=tuple(c - i * 10 for c in (168, 160, 150)))


# ---------- gefahrgut-spedition ----------

def lkw(d, yaw, b, unten):
    h = b * 0.42
    rect(d, yaw - b * 0.28, unten + h, yaw + b / 2, unten + h * 0.22, fill=(63, 111, 143), outline=(30, 60, 80), width=8)
    rect(d, yaw - b / 2, unten + h * 0.85, yaw - b * 0.3, unten + h * 0.18, fill=(214, 214, 214), outline=(90, 90, 90), width=6)
    rect(d, yaw - b * 0.48, unten + h * 0.75, yaw - b * 0.36, unten + h * 0.5, fill=(90, 120, 140))
    rect(d, yaw + b * 0.32, unten + h * 0.42, yaw + b * 0.42, unten + h * 0.27, fill=(240, 130, 20), outline=(0, 0, 0), width=5)
    for s in (-0.4, -0.05, 0.2, 0.38):
        ellipse(d, yaw + s * b, unten + h * 0.13, h * 0.26, h * 0.26, (22, 22, 24))


def hof():
    return grund(boden=(112, 112, 110))


def gg_tor(d):
    haus(d, -2.0, -0.55, 0.3, (170, 176, 180), 1, None)
    ellipse(d, 0.12, -0.17, 0.34, 0.05, (150, 160, 110))
    lkw(d, 0.05, 0.5, -0.17)
    rect(d, 0.74, 0.35, 0.75, -0.02, fill=(200, 200, 200))
    rect(d, 0.75, 0.35, 0.9, 0.27, fill=(40, 90, 170))
    person(d, -0.6, -0.12, (150, 60, 90))
    rect(d, 1.7, 0.05, 2.8, -0.12, fill=(150, 150, 140))


def gg_absperrgrenze(d):
    haus(d, -2.4, -1.2, 0.4, (170, 176, 180), 1, None)
    ellipse(d, 0.12, -0.27, 0.7, 0.1, (150, 160, 110))
    lkw(d, 0.05, 0.95, -0.25)
    rect(d, 0.24, -0.38, 0.36, -0.43, fill=(50, 50, 52))
    for i in range(24):
        rect(d, -1.0 + i * 0.09, -0.52, -0.955 + i * 0.09, -0.54, fill=(210, 40, 40) if i % 2 else (240, 240, 240))


def gg_halle(d):
    haus(d, -1.6, 0.9, 0.62, (170, 176, 180), 1, None)
    rect(d, -0.55, 0.36, 0.45, -0.14, fill=(70, 74, 78))
    pkw(d, 0.62, 0.3, (220, 160, 30))
    person(d, -0.2, -0.14, (230, 120, 30))
    for y in (-0.75, -0.9, -1.05):
        person(d, y, -0.1, (80, 90, 110))
    lkw(d, 1.9, 0.4, -0.15)


# ---------- unwetter-baum ----------

def liegender_baum(d, yaw, b, pitch):
    x1, y1 = xy(yaw - b, pitch + 0.12)
    x2, y2 = xy(yaw + b, pitch - 0.08)
    d.line([(x1, y1), (x2, y2)], fill=(84, 62, 42), width=int(90 * b))
    zufall = random.Random(7)
    for _ in range(40):
        ellipse(d, yaw + zufall.uniform(0.1, 1.0) * b, pitch + zufall.uniform(-0.16, 0.2) * b * 1.6, 0.22 * b, 0.2 * b, tuple(c + zufall.randint(-14, 14) for c in (58, 84, 46)))


def leitung(d, p=0.42):
    for yaw in (-2.2, 1.6):
        rect(d, yaw - 0.012, p + 0.05, yaw + 0.012, -0.12, fill=(96, 76, 56))
    d.line([xy(-2.2, p), xy(-0.4, p - 0.06), xy(1.6, p)], fill=(30, 30, 30), width=5)


def uw_strasse(d):
    for y in (-2.7, -1.7, 1.3, 2.2, 2.9):
        baum(d, y, 1.1, (44, 66, 42))
    leitung(d)
    pkw(d, 0.05, 0.4, (74, 122, 80), -0.26)
    liegender_baum(d, 0.05, 0.6, -0.04)
    person(d, -0.55, -0.12, (180, 150, 40))


def uw_pkw(d):
    for y in (-2.4, 2.0, 2.8):
        baum(d, y, 1.2, (44, 66, 42))
    leitung(d, 0.5)
    pkw(d, 0.0, 0.95, (74, 122, 80), -0.45)
    person(d, -0.12, -0.02, (170, 60, 70))
    liegender_baum(d, 0.1, 1.1, 0.12)


def uw_gehweg(d):
    rect(d, -math.pi, -0.5, math.pi, -0.8, fill=(140, 136, 130))
    baum(d, -0.4, 1.7, (56, 82, 48))
    d.line([xy(-0.42, 0.3), xy(-0.38, 0.12), xy(-0.41, -0.05)], fill=(24, 16, 10), width=14)
    zufall = random.Random(3)
    for _ in range(60):
        ellipse(d, zufall.uniform(-0.2, 0.9), zufall.uniform(-0.38, -0.12), 0.18, 0.14, tuple(c + zufall.randint(-12, 12) for c in (48, 74, 42)))
    pkw(d, 1.5, 0.36, (74, 122, 80), -0.24)


BILDER = {
    'pkw-brand': (strasse, {'strasse': pkw_strasse, 'einfahrt': pkw_einfahrt, 'haus': pkw_haus}),
    'bma-seniorenheim': (None, {'eingang': bma_eingang, 'foyer': bma_foyer, 'flur': bma_flur}),
    'gefahrgut-spedition': (hof, {'tor': gg_tor, 'absperrgrenze': gg_absperrgrenze, 'halle': gg_halle}),
    'unwetter-baum': (lambda: strasse((66, 82, 56)), {'strasse': uw_strasse, 'pkw': uw_pkw, 'gehweg': uw_gehweg}),
}
TITEL = {'strasse': 'Straße', 'einfahrt': 'Einfahrt', 'haus': 'Hauseingang', 'eingang': 'Haupteingang', 'foyer': 'Foyer', 'flur': 'Rauchschutztür 1. OG',
         'tor': 'Tor', 'absperrgrenze': 'Absperrgrenze', 'halle': 'Halle', 'pkw': 'Am PKW', 'gehweg': 'Gehweg'}


def main():
    ueberschreiben = '--ueberschreiben' in sys.argv
    for szenario, (hintergrund, punkte) in BILDER.items():
        ordner = DATEN / szenario
        (ordner / 'bilder').mkdir(parents=True, exist_ok=True)
        for name, zeichne in punkte.items():
            ziel = ordner / 'bilder' / f'{name}.jpg'
            if ziel.exists() and not ueberschreiben:
                continue
            if hintergrund:
                img, d = hintergrund()
            else:
                img, d = strasse() if name == 'eingang' else innen((206, 200, 186), (150, 140, 126))
            zeichne(d)
            # Nacht bzw. Sturm: Außenbilder abdunkeln
            if (szenario, name) == ('bma-seniorenheim', 'eingang') or szenario == 'unwetter-baum':
                img = Image.blend(img, Image.new('RGB', img.size, (16, 22, 40)), 0.45)
            img = img.filter(ImageFilter.GaussianBlur(1.5))
            beschriftung(ImageDraw.Draw(img), TITEL[name])
            img.save(ziel, quality=80, optimize=True, progressive=True)
        if szenario != 'unwetter-baum':
            (ordner / 'overlays').mkdir(exist_ok=True)
            for o in ('rauch', 'feuer'):
                ziel = ordner / 'overlays' / f'{o}.png'
                if not ziel.exists():
                    bild = Image.open(DATEN / 'vu-landstrasse/overlays' / f'{o}.png')
                    bild.thumbnail((640, 640))
                    bild.save(ziel, optimize=True)


if __name__ == '__main__':
    main()
