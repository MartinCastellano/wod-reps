#!/usr/bin/env python3
"""Generates the app's images: the big digits, the list symbol and the app icon.

    python3 -m pip install pillow
    python3 tools/make_assets.py

Font: Nunito (SIL Open Font License, fonts/OFL.txt).
"""
import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..')
MAIN = os.path.join(ROOT, 'app', 'entry', 'src', 'main')
IMAGES = os.path.join(MAIN, 'js', 'default', 'common', 'images')
MEDIA = os.path.join(MAIN, 'resources', 'base', 'media')
FONT = os.path.join(ROOT, 'fonts', 'Nunito.ttf')
SS = 4          # supersampling, then downscale for smooth edges
WHITE = (255, 255, 255, 255)


def font(size, weight):
    f = ImageFont.truetype(FONT, size)
    f.set_variation_by_axes([weight])
    return f


def fitted_font(cell_w, cell_h, weight, pad_x, pad_y):
    """Largest size where every digit fits the cell with some room on the sides (so nothing gets cut)."""
    size = cell_h * SS * 2
    while size > 10:
        f = font(size, weight)
        d = ImageDraw.Draw(Image.new('L', (1, 1)))
        boxes = [d.textbbox((0, 0), str(n), font=f) for n in range(10)]
        if max(b[2] - b[0] for b in boxes) <= (cell_w - pad_x) * SS and max(b[3] - b[1] for b in boxes) <= (cell_h - pad_y) * SS:
            return f
        size -= SS
    raise SystemExit('font too small')


def digits(prefix, cell_w, cell_h):
    f = fitted_font(cell_w, cell_h, 800, 16, 10)
    for n in range(10):
        img = Image.new('RGBA', (cell_w * SS, cell_h * SS), (0, 0, 0, 0))
        dr = ImageDraw.Draw(img)
        l, t, r, b = dr.textbbox((0, 0), str(n), font=f)
        # same baseline for all digits: center the box of "0"
        l0, t0, r0, b0 = dr.textbbox((0, 0), '0', font=f)
        x = (cell_w * SS - (r - l)) / 2 - l
        y = (cell_h * SS - (b0 - t0)) / 2 - t0
        dr.text((x, y), str(n), font=f, fill=WHITE)
        img.resize((cell_w, cell_h), Image.LANCZOS).save(os.path.join(IMAGES, '%s%d.png' % (prefix, n)))


def list_symbol():
    w, h = 34, 28
    img = Image.new('RGBA', (w * SS * 2, h * SS * 2), (0, 0, 0, 0))
    dr = ImageDraw.Draw(img)
    k = SS * 2
    dot, line = 5 * k, 4 * k
    for i in range(3):
        cy = (4 + i * 10) * k
        dr.ellipse((0, cy - dot / 2, dot, cy + dot / 2), fill=WHITE)
        dr.rounded_rectangle((10 * k, cy - line / 2, w * k - 1, cy + line / 2), radius=line / 2, fill=WHITE)
    img.resize((w, h), Image.LANCZOS).save(os.path.join(IMAGES, 'list.png'))


def gradient_disc(s, c1, c2):
    g = Image.new('RGBA', (s, s))
    px = g.load()
    for y in range(s):
        for x in range(s):
            t = (x + y) / (2 * (s - 1))
            px[x, y] = tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3)) + (255,)
    mask = Image.new('L', (s, s), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, s - 1, s - 1), fill=255)
    out = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    out.paste(g, (0, 0), mask)
    return out


def app_icon(size, path):
    """A white kettlebell with "+1" on a red-to-pink disc."""
    k = 8
    s = size * k
    bg = gradient_disc(s, (255, 69, 58), (255, 45, 140))
    img = bg.copy()
    dr = ImageDraw.Draw(img)
    cx, cy = s / 2, s / 2
    r = 0.255 * s
    by = cy + 0.10 * s
    ow, oh, th = 0.235 * s, 0.215 * s, 0.068 * s
    hcy = by - 0.26 * s
    dr.ellipse((cx - ow, hcy - oh, cx + ow, hcy + oh), fill=WHITE)
    hole = Image.new('L', (s, s), 0)
    ImageDraw.Draw(hole).ellipse((cx - ow + th, hcy - oh + th, cx + ow - th, hcy + oh - th * 0.6), fill=255)
    img.paste(bg, (0, 0), hole)
    dr = ImageDraw.Draw(img)
    dr.ellipse((cx - r, by - r, cx + r, by + r), fill=WHITE)
    dr.rounded_rectangle((cx - r * 0.66, by + r * 0.72, cx + r * 0.66, by + r * 1.0), radius=r * 0.08, fill=WHITE)
    f = font(int(r * 0.85), 1000)
    l, t, rr, b = dr.textbbox((0, 0), '+1', font=f)
    dr.text((cx - (rr - l) / 2 - l, by - (b - t) / 2 - t + r * 0.04), '+1', font=f, fill=(255, 59, 92, 255))
    img.resize((size, size), Image.LANCZOS).save(path)


if __name__ == '__main__':
    os.makedirs(IMAGES, exist_ok=True)
    for name in os.listdir(IMAGES):
        if name.endswith('.png'):
            os.remove(os.path.join(IMAGES, name))
    digits('b', 172, 200)   # 1-2 digits: 2 x 172 = 344 px of the 408 px screen
    digits('s', 132, 156)   # 3 digits:   3 x 132 = 396 px
    list_symbol()
    app_icon(114, os.path.join(MEDIA, 'icon.png'))
    app_icon(41, os.path.join(MEDIA, 'icon_small.png'))
    print('images written to', os.path.relpath(IMAGES, ROOT), 'and', os.path.relpath(MEDIA, ROOT))
