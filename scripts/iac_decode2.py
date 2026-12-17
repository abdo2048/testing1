# Second pass: the saved HTML holds UTF-8 Arabic that was once decoded as
# cp1256, so every string reads as "ط¹ط±ط¨ظٹ" (mojibake). The repair is exact:
# encode the mojibake back to cp1256 bytes, then decode those bytes as UTF-8.
import re
import os

RAW = os.path.join(os.environ['TEMP'], 'p685', 'iac_salat_u8.html')
OUT = os.path.join(os.environ['TEMP'], 'p685', 'iac_salat_clean.txt')

html = open(RAW, encoding='utf-8').read()

MOJI = re.compile(r'[\u0600-\u06ff][\u0600-\u06ff\u00a0\u0640\u200c\u200d \u060c\u061b\u061f]*')


def fix(m):
    s = m.group(0)
    try:
        return s.encode('cp1256').decode('utf-8')
    except (UnicodeEncodeError, UnicodeDecodeError):
        return s


fixed = MOJI.sub(fix, html)
open(os.path.join(os.environ['TEMP'], 'p685', 'iac_salat_fixed.html'), 'w', encoding='utf-8').write(fixed)

t = re.sub(r'(?is)<(script|style).*?</\1>', ' ', fixed)
t = re.sub(r'(?i)<br\s*/?>', '\n', t)
t = re.sub(r'(?i)</(p|div|tr|h\d|li|table|td)>', '\n', t)
t = re.sub(r'(?s)<[^>]+>', ' ', t)
t = re.sub(r'&nbsp;?', ' ', t)
t = re.sub(r'&[a-z]+;', ' ', t)
t = re.sub(r'[ \t\u00a0]+', ' ', t)
t = '\n'.join(ln.strip() for ln in t.splitlines())
t = re.sub(r'\n{3,}', '\n\n', t)
open(OUT, 'w', encoding='utf-8').write(t)

arabic = len(re.findall(r'[\u0600-\u06ff]', t))
print('clean arabic letters:', arabic, '| chars:', len(t))
