"""Turn a green-screen clip into numbered transparent WebP frames for the scroll player.

usage: python scripts/frames.py <clip.mp4> <out-dir> <name> [--height H] [--step N]
Frames keep the clip's full framing (no cropping), so every frame lines up with the first and last stills.
"""
import argparse
import os
import subprocess
import tempfile
import numpy as np
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument("clip")
ap.add_argument("out")
ap.add_argument("name")
ap.add_argument("--height", type=int, default=1100)
ap.add_argument("--step", type=int, default=1, help="keep every Nth frame")
ap.add_argument("--key-tol", type=float, default=0.16)
ap.add_argument("--soft", type=float, default=0.10)
ap.add_argument("--quality", type=int, default=80)
args = ap.parse_args()

os.makedirs(args.out, exist_ok=True)
tmp = tempfile.mkdtemp()
subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", args.clip, os.path.join(tmp, "f%04d.png")], check=True)
files = sorted(f for f in os.listdir(tmp) if f.endswith(".png"))[:: args.step]
# Keep the true last frame: the hand-off to the next section's still depends on it.
last = sorted(f for f in os.listdir(tmp) if f.endswith(".png"))[-1]
if files[-1] != last:
    files.append(last)

# One background colour for the whole clip, sampled from the first frame's top strip and upper edges.
a0 = np.asarray(Image.open(os.path.join(tmp, files[0])).convert("RGB")).astype(np.float32) / 255.0
h, w, _ = a0.shape
s = max(8, min(h, w) // 40)
bg = np.median(np.concatenate([a0[:s].reshape(-1, 3), a0[: h // 3, :s].reshape(-1, 3), a0[: h // 3, -s:].reshape(-1, 3)]), axis=0)
bg_green = bg[1] - max(bg[0], bg[2])

total = 0
for i, f in enumerate(files):
    a = np.asarray(Image.open(os.path.join(tmp, f)).convert("RGB")).astype(np.float32) / 255.0
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    greenness = g - np.maximum(r, b)
    dist = np.sqrt(((a - bg) ** 2).sum(-1))
    alpha = np.clip((dist - args.key_tol) / args.soft, 0, 1)
    alpha = np.maximum(alpha, np.clip((bg_green * 0.55 - greenness) / (bg_green * 0.35), 0, 1))
    spill = np.clip(greenness, 0, None)
    a[..., 1] = np.where(spill > 0, np.maximum(r, b) + spill * 0.15, g)
    im = Image.fromarray((np.dstack([a, alpha]) * 255).round().astype(np.uint8), "RGBA")
    if im.height != args.height:
        im = im.resize((round(im.width * args.height / im.height), args.height), Image.LANCZOS)
    p = os.path.join(args.out, f"{args.name}-{i:03d}.webp")
    im.save(p, quality=args.quality, method=6)
    total += os.path.getsize(p)

print(f"{len(files)} frames, {im.width}x{im.height}, {total / 1024 / 1024:.2f} MB, bg={np.round(bg * 255).astype(int).tolist()}")
