# Re-decode the saved astronomycenter.net article correctly.
# The earlier web_digest.py pass produced mojibake, so Arabic cannot be quoted
# from it. This script tries the encodings that an Arabic site of that vintage
# actually uses, picks whichever yields the most Arabic letters, and dumps both
# readable text and a UTF-8 copy.
import re
import os

SRC = os.path.join(os.environ['TEMP'], 'p685', 'iac_salat.html')
OUT = os.path.join(os.environ['TEMP'], 'p685', 'iac_salat_u8.txt')
RAW = os.path.join(os.environ['TEMP'], 'p685', 'iac_salat_u8.html')

data = open(SRC, 'rb').read()

head = data[:2000].decode('latin-1', 'replace')
m = re.search(r'charset=([\w-]+)', head, re.I)
print('declared charset:', m.group(1) if m else 'none')

best = None
for enc in ['utf-8', 'windows-1256', 'cp1256', 'iso-8859-6']:
    try:
        t = data.decode(enc)
    except UnicodeDecodeError as e:
        print(f'{enc:14s} FAILED {e}')
        continue
    arabic = len(re.findall(r'[\u0600-\u06ff]', t))
    print(f'{enc:14s} ok  arabic-letters={arabic}')
    if best is None or arabic > best[1]:
        best = (enc, arabic, t)

enc, arabic, text = best
print('chosen:', enc, arabic)
open(RAW, 'w', encoding='utf-8').write(text)

# strip tags/scripts to plain text
t = re.sub(r'(?is)<(script|style).*?</\1>', ' ', text)
t = re.sub(r'(?i)<br\s*/?>', '\n', t)
t = re.sub(r'(?i)</(p|div|tr|h\d|li|table)>', '\n', t)
t = re.sub(r'(?s)<[^>]+>', ' ', t)
t = re.sub(r'&nbsp;?', ' ', t)
t = re.sub(r'&[a-z]+;', ' ', t)
t = re.sub(r'[ \t\u00a0]+', ' ', t)
t = '\n'.join(ln.strip() for ln in t.splitlines())
t = re.sub(r'\n{3,}', '\n\n', t)
open(OUT, 'w', encoding='utf-8').write(t)
print('wrote', OUT, len(t), 'chars')
