
# -*- coding: utf-8 -*-
"""QWEN Q2: per-city robust 4-harmonic detrend (statistical smoother, NOT a solar
model), DST removed arithmetically, window-mean step + persistence gate.
NO astronomy. Run: python3 collab/qwen/scripts/q2_changepoints.py"""
import gzip, csv, json, datetime, collections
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
        v=[mins(r[c]) for c in COLS]
        if all(x is not None for x in v): data[r["city_key"]][r["date"]]=v
W=14; THR=1.2; PERS=0.7; NH=4
def runs(ds):
    out=[]; cur=[ds[0]]
    for a,b in zip(ds,ds[1:]):
        if (datetime.date.fromisoformat(b)-datetime.date.fromisoformat(a)).days==1: cur.append(b)
        else: out.append(cur); cur=[b]
    out.append(cur); return out
def design(t):
    cols=[np.ones_like(t), t/365.0]
    for k in range(1,NH+1):
        cols += [np.sin(2*np.pi*k*t/365.25), np.cos(2*np.pi*k*t/365.25)]
    return np.column_stack(cols)
def hresid(t,x):
    A=design(t); m=np.ones(len(x),bool)
    for _ in range(5):
        c,_,_,_=np.linalg.lstsq(A[m],x[m],rcond=None); r=x-A@c
        s=np.std(r[m]) or 1.0; m=np.abs(r)<2.5*s
    return x-A@c
events=[]; dst=[]
for city,dd in data.items():
    for run in runs(sorted(dd)):
        if len(run)<4*W: continue
        t=np.array([(datetime.date.fromisoformat(d)-datetime.date.fromisoformat(run[0])).days for d in run],float)
        X=np.array([dd[d] for d in run],float)
        D=np.diff(X,axis=0); med=np.median(D,axis=1); off=np.zeros(len(run)); cum=0
        for i,mv in enumerate(med):
            if abs(mv)>45:
                j=int(round(mv/60))*60; cum+=j; dst.append({"city":city,"date":run[i+1],"jump":j})
            off[i+1]=cum
        Xc=X-off[:,None]
        cand=collections.defaultdict(dict)
        for j,c in enumerate(COLS):
            r=hresid(t,Xc[:,j]); n=len(r); cs=np.concatenate([[0],np.cumsum(r)])
            L=(cs[W:n-W+1]-cs[0:n-2*W+1])/W; R=(cs[2*W:n+1]-cs[W:n-W+1])/W
            st=R-L; a=np.abs(st)
            for i in np.where(a>THR)[0]:
                tt=W+i
                if tt<2*W or tt>n-2*W: continue
                lo=max(0,i-W); hi=min(len(a),i+W+1)
                if a[i]!=a[lo:hi].max(): continue
                lb=r[tt+5:min(n,tt+45)].mean()-r[max(0,tt-45):tt-5].mean()
                if abs(lb)<PERS*a[i] or lb*st[i]<=0: continue
                cand[tt][c]=round(float(st[i]),2)
        idxs=sorted(cand); merged=[]
        for tt in idxs:
            if merged and tt-merged[-1][0]<=W:
                for c,v in cand[tt].items():
                    if abs(v)>abs(merged[-1][1].get(c,0)): merged[-1][1][c]=v
            else: merged.append([tt,dict(cand[tt])])
        for tt,sig in merged:
            events.append({"city":city,"date":run[tt],"step":sig,"max":round(max(abs(v) for v in sig.values()),2)})
events.sort(key=lambda e:(e["date"],e["city"]))
(OUT/"q2_events.json").write_text(json.dumps(events,ensure_ascii=False,indent=1),encoding="utf-8")
(OUT/"q2_dst.json").write_text(json.dumps(dst,ensure_ascii=False,indent=1),encoding="utf-8")
bd=collections.defaultdict(list)
for e in events: bd[e["date"]].append(e)
shared=sorted(((d,len(v)) for d,v in bd.items() if len(v)>=5),key=lambda x:-x[1])
(OUT/"q2_shared.json").write_text(json.dumps([{"date":d,"n":n,"example":bd[d][0]["step"],"cities":[e["city"] for e in bd[d]]} for d,n in shared],ensure_ascii=False,indent=1),encoding="utf-8")
print("events:",len(events),"| DST:",len(dst),"| shared dates(>=5):",len(shared))
print("\nShared break dates (>=5 cities):")
for d,n in shared[:40]: print(f"  {d} n={n:3d} {bd[d][0]['step']}")
