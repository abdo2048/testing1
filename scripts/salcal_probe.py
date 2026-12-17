# salatcalendar.com probe: never print Arabic to a cp1256 console, and compute each
# metadata boolean with its own search call (a dict keyed by regex text does not
# round-trip through escaping).
import re
import os

TMP = os.path.join(os.environ['TEMP'], 'p685')
raw = open(os.path.join(TMP, 'salcal.html'), 'rb').read()

try:
    text = raw.decode('utf-8')
    enc = 'utf-8'
except UnicodeDecodeError:
    text = raw.decode('cp1256', 'replace')
    enc = 'cp1256'

t = re.sub(r'(?is)<(script|style).*?</\1>', ' ', text)
t = re.sub(r'(?i)</(p|div|tr|h\d|li|table|td|option)>', '\n', t)
t = re.sub(r'(?s)<[^>]+>', ' ', t)
t = re.sub(r'&nbsp;?', ' ', t)
t = re.sub(r'[ \t\u00a0]+', ' ', t)
t = '\n'.join(ln.strip() for ln in t.splitlines() if ln.strip())
open(os.path.join(TMP, 'salcal_clean2.txt'), 'w', encoding='utf-8').write(t)

opts = re.findall(r'(?is)<option[^>]*>(.*?)</option>', text)
sel_names = re.findall(r'(?is)<select[^>]*name="([^"]*)"', text)
open(os.path.join(TMP, 'salcal_opts.txt'), 'w', encoding='utf-8').write(
    'SELECT NAMES: ' + ' | '.join(sel_names) + '\n\nOPTIONS:\n' + '\n'.join(o.strip() for o in opts))

title = re.search(r'(?is)<title>(.*?)</title>', text)
desc = re.search(r'(?is)name=["\']description["\']\s+content=["\']([^"\']*)', text)
kw = re.search(r'(?is)name=["\']keywords["\']\s+content=["\']([^"\']*)', text)
lang = re.search(r'(?is)<html[^>]*lang=["\']([^"\']*)', text)
charset = re.search(r'(?i)charset=["\']?([\w-]+)', text[:4000])

lines = [
    'encoding chosen: ' + enc,
    'title: ' + (title.group(1).strip()[:120] if title else '(none)'),
    'charset declared: ' + (charset.group(1) if charset else '(none)'),
    'html lang: ' + (lang.group(1) if lang else '(none)'),
    'description len: ' + str(len(desc.group(1)) if desc else 0),
    'keywords len: ' + str(len(kw.group(1)) if kw else 0),
    'visible text chars: ' + str(len(t)),
    'arabic letters: ' + str(len(re.findall('[\u0600-\u06ff]', t))),
    'select count: ' + str(len(sel_names)),
    'option count: ' + str(len(opts)),
    'has table: ' + str(bool(re.search(r'(?i)<table', text))),
    'has ajax/fetch: ' + str(bool(re.search(r'(?i)fetch\(|XMLHttpRequest', text))),
    'php refs: ' + str(len(re.findall(r'[\w/]+\.php', text))),
]
open(os.path.join(TMP, 'salcal_probe.txt'), 'w', encoding='utf-8').write('\n'.join(lines))
print('\n'.join(lines))
