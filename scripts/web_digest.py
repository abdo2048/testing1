# -*- coding: utf-8 -*-
"""Decode windows-1256 pages saved from the web to UTF-8 text + extract links."""
import re, html, os, sys

TMP = r"C:\Users\Ad2048\AppData\Local\Temp\p685"

def load(name):
    raw = open(os.path.join(TMP, name), "rb").read()
    for enc in ("utf-8", "cp1256", "latin-1"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", "replace")

def strip(h):
    h = re.sub(r"(?is)<(script|style|noscript)[^>]*>.*?</\1>", " ", h)
    h = re.sub(r"(?is)<br\s*/?>", "\n", h)
    h = re.sub(r"(?is)</(p|div|tr|li|h[1-6]|td)>", "\n", h)
    h = re.sub(r"(?s)<[^>]+>", " ", h)
    h = html.unescape(h)
    h = re.sub(r"[ \t\u00a0]+", " ", h)
    h = re.sub(r"\n\s*\n+", "\n", h)
    return h.strip()

def links(h, base):
    out = []
    for m in re.finditer(r'(?is)<a[^>]+href=["\']([^"\']+)["\'][^>]*>(.*?)</a>', h):
        href, txt = m.group(1), strip(m.group(2))
        out.append((href.strip(), txt[:90]))
    return out

jobs = [("iac_salat.html", "iac_salat.txt"), ("iac_home.html", "iac_home.txt"), ("salcal.html", "salcal.txt")]
for src, dst in jobs:
    h = load(src)
    txt = strip(h)
    L = [txt, "", "==== LINKS ===="]
    seen = set()
    for href, t in links(h, ""):
        if href in seen:
            continue
        seen.add(href)
        L.append("%-70s %s" % (href, t))
    open(os.path.join(TMP, dst), "w", encoding="utf-8").write("\n".join(L))
    print(dst, len(txt), "chars", len(seen), "links")
