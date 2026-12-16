"""Turn a green-screen image into a tight transparent cut-out, and save checks on white and black.

usage: python scripts/cutout.py <in.png> <out.webp> [--height H] [--pad P] [--key-tol T]
The key samples the background colour from the top of the image, so it works whatever green the model produced.
"""
import argparse
import numpy as np
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument("src")
ap.add_argument("out")
ap.add_argument("--height", type=int, default=1600)
ap.add_argument("--pad", type=float, default=0.0, help="padding around the subject, as a fraction of its height")
ap.add_argument("--key-tol", type=float, default=0.16)
ap.add_argument("--soft", type=float, default=0.10)
args = ap.parse_args()

im = Image.open(args.src).convert("RGB")
a = np.asarray(im).astype(np.float32) / 255.0
h, w, _ = a.shape

# Background colour: median of the top strip and the upper side edges (the subject can touch the bottom).
s = max(8, min(h, w) // 40)
samples = np.concatenate([a[:s].reshape(-1, 3), a[: h // 3, :s].reshape(-1, 3), a[: h // 3, -s:].reshape(-1, 3)])
bg = np.median(samples, axis=0)

# Distance in a chroma-weighted space: green-dominance of the pixel versus the background.
r, g, b = a[..., 0], a[..., 1], a[..., 2]
greenness = g - np.maximum(r, b)
bg_green = bg[1] - max(bg[0], bg[2])
dist = np.sqrt(((a - bg) ** 2).sum(-1))
key = np.clip((dist - args.key_tol) / args.soft, 0, 1)
# Pixels much less green than the background are always subject.
key = np.maximum(key, np.clip((bg_green * 0.55 - greenness) / (bg_green * 0.35), 0, 1))
alpha = key

# Despill: pull green down to the max of red/blue on partially green pixels.
spill = np.clip(greenness, 0, None)
a[..., 1] = np.where(spill > 0, np.maximum(r, b) + spill * 0.15, g)

# Remove tiny specks: keep alpha only where it's part of the main subject rows/cols.
mask = alpha > 0.5
ys, xs = np.where(mask)
y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
pad = int((y1 - y0) * args.pad)
y0, y1 = max(0, y0 - pad), min(h - 1, y1 + pad)
x0, x1 = max(0, x0 - pad), min(w - 1, x1 + pad)

rgba = np.dstack([a, alpha])[y0 : y1 + 1, x0 : x1 + 1]
out = Image.fromarray((rgba * 255).round().astype(np.uint8), "RGBA")
if out.height > args.height:
    out = out.resize((round(out.width * args.height / out.height), args.height), Image.LANCZOS)
out.save(args.out, quality=90, method=6)

for name, col in (("white", (250, 250, 250)), ("black", (10, 10, 10))):
    bgim = Image.new("RGBA", out.size, col + (255,))
    bgim.alpha_composite(out)
    bgim.convert("RGB").save(args.out.rsplit(".", 1)[0] + f".check-{name}.jpg", quality=85)
print(f"bg={np.round(bg * 255).astype(int).tolist()} crop={x1 - x0 + 1}x{y1 - y0 + 1} -> {out.size}")
