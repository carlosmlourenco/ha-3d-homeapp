#!/usr/bin/env python3
"""Make the folder of the live panel, the same for every home. Copy it to /config/www/ in Home Assistant.

Usage: python3 build_live.py OUTPUT-FOLDER
"""
import hashlib, json, re, sys
from pathlib import Path

if len(sys.argv) != 2:
    sys.exit(__doc__)
assets, out = Path(__file__).resolve().parent.parent / "assets", Path(sys.argv[1])
read = lambda f: (assets / f).read_text(encoding="utf-8")
page = read("template.html")
page = page.replace("/*PALETTE*/", read("palette.css")).replace("/*TVCSS*/", read("tv.css"))
page = re.sub(r"<script>\s*/\*HOUSE\*/.*</script>", """<div id="toast" role="status" hidden></div><div id="msg" role="status" hidden><span id="msgt"></span><button id="msgb" hidden></button></div>
<style>#msg,#toast{position:fixed;z-index:20;left:50%;bottom:28px;transform:translateX(-50%);max-width:90vw;padding:14px 20px;border-radius:6px;background:var(--panel,#1b1e28);color:var(--ink);border:1px solid var(--line);display:flex;gap:18px;align-items:center}#toast{bottom:96px}#msg[hidden],#toast[hidden]{display:none}#msg button{padding:10px 18px;border-radius:6px;background:var(--ink);color:#111}</style>
<script>window.PANEL_VERSION='@VERSION@'</script><script src="live.js?v=@VERSION@"></script>""", page, flags=re.S)
page = page.replace('<head><meta charset="utf-8">', '<head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><meta name="mobile-web-app-capable" content="yes">')
files = {f: read(f) for f in ("live.js", "engine.js", "tv.js")}
version = hashlib.sha256("".join([page, *files.values()]).encode()).hexdigest()[:8]
out.mkdir(parents=True, exist_ok=True)
for name, text in {**files, "index.html": page.replace("@VERSION@", version), "version.json": json.dumps({"v": version})}.items():
    (out / name).write_text(text, encoding="utf-8")
print(f"Wrote {out} (version {version})")
