from PIL import Image
import sys, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = os.path.join(ROOT, "1447", "القاهرة2.jpg")
out = r"C:\Users\Ad2048\AppData\Local\Temp\opencode\ems"
os.makedirs(out, exist_ok=True)
im = Image.open(src)
print("size", im.size)

# full table box (estimated from downscaled view, scaled to original 2550x3579)
L, R = 60, 2200
T, B = 1090, 3330

bands = 4
h = (B - T) / bands
for i in range(bands):
    y0 = int(T + i * h) - (40 if i else 0)
    y1 = int(T + (i + 1) * h) + (40 if i < bands - 1 else 0)
    crop = im.crop((L, y0, R, y1))
    # upscale to width 1900
    w, hh = crop.size
    s = 1900 / w
    crop = crop.resize((int(w * s), int(hh * s)), Image.LANCZOS)
    p = os.path.join(out, f"band{i}.png")
    crop.save(p)
    print(p, crop.size)
