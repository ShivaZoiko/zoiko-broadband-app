#!/usr/bin/env python3
"""Generate the Android launcher icons and the Play Store icon from resources/icon-source.png.

The source is the rounded-square app icon on white. The flat navy square becomes the
adaptive-icon background colour; everything drawn on it becomes the transparent foreground.
Needs Pillow:  python -m pip install pillow   Run:  python scripts/make-icons.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "resources" / "icon-source.png"
RES = ROOT / "android" / "app" / "src" / "main" / "res"
BG = (15, 76, 120)  # #0F4C78
DENSITIES = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}

im = Image.open(SRC).convert("RGB")
px = im.load()
w, h = im.size

# Bounding box of the navy square (scan the middle row and column).
is_bg = lambda c: max(abs(c[i] - BG[i]) for i in range(3)) < 12
xs = [x for x in range(w) if is_bg(px[x, h // 2])]
ys = [y for y in range(h) if is_bg(px[w // 2, y])]
x0, x1, y0, y1 = xs[0], xs[-1], ys[0], ys[-1]
side = min(x1 - x0, y1 - y0)
cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
# Inset a little so the rounded corners and white edge are left out.
inset = side * 0.06
box = (round(cx - side / 2 + inset), round(cy - side / 2 + inset),
       round(cx + side / 2 - inset), round(cy + side / 2 - inset))
art = im.crop(box)
art_side = art.size[0]

# Foreground: navy -> transparent, with soft edges (un-premultiplied against navy).
fg = Image.new("RGBA", art.size)
src, dst = art.load(), fg.load()
for y in range(art.size[1]):
    for x in range(art.size[0]):
        c = src[x, y]
        a = min(1.0, max(abs(c[i] - BG[i]) for i in range(3)) / 60)
        if a == 0:
            dst[x, y] = (0, 0, 0, 0)
        else:
            col = tuple(max(0, min(255, round((c[i] - (1 - a) * BG[i]) / a))) for i in range(3))
            dst[x, y] = col + (round(a * 255),)

# The cropped square fills the visible 72dp of the icon, so the artwork keeps its
# original proportions; the 108dp canvas leaves room for the launcher's mask.
VISIBLE = 72 / 108

def foreground(size):
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    s = round(size * VISIBLE * art_side / side)
    canvas.alpha_composite(fg.resize((s, s), Image.LANCZOS), ((size - s) // 2, (size - s) // 2))
    return canvas

def full_square(size):
    """The icon as a full-bleed square (navy + artwork) at the original proportions."""
    sq = Image.new("RGBA", (size, size), BG + (255,))
    s = round(size * art_side / side)
    sq.alpha_composite(fg.resize((s, s), Image.LANCZOS), ((size - s) // 2, (size - s) // 2))
    return sq

def masked(img, radius_frac):
    size = img.size[0]
    scale = 4
    m = Image.new("L", (size * scale, size * scale), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, size * scale - 1, size * scale - 1),
                                        radius=round(size * scale * radius_frac), fill=255)
    out = img.copy()
    out.putalpha(m.resize((size, size), Image.LANCZOS))
    return out

for name, d in DENSITIES.items():
    folder = RES / f"mipmap-{name}"
    foreground(round(108 * d)).save(folder / "ic_launcher_foreground.png", optimize=True)
    # Legacy icons (Android 7.x): 48dp with ~4dp padding.
    size, pad = round(48 * d), round(4 * d)
    inner = full_square(size - 2 * pad)
    sq = Image.new("RGBA", (size, size), (0, 0, 0, 0)); sq.alpha_composite(masked(inner, 0.18), (pad, pad))
    sq.save(folder / "ic_launcher.png", optimize=True)
    rd = Image.new("RGBA", (size, size), (0, 0, 0, 0)); rd.alpha_composite(masked(inner, 0.5), (pad, pad))
    rd.save(folder / "ic_launcher_round.png", optimize=True)

# Play Store listing icon: 512x512, full-bleed square (Play rounds the corners itself).
store = ROOT / "docs" / "store"
store.mkdir(parents=True, exist_ok=True)
full_square(512).convert("RGB").save(store / "play-icon-512.png", optimize=True)
print("icons written; background colour #%02X%02X%02X" % BG)

# Splash images (shown by Capacitor's splash screen): navy with the artwork centred.
for f in sorted(RES.glob("drawable*/splash.png")):
    sw, sh = Image.open(f).size
    sp = Image.new("RGBA", (sw, sh), BG + (255,))
    s = round(min(sw, sh) * 0.45)
    sp.alpha_composite(fg.resize((s, s), Image.LANCZOS), ((sw - s) // 2, (sh - s) // 2))
    sp.convert("RGB").save(f, optimize=True)
print("splash images written")
