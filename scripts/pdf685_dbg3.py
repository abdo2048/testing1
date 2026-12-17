# -*- coding: utf-8 -*-
import re
from datetime import date, timedelta
SRC = r"C:\Users\Ad2048\AppData\Local\Temp\p685\all.txt"
DATE_RE = re.compile(r"^(\d{1,2})/(\d{1,2})/(\d{4})$")
GRP_RE = re.compile(r"\u202b([^\u202c]*)\u202c")
NUM_RE = re.compile(r"^\d{1,2}$")

def norm(s):
    return s.replace("\u202b\u202a", "\u202b").replace("\u202c\u202c", "\u202c")

txt = open(SRC, "rb").read().decode("utf-8", "replace")
rows = []
for pi, pg in enumerate(txt.split("\f")):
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
        rows.append({"p": pi + 1, "date": d, "label": " ".join(grp[-1].split())})

bad = []
for r in rows:
    y, m, d = (int(x) for x in r["date"].split("/"))
    try:
        date(y, m, d)
    except ValueError:
        bad.append(r)
L = ["total rows %d" % len(rows), "invalid dates %d" % len(bad)]
for b in bad[:40]:
    L.append("  p%-4d %-12s %s" % (b["p"], b["date"], b["label"]))
open(r"C:\Users\Ad2048\AppData\Local\Temp\p685\dbg3.txt", "w", encoding="utf-8").write("\n".join(L))
print("ok", len(bad))
