# -*- coding: utf-8 -*-
import re
SRC = r"C:\Users\Ad2048\AppData\Local\Temp\p685\all.txt"
DATE_RE = re.compile(r"^(\d{1,2})/(\d{1,2})/(\d{4})$")
GRP_RE = re.compile(r"\u202b([^\u202c]*)\u202c")
NUM_RE = re.compile(r"^\d{1,2}$")

def norm(s):
    return s.replace("\u202b\u202a", "\u202b").replace("\u202c\u202c", "\u202c")

txt = open(SRC, "rb").read().decode("utf-8", "replace")
lines = [l for l in txt.split("\f")[0].splitlines() if l.strip()]
L = []
for line in lines[2:6]:
    s = norm(line)
    grp = [g.strip() for g in GRP_RE.findall(s)]
    L.append("GROUPS %d: %r" % (len(grp), grp))
    d = grp[0]
    L.append("  d=%r  DATE_RE=%s  hash=%s" % (d, bool(DATE_RE.match(d)), bool(re.fullmatch(r"#+", d))))
    middle = grp[1:-1]
    nums = [int(t) for g in middle for t in g.split() if NUM_RE.match(t)]
    L.append("  nums(%d)=%s  label=%r" % (len(nums), nums, grp[-1]))
open(r"C:\Users\Ad2048\AppData\Local\Temp\p685\dbg.txt", "w", encoding="utf-8").write("\n".join(L))
print("ok")
