# -*- coding: utf-8 -*-
import re, json
from datetime import date, timedelta
from collections import Counter

SRC = r"C:\Users\Ad2048\AppData\Local\Temp\p685\all.txt"
DATE_RE = re.compile(r"^(\d{1,2})/(\d{1,2})/(\d{4})$")
GRP_RE = re.compile(r"\u202b([^\u202c]*)\u202c")
NUM_RE = re.compile(r"^\d{1,2}$")

def norm(s):
    return s.replace("\u202b\u202a", "\u202b").replace("\u202c\u202c", "\u202c")

txt = open(SRC, "rb").read().decode("utf-8", "replace")
rows = []
for pg in txt.split("\f"):
    for line in pg.splitlines():
        if not line.strip():
            continue
        grp = [g.strip() for g in GRP_RE.findall(norm(line))]
        if len(grp) < 3:
            continue
        d = grp[0]
        if not DATE_RE.match(d):
            continue
        nums = [int(t) for g in grp[1:-1] for t in g.split() if NUM_RE.match(t)]
        if len(nums) != 12:
            continue
        rows.append({"date": d, "label": " ".join(grp[-1].split()), "nums": nums})

L = ["parsed rows %d" % len(rows)]
run = [r for r in rows if r["label"] == "القاهرة"]
L.append("cairo printed rows %d" % len(run))
L.append("first 3 %s" % [r["date"] for r in run[:3]])
L.append("last 3 %s" % [r["date"] for r in run[-3:]])
# check monotonic + gaps
prev = None
gaps = []
for r in run:
    y, m, d = (int(x) for x in r["date"].split("/"))
    cur = date(y, m, d)
    if prev and cur != prev + timedelta(days=1):
        gaps.append((prev.isoformat(), cur.isoformat()))
    prev = cur
L.append("printed gaps %d %s" % (len(gaps), gaps[:10]))
L.append("type check %s" % type(date(2027, 1, 1)))
L.append("truthiness %s" % bool(date(2027, 1, 1)))
open(r"C:\Users\Ad2048\AppData\Local\Temp\p685\dbg2.txt", "w", encoding="utf-8").write("\n".join(L))
print("ok")
