"""OCR the ESA Ramadan 1447 insakiyya (Cairo) cell by cell using the detected grid."""
import json, os, subprocess, sys
import numpy as np
from PIL import Image

SRC = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "1447", "القاهرة2.jpg")
TESS = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
TMP = r"C:\Users\Ad2048\AppData\Local\Temp\opencode\ems\cell.png"

# vertical grid lines (right edge = 2162, RTL table)
V = [80, 150, 231, 341, 428, 522, 611, 706, 795, 879, 963, 1052, 1141, 1233,
     1322, 1408, 1492, 1660, 1827, 1995, 2162]
# horizontal grid lines
H = [1248, 1315, 1388, 1460, 1532, 1605, 1677, 1750, 1823, 1895, 1968, 2040, 2113,
     2185, 2258, 2330, 2403, 2475, 2548, 2620, 2693, 2766, 2838, 2911, 2983, 3056,
     3128, 3201, 3274, 3346]

# cell spans (x0,x1) in RTL column order, index 0 = rightmost
COLS = list(zip(V[::-1][1:], V[::-1][:-1]))  # 20 cells right..left
# 0: day, 1: hijri, 2: greg, 3: feb/mar strip, 4..19: times
TIME_COLS = COLS[4:]
TIME_NAMES = ["maghrib", "isha", "suhoor", "imsak", "fajr", "shuruq", "dhuhr", "asr"]
assert len(TIME_COLS) == 16

DIGITS = "٠١٢٣٤٥٦٧٨٩"
AR2EN = str.maketrans("٠١٢٣٤٥٦٧٨٩", "0123456789")


def ocr(im, psm="7", lang="ara"):
    im.save(TMP)
    r = subprocess.run([TESS, TMP, "stdout", "-l", lang, "--psm", psm,
                        "-c", "tessedit_char_whitelist=" + DIGITS],
                       capture_output=True, text=True, encoding="utf8")
    return "".join(ch for ch in (r.stdout or "") if ch in DIGITS)


im = Image.open(SRC).convert("L")
rows = []
for ri in range(len(H) - 1):
    y0, y1 = H[ri], H[ri + 1]
    row = {}
    for ci, (x0, x1) in enumerate(COLS):
        if ci == 3:
            continue
        pad = 6
        c = im.crop((x0 + pad, y0 + pad, x1 - pad, y1 - pad))
        c = c.resize((c.width * 4, c.height * 4), Image.LANCZOS)
        a = np.array(c)
        a = np.where(a < 150, 0, 255).astype(np.uint8)
        c = Image.fromarray(a)
        box = Image.new("L", (c.width + 60, c.height + 60), 255)
        box.paste(c, (30, 30))
        key = "day" if ci == 0 else "hijri" if ci == 1 else "greg" if ci == 2 else None
        if key:
            row[key] = ocr(box)
        else:
            t = ci - 4
            row[TIME_NAMES[t // 2] + ("_h" if t % 2 == 0 else "_m")] = ocr(box)
    rows.append(row)
    print(ri + 1, row, flush=True)

out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "data", "emskaya_1447_cairo_ocr.json")
json.dump(rows, open(out, "w", encoding="utf8"), ensure_ascii=False, indent=1)
print("wrote", out)
