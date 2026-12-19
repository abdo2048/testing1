
# -*- coding: utf-8 -*-
import gzip,csv,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[3]; OUT=ROOT/"collab/qwen/out"; OUT.mkdir(exist_ok=True)
CARD1={
 'القاهرة':{'fajr':'05:18','sunrise':'06:51','dhuhr':'11:58','asr':'14:46','maghrib':'17:05','isha':'18:28'},
 'الاسكندرية':{'fajr':'05:25','sunrise':'06:58','dhuhr':'12:03','asr':'14:49','maghrib':'17:08','isha':'18:32'},
 'طنطا':{'fajr':'05:20','sunrise':'06:53','dhuhr':'11:59','asr':'14:46','maghrib':'17:05','isha':'18:28'},
 'اسيوط':{'fajr':'05:14','sunrise':'06:44','dhuhr':'11:58','asr':'14:53','maghrib':'17:12','isha':'18:33'},
 'اسوان':{'fajr':'05:03','sunrise':'06:31','dhuhr':'11:51','asr':'14:52','maghrib':'17:12','isha':'18:30'},
}
arch={}
with gzip.open(ROOT/"data/export/observations.csv.gz","rt",encoding="utf-8") as f:
    for r in csv.DictReader(f):
        if r["date"]=="2024-12-31" and r["city_key"] in CARD1: arch[r["city_key"]]=r
def m(s): h,mm=s.split(":"); return int(h)*60+int(mm)
cols=["fajr","sunrise","dhuhr","asr","maghrib","isha"]
tot=nz=0; res={}
for name in CARD1:
    a=arch[name]; diffs={c:m(CARD1[name][c])-m(a[c]) for c in cols}
    tot+=6; nz+=sum(1 for v in diffs.values() if v!=0); res[name]=diffs
json.dump({"date":"2024-12-31","source":"scripts/fb_card_check.mjs CARD1 (judge visual read)","values":tot,"nonzero":nz,"per_city":res},
          (OUT/"q7b_facebook.json").open("w",encoding="utf-8"),ensure_ascii=False,indent=1)
print("Q7b values",tot,"nonzero",nz)
