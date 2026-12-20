from PIL import Image
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = os.path.join(ROOT, "sources", "esa-facebook")
out = r"C:\Users\Ad2048\AppData\Local\Temp\opencode\fb"
os.makedirs(out, exist_ok=True)

files = {
    "c1": "31-dec-2024 esa facebook.jpg",
    "c2": "14-dec-2026 esa facebooke.jpg",
}

for tag, name in files.items():
    p = os.path.join(src, name)
    im = Image.open(p)
    W, H = im.size
    print(tag, name, W, H)
    # whole table block (cities + headers)
    box = (int(0.03 * W), int(0.58 * H), int(0.78 * W), int(0.97 * H))
    c = im.crop(box)
    c = c.resize((int(c.width * 1.6), int(c.height * 1.6)), Image.LANCZOS)
    f = os.path.join(out, f"{tag}_table.png")
    c.save(f)
    print("  ->", f, c.size)
    # header boxes (dates)
    box2 = (int(0.02 * W), int(0.24 * H), int(0.80 * W), int(0.56 * H))
    d = im.crop(box2)
    f2 = os.path.join(out, f"{tag}_head.png")
    d.save(f2)
    print("  ->", f2, d.size)
