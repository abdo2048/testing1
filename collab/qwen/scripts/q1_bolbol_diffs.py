
# -*- coding: utf-8 -*-
"""Recompute Bolbol's ESA-validation differences from the paper's OWN stated times.
Clock subtraction only — no astronomy. Run: python3 collab/qwen/scripts/q1_bolbol_diffs.py"""
import re, json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]; OUT=ROOT/"collab/qwen/out"
t=(OUT/"bolbol_text.txt").read_text(encoding="utf-8")
# The validation table as stated in the paper (ESA time vs computed time).
rows=[
 ("Dhuhr","11:54:00","11:54:04.49","0:00:04.49"),
 ("Sunrise","05:23:00","05:27:26.85","0:04:26.85"),
 ("Sunset","18:25:00","18:20:42.13","0:05:42.13"),
 ("Asr","15:30:00","15:46:46.68","0:16:46.68"),
 ("Fajr","03:51:00","03:59:19.66","0:08:19.66"),
 ("Isha","19:47:00","19:48:49.32","0:01:49.32"),
]
def sec(s):
    p=s.split(":"); return int(p[0])*3600+int(p[1])*60+float(p[2])
out=[]
for name,esa,comp,claimed in rows:
    d=sec(comp)-sec(esa); c=sec(claimed)
    out.append({"prayer":name,"esa":esa,"computed":comp,"claimed_diff":claimed,
                "recomputed_diff_s":round(d,2),"claimed_diff_s":round(c,2),
                "consistent":abs(d-c)<0.5})
(OUT/"bolbol_validation_diffs.json").write_text(json.dumps(out,ensure_ascii=False,indent=1),encoding="utf-8")
for r in out: print(r["prayer"], "recomputed",r["recomputed_diff_s"],"claimed",r["claimed_diff_s"],"OK" if r["consistent"] else "MISMATCH")
