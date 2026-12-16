/**
 * The five section-to-section transitions from design/Transitions.dc.html, driven by scroll.
 *
 * Each one plays on a fixed full-screen layer. At p = 0 the layer is an exact copy of the last
 * screen of section A; at p = 1 it is an exact copy of the first screen of section B. The copies are
 * clones of the real sections, so the hand-off is seamless in both scroll directions.
 * Timings and easings are copied from the storyboard's paint() function; distances given there in
 * board pixels (an 880 × 520 board) are multiplied by k = viewport width / 880.
 */

import { framePlayer } from "./frames";

export type SceneCtx = {
  layer: HTMLElement;
  A: HTMLElement;
  B: HTMLElement;
  start: number;
  end: number;
  vw: number;
  vh: number;
  k: number;
};
export type Scene = { paint: (p: number) => void };
export type SceneBuilder = (ctx: SceneCtx) => Scene;

// ── easing helpers (as in the storyboard) ──
const cl = (v: number) => Math.max(0, Math.min(1, v));
const sg = (x: number, a: number, b: number) => cl((x - a) / (b - a));
const io = (x: number) => x * x * (3 - 2 * x);
const oc = (x: number) => 1 - Math.pow(1 - x, 3);
const L = (a: number, b: number, x: number) => a + (b - a) * x;
const bk = (x: number) => {
  const c = 1.9;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
};
const cio = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

/** Giant headings drift slower than the page (design/FullPage.dc.html); used when the transitions are off. */
export const DRIFT = -0.14;

const pageTop = (el: Element) => el.getBoundingClientRect().top + window.scrollY;
const px = (v: number) => `${v.toFixed(1)}px`;

function div(style: string, cls = "") {
  const d = document.createElement("div");
  if (cls) d.className = cls;
  d.setAttribute("style", style);
  return d;
}
function img(src: string, style: string) {
  const i = document.createElement("img");
  i.src = src;
  i.alt = "";
  i.setAttribute("style", style);
  return i;
}
const S = (el: HTMLElement | null | undefined, o: Partial<CSSStyleDeclaration>) => {
  if (el) Object.assign(el.style, o);
};
const all = (root: ParentNode, sel: string) => Array.from(root.querySelectorAll<HTMLElement>(sel));

/** Clone a section as it would look with its top at `top` (viewport px): revealed, ids removed, video as its poster. */
function cloneSection(src: HTMLElement, top: number) {
  const c = src.cloneNode(true) as HTMLElement;
  c.removeAttribute("id");
  c.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"));
  c.classList.add("rv");
  c.classList.remove("nt");
  c.querySelectorAll("video").forEach((v) => {
    const i = img(v.getAttribute("poster") || "", v.getAttribute("style") || "");
    i.className = v.className;
    v.replaceWith(i);
  });
  Object.assign(c.style, { position: "absolute", left: "0px", top: px(top), width: `${src.offsetWidth}px`, height: `${src.offsetHeight}px`, margin: "0" });
  // Screen sections keep their content pinned (sticky): place it where it is stuck at this scroll position.
  const pin = src.querySelector<HTMLElement>(":scope > .pin");
  const pinC = c.querySelector<HTMLElement>(":scope > .pin");
  if (pin && pinC && getComputedStyle(pin).position === "sticky") {
    const stuck = Math.max(0, Math.min(-top, src.offsetHeight - pin.offsetHeight));
    Object.assign(pinC.style, { position: "relative", top: px(stuck) });
  }
  return c;
}

const rectOf = (el: Element) => el.getBoundingClientRect();
/** The box of aspect A that holds r the way the clip frames were composed: fit to height and centred, or fit to width and bottom-aligned. */
const aspectBox = (r: DOMRect, A: number) =>
  r.width / r.height < A
    ? new DOMRect(r.left + (r.width - r.height * A) / 2, r.top, r.height * A, r.height)
    : new DOMRect(r.left, r.bottom - r.width / A, r.width, r.width / A);
/** Place a frame-player canvas (natural size w×h) over box b with a GPU-only transform. */
const placeCanvas = (c: HTMLCanvasElement, w: number, b: { left: number; top: number; width: number }) =>
  (c.style.transform = `translate(${px(b.left)},${px(b.top)}) scale(${(b.width / w).toFixed(5)})`);
const lerpRect = (a: DOMRect, b: DOMRect, t: number) => ({
  left: L(a.left, b.left, t),
  top: L(a.top, b.top, t),
  width: L(a.width, b.width, t),
  height: L(a.height, b.height, t),
});

const fadeIn = (els: HTMLElement[], p: number, a: number, b: number, dy: number) =>
  els.forEach((el, j) => {
    const v = io(sg(p, a + j * 0.04, b + j * 0.04));
    S(el, { opacity: String(v), translate: `0 ${px((1 - v) * dy)}` });
  });
const fadeOut = (els: HTMLElement[], p: number, a: number, b: number, dy: number) =>
  els.forEach((el) => {
    const v = io(sg(p, a, b));
    S(el, { opacity: String(1 - v), translate: `0 ${px(-v * dy)}` });
  });

// ───────────────────────── 01 · Hero → Who I Am: the spin ─────────────────────────
export const spin: SceneBuilder = ({ layer, A, B, start, end, k }) => {
  layer.style.background = "#FAFAFA";
  const a = cloneSection(A, pageTop(A) - start);
  a.querySelectorAll(".hin,.nin,.jin,.sin,.fin").forEach((e) => e.classList.remove("hin", "nin", "jin", "sin", "fin"));
  a.querySelector(".intro")?.remove();
  const stage = a.querySelector<HTMLElement>(".hero-stage");
  if (stage) stage.style.transform = "";
  const b = cloneSection(B, pageTop(B) - end);
  b.style.background = "transparent";
  layer.append(a);

  const heroFig = a.querySelector<HTMLImageElement>(".fig")!;
  const aboutFig = b.querySelector<HTMLImageElement>(".ab-fig img")!;

  // STUDIO™ runs in front of the figure: lift its layer out so the flying figure can pass between.
  const section = a.querySelector<HTMLElement>(".hero")!;
  const secR = rectOf(section);
  const front = a.querySelectorAll<HTMLElement>(".hero-layer")[2];
  const frontWrap = div(`position:absolute;left:${secR.left}px;top:${secR.top}px;width:${secR.width}px;height:${secR.height}px;overflow:hidden`);
  front.style.transform = "none";

  const ra = rectOf(heroFig);
  heroFig.style.visibility = "hidden";

  // The turn itself is a generated clip (Hero pose → Who I Am pose), scrubbed frame by frame.
  const player = framePlayer("spin");
  const fly = player.canvas;
  fly.setAttribute(
    "style",
    `position:absolute;left:0;top:0;width:${player.w}px;height:${player.h}px;transform-origin:0 0;will-change:transform;filter:drop-shadow(0 24px 30px rgba(10,10,10,.16))`,
  );
  layer.append(fly, b);
  frontWrap.append(front);
  layer.append(frontWrap);

  const rb = rectOf(aboutFig);
  aboutFig.style.visibility = "hidden";
  const boxA = aspectBox(ra, player.aspect);
  const boxB = aspectBox(rb, player.aspect);

  const nav = all(a, ".navbar");
  const jo = a.querySelector<HTMLElement>(".n1");
  const st = front.querySelector<HTMLElement>(".n2");
  const ab = [b.querySelector<HTMLElement>(".ab-head")!, ...all(b, ".blk")];
  const tl = [...all(b, ".ab-lines"), ...all(b, ".trk")];

  return {
    paint(p) {
      const e = io(sg(p, 0.08, 0.86));
      placeCanvas(fly, player.w, lerpRect(boxA, boxB, e));
      player.draw(e);

      const out = io(sg(p, 0.04, 0.42));
      S(jo, { opacity: String(1 - out), translate: `${px(-300 * k * out)} 0` });
      S(st, { opacity: String(1 - out), translate: `${px(300 * k * out)} 0` });
      fadeOut(nav, p, 0.02, 0.3, 12 * k);

      fadeIn(ab, p, 0.62, 0.8, 14 * k);
      const t = io(sg(p, 0.8, 0.97));
      tl.forEach((el) => S(el, { opacity: String(t), scale: el.classList.contains("trk") ? String(L(1.7, 1, t)) : "" }));
    },
  };
};

// ───────────────────────── 02 · Who I Am → Tools: break and flip ─────────────────────────
export const flip: SceneBuilder = ({ layer, A, B, start, end, k }) => {
  layer.style.background = "#FAFAFA";
  const a = cloneSection(A, pageTop(A) - start);
  const b = cloneSection(B, pageTop(B) - end);
  b.style.background = "transparent";
  layer.append(a, b);

  const aboutImg = a.querySelector<HTMLImageElement>(".ab-fig img")!;
  const toolsFig = b.querySelector<HTMLElement>(".tl-fig")!;
  const ra = rectOf(aboutImg);
  const rt = rectOf(toolsFig);
  aboutImg.style.visibility = "hidden";
  toolsFig.style.visibility = "hidden";
  const src = aboutImg.getAttribute("src")!;

  // The crack runs across the waist, 45% down the figure.
  const C = 0.45;
  const W = ra.width;
  const H = ra.height;
  const crackY = ra.top + C * H;

  const bot = div(`position:absolute;left:${ra.left}px;top:${crackY}px;width:${W}px;height:${(1 - C) * H}px;overflow:hidden`);
  bot.append(img(src, `position:absolute;left:0;top:${-C * H}px;width:${W}px;height:${H}px;object-fit:contain;object-position:50% 100%`));

  const crack = div(
    `position:absolute;left:${ra.left - 0.32 * W}px;top:${crackY - 1}px;width:${W * 1.64}px;height:2px;background:#0A0A0A;transform-origin:0 50%;transform:scaleX(0)`,
  );

  // The top half plays a generated clip: upper body tips toward the camera and settles as the headshot.
  const player = framePlayer("flip");
  const card = player.canvas;
  card.setAttribute(
    "style",
    `position:absolute;left:0;top:0;width:${player.w}px;height:${player.h}px;transform-origin:0 0;will-change:transform;filter:drop-shadow(0 24px 30px rgba(10,10,10,.15))`,
  );
  layer.insertBefore(bot, b);
  layer.insertBefore(crack, b);
  layer.insertBefore(card, b);

  const boxA = aspectBox(new DOMRect(ra.left, ra.top, W, C * H), player.aspect);
  const boxB = aspectBox(rt, player.aspect);
  const ab = [a.querySelector<HTMLElement>(".ab-head")!, ...all(a, ".blk")];
  const tl = [...all(a, ".ab-lines"), ...all(a, ".trk")];
  const logos = all(b, ".dw");
  const th = [b.querySelector<HTMLElement>(".shh")!, b.querySelector<HTMLElement>(".shi")!, b.querySelector<HTMLElement>(".tl-hint")!];
  const thl = b.querySelector<HTMLElement>(".shl");

  return {
    paint(p) {
      fadeOut(ab, p, 0.04, 0.26, 14 * k);
      tl.forEach((el) => (el.style.opacity = String(1 - sg(p, 0.04, 0.2))));
      S(crack, { transform: `scaleX(${io(sg(p, 0.06, 0.2)).toFixed(3)})`, opacity: String(1 - sg(p, 0.34, 0.46)) });
      const d = sg(p, 0.2, 0.52);
      S(bot, { transform: `translateY(${px(300 * k * d * d)}) rotate(${(8 * d).toFixed(2)}deg)`, opacity: String(1 - sg(p, 0.34, 0.52)) });

      const f = io(sg(p, 0.22, 0.74));
      const r = lerpRect(boxA, boxB, f);
      placeCanvas(card, player.w, { left: r.left, top: r.top - 40 * k * Math.sin(Math.PI * f), width: r.width });
      player.draw(f);

      logos.forEach((el, j) => {
        const q = sg(p, 0.7 + j * 0.022, 0.8 + j * 0.022);
        S(el, { opacity: q > 0 ? "1" : "0", transform: `scale(${(q > 0 ? bk(q) : 0).toFixed(3)})` });
      });
      th.forEach((el, j) => {
        const v = io(sg(p, 0.72 + j * 0.04, 0.88 + j * 0.04));
        S(el, { opacity: String(v), translate: `0 ${px((1 - v) * 14 * k)}` });
      });
      S(thl, { transform: `scaleX(${io(sg(p, 0.76, 0.95)).toFixed(3)})` });
    },
  };
};

// ───────────────────────── 03 · Tools → Work: gather and reveal ─────────────────────────
export const gather: SceneBuilder = ({ layer, A, B, start, end, vw, vh, k }) => {
  layer.style.background = "#FAFAFA";
  const a = cloneSection(A, pageTop(A) - start);
  layer.append(a);
  const fig = rectOf(a.querySelector(".tl-fig")!);
  const fx = fig.left + fig.width / 2;
  const fy = fig.top + fig.height * 0.4;
  const rmax = Math.max(Math.hypot(fx, fy), Math.hypot(vw - fx, fy), Math.hypot(fx, vh - fy), Math.hypot(vw - fx, vh - fy)) * 1.05;

  const logos = all(a, ".dw").map((el) => {
    const r = rectOf(el);
    return { el, x0: r.left + r.width / 2, y0: r.top + r.height / 2 };
  });
  const th = [a.querySelector<HTMLElement>(".sh")!, a.querySelector<HTMLElement>(".tl-hint")!];

  const size = 20 * k;
  const dot = div(`position:absolute;left:${fx - size / 2}px;top:${fy - size / 2}px;width:${size}px;height:${size}px;border-radius:50%;background:#0A0A0A;transform:scale(0)`);
  const disc = (bg: string) =>
    div(`position:absolute;left:${fx - rmax}px;top:${fy - rmax}px;width:${2 * rmax}px;height:${2 * rmax}px;border-radius:50%;background:${bg};transform:scale(0);will-change:transform`);
  const blk = disc("#0A0A0A");
  const wht = disc("#FAFAFA");
  const b = cloneSection(B, pageTop(B) - end);
  b.style.background = "transparent";
  layer.append(dot, blk, wht, b);

  const wl = b.querySelector<HTMLElement>(".wk-top")!;
  const wline = b.querySelector<HTMLElement>(".hl");
  const wch = all(b, ".lt");
  const article = b.querySelector("article")!;
  const wf = [
    article.querySelector<HTMLElement>(".wk-top .lbl")!,
    ...Array.from(article.children).slice(1) as HTMLElement[],
    b.querySelector<HTMLElement>(".more")!,
  ];

  return {
    paint(p) {
      fadeOut(th, p, 0.03, 0.2, 14 * k);
      logos.forEach(({ el, x0, y0 }, j) => {
        const q = sg(p, 0.04 + j * 0.035, 0.2 + j * 0.035);
        const e = q * q * (2.2 - 1.2 * q);
        const nx = -(fy - y0);
        const ny = fx - x0;
        const nl = Math.hypot(nx, ny) || 1;
        const arc = 46 * k * Math.sin(Math.PI * q);
        const x = L(x0, fx, e) + (nx / nl) * arc;
        const y = L(y0, fy, e) + (ny / nl) * arc;
        S(el, { opacity: String(1 - sg(q, 0.82, 1)), transform: `translate(${px(x - x0)},${px(y - y0)}) scale(${L(1, 0.2, e).toFixed(3)})` });
      });
      const g = sg(p, 0.2, 0.5);
      const pulse = Math.sin(Math.PI * sg(p, 0.48, 0.54));
      S(dot, { transform: `scale(${(L(0, 0.8, g) + 0.5 * pulse).toFixed(3)})`, opacity: p < 0.53 ? "1" : "0" });
      const R1 = p < 0.5 ? 0 : L(8 * k, rmax, cio(sg(p, 0.5, 0.7)));
      const R2 = p < 0.555 ? 0 : L(0, rmax, io(sg(p, 0.555, 0.75)));
      blk.style.transform = `scale(${(R1 / rmax).toFixed(4)})`;
      wht.style.transform = `scale(${(R2 / rmax).toFixed(4)})`;

      S(wline, { transform: `scaleX(${io(sg(p, 0.73, 0.9)).toFixed(3)})` });
      wl.style.opacity = String(io(sg(p, 0.75, 0.85)));
      wch.forEach((el, j) => (el.style.translate = `0 ${((1 - oc(sg(p, 0.75 + j * 0.012, 0.87 + j * 0.012))) * 105).toFixed(1)}%`));
      wf.forEach((el) => {
        const v = oc(sg(p, 0.81, 0.97));
        S(el, { opacity: String(v), translate: `0 ${px((1 - v) * 24 * k)}` });
      });
    },
  };
};

// ───────────────────────── 04 · Work → Services: cut, spin, deal ─────────────────────────
// The last screen of Work is cut into three strips that spin on a carousel and land as the three cards.
const FAN = [
  [-300, 26, -11],
  [0, -6, 0],
  [300, 30, 10],
];
export const deal: SceneBuilder = ({ layer, A, B, start, end, vw, vh, k }) => {
  layer.style.background = "#FAFAFA";
  const b = cloneSection(B, pageTop(B) - end);
  layer.append(b);
  const fanR = rectOf(b.querySelector(".fan")!);
  const fcx = fanR.left + fanR.width / 2;
  const fcy = fanR.top + fanR.height / 2;
  const cards = all(b, ".cd");
  const CW = cards[0].offsetWidth;
  const CH = cards[0].offsetHeight;
  // Wide screens fan the cards (scaled by --fs); narrow ones stack them untransformed.
  const fanned = getComputedStyle(cards[0]).transform !== "none";
  const fs = fanned ? parseFloat(getComputedStyle(b.querySelector(".fan")!).getPropertyValue("--fs")) || 1 : 1;
  const targets = cards.map((c, i) => {
    const r = rectOf(c);
    return { x: r.left + r.width / 2 - fcx, y: r.top + r.height / 2 - vh / 2, rz: fanned ? FAN[i][2] : 0 };
  });

  const W0 = vw / 3;
  const H0 = vh;
  const RR = 258 * k;
  const work = cloneSection(A, pageTop(A) - start);

  const persp = div(`position:absolute;inset:0;perspective:${1300 * k}px;perspective-origin:${fcx}px ${fcy}px`);
  const world = div("position:absolute;inset:0;transform-style:preserve-3d");
  persp.append(world);

  const strips = [0, 1, 2].map((i) => {
    const el = div("position:absolute;left:0;top:0;transform-style:preserve-3d;will-change:transform");
    const front = div("", "tr-face");
    const w = i === 0 ? work : (work.cloneNode(true) as HTMLElement);
    w.style.left = `${-i * W0}px`;
    front.append(w);
    const back = div("transform:rotateY(180deg);overflow:visible", "tr-face");
    const card = cards[i].cloneNode(true) as HTMLElement;
    card.classList.remove("c1", "c2", "c3");
    card.setAttribute("tabindex", "-1");
    Object.assign(card.style, { position: "absolute", inset: "0", left: "0", top: "0", margin: "0", width: "100%", height: "100%", transform: "none", opacity: "1" });
    back.append(card);
    el.append(front, back);
    world.append(el);
    return { el, faces: [front, back], content: Array.from(card.children) as HTMLElement[], i };
  });
  cards.forEach((c) => (c.style.visibility = "hidden"));

  const ln = [0, 1].map((j) => div(`position:absolute;left:${(j + 1) * W0}px;top:0;width:1px;height:${vh}px;background:#0A0A0A;transform-origin:50% ${j ? "100%" : "0"};transform:scaleY(0)`));
  layer.append(persp, ...ln);

  const sh = [b.querySelector<HTMLElement>(".shh")!, b.querySelector<HTMLElement>(".shi")!, b.querySelector<HTMLElement>(".halo")!, b.querySelector<HTMLElement>(".sv-foot")!];
  const shl = b.querySelector<HTMLElement>(".shl");

  return {
    paint(p) {
      ln.forEach((el, j) => S(el, { transform: `scaleY(${io(sg(p, 0.03 + j * 0.06, 0.15 + j * 0.06)).toFixed(3)})`, opacity: String(1 - sg(p, 0.26, 0.34)) }));
      fadeIn(sh, p, 0.8, 0.94, 14 * k);
      S(shl, { transform: `scaleX(${io(sg(p, 0.82, 0.98)).toFixed(3)})` });

      const a = io(sg(p, 0.18, 0.28));
      const c = io(sg(p, 0.26, 0.34));
      const bb = cio(sg(p, 0.28, 0.64));
      const d = io(sg(p, 0.62, 0.84));
      const m = io(sg(p, 0.3, 0.55));
      const w = L(W0, CW, m);
      const h = L(H0, CH, m);
      const cc = io(sg(p, 0.8, 0.92));
      // Spin around the fan's centre, or the middle of the screen when the cards are stacked.
  const yCar = fanned ? fcy - vh / 2 : 0;

      for (const s of strips) {
        const n = s.i - 1;
        const x0 = (s.i + 0.5) * W0 - fcx;
        let x = L(x0, x0 * 1.12, a);
        let y = 0;
        let z = 0;
        let ry = 0;
        let rz = 0;
        if (p > 0.26) {
          const A2 = n * 120 + 720 * bb;
          const ar = (A2 * Math.PI) / 180;
          x = L(x, RR * Math.sin(ar), c);
          z = L(0, RR * Math.cos(ar) - RR, c);
          y = L(0, yCar, c);
          ry = L(0, A2 + 180 * bb, c);
        }
        if (p > 0.62) {
          const A2 = n * 120 + 720;
          const ar = (A2 * Math.PI) / 180;
          const f = targets[s.i];
          x = L(RR * Math.sin(ar), f.x, d);
          z = L(RR * Math.cos(ar) - RR, s.i === 1 && fanned ? 6 : 0, d);
          y = L(yCar, f.y, d);
          ry = L(n * 120 + 900, 900, d);
          rz = L(0, f.rz, d);
        }
        S(s.el, {
          width: px(w),
          height: px(h),
          transform: `translate3d(${px(fcx + x - w / 2)},${px(vh / 2 + y - h / 2)},${px(z)}) rotateZ(${rz.toFixed(2)}deg) rotateY(${ry.toFixed(1)}deg) scale(${L(1, fs, m).toFixed(4)})`,
        });
        for (const fc of s.faces) fc.style.borderRadius = px(L(0, 30, m));
        s.content.forEach((el) => (el.style.opacity = String(cc)));
      }
    },
  };
};

// ───────────────────────── 05 · Services → Contact: split-flap ─────────────────────────
// Tile order from the storyboard (8 columns × 5 rows, row by row).
const FLAP = [
  0.275, 0.128, 0.553, 0.062, 0.455, 0.311, 0.049, 0.431, 0.032, 0.369, 0.059, 0.077, 0.361, 0.703, 0.105, 0.19, 0.533, 0.806, 0.491,
  0.337, 0.83, 0.04, 0.73, 0.246, 0.123, 0.1, 0.262, 0.694, 0.154, 0.494, 0.543, 0.317, 0.466, 0.053, 0.051, 0.175, 0.578, 0.363, 0.267,
  0.498,
];
export const flap: SceneBuilder = ({ layer, A, B, start, end, vw, vh, k }) => {
  layer.style.background = "#0A0A0A";
  layer.classList.add("scene-lite");
  const COLS = vw < 700 ? 4 : 8;
  const ROWS = vw < 700 ? 7 : 5;
  const tw = vw / COLS;
  const th = vh / ROWS;
  const aTop = pageTop(A) - start;
  const bTop = pageTop(B) - end;
  const a = cloneSection(A, aTop);
  const b = cloneSection(B, bTop);
  // Each tile only needs to paint what overlaps it: measure every element once, then hide the rest per tile.
  layer.append(a, b);
  const boxes = (root: HTMLElement) => {
    const els = [root, ...Array.from(root.querySelectorAll<HTMLElement>("*"))];
    const idx = new Map(els.map((e, i) => [e, i]));
    return els.map((e) => {
      const r = e.getBoundingClientRect();
      return { r, parent: e === root ? -1 : (idx.get(e.parentElement as HTMLElement) ?? -1) };
    });
  };
  const aBoxes = boxes(a);
  const bBoxes = boxes(b);
  a.remove();
  b.remove();
  const prune = (clone: HTMLElement, list: ReturnType<typeof boxes>, x: number, y: number, w: number, h: number) => {
    const els = [clone, ...Array.from(clone.querySelectorAll<HTMLElement>("*"))];
    const keep = new Uint8Array(list.length);
    list.forEach(({ r }, i) => {
      if (r.width === 0 && r.height === 0) return;
      if (r.right > x && r.left < x + w && r.bottom > y && r.top < y + h) {
        for (let j = i; j >= 0 && !keep[j]; j = list[j].parent) keep[j] = 1;
      }
    });
    list.forEach(({ parent }, i) => {
      if (!keep[i] && parent >= 0 && keep[parent] && els[i]) els[i].style.visibility = "hidden";
    });
  };

  const flips: HTMLElement[] = [];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++) {
      const x = Math.floor(c * tw);
      const y = Math.floor(r * th);
      const w = Math.ceil((c + 1) * tw) - x;
      const h = Math.ceil((r + 1) * th) - y;
      const tile = div(`position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${h}px;perspective:${500 * k}px`);
      const inner = div("position:absolute;inset:0;transform-style:preserve-3d;will-change:transform");
      const front = div("", "tr-face");
      const fa = a.cloneNode(true) as HTMLElement;
      prune(fa, aBoxes, x, y, w, h);
      Object.assign(fa.style, { left: `${-x}px`, top: `${aTop - y}px` });
      front.append(fa);
      const back = div("transform:rotateX(180deg)", "tr-face");
      const fb = b.cloneNode(true) as HTMLElement;
      prune(fb, bBoxes, x, y, w, h);
      Object.assign(fb.style, { left: `${-x}px`, top: `${bTop - y}px` });
      back.append(fb);
      inner.append(front, back);
      tile.append(inner);
      layer.append(tile);
      flips.push(inner);
    }

  return {
    paint(p) {
      flips.forEach((el, i) => {
        const st = 0.04 + FLAP[i % FLAP.length] * 0.72;
        const f = io(sg(p, st, st + 0.16));
        el.style.transform = `rotateX(${(-180 * f).toFixed(1)}deg)`;
      });
    },
  };
};
