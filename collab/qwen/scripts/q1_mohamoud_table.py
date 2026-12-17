
# -*- coding: utf-8 -*-
"""Reconstruct mohamoud_2017 Table 1.0 (p8) from word positions. No astronomy.
Run: python3 collab/qwen/scripts/q1_mohamoud_table.py"""
import json
from pathlib import Path
from pdfminer.high_level import extract_pages
from pdfminer.layout import LTTextLine, LTChar
ROOT=Path(__file__).resolve().parents[3]
PDF=ROOT/"some resources/mohamoud_2017.pdf"
OUT=ROOT/"collab/qwen/out"
rows=[]
for pno,page in enumerate(extract_pages(str(PDF))):
    if pno!=7: continue   # page 8 (1-based)
    H=page.height
    lines=[]
    def walk(o):
        if isinstance(o,LTTextLine):
            t=o.get_text().strip()
            if t: lines.append((round(H-o.y1,1),round(o.x0,1),t))
        elif hasattr(o,"__iter__"):
            for c in o: walk(c)
    walk(page)
    lines.sort()
    # group into visual rows by top proximity
    grouped=[]
    for top,x,t in lines:
        if grouped and abs(top-grouped[-1][0])<=3.0:
            grouped[-1][1].append((x,t))
        else:
            grouped.append([top,[(x,t)]])
    for top,cells in grouped:
        cells.sort()
        rows.append({"top":top,"cells":[t for _,t in cells]})
(OUT/"mohamoud_p8_lines.json").write_text(json.dumps(rows,ensure_ascii=False,indent=1),encoding="utf-8")
print("p8 visual rows:",len(rows))
for r in rows:
    print(r["top"]," | ".join(r["cells"])[:160])
