from PIL import Image
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = os.path.join(ROOT, "1447", "القاهرة2.jpg")
out = r"C:\Users\Ad2048\AppData\Local\Temp\opencode\ems"
os.makedirs(out, exist_ok=True)
im = Image.open(src)

def crop(name, box, scale):
    c = im.crop(box)
    c = c.resize((int(c.width * scale), int(c.height * scale)), Image.LANCZOS)
    p = os.path.join(out, name); c.save(p); print(p, c.size)

# header + first 3 data rows, full width
crop("hdr.png", (60, 1090, 2100, 1420), 2.2)
# first 5 rows only, the time columns (right portion: maghrib..shuruq)
crop("r_early.png", (60, 1290, 2100, 1560), 3.0)
