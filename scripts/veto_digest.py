# -*- coding: utf-8 -*-
"""Dig the provenance facts out of the saved Vetogate article HTML.

Never prints Arabic to the console (cp1256). Everything goes to a file.
"""
import re, os

TMP = r"C:\Users\Ad2048\AppData\Local\Temp\p685"
SRC = os.path.join(TMP, "veto_now.html")
OUT = os.path.join(TMP, "veto_meta.txt")

raw = open(SRC, "rb").read()
t = None
used = None
for enc in ("utf-8", "cp1256", "latin-1"):
    try:
        t = raw.decode(enc)
        used = enc
        break
    except Exception:
        continue

out = ["decoded with %s, chars=%d" % (used, len(t)), ""]

out.append("=== META ===")
for m in re.finditer(r"<meta[^>]+>", t, re.I):
    s = m.group(0)
    low = s.lower()
    if any(k in low for k in ("og:", "description", "article", "date", "author", "title", "time")):
        out.append("  " + re.sub(r"\s+", " ", s)[:300])

out.append("")
out.append("=== TITLE ===")
mt = re.search(r"<title[^>]*>(.*?)</title>", t, re.I | re.S)
out.append((mt.group(1) if mt else "").strip()[:300])

out.append("")
out.append("=== JSON-LD ===")
for m in re.finditer(r'<script[^>]*type="application/ld\+json"[^>]*>(.*?)</script>', t, re.I | re.S):
    blob = re.sub(r"\s+", " ", m.group(1)).strip()
    out.append("  " + blob[:1500])

out.append("")
out.append("=== .pdf / .xls LINKS ===")
for m in sorted(set(re.findall(r"https?://[^\"'\s<>]+\.(?:pdf|xlsx|xls|docx?)", t, re.I))):
    out.append("  " + m)

out.append("")
out.append("=== IFRAME / EMBED / OBJECT ===")
for m in sorted(set(re.findall(r"<(?:iframe|embed|object)[^>]+>", t, re.I))):
    out.append("  " + m[:300])

out.append("")
out.append("=== ANY 'drive.google' / 'docs' / 'embed' ===")
for m in sorted(set(re.findall(r"[^\"'\s<>]*(?:drive\.google|docs\.google|scribd|issuu|embed)[^\"'\s<>]*", t, re.I))):
    out.append("  " + m[:300])

# Body text: strip tags, keep the article prose so we can read the attribution
body = re.sub(r"(?is)<(script|style|noscript)[^>]*>.*?</\1>", " ", t)
body = re.sub(r"(?s)<[^>]+>", "\n", body)
body = re.sub(r"&nbsp;?", " ", body)
body = re.sub(r"&[a-z]+;", " ", body)
lines = [ln.strip() for ln in body.splitlines()]
lines = [ln for ln in lines if len(ln) > 25]
seen = set()
prose = []
for ln in lines:
    if ln in seen:
        continue
    seen.add(ln)
    prose.append(ln)

out.append("")
out.append("=== ARTICLE PROSE (deduped, len>25) ===")
out.extend(prose[:180])

open(OUT, "w", encoding="utf-8").write("\n".join(out))
print("wrote veto_meta.txt, %d prose lines, %d chars" % (len(prose), len("\n".join(out))))
