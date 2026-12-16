"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import SectionHead from "./SectionHead";
import { useReveal } from "@/lib/useReveal";

type Key = "head" | "hand" | "bag" | "shoe";

// Where each tracker sits on the photo (fractions of the figure box) and which text block it points to.
const T: { k: Key; id: string; name: string; x: number; y: number; w: number; h: number; side: "left" | "right"; conf: number }[] = [
  { k: "head", id: "T-01", name: "HEAD", x: 0.275, y: 0.005, w: 0.35, h: 0.135, side: "left", conf: 0.98 },
  { k: "hand", id: "T-02", name: "HAND", x: 0.58, y: 0.4, w: 0.26, h: 0.07, side: "right", conf: 0.93 },
  { k: "bag", id: "T-03", name: "BAG", x: 0.005, y: 0.445, w: 0.15, h: 0.13, side: "left", conf: 0.89 },
  { k: "shoe", id: "T-04", name: "SHOES", x: 0.17, y: 0.918, w: 0.58, h: 0.075, side: "right", conf: 0.91 },
];

const STATEMENT =
  "I’m Joseph, a software engineer and founder. I design and build websites and products with taste, and I deliver fast.".split(
    " ",
  );

type Line = { k: Key; ax: number; ay: number; kx: number; bx: number; ty: number };

/** The live readouts under each tracker box, ticking with a little jitter like a detection overlay. */
function Trackers({ hl, setHl, live }: { hl: Key | null; setHl: (k: Key | null) => void; live: boolean }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!live || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setTick((t) => t + 1), 180);
    return () => clearInterval(id);
  }, [live]);

  return (
    <>
      {T.map((t, i) => {
        const n = (a: number) => Math.sin(tick * (1.3 + i * 0.4) + a) * 0.003;
        const read =
          "x" +
          (t.x + t.w / 2 + n(1)).toFixed(3).slice(1) +
          " y" +
          (t.y + t.h / 2 + n(2)).toFixed(3).slice(1) +
          " · " +
          (t.conf + n(3) * 3).toFixed(2);
        return (
          <div
            key={t.k}
            className={`trk ${hl === t.k ? "on" : hl ? "dim" : ""}`}
            onPointerEnter={() => setHl(t.k)}
            onPointerLeave={() => setHl(null)}
            style={{
              left: `${t.x * 100}%`,
              top: `${t.y * 100}%`,
              width: `${t.w * 100}%`,
              height: `${t.h * 100}%`,
              transitionDelay: `${0.15 + i * 0.12}s`,
            }}
          >
            <div className="bx" />
            <p className="lb">
              {t.id} {t.name}
            </p>
            <p className="rd">{read}</p>
          </div>
        );
      })}
    </>
  );
}

export default function About() {
  const { ref: rootRef, inView, cls } = useReveal<HTMLElement>();
  const stageRef = useRef<HTMLDivElement>(null);
  const figRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const handRef = useRef<HTMLDivElement>(null);
  const bagRef = useRef<HTMLDivElement>(null);
  const shoeRef = useRef<HTMLDivElement>(null);
  const curRef = useRef<HTMLDivElement>(null);
  const curTxtRef = useRef<HTMLParagraphElement>(null);
  const [hl, setHl] = useState<Key | null>(null);
  const [lines, setLines] = useState<Line[]>([]);

  // Lines run from the side of each text block to the facing edge of its tracker box.
  const measure = useCallback(() => {
    const stage = stageRef.current;
    const fig = figRef.current;
    if (!stage || !fig) return;
    const S = stage.getBoundingClientRect();
    const F = fig.getBoundingClientRect();
    if (S.width < 900) {
      setLines((cur) => (cur.length ? [] : cur));
      return;
    }
    const blocks: Record<Key, HTMLDivElement | null> = {
      head: headRef.current,
      hand: handRef.current,
      bag: bagRef.current,
      shoe: shoeRef.current,
    };
    const next: Line[] = [];
    const R = (v: number) => Math.round(v * 10) / 10;
    for (const t of T) {
      const b = blocks[t.k];
      if (!b) continue;
      const B = b.getBoundingClientRect();
      const ty = F.top - S.top + (t.y + t.h / 2) * F.height;
      const left = t.side === "left";
      const bx = left ? F.left - S.left + t.x * F.width : F.left - S.left + (t.x + t.w) * F.width;
      const ax = left ? B.right - S.left + 16 : B.left - S.left - 16;
      const ay = Math.min(Math.max(ty, B.top - S.top + 12), B.bottom - S.top - 12);
      const kx = left ? ax + 28 : ax - 28;
      next.push({ k: t.k, ax: R(ax), ay: R(ay), kx: R(kx), bx: R(bx), ty: R(ty) });
    }
    setLines((cur) => (JSON.stringify(cur) === JSON.stringify(next) ? cur : next));
  }, []);

  useEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (stageRef.current) ro.observe(stageRef.current);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [measure]);

  const onMove = (e: React.PointerEvent) => {
    const stage = stageRef.current;
    const cur = curRef.current;
    if (e.pointerType === "touch" || !stage || !cur) return;
    const r = stage.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    cur.style.transform = `translate(${x - 26}px,${y - 26}px)`;
    cur.style.opacity = "1";
    if (curTxtRef.current)
      curTxtRef.current.textContent = `CUR x${(x / r.width).toFixed(3).slice(1)} y${(y / r.height).toFixed(3).slice(1)}`;
  };
  const onLeave = () => {
    if (curRef.current) curRef.current.style.opacity = "0";
  };

  const op = (k: Key) => (hl && hl !== k ? 0.3 : 1);
  const hover = (k: Key) => ({ onPointerEnter: () => setHl(k), onPointerLeave: () => setHl(null) });

  return (
    <section id="about" ref={rootRef} className={`sec scr scr-m ${cls}`} aria-labelledby="about-title">
      <div className="pin">
      <div className="wrap ab-head">
        <SectionHead id="about-title" title="Who I am" num="02" intro="The person behind Joseph Studio™." />
      </div>

      <div className="ab-stage" ref={stageRef} onPointerMove={onMove} onPointerLeave={onLeave}>
        <div className="ab-lines" aria-hidden="true">
          {lines.map((l, i) => {
            const len = Math.hypot(l.bx - l.kx, l.ty - l.ay);
            const ang = Math.atan2(l.ty - l.ay, l.bx - l.kx);
            const on = hl === l.k;
            const bw = on ? "1.5px" : "1px";
            const o = hl ? (on ? 1 : 0.15) : 0.55;
            const d1 = `${0.55 + i * 0.12}s`;
            return (
              <div key={l.k}>
                <div
                  className="sg"
                  style={{
                    position: "absolute",
                    left: Math.min(l.ax, l.kx),
                    top: l.ay,
                    width: Math.abs(l.kx - l.ax),
                    height: 0,
                    borderTop: `${bw} solid #0A0A0A`,
                    transformOrigin: l.kx > l.ax ? "0 0" : "100% 0",
                    opacity: o,
                    transitionDelay: d1,
                  }}
                />
                <div
                  className="sg"
                  style={{
                    position: "absolute",
                    left: l.kx,
                    top: l.ay,
                    width: Number(len.toFixed(1)),
                    height: 0,
                    borderTop: `${bw} solid #0A0A0A`,
                    transformOrigin: "0 0",
                    transform: `rotate(${ang.toFixed(4)}rad)`,
                    opacity: o,
                    transitionDelay: `${0.8 + i * 0.12}s`,
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    left: l.ax - 3,
                    top: l.ay - 3,
                    width: 6,
                    height: 6,
                    borderRadius: 999,
                    background: "#0A0A0A",
                    opacity: inView ? (hl && !on ? 0.15 : 1) : 0,
                    transition: `opacity .3s ${d1}`,
                  }}
                />
              </div>
            );
          })}
        </div>

        <div className="ab-col">
          <div className="blk ab-k-head" ref={headRef} {...hover("head")} style={{ transitionDelay: "0.9s" }}>
            <div className="ab-fact" style={{ gap: 20, opacity: op("head") }}>
              <p className="ab-statement">
                {STATEMENT.map((w, i) => (
                  <span key={i}>
                    <span className="w" style={{ transitionDelay: `${900 + i * 40}ms` }}>
                      {w}
                    </span>{" "}
                  </span>
                ))}
              </p>
            </div>
          </div>
          <div className="blk hv ab-k-bag" ref={bagRef} {...hover("bag")} style={{ transitionDelay: "1.35s" }}>
            <div className="ab-fact" style={{ opacity: op("bag") }}>
              <p className="lbl">T-03 · 02</p>
              <p className="big">Founder</p>
              <p className="body">
                Of{" "}
                <a href="https://shortlist.ink" target="_blank" rel="noopener">
                  Shortlist ↗
                </a>
                , so I think like a business owner, not only like a developer.
              </p>
            </div>
          </div>
          <div className="blk ab-avail" style={{ transitionDelay: "1.8s" }}>
            <span />
            <p>Working with clients and teams worldwide</p>
          </div>
        </div>

        <div className="ab-fig" ref={figRef}>
          {/* eslint-disable-next-line @next/next/no-img-element -- cut-out sized by the figure box */}
          <img
            src="/media/about-joseph.webp"
            alt="Njuma Joseph, standing with one hand on his hip and a bag on his shoulder"
            onLoad={measure}
          />
          <Trackers hl={hl} setHl={setHl} live={inView} />
        </div>

        <div className="ab-col ab-col-r">
          <div className="blk hv ab-k-hand" ref={handRef} {...hover("hand")} style={{ transitionDelay: "1.2s" }}>
            <div className="ab-fact" style={{ opacity: op("hand") }}>
              <p className="lbl">T-02 · 01</p>
              <p className="big">4 yrs</p>
              <p className="body">Designing and building for the web, from first sketch to shipped product.</p>
            </div>
          </div>
          <div className="blk hv ab-k-shoe" ref={shoeRef} {...hover("shoe")} style={{ transitionDelay: "1.5s", marginTop: "auto" }}>
            <div className="ab-fact" style={{ opacity: op("shoe") }}>
              <p className="lbl">T-04 · 03</p>
              <p className="big">Engineer</p>
              <p className="body">Trained at the Faculty of Engineering &amp; Technology, University of Buea.</p>
            </div>
          </div>
        </div>

        <div className="ab-cur" ref={curRef} aria-hidden="true">
          <p ref={curTxtRef}>CUR</p>
        </div>
      </div>
      </div>
    </section>
  );
}
