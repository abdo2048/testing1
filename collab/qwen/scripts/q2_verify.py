
# -*- coding: utf-8 -*-
"""QWEN Q2 verify: raw one-day jump magnitudes for each detected event.
raw_jump = (x[t]-x[t-1]) - median(local daily diffs in +-10d, excl t). No astronomy."""
import gzip,csv,json,datetime,collections
from pathlib import Path
import numpy as np
ROOT=Path(__file__).resolve().parents[3]; OUT=ROOT/"collab/qwen/out"
COLS=["fajr","sunrise","dhuhr","asr","maghrib","isha"]
def mins(s):
    h,m=s.split(":"); return int(h)*60+int(m)
data=collections.defaultdict(dict)
with gzip.open(ROOT/"data/export/observations.csv.gz","rt",encoding="utf-8") as f:
    for r in csv.DictReader(f):
        try: data[r["city_key"]][r["date"]]=[mins(r[c]) for c in COLS]
        except: pass
ev=json.load(open(OUT/"q2_events.json",encoding="utf-8"))
for e in ev:
    dd=data[e["city"]]; ds=sorted(dd); t=ds.index(e["date"])
    raw={}
    for j,c in enumerate(COLS):
        if c not in e["step"]: continue
        x=np.array([dd[d][j] for d in ds],float)
        d=np.diff(x); loc=[d[k] for k in range(max(0,t-10),min(len(d),t+10)) if k!=t-1]
        rate=float(np.median(loc)) if loc else 0.0
        raw[c]=round(float((x[t]-x[t-1])-rate),2)
    e["raw_jump"]=raw
(OUT/"q2_events_verified.json").write_text(json.dumps(ev,ensure_ascii=False,indent=1),encoding="utf-8")
print("verified",len(ev),"events")
for e in ev:
    if e["date"] in ("2023-05-03","2024-01-01","2022-06-01") and e["city"] in ("رشيد الجديدة","الحمام","منوف","شرق العوينات","رفح الجديدة"):
        print(" ",e["date"],e["city"],"detrended",e["step"],"raw_jump",e["raw_jump"])
