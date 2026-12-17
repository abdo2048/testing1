# -*- coding: utf-8 -*-
"""Structural inspection of 685.pdf (the alleged ESA 2027 table).

Everything is written to files, never to the console, because pwsh's code page
cannot print RTL marks. Read the outputs with the editor/read tool.
"""
import re, sys, json, os

SRC = r"C:\Users\Ad2048\AppData\Local\Temp\p685\all.txt"
OUT = r"C:\Users\Ad2048\AppData\Local\Temp\p685"

t = open(SRC, "rb").read().decode("utf-8", "replace")
pages = t.split("\f")

lines_out = []
lines_out.append("pages=%d chars=%d hashes=%d" % (len(pages), len(t), t.count("#")))
lines_out.append("")

# --- 1. what ARE the hash characters? show the context of the first few
idx = [m.start() for m in re.finditer("#", t)][:6]
for i in idx:
    lines_out.append("HASH CTX %r" % t[max(0, i - 70):i + 70])
lines_out.append("")

# --- 2. page 1 verbatim with codepoints
p1 = pages[0]
lines_out.append("=== PAGE 1 RAW (repr) ===")
for ln in p1.splitlines():
    if ln.strip():
        lines_out.append(repr(ln))
lines_out.append("")

# --- 3. how many rows / dates per page, and does row count vary
date_re = re.compile(r"(\d{1,2})/(\d{1,2})/(\d{4})")
rowcounts = []
for i, pg in enumerate(pages):
    rowcounts.append(len(date_re.findall(pg)))
lines_out.append("=== ROWS PER PAGE ===")
lines_out.append("total dates=%d" % sum(rowcounts))
lines_out.append("distinct per-page counts=%s" % sorted(set(rowcounts)))
from collections import Counter
lines_out.append("histogram=%s" % sorted(Counter(rowcounts).items()))
lines_out.append("")

# --- 4. city label frequency (Arabic strings at line ends)
city_re = re.compile(r"[\u0621-\u064A\u0640][\u0621-\u064A\u0640\s]{2,30}")
cities = Counter()
for pg in pages:
    for ln in pg.splitlines():
        if date_re.search(ln):
            m = city_re.findall(ln)
            if m:
                cities[m[-1].strip()] += 1
lines_out.append("=== CANDIDATE CITY LABELS (top 120) ===")
for k, v in cities.most_common(120):
    lines_out.append("%6d  %s" % (v, k))
lines_out.append("")
lines_out.append("distinct labels=%d" % len(cities))

open(os.path.join(OUT, "inspect.txt"), "w", encoding="utf-8").write("\n".join(lines_out))
print("wrote inspect.txt")
