
# -*- coding: utf-8 -*-
"""QWEN Q5: is one national angle the right shape? STATISTICS ONLY, no astronomy.
Solar-noon proxy = the archive's own Dhuhr column. Latitude proxy = summer day
length (Maghrib-Sunrise). Longitude proxy = winter Dhuhr. All differences are
DST-invariant. Run: python3 collab/qwen/scripts/q5_angle_shape.py"""
import gzip,csv,json,datetime,collections
from pathlib import Path
import numpy as np
ROOT=Path(__file__).resolve().parents[3]; OUT=ROOT/"collab/qwen/out"; OUT.mkdir(exist_ok=True)
COLS=["fajr","sunrise","dhuhr","asr","maghrib","isha"]
def mins(s):
    try: h,m=s.split(":"); return int(h)*60+int(m)
    except: return None
data=collections.defaultdict(dict)
with gzip.open(ROOT/"data/export/observations.csv.gz","rt",encoding="utf-8") as f:
    for r in csv.DictReader(f):
        if r["date"][:4]=="2022": continue
        v=[mins(r[c]) for c in COLS]
        if all(x is not None for x in v): data[r["city_key"]][r["date"]]=v
DLsum={}; wDhuhr={}; dF={}; dI={}
for c,dd in data.items():
    jun=[dd[d][4]-dd[d][1] for d in dd if d[5:7]=="06" and 15<=int(d[8:10])<=25]
    dec=[dd[d][2] for d in dd if d[5:7]=="12"]
    DLsum[c]=float(np.median(jun)); wDhuhr[c]=float(np.median(dec))
    dF[c]={d:dd[d][2]-dd[d][0] for d in dd}
    dI[c]={d:dd[d][5]-dd[d][2] for d in dd}
cities=sorted(data)
pairs=[]
for i,a in enumerate(cities):
    for b in cities[i+1:]:
        if abs(DLsum[a]-DLsum[b])<=1.0 and abs(wDhuhr[a]-wDhuhr[b])>=8:
            common=sorted(set(dF[a])&set(dF[b]))
            if len(common)<200: continue
            diff=np.array([dF[a][d]-dF[b][d] for d in common],float)
            doy=np.array([datetime.date.fromisoformat(d).timetuple().tm_yday for d in common],float)
            slope=float(np.polyfit(doy,diff,1)[0])*100
            pairs.append({"a":a,"b":b,"dDL":round(DLsum[a]-DLsum[b],2),"dwD":round(wDhuhr[a]-wDhuhr[b],1),
                          "n":len(common),"mean":round(float(diff.mean()),2),"std":round(float(diff.std()),2),
                          "max":round(float(np.abs(diff).max()),1),"slope_per100d":round(slope,3)})
pairs.sort(key=lambda p:-abs(p["slope_per100d"]))
(OUT/"q5_pairs.json").write_text(json.dumps(pairs,ensure_ascii=False,indent=1),encoding="utf-8")
bydate=collections.defaultdict(dict)
for c in cities:
    for d,v in dF[c].items(): bydate[d][c]=v
bins=collections.defaultdict(list)
for c in cities: bins[round(DLsum[c])].append(c)
binstd=[]; citydev=collections.defaultdict(list)
for d,cc in bydate.items():
    for b,mem in bins.items():
        present=[c for c in mem if c in cc]
        if len(present)<3: continue
        vals=np.array([cc[c] for c in present],float)
        med=float(np.median(vals)); binstd.append(float(np.std(vals)))
        for c in present: citydev[c].append(cc[c]-med)
binstd=np.array(binstd)
cityres={}
for c,rr in citydev.items():
    v=np.array(rr)
    cityres[c]={"mean_dev_from_bin":round(float(v.mean()),2),"std_dev":round(float(v.std()),2),"n":len(v)}
(OUT/"q5_city_bindev.json").write_text(json.dumps(cityres,ensure_ascii=False,indent=1),encoding="utf-8")
summary={"n_cities":len(cities),"n_pairs":len(pairs),
 "pair_std_median":round(float(np.median([p["std"] for p in pairs])),2) if pairs else None,
 "pair_abs_slope_median":round(float(np.median([abs(p["slope_per100d"]) for p in pairs])),3) if pairs else None,
 "pair_abs_slope_max":round(float(max(abs(p["slope_per100d"]) for p in pairs)),3) if pairs else None,
 "within_bin_std_median":round(float(np.median(binstd)),2),"within_bin_std_p90":round(float(np.percentile(binstd,90)),2),
 "cities_abs_bindev_gt2":[c for c in cityres if abs(cityres[c]["mean_dev_from_bin"])>2],
 "n_bins":len(bins)}
(OUT/"q5_summary.json").write_text(json.dumps(summary,ensure_ascii=False,indent=1),encoding="utf-8")
print("cities:",len(cities),"pairs:",len(pairs))
print("pair std median:",summary["pair_std_median"],"| |slope| median:",summary["pair_abs_slope_median"],"max:",summary["pair_abs_slope_max"])
print("within-bin std median:",summary["within_bin_std_median"],"p90:",summary["within_bin_std_p90"],"bins:",summary["n_bins"])
print("cities |bin dev|>2:",summary["cities_abs_bindev_gt2"])
for p in pairs[:6]: print("  ",p["a"],p["b"],"dDL",p["dDL"],"dwD",p["dwD"],"std",p["std"],"slope",p["slope_per100d"])
