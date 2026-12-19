
# -*- coding: utf-8 -*-
import gzip,csv,json,datetime,collections,statistics
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]; OUT=ROOT/"collab/qwen/out"; OUT.mkdir(exist_ok=True)
def m(s): h,mm=s.split(":"); return int(h)*60+int(mm)
allv=[];fri=[];non=[];pc=collections.defaultdict(list)
with gzip.open(ROOT/"data/export/observations.csv.gz","rt",encoding="utf-8") as f:
    for r in csv.DictReader(f):
        if r["date"][:4]!="2027": continue
        d=m(r["dhuhr"])-(m(r["sunrise"])+m(r["maghrib"]))/2
        allv.append(d); pc[r["city_key"]].append(d)
        (fri if datetime.date.fromisoformat(r["date"]).weekday()==4 else non).append(d)
res={"n":len(allv),"mean":round(statistics.mean(allv),3),"median":round(statistics.median(allv),3),
 "stdev":round(statistics.pstdev(allv),3),"min":min(allv),"max":max(allv),
 "hist":{str(k):v for k,v in sorted(collections.Counter(round(x) for x in allv).items())},
 "friday":{"n":len(fri),"mean":round(statistics.mean(fri),3),"median":round(statistics.median(fri),3)},
 "nonfriday":{"n":len(non),"mean":round(statistics.mean(non),3),"median":round(statistics.median(non),3)},
 "n_cities":len(pc),"per_city_median_min":round(min(statistics.median(v) for v in pc.values()),2),
 "per_city_median_max":round(max(statistics.median(v) for v in pc.values()),2),
 "cities_abs_median_ge1":[c for c,v in pc.items() if abs(statistics.median(v))>=1]}
(OUT/"x2_dhuhr_midpoint.json").write_text(json.dumps(res,ensure_ascii=False,indent=1),encoding="utf-8")
print("X2",{k:res[k] for k in ["n","mean","median","stdev","min","max"]})
