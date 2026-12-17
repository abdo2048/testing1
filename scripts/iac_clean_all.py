# Clean the saved IAC home page the same way as the article (it is plain UTF-8),
# so the "who is behind this site" facts can be quoted instead of guessed.
import re
import os

TMP = os.path.join(os.environ['TEMP'], 'p685')
for name in ['iac_home', 'salcal']:
    src = os.path.join(TMP, name + '.html')
    if not os.path.exists(src):
        print('missing', src)
        continue
    raw = open(src, 'rb').read()
    try:
        text = raw.decode('utf-8')
    except UnicodeDecodeError:
        text = raw.decode('cp1256', 'replace')
    t = re.sub(r'(?is)<(script|style).*?</\1>', ' ', text)
    t = re.sub(r'(?i)<br\s*/?>', '\n', t)
    t = re.sub(r'(?i)</(p|div|tr|h\d|li|table|td)>', '\n', t)
    t = re.sub(r'(?s)<[^>]+>', ' ', t)
    t = re.sub(r'&nbsp;?', ' ', t)
    t = re.sub(r'&[a-z]+;', ' ', t)
    t = re.sub(r'[ \t\u00a0]+', ' ', t)
    t = '\n'.join(ln.strip() for ln in t.splitlines())
    t = re.sub(r'\n{3,}', '\n\n', t)
    out = os.path.join(TMP, name + '_clean.txt')
    open(out, 'w', encoding='utf-8').write(t)
    print(name, 'chars', len(t), 'arabic', len(re.findall(r'[\u0600-\u06ff]', t)))
