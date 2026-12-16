/**
 * Image sequences for the scroll-scrubbed clips (generated with Higgsfield, keyed to transparent WebP frames
 * by scripts/frames.py). Frames are drawn on a canvas: unlike a video, they scrub backwards cleanly in every browser.
 */
export const SEQ = {
  spin: { count: 61, w: 619, h: 1100 },
  flip: { count: 37, w: 721, h: 900 },
} as const;
export type SeqName = keyof typeof SEQ;

const cache = new Map<SeqName, HTMLImageElement[]>();

/** Start loading a sequence (idempotent) and return its frames. */
export function frames(name: SeqName) {
  let list = cache.get(name);
  if (!list) {
    list = Array.from({ length: SEQ[name].count }, (_, i) => {
      const im = new Image();
      im.decoding = "async";
      im.src = `/media/frames/${name}-${String(i).padStart(3, "0")}.webp`;
      // Decode off the main thread now, so drawing a frame mid-scroll never waits on a decode.
      im.decode().catch(() => {});
      return im;
    });
    cache.set(name, list);
  }
  return list;
}

/** A canvas that shows the frame nearest to t (0..1), falling back to the closest frame that has loaded. */
export function framePlayer(name: SeqName) {
  const { w, h } = SEQ[name];
  const imgs = frames(name);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  let shown = -1;
  const ready = (i: number) => imgs[i]?.complete && imgs[i].naturalWidth > 0;
  const draw = (t: number) => {
    const want = Math.round(Math.max(0, Math.min(1, t)) * (imgs.length - 1));
    let pick = -1;
    for (let d = 0; d < imgs.length && pick < 0; d++) {
      if (ready(want - d)) pick = want - d;
      else if (ready(want + d)) pick = want + d;
    }
    if (pick < 0 || pick === shown) return;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(imgs[pick], 0, 0, w, h);
    shown = pick;
  };
  // Redraw once frames arrive, in case the scene was painted before they loaded.
  imgs.forEach((im) => {
    if (!im.complete) im.addEventListener("load", () => (shown = -1), { once: true });
  });
  return { canvas, draw, aspect: w / h, w, h };
}
