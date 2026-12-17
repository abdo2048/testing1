# The saved page is plain UTF-8. The earlier confusion came from a heuristic that
# preferred cp1256 because double-encoded text yields MORE "Arabic" codepoints --
# which is the corruption, not the content. Correct path: decode UTF-8, strip markup.
import re
import os

SRC = os.path.join(os.environ['TEMP'], 'p685', 'iac_salat.html')
OUT = os.path.join(os.environ['TEMP'], 'p685', 'iac_salat_clean.txt')

raw = open(SRC, 'rb').read()
text = raw.decode('utf-8')

t = re.sub(r'(?is)<(script|style).*?</\1>', ' ', text)
t = re.sub(r'(?i)<br\s*/?>', '\n', t)
t = re.sub(r'(?i)</(p|div|tr|h\d|li|table)>', '\n', t)
t = re.sub(r'(?i)</td>', ' | ', t)
t = re.sub(r'(?s)<[^>]+>', '', t)
t = re.sub(r'&nbsp;?', ' ', t)
t = re.sub(r'&[a-z]+;', ' ', t)
t = re.sub(r'[ \t\u00a0]+', ' ', t)
t = '\n'.join(ln.strip() for ln in t.splitlines())
t = re.sub(r'\n{3,}', '\n\n', t)
open(OUT, 'w', encoding='utf-8').write(t)

print('chars:', len(t), '| arabic:', len(re.findall(r'[\u0600-\u06ff]', t)))
