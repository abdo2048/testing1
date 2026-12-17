#!/usr/bin/env python
"""Build the git-friendly copy of the photographed 1447 sheets.

    python scripts/compress_1447.py [--src 1447] [--dst data/scan/1447]

The eighty-one photographs in `1447/` are 2550x3579 RGB at about 2.8 MB each,
which is 224 MB for a set of black-on-white table pages. Git is a poor place
for that, and GitHub is a poor place for it too.

So the originals stay on the dataset owner's disk and are never committed. What
is committed is this derivative: greyscale, half linear resolution, JPEG quality
85. Measured over the whole set it is about 29 MB, roughly an eighth of the
original, and the table is still readable at that size — the digits and the
column rules are wide, not hairline. If you want to check that claim, open a
file in `data/scan/1447/` and read a row against `data/esa.sqlite`.

Grey rather than colour on purpose: the page is grey text on white paper, so the
colour channels carry nothing but sensor noise and compression artefacts.

The derivative is a *reading copy*. Any figure quoted in a claim card must be
traceable to the original photograph, which is where the provenance lives.
"""

import argparse
import json
import os
import sys

from PIL import Image

IMAGE_EXT = (".jpg", ".jpeg", ".png")


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    root = os.path.dirname(here)
    ap = argparse.ArgumentParser()
    ap.add_argument("--src", default=os.path.join(root, "1447"))
    ap.add_argument("--dst", default=os.path.join(root, "data", "scan", "1447"))
    ap.add_argument("--scale", type=float, default=0.5)
    ap.add_argument("--quality", type=int, default=85)
    args = ap.parse_args()

    if not os.path.isdir(args.src):
        sys.exit("no source directory: %s" % args.src)
    os.makedirs(args.dst, exist_ok=True)

    names = sorted(
        n for n in os.listdir(args.src) if n.lower().endswith(IMAGE_EXT)
    )
    if not names:
        sys.exit("no images in %s" % args.src)

    manifest = []
    total_in = total_out = 0
    for i, name in enumerate(names, 1):
        src = os.path.join(args.src, name)
        dst_name = os.path.splitext(name)[0] + ".jpg"
        dst = os.path.join(args.dst, dst_name)

        im = Image.open(src).convert("L")
        w, h = im.size
        small = im.resize((int(w * args.scale), int(h * args.scale)), Image.LANCZOS)
        small.save(dst, "JPEG", quality=args.quality, optimize=True, progressive=True)

        size_in, size_out = os.path.getsize(src), os.path.getsize(dst)
        total_in += size_in
        total_out += size_out
        manifest.append({
            "source": name,
            "derivative": dst_name,
            "source_bytes": size_in,
            "derivative_bytes": size_out,
            "source_size": [w, h],
            "derivative_size": list(small.size),
        })
        if i % 20 == 0 or i == len(names):
            print("  %3d/%d  %.1f MB written" % (i, len(names), total_out / 1048576))

    meta = {
        "note": (
            "Greyscale half-resolution JPEG q%d derivatives of the photographed "
            "Ramadan 1447 sheets in 1447/. The originals are NOT in git. Any "
            "quoted figure must be traceable to the original photograph."
            % args.quality
        ),
        "scale": args.scale,
        "quality": args.quality,
        "mode": "L",
        "count": len(manifest),
        "total_source_bytes": total_in,
        "total_derivative_bytes": total_out,
        "files": manifest,
    }
    with open(os.path.join(args.dst, "manifest.json"), "w", encoding="utf-8", newline="\n") as f:
        json.dump(meta, f, ensure_ascii=False, indent=1)

    print("\n%d images  %.1f MB -> %.1f MB (%.0f%%)"
          % (len(manifest), total_in / 1048576, total_out / 1048576,
             100.0 * total_out / total_in))
    print("manifest: %s" % os.path.join(args.dst, "manifest.json"))


if __name__ == "__main__":
    main()
