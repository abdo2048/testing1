
# -*- coding: utf-8 -*-
"""QWEN Q4: audit the hijri column. Pure data. Run: python3 collab/qwen/scripts/q4_hijri.py"""
import gzip,csv,json,collections
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]; OUT=ROOT/"collab/qwen/out"; OUT.mkdir(exist_ok=True)
hj={}; fa={}; multi=0
with gzip.open(ROOT/"data/export/observations.csv.gz","rt",encoding="utf-8") as f:
    rd=csv.reader(f); hdr=next(rd)
    di=hdr.index("date"); hi=hdr.index("hijri"); fi=hdr.index("fetched_at")
    for row in rd:
        d=row[di]; h=row[hi]; fd=row[fi][:10]
        if d in hj:
            if hj[d]!=h: multi+=1
        else: hj[d]=h
        fa.setdefault(d,set()).add(fd)
cnt=collections.Counter(hj.values()); modal=cnt.most_common(1)[0]
by_hj=collections.defaultdict(lambda:[0,collections.Counter()])
for d,h in hj.items():
    by_hj[h][0]+=1
    for fd in fa[d]: by_hj[h][1][fd]+=1
by_fa=collections.defaultdict(set)
for d in hj:
    for fd in fa[d]: by_fa[fd].add(hj[d])
trans=[{"date":d,"hijri":hj[d],"fetched":sorted(fa[d])} for d in sorted(hj) if hj[d]!=modal[0]]
rep={"dates_total":len(hj),"multi_city_hijri_dates":multi,"modal_hijri":modal[0],"modal_count":modal[1],
 "distinct_hijri":len(cnt),
 "hijri_values":[{"hijri":h,"n_dates":v[0],"fetched":dict(v[1])} for h,v in sorted(by_hj.items(),key=lambda x:-x[1][0])],
 "fetched_to_hijri":{f:sorted(s) for f,s in sorted(by_fa.items())},
 "transition_dates":trans}
(OUT/"q4_hijri.json").write_text(json.dumps(rep,ensure_ascii=False,indent=1),encoding="utf-8")
print("dates:",len(hj),"multi:",multi,"distinct hijri:",len(cnt),"modal:",modal)
for h,v in sorted(by_hj.items(),key=lambda x:-x[1][0])[:6]: print(f"  {v[0]:5d} {h!r} fetched={dict(v[1])}")
print("fetched->hijri:")
for f,s in sorted(by_fa.items()): print("  ",f,"n_hijri=",len(s))
print("transitions:",len(trans),"by year:",dict(sorted(collections.Counter(t['date'][:4] for t in trans).items())))
