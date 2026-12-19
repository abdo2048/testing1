
# -*- coding: utf-8 -*-
import gzip,csv,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]; OUT=ROOT/"collab/qwen/out"; OUT.mkdir(exist_ok=True)
em=json.load(open(ROOT/"data/emskaya_1447_cairo.json",encoding="utf-8"))
printed={r["date"]:r for r in em["rows"]}
arch={}
with gzip.open(ROOT/"data/export/observations.csv.gz","rt",encoding="utf-8") as f:
    for r in csv.DictReader(f):
        if r["city_key"]=="القاهرة" and r["date"] in printed: arch[r["date"]]=r
def m(s): h,mm=s.split(":"); return int(h)*60+int(mm)
cols=["fajr","sunrise","dhuhr","asr","maghrib","isha"]
pmap={"fajr":"fajr","sunrise":"shuruq","dhuhr":"dhuhr","asr":"asr","maghrib":"maghrib","isha":"isha"}
res={"city":"القاهرة","source":em["source"],"window":[em["hijriDay1"],"2026-03-19"],"n_dates":len(printed),"columns":{}}
tot=nz=0
for c in cols:
    ds=[m(printed[d][pmap[c]])-m(arch[d][c]) for d in sorted(printed) if d in arch]
    tot+=len(ds); nz+=sum(1 for x in ds if x!=0)
    res["columns"][c]={"n":len(ds),"min":min(ds),"max":max(ds),"mean":round(sum(ds)/len(ds),3),"nonzero":sum(1 for x in ds if x!=0)}
res["total_values"]=tot; res["nonzero_total"]=nz
(OUT/"q7_margin.json").write_text(json.dumps(res,ensure_ascii=False,indent=1),encoding="utf-8")
print("Q7 values",tot,"nonzero",nz)
