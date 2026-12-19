"""Erzeugt Platzhalter-Panoramen (equirectangular 4096 x 2048) und Overlay-PNGs
für das MVP-Szenario. Einmalig ausgeführt, Ergebnis ist eingecheckt.

Aufruf (Pillow nötig):  python3 tools/platzhalter/erzeuge_platzhalter.py

Gezeichnet wird direkt in Yaw/Pitch-Koordinaten (Radiant, wie in szenario.json):
yaw 0 = Bildmitte, yaw +pi/2 = rechts, pitch +pi/2 = oben. Dadurch liegen
Fenster, Türen und Personen genau dort, wo das Szenario seine Marker setzt.
"""
import math
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H = 4096, 2048
# Schreibt nicht mehr ins Szenario: dort liegen inzwischen echte Panoramen.
ZIEL = Path(__file__).resolve().parent / 'ausgabe'


def xy(yaw, pitch):
    return ((yaw / (2 * math.pi) + 0.5) * W, (0.5 - pitch / math.pi) * H)


def rect(d, yaw1, pitch1, yaw2, pitch2, **kw):
    x1, y1 = xy(yaw1, pitch1)
    x2, y2 = xy(yaw2, pitch2)
    d.rectangle([min(x1, x2), min(y1, y2), max(x1, x2), max(y1, y2)], **kw)


def font(groesse):
    # DejaVu Sans hat Umlaute; ohne sie fällt Pillow auf die eingebaute Schrift zurück.
    try:
        return ImageFont.truetype('DejaVuSans-Bold.ttf', groesse)
    except OSError:
        return ImageFont.load_default(size=groesse)


def grund(himmel=True, boden=(95, 95, 100)):
    img = Image.new('RGB', (W, H))
    d = ImageDraw.Draw(img)
    for y in range(H // 2):
        t = y / (H / 2)
        farbe = (int(120 + 80 * t), int(160 + 60 * t), int(210 + 30 * t)) if himmel else (int(70 + 40 * t),) * 3
        d.line([(0, y), (W, y)], fill=farbe)
    for y in range(H // 2, H):
        t = (y - H / 2) / (H / 2)
        d.line([(0, y), (W, y)], fill=tuple(int(c * (1 - 0.35 * t)) for c in boden))
    return img, d


def fenster(d, yaw, pitch, b=0.09, h=0.1, farbe=(60, 80, 100)):
    rect(d, yaw - b / 2, pitch - h / 2, yaw + b / 2, pitch + h / 2, fill=farbe, outline=(235, 235, 235), width=6)


def fassade(d, yaw1, yaw2, pitch_oben, geschosse, farbe, fenster_yaws, hervor=None):
    rect(d, yaw1, -0.02, yaw2, pitch_oben, fill=farbe, outline=(80, 70, 60), width=4)
    hoehe = pitch_oben / (geschosse + 0.4)
    for g in range(geschosse):
        p = -0.02 + hoehe * (g + 0.7)
        for fy in fenster_yaws:
            dunkel = hervor and (g, fy) in hervor
            fenster(d, fy, p, farbe=(40, 30, 30) if dunkel else (70, 95, 120))
    return hoehe


def beschriftung(d, name):
    f = font(54)
    for yaw in (-2.6, 0.0, 2.6):
        x, y = xy(yaw, -0.55)
        text = f'PLATZHALTER – {name}'
        b = d.textlength(text, font=f)
        d.rectangle([x - b / 2 - 20, y - 40, x + b / 2 + 20, y + 40], fill=(0, 0, 0))
        d.text((x - b / 2, y - 30), text, font=f, fill=(255, 210, 0))
    # Himmelsrichtungs-Hilfen für Autoren: yaw-Skala am Horizont
    fk = font(28)
    for i in range(-6, 7):
        yaw = i * 0.5
        x, y = xy(yaw, 0)
        d.line([(x, y - 10), (x, y + 10)], fill=(255, 255, 255), width=3)
        d.text((x + 6, y + 8), f'{yaw:+.1f}', font=fk, fill=(255, 255, 255))


def person(d, yaw, pitch, farbe):
    x, y = xy(yaw, pitch)
    d.ellipse([x - 18, y - 110, x + 18, y - 74], fill=(230, 190, 160))
    d.rectangle([x - 24, y - 74, x + 24, y], fill=farbe)
    d.rectangle([x - 20, y, x + 20, y + 60], fill=(40, 40, 60))


def vorne():
    img, d = grund()
    # Straße und Gehweg
    rect(d, -math.pi, -0.02, math.pi, -0.25, fill=(150, 150, 150))
    # Nachbarhäuser
    fassade(d, -1.3, -0.65, 0.55, 3, (190, 170, 150), [-1.15, -0.95, -0.8])
    fassade(d, 1.05, 1.6, 0.5, 3, (170, 180, 160), [1.2, 1.45])
    # Einsatzobjekt: EG + 3 OG, neutrale Fenster (Brand zeigt das Overlay, je nach gewürfelter Wohnung).
    # Fenstermitten (yaw / pitch), links = yaw 0.2, rechts = yaw 0.5:
    #   1. OG links 0.2 / 0.27   1. OG rechts 0.5 / 0.27
    #   2. OG links 0.2 / 0.44   2. OG rechts 0.5 / 0.44
    #   3. OG links 0.2 / 0.61   3. OG rechts 0.5 / 0.61
    fassade(d, -0.15, 0.85, 0.75, 4, (205, 185, 140), [-0.02, 0.2, 0.5, 0.7])
    # Hauseingang bei yaw 0.4
    rect(d, 0.35, -0.08, 0.45, 0.06, fill=(90, 60, 40), outline=(40, 30, 20), width=4)
    # Ums Haus: Durchgang bei yaw -1.4
    rect(d, -1.5, -0.1, -1.3, 0.1, fill=(60, 90, 60))
    # Unterflurhydrant-Schild
    x, y = xy(0.95, -0.1)
    d.rectangle([x - 26, y - 60, x + 26, y], fill=(255, 255, 255), outline=(200, 0, 0), width=6)
    d.text((x - 10, y - 48), 'H', font=font(36), fill=(200, 0, 0))
    # Geparkte Autos
    for yaw in (-2.4, -1.9, 1.9, 2.4, 2.9):
        rect(d, yaw - 0.15, -0.05, yaw + 0.15, -0.15, fill=(random.randint(40, 200), random.randint(40, 200), random.randint(40, 200)))
    person(d, -0.5, -0.05, (200, 40, 80))
    beschriftung(d, 'Gebäudevorderseite')
    return img


def eingang():
    img, d = grund()
    rect(d, -math.pi, -0.02, math.pi, -0.3, fill=(140, 135, 130))
    fassade(d, -0.6, 0.9, 1.1, 4, (205, 185, 140), [-0.4, 0.55, 0.75])
    # offene Haustür bei yaw 0 (Blick in den Treppenraum)
    rect(d, -0.18, -0.12, 0.18, 0.28, fill=(35, 30, 30), outline=(90, 60, 40), width=10)
    # Klingeltableau
    rect(d, 0.25, 0.05, 0.32, 0.18, fill=(180, 180, 180), outline=(80, 80, 80), width=3)
    # Rückblick zur Straße bei yaw 3.1
    rect(d, 2.6, -0.02, math.pi, -0.3, fill=(150, 150, 150))
    rect(d, -math.pi, -0.02, -2.6, -0.3, fill=(150, 150, 150))
    person(d, 0.6, -0.05, (70, 110, 60))
    beschriftung(d, 'Hauseingang')
    return img


def treppenraum():
    img, d = grund(himmel=False, boden=(120, 110, 100))
    # Wände
    rect(d, -math.pi, 0.0, math.pi, 0.9, fill=(200, 195, 185))
    # Treppe nach oben bei yaw 0
    for i in range(10):
        p = -0.3 + i * 0.07
        rect(d, -0.35 + i * 0.01, p, 0.35 - i * 0.01, p + 0.05, fill=(150 - i * 5, 120 - i * 5, 100 - i * 5), outline=(70, 60, 50), width=3)
    # Geländer
    x1, y1 = xy(0.4, -0.2)
    x2, y2 = xy(0.3, 0.45)
    d.line([(x1, y1), (x2, y2)], fill=(60, 60, 60), width=14)
    # Rauchgrenze unter der Decke
    rect(d, -math.pi, 0.75, math.pi, 1.4, fill=(110, 110, 110))
    # Haustür hinten (yaw 3.1)
    rect(d, 2.95, -0.12, math.pi, 0.3, fill=(230, 230, 210))
    rect(d, -math.pi, -0.12, -3.0, 0.3, fill=(230, 230, 210))
    # Briefkästen
    rect(d, -1.2, 0.05, -0.8, 0.2, fill=(160, 160, 170), outline=(60, 60, 60), width=3)
    beschriftung(d, 'Treppenraum EG')
    return img


def rueckseite():
    img, d = grund(boden=(80, 140, 70))
    # Rückfassade (EG + 3 OG), neutrale Fenster; Brand und Person am Fenster zeigen Overlay bzw. Marker.
    # Küchenfenster (yaw / pitch), links = yaw -0.3, rechts = yaw 0.4:
    #   1. OG -0.3 / 0.22 bzw. 0.4 / 0.22   2. OG … / 0.39   3. OG … / 0.56
    rect(d, -0.7, -0.02, 0.8, 0.68, fill=(195, 175, 130), outline=(80, 70, 60), width=4)
    for p in (0.05, 0.22, 0.39, 0.56):
        for fy in (-0.5, -0.3, 0.15, 0.4, 0.62):
            fenster(d, fy, p, farbe=(70, 95, 120))
    # Hofeinfahrt zurück zur Vorderseite (yaw 1.4)
    rect(d, 1.25, -0.02, 1.55, -0.35, fill=(150, 150, 150))
    # Bäume
    for yaw in (-2.2, -1.5, 2.3, 2.8):
        x, y = xy(yaw, 0.15)
        d.ellipse([x - 110, y - 160, x + 110, y + 60], fill=(50, 110, 50))
        d.rectangle([x - 14, y + 40, x + 14, y + 170], fill=(90, 60, 30))
    beschriftung(d, 'Gebäuderückseite')
    return img


def rauch(b=640, h=480):
    img = Image.new('RGBA', (b, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for _ in range(70):
        r = random.randint(40, 110)
        x = random.randint(r, b - r)
        y = random.randint(r, h - r)
        g = random.randint(40, 90)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(g, g, g, random.randint(40, 90)))
    return img.filter(ImageFilter.GaussianBlur(28))


def feuer(b=320, h=320):
    img = Image.new('RGBA', (b, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for _ in range(60):
        r = random.randint(20, 60)
        x = random.randint(b // 4, 3 * b // 4)
        y = random.randint(h // 3, h - r)
        farbe = random.choice([(255, 120, 0), (255, 180, 0), (240, 60, 0)])
        d.ellipse([x - r, y - r * 1.5, x + r, y + r], fill=farbe + (random.randint(80, 160),))
    return img.filter(ImageFilter.GaussianBlur(12))


def gefahr(s=256):
    img = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.polygon([(s / 2, 12), (s - 12, s - 20), (12, s - 20)], fill=(255, 205, 0, 235), outline=(0, 0, 0, 255), width=10)
    f = font(150)
    w = d.textlength('!', font=f)
    d.text(((s - w) / 2, 60), '!', font=f, fill=(0, 0, 0, 255))
    return img


def main():
    random.seed(112)
    (ZIEL / 'bilder').mkdir(parents=True, exist_ok=True)
    (ZIEL / 'overlays').mkdir(parents=True, exist_ok=True)
    for name, f in (('vorne', vorne), ('eingang', eingang), ('treppenraum', treppenraum), ('rueckseite', rueckseite)):
        f().save(ZIEL / 'bilder' / f'{name}.jpg', quality=80, optimize=True, progressive=True)
    rauch().save(ZIEL / 'overlays/rauch.png', optimize=True)
    feuer().save(ZIEL / 'overlays/feuer.png', optimize=True)
    gefahr().save(ZIEL / 'overlays/gefahr.png', optimize=True)


if __name__ == '__main__':
    main()
