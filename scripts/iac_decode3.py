# Third pass. The blog text was UTF-8 that got decoded as cp1256, which spreads each
# Arabic letter across two characters: "ط" (U+0637) plus the Latin-1 byte "(U+00B9).
# So a broken run is Arabic letters INTERLEAVED with U+0080..U+00FF, and my previous
# pattern (Arabic-only) split every run in half and repaired nothing. This pass treats
# the whole U+0080..U+06FF region as one run and re-decodes it.
import re
import os

RAW = os.path.join(os.environ['TEMP'], 'p685', 'iac_salat_u8.html')
OUT = os.path.join(os.environ['TEMP'], 'p685', 'iac_salat_clean.txt')

html = open(RAW, encoding='utf-8').read()

RUN = re.compile(r'[\u0080-\u06ff](?:[\u0080-\u06ff\s\u060c\u061b\u061f\u0640]*[\u0080-\u06ff])?')


def fix(m):
    s = m.group(0)
    try:
        return s.encode('cp1256').decode('utf-8')
    except (UnicodeEncodeError, UnicodeDecodeError):
        return s


fixed = RUN.sub(fix, html)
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
mojibake = len(re.findall(r'[\u0637\u0638][\u0080-\u00ff]', t))
print('arabic letters:', arabic, '| residual mojibake pairs:', mojibake, '| chars:', len(t))
