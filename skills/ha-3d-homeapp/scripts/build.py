#!/usr/bin/env python3
"""Join the page template, the 3D engine and one house file into a single HTML page.

Usage: python3 build.py my-house.js panel.html
"""
import sys
from pathlib import Path

if len(sys.argv) != 3:
    sys.exit(__doc__)
assets = Path(__file__).resolve().parent.parent / "assets"
house = Path(sys.argv[1]).read_text(encoding="utf-8")
if "window.HOUSE" not in house:
    sys.exit("The house file must start with: window.HOUSE = {")
page = (assets / "template.html").read_text(encoding="utf-8")
parts = {"/*PALETTE*/": "palette.css", "/*TVCSS*/": "tv.css", "/*ENGINE*/": "engine.js", "/*TVJS*/": "tv.js"}
for mark, text in [("/*HOUSE*/", house), *((m, (assets / f).read_text(encoding="utf-8")) for m, f in parts.items())]:
    page = page.replace(mark, text.replace("</script", "<\\/script"), 1)
Path(sys.argv[2]).write_text(page, encoding="utf-8")
print(f"Wrote {sys.argv[2]} ({len(page) // 1024} KB)")
