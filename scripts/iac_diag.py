# Diagnostic: why did the mojibake repair leave 8420 pairs?
import re
import os

RAW = os.path.join(os.environ['TEMP'], 'p685', 'iac_salat_u8.html')
html = open(RAW, encoding='utf-8').read()

i = html.find('\u0637\u00b9')
print('first mojibake index:', i)
snip = html[i:i + 40]
print('repr:', repr(snip))
print('codepoints:', [hex(ord(c)) for c in snip])

try:
    b = snip.encode('cp1256')
    print('encoded ok:', b)
    print('as utf-8:', b.decode('utf-8'))
except Exception as e:
    print('FAILED:', type(e).__name__, e)

# how many chars in the whole doc are not encodable to cp1256?
bad = {}
for c in html:
    try:
        c.encode('cp1256')
    except UnicodeEncodeError:
        bad[c] = bad.get(c, 0) + 1
print('non-cp1256 chars:', {hex(ord(k)): v for k, v in list(bad.items())[:12]})
