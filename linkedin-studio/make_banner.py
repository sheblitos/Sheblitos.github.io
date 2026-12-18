#!/usr/bin/env python3
"""LinkedIn profile banner, 1584 x 396 (LinkedIn's recommended size).

    python make_banner.py      ->  banner/linkedin-banner.png

The profile photo covers the bottom-left corner on LinkedIn, so all text starts at x=440.
"""
import math
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent
OUT = ROOT / "banner"
W, H = 1584, 396

SLOGAN = ["Go deep. Find signals.", ("Build. Test. ", "Bring it to the surface.")]
TAGS = ["STARTUPS", "GROWTH", "GTM", "PRODUCT", "AI", "FREEDIVING"]

DARK, MID = (10, 32, 28), (26, 74, 64)
CREAM, DIM, MINT, LIME = (244, 242, 238), (150, 190, 178), (126, 205, 176), (198, 243, 106)


def font(weight, size):
    return ImageFont.truetype(str(ROOT / "fonts" / f"Poppins-{weight}.ttf"), size)


def background():
    ys, xs = np.mgrid[0:H, 0:W].astype(np.float32)
    # soft glow behind the slogan, darker toward the edges
    d = np.sqrt(((xs - 820) / 900) ** 2 + ((ys - 90) / 420) ** 2)
    t = np.clip(1 - d, 0, 1)[..., None]
    img = np.array(DARK, np.float32) * (1 - t) + np.array(MID, np.float32) * t
    im = Image.fromarray(img.astype(np.uint8))
    d = ImageDraw.Draw(im)
    random.seed(4)
    for _ in range(90):  # faint "plankton" specks, like the original
        x, y = random.randint(0, W), random.randint(0, H)
        a = random.randint(25, 70)
        d.point((x, y), fill=tuple(int(c * (1 - a / 255) + 255 * a / 255) for c in DARK))
    return im


def recolor(mark, rgb):
    """Recolor a one-color logo, keeping its transparency (white parts become transparent)."""
    a = np.asarray(mark.convert("RGBA")).astype(np.float32)
    lum = a[..., :3].mean(axis=2)
    alpha = np.clip((255 - lum) / 255 * 1.6, 0, 1) * (a[..., 3] / 255)
    out = np.zeros_like(a)
    out[..., :3] = rgb
    out[..., 3] = alpha * 255
    return Image.fromarray(out.astype(np.uint8), "RGBA")


def extour_mark(size):
    """EXTour X: two rounded lime strokes with a slight curve, redrawn from the original logo."""
    s = 4  # supersample
    im = Image.new("RGBA", (size * s, size * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    w = int(size * s * 0.2)
    m = int(size * s * 0.16)
    n = size * s
    for p0, p1 in (((m, m), (n - m, n - m)), ((m, n - m), (n - m, m))):
        d.line([p0, p1], fill=LIME, width=w)
        for p in (p0, p1):
            d.ellipse([p[0] - w / 2, p[1] - w / 2, p[0] + w / 2, p[1] + w / 2], fill=LIME)
    return im.resize((size, size), Image.LANCZOS)


def main():
    im = background()
    d = ImageDraw.Draw(im)
    X = 440

    # label
    lab = font("Medium", 17)
    x = X
    for ch in "MY OPERATING SYSTEM":
        d.text((x, 118), ch, font=lab, fill=MINT)
        x += d.textlength(ch, font=lab) + 4

    # slogan
    f = font("SemiBold", 40)
    d.text((X, 148), SLOGAN[0], font=f, fill=CREAM)
    a, b = SLOGAN[1]
    d.text((X, 198), a, font=f, fill=CREAM)
    d.text((X + d.textlength(a, font=f), 198), b, font=f, fill=MINT)
    slogan_right = X + d.textlength(a + b, font=f)

    # tags
    tf = font("Medium", 15)
    x, y = X, 276
    for i, t in enumerate(TAGS):
        tw = d.textlength(t, font=tf)
        box = [x, y, x + tw + 34, y + 34]
        d.rounded_rectangle(box, 17, outline=(MINT if i == 0 else (70, 110, 100)), width=2,
                            fill=(MINT[0] // 8, 40, 34) if i == 0 else None)
        d.text((x + 17, y + 17), t, font=tf, fill=(MINT if i == 0 else (205, 220, 214)), anchor="lm")
        x = box[2] + 12

    # logos on the right: Barcelona Freedivers mark | EXTour
    base = im.convert("RGBA")
    bf = recolor(Image.open(OUT / "barcelona-freedivers-mark.png"), MINT).resize((150, 150), Image.LANCZOS)
    bx = 1185
    base.alpha_composite(bf, (bx, 92))
    cap = font("SemiBold", 15)
    dd = ImageDraw.Draw(base)
    word = "BARCELONA FREEDIVERS"
    cap = font("SemiBold", 13)
    tw = sum(dd.textlength(c, font=cap) + 3 for c in word) - 3
    x = bx + 75 - tw / 2
    for ch in word:
        dd.text((x, 262), ch, font=cap, fill=MINT)
        x += dd.textlength(ch, font=cap) + 3
    sep = bx + 150 + 50
    dd.line([(sep, 100), (sep, 290)], fill=(70, 110, 100), width=2)
    ex = extour_mark(104)
    ex_x = sep + 46
    base.alpha_composite(ex, (ex_x, 118))
    dd.text((ex_x + 52, 248), "EXTour", font=font("Bold", 26), fill=CREAM, anchor="mm")

    OUT.mkdir(exist_ok=True)
    out = OUT / "linkedin-banner.png"
    base.convert("RGB").save(out, optimize=True)
    print(out, "slogan ends at", int(slogan_right), "logos start at", bx, "extour ends at", ex_x + 104)


if __name__ == "__main__":
    main()
