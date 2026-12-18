#!/usr/bin/env python3
"""Builds the inner slides of the 3-part From Zero carousels (photos/zero-p1..p3) in the current theme.
Run this, then `python make_zero.py` to build the covers and PDFs."""
import shutil
from pathlib import Path
import make_posts as m


def graphic_slide(path, label, kicker, head, body, depth, seed):
    c = m.Canvas(m.ocean_background(seed, depth)); m.gauge(c, depth)
    c.text("top label", (m.X, 150), label, m.mono(22), m.DIM, anchor="lt")
    size, lh = m.fit_headline(c, head); y = int(m.H * 0.47 - lh * len(head) / 2)
    c.text("kicker", (m.X, y - 70), kicker, m.mono(26), m.ACCENT)
    for j, l in enumerate(head):
        c.text(f"h{j}", (m.X, y), l, m.serif(size), m.CREAM); y += lh
    c.d.line([(m.X, y + 40), (m.X + 80, y + 40)], fill=m.ACCENT, width=2)
    for j, l in enumerate(m.wrap(c, body, m.serif_i(36), m.W - m.X - m.RIGHT_MARGIN)):
        c.text(f"b{j}", (m.X, y + 75 + 44 * j), l, m.serif_i(36), m.DIM)
    m.footer(c)
    if m.qa(c): print(path, m.qa(c))
    c.img.save(path)


def photo_slide(path, pillar, head, sub, depth, spec, kind="top"):
    p = {"num": 0, "depth": depth, "pillar": pillar, "headline": head, "subline": sub}
    c, _ = (m.render_photo_top(p, dict(spec, type="photo", mode="top")) if kind == "top"
            else m.render_screenshot(p, dict(spec, type="screenshot")))
    if m.qa(c): print(path, m.qa(c))
    c.img.save(path)


P1 = [("2014", ["Custom", "painted bags."], "My first brand, started in college. Real growth, and my first press in blogs."),
      ("AGENCY", ["First 10", "clients."], "Business developer in an agency’s first year. Content creation too."),
      ("THE LESSON", ["Trust first.", "Logos later."], "At zero, people don’t buy the product. They buy whether they believe you’ll show up.")]
P2 = [("COVID", ["Selling software", "in a lockdown."], "B2B sales for a restaurant ordering and loyalty startup."),
      ("EMPLOYEE #1", ["Everything,", "from SEO to", "accounting."], "First hire after the founder of a healthy meal delivery startup."),
      ("2020 TO 2021", ["A marketplace", "that wasn’t", "funded."], "My own wellness marketplace for Egypt. Validated, partnered, pitched."),
      ("THE LESSON", ["Do every part", "once."], "You learn what a business really needs when nobody else can do it for you.")]

if __name__ == "__main__":
    for name, slides, part, base in (("zero-p1", P1, 1, 5), ("zero-p2", P2, 2, 15)):
        d = m.PHOTOS / name; shutil.rmtree(d, ignore_errors=True); d.mkdir()
        for i, (k, h, b) in enumerate(slides, 1):
            graphic_slide(d / f"{i:02d}.png", f"FROM ZERO · PART {part} / {i:02d} OF {len(slides):02d}", k, h, b,
                          min(70, base + i * 10), 200 + part * 10 + i)
    d = m.PHOTOS / "zero-p3"; shutil.rmtree(d, ignore_errors=True); d.mkdir()
    pl = "FROM ZERO · PART 3"
    photo_slide(d / "01.png", pl, ["From my first", "course to", "instructor."], "2022: AIDA instructor. Today Instructor Trainer, 160+ certified.", 35, {"src": "zero-06"})
    photo_slide(d / "02.png", pl, ["Leading the", "team and the", "marketing."], "2024 to 2025: lead instructor and marketing manager in Dahab.", 45, {"src": "zero-07", "crop_top": 0.12})
    photo_slide(d / "03.png", pl, ["Barcelona Freedivers", "and EXTour."], "", 55,
                {"src": "post-17-desktop", "mobile": "post-17-mobile", "url": "barcelonafreedivers.com", "note": "Now, in Barcelona.", "note2": "Built with AI."}, kind="shot")
    graphic_slide(d / "04.png", "FROM ZERO · PART 3 / THE PATTERN", "THE PATTERN", ["Not one thing.", "One skill."], "Start with nothing. Find what works. Grow it.", 65, 240)
    print("slides ok")
