
# -*- coding: utf-8 -*-
"""QWEN Q1 source extraction. Run: python3 collab/qwen/scripts/q1_extract_sources.py
Stdlib + pdfminer.six (ships with pdfplumber). No astronomy. UTF-8 outputs only."""
import json, re, zipfile
from pathlib import Path
ROOT = Path(__file__).resolve().parents[3]
RES = ROOT/"some resources"; OUT = ROOT/"collab/qwen/out"; OUT.mkdir(exist_ok=True)
def pdf_text(path):
    try:
        import pdfplumber
        with pdfplumber.open(path) as pdf:
            return [(i+1,p.extract_text() or "") for i,p in enumerate(pdf.pages)]
    except ImportError:
        from pdfminer.high_level import extract_text
        from pdfminer.pdfparser import PDFParser
        from pdfminer.pdfdocument import PDFDocument
        from pdfminer.pdfpage import PDFPage
        n=len(list(PDFPage.create_pages(PDFDocument(PDFParser(open(path,"rb"))))))
        return [(i+1, extract_text(str(path), page_numbers=[i])) for i in range(n)]
def docx_text(path):
    with zipfile.ZipFile(path) as z:
        xml=z.read("word/document.xml").decode("utf-8")
    xml=re.sub(r"</w:p>","\n",xml); return re.sub(r"<[^>]+>","",xml)
def hits(text, pats, ctx=140):
    out=[]
    for pat in pats:
        for m in re.finditer(pat, text, re.I):
            a=max(0,m.start()-ctx); b=min(len(text),m.end()+ctx)
            out.append({"pat":pat,"at":m.start(),"ctx":text[a:b].replace("\n"," ")})
    return out
report={}
bol=docx_text(RES/"Saad Zaki Bolbol_prayer times.docx")
(OUT/"bolbol_text.txt").write_text(bol,encoding="utf-8")
report["bolbol_docx"]=hits(bol,[r"19\.5",r"17\.5",r"\b19\b",r"\b18\b",r"\b17\b",r"angle",r"Asr",r"shadow",r"round",r"Survey",r"Authority",r"Egyptian General"])
bp=pdf_text(RES/"Saad Zaki Bolbol_pdf.pdf")
(OUT/"bolbol_pdf_text.txt").write_text("\n".join(f"[p{i}]\n{t}" for i,t in bp),encoding="utf-8")
report["bolbol_pdf_pages"]=len(bp)
mp=pdf_text(RES/"mohamoud_2017.pdf")
(OUT/"mohamoud_2017_text.txt").write_text("\n".join(f"[p{i}]\n{t}" for i,t in mp),encoding="utf-8")
mh=[]
for i,t in mp:
    for h in hits(t,[r"Egypt",r"19\.5",r"17\.5",r"Table\s*1",r"praytimes",r"PrayTimes",r"References"]):
        h["page"]=i; mh.append(h)
report["mohamoud_2017"]=mh; report["mohamoud_pages"]=len(mp)
ar_pats=[r"زاوية",r"درج[ةه]",r"19\.5",r"17\.5",r"١٩",r"١٧",r"احتياط",r"تقريب",r"أقرب دقيق",r"الفجر الصادق"]
eh={}
for f in sorted(RES.glob("*.html")):
    raw=f.read_text(encoding="utf-8",errors="replace")
    txt=re.sub(r"<script[\s\S]*?</script>"," ",raw); txt=re.sub(r"<style[\s\S]*?</style>"," ",txt)
    txt=re.sub(r"<[^>]+>"," ",txt); txt=re.sub(r"\s+"," ",txt)
    hh=hits(txt,ar_pats); eh[f.name]={"len":len(txt),"n_hits":len(hh),"hits":hh[:60]}
report["esa_html"]=eh
(OUT/"esa_html_hits.json").write_text(json.dumps(eh,ensure_ascii=False,indent=1),encoding="utf-8")
oc={}
for f in sorted(RES.glob("*_text.md")):
    t=f.read_text(encoding="utf-8",errors="replace")
    hh=hits(t,[r"١٩",r"١٧",r"19\.5",r"17\.5",r"درج[ةه]",r"خمس دقائق",r"احتياط",r"تقريب",r"أقرب دقيق",r"الفجر الصادق",r"١٨"])
    oc[f.name]={"len":len(t),"n_hits":len(hh),"hits":hh[:80]}
report["ocr_companions"]=oc
(OUT/"ocr_companion_hits.json").write_text(json.dumps(oc,ensure_ascii=False,indent=1),encoding="utf-8")
(OUT/"q1_source_hits.json").write_text(json.dumps(report,ensure_ascii=False,indent=1),encoding="utf-8")
print("Q1 extraction done:", {k:(len(v) if isinstance(v,(list,dict)) else v) for k,v in report.items()})
