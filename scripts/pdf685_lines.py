# -*- coding: utf-8 -*-
import re
SRC = r"C:\Users\Ad2048\AppData\Local\Temp\p685\all.txt"
t = open(SRC, "rb").read().decode("utf-8", "replace")
pages = t.split("\f")
out = []
out.append("PAGES %d" % len(pages))
for pi in (0, 1, 400):
    pg = pages[pi]
    ls = [l for l in pg.splitlines() if l.strip()]
    out.append("\n==== page %d  (%d nonblank lines) ====" % (pi + 1, len(ls)))
    for l in ls[:14]:
        out.append(repr(l)[:400])
open(r"C:\Users\Ad2048\AppData\Local\Temp\p685\lines.txt", "w", encoding="utf-8").write("\n".join(out))
print("ok")
