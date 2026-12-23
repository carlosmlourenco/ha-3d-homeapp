#!/usr/bin/env python3
"""Turn an architect's PDF into images with a grid in metres, to read positions from.

Usage: python3 plan_grid.py plan.pdf out.png --scale 100 --origin X,Y [--area x0,y0,x1,y1] [--page 1]

--scale   the drawing scale: 100 for 1/100. Check it against a dimension written on the plan.
--origin  where 0,0 of the house file is, in centimetres of paper from the top left of the page.
          Leave it out the first time: the image then shows centimetres of paper, to find it.
--area    the part to draw, in metres from the origin. Small areas are easier to read.

Needs pdftoppm (poppler) and Pillow. Everything runs on this computer.
"""
import argparse, math, subprocess, tempfile
from pathlib import Path
from PIL import Image, ImageDraw

a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
a.add_argument("pdf"); a.add_argument("out"); a.add_argument("--scale", type=float, default=100); a.add_argument("--origin"); a.add_argument("--area"); a.add_argument("--page", type=int, default=1)
o = a.parse_args()
nums = lambda s: [float(v) for v in s.split(",")]
Image.MAX_IMAGE_PIXELS = None
dpi = 200 if o.origin else 60
with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(["pdftoppm", "-r", str(dpi), "-f", str(o.page), "-l", str(o.page), "-singlefile", "-png", o.pdf, f"{tmp}/p"], check=True)
    im = Image.open(Path(tmp) / "p.png").convert("RGB")
cm = dpi / 2.54                                   # pixels per centimetre of paper
unit = cm * 100 / o.scale if o.origin else cm     # pixels per grid unit: a metre, or a centimetre of paper
ox, oy = [v * cm for v in nums(o.origin)] if o.origin else (0, 0)
x0, y0, x1, y1 = nums(o.area) if o.area else (-ox / unit, -oy / unit, (im.width - ox) / unit, (im.height - oy) / unit)
im = im.crop([round(v) for v in (ox + x0 * unit, oy + y0 * unit, ox + x1 * unit, oy + y1 * unit)])
zoom = min(3, 1600 / max(im.size)) if max(im.size) < 1600 or o.area else 1
im = im.resize((round(im.width * zoom), round(im.height * zoom))); step = unit * zoom
every = 1 if step > 25 else 5
d = ImageDraw.Draw(im)
for axis, lo, hi in ((0, x0, x1), (1, y0, y1)):
    for i in range(math.ceil(lo), math.floor(hi) + 1):
        if i % every: continue
        p, c = (i - lo) * step, (220, 0, 0) if i % 5 == 0 else (0, 110, 255)
        d.line((p, 0, p, im.height) if axis == 0 else (0, p, im.width, p), fill=c)
        d.text((p + 3, 2) if axis == 0 else (3, p + 2), str(i), fill=(220, 0, 0), font_size=18)
im.save(o.out)
print(f"Wrote {o.out}: grid in {'metres' if o.origin else 'centimetres of paper'}")
