"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// The desktop composition as measured on screen at 1440 × 900 (hero section 1425 × 820 inside the scrollbar):
// figure height and centre, JOSEPH's size, left edge and centre line, STUDIO™'s size, right margin and centre
// line. Phones and portrait tablets show this same composition scaled to their width, so every proportion matches.
const REF = { w: 1425, h: 820, figH: 787, figX: 712.5, jFs: 165, jLeft: 90, jY: 303, sFs: 223.2, sRight: 40, sY: 525 };
const NARROW = "(max-width: 767px), (orientation: portrait) and (max-width: 1099px)";

type Fit = {
  fs: number;
  jl: number;
  // Only on narrow screens, where the whole composition is scaled:
  jt?: number;
  figH?: number;
  figX?: number;
  figB?: number;
  sFs?: number;
  sRight?: number;
  sTop?: number;
};

// Depth set-up from the spec: JOSEPH 220px back, photo 55px forward, STUDIO™ 132px forward.
const P = 1400;
const DEPTH = 220;
const TILT = 10;
const layer = (z: number) => `translateZ(${z}px) scale(${((P - z) / P).toFixed(4)})`;
const BACK_T = layer(-DEPTH);
const MID_T = layer(Math.round(DEPTH * 0.25));
const FRONT_T = layer(Math.round(DEPTH * 0.6));

const LINKS = [
  { href: "#about", label: "About" },
  { href: "#work", label: "Work" },
  { href: "#services", label: "Services" },
  { href: "#contact", label: "Contact" },
];

const Arrow = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
);

export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const winRef = useRef<HTMLDivElement>(null);
  const motion = useRef({ tx: 0, ty: 0, cx: 0, cy: 0, raf: 0, reduce: false });
  // The intro plays from the server-rendered markup straight away; CSS hides it for reduced motion.
  const [introDone, setIntroDone] = useState(false);
  const [fit, setFit] = useState<Fit | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  // Size JOSEPH so it ends just before the figure's shoulder: fully readable at rest.
  const measure = useCallback(() => {
    const s = sectionRef.current;
    if (!s) return;
    const sw = s.clientWidth;
    const sh = s.clientHeight;
    const base = Math.min(300, Math.max(72, 0.155 * sw));
    const m = Math.min(40, Math.max(16, 0.028 * sw));
    const JOSEPH_EM = 2.94;
    let fs: number;
    let jl = m;
    if (window.matchMedia(NARROW).matches) {
      // Phones and portrait tablets: the desktop composition scaled to the width, centred vertically.
      const k = sw / REF.w;
      const dy = (sh - REF.h * k) / 2;
      const next: Fit = {
        fs: Math.round(REF.jFs * k),
        jl: Math.round(REF.jLeft * k),
        jt: Math.round(dy + REF.jY * k),
        figH: Math.round(REF.figH * k),
        figX: Math.round(REF.figX * k),
        figB: Math.round(dy),
        sFs: Math.round(REF.sFs * k),
        sRight: Math.round(REF.sRight * k),
        sTop: Math.round(dy + REF.sY * k),
      };
      setFit((cur) => (cur && JSON.stringify(cur) === JSON.stringify(next) ? cur : next));
      return;
    }
    if (sw < 768) fs = Math.min(base, (sw - 2 * m) / JOSEPH_EM);
    else {
      const ih = Math.min(0.96 * sh, 880);
      const hairLeft = sw / 2 - ih * 0.2147;
      fs = Math.min(base, (hairLeft - m - Math.max(12, 0.012 * sw)) / JOSEPH_EM);
      // Tuck the end of the name a little under his shoulder: still readable, but he overlaps it.
      jl = Math.max(m, hairLeft - fs * JOSEPH_EM + fs * 0.2);
    }
    fs = Math.round(Math.max(48, fs));
    jl = Math.round(jl);
    setFit((cur) => (cur && cur.fs === fs && cur.jl === jl && cur.figH === undefined ? cur : { fs, jl }));
  }, []);

  useEffect(() => {
    const m = motion.current;
    m.reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (m.reduce) setIntroDone(true);
    else {
      // The intro starts from the server-rendered markup, so it may have finished before hydration.
      const grow = winRef.current
        ?.getAnimations()
        .find((a) => (a as CSSAnimation).animationName === "jsGrow");
      if (!grow || grow.playState === "finished") setIntroDone(true);
      else grow.finished.then(() => setIntroDone(true)).catch(() => {});
    }
    measure();
    // Settle the tilt once scrolling starts, so the spin transition begins from the flat pose.
    const onScroll = () => {
      if (window.scrollY > 0 && (m.tx || m.ty)) {
        m.tx = 0;
        m.ty = 0;
        if (!m.raf) {
          const tick = () => {
            m.raf = 0;
            const st = stageRef.current;
            if (!st) return;
            m.cx += (m.tx - m.cx) * 0.08;
            m.cy += (m.ty - m.cy) * 0.08;
            st.style.transform = `rotateY(${(m.cx * TILT).toFixed(3)}deg) rotateX(${(-m.cy * TILT * 0.6).toFixed(3)}deg)`;
            if (Math.abs(m.cx) > 0.0005 || Math.abs(m.cy) > 0.0005) m.raf = requestAnimationFrame(tick);
          };
          m.raf = requestAnimationFrame(tick);
        }
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    const ro = new ResizeObserver(measure);
    if (sectionRef.current) ro.observe(sectionRef.current);
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(m.raf);
    };
  }, [measure]);

  const run = () => {
    const m = motion.current;
    if (m.raf) return;
    const tick = () => {
      m.raf = 0;
      const st = stageRef.current;
      if (!st) return;
      m.cx += (m.tx - m.cx) * 0.08;
      m.cy += (m.ty - m.cy) * 0.08;
      st.style.transform = `rotateY(${(m.cx * TILT).toFixed(3)}deg) rotateX(${(-m.cy * TILT * 0.6).toFixed(3)}deg)`;
      if (Math.abs(m.tx - m.cx) > 0.0005 || Math.abs(m.ty - m.cy) > 0.0005) m.raf = requestAnimationFrame(tick);
    };
    m.raf = requestAnimationFrame(tick);
  };

  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    const m = motion.current;
    if (m.reduce || e.pointerType === "touch" || window.scrollY > 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    m.tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    m.ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
    run();
  };
  const onLeave = () => {
    motion.current.tx = 0;
    motion.current.ty = 0;
    run();
  };

  // Clicking the JS logo replays the intro.
  const replay = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!motion.current.reduce && introDone) setIntroDone(false);
  };

  const intro = !introDone;

  return (
    <div className="hero-root" id="top">
      <header className={`navbar ${intro ? "nin" : ""}`}>
        <a href="#top" className="logo" aria-label="Home (replays the intro)" onClick={replay}>
          JS
        </a>
        <nav aria-label="Main" className="navlist">
          <ul>
            {LINKS.map((l) => (
              <li key={l.href}>
                <a className="nl" href={l.href}>
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="nav-right">
          <a className="cta" href="#contact">
            Let’s talk <Arrow />
          </a>
          <button
            type="button"
            className="menu-btn"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? "Close" : "Menu"}
          </button>
        </div>
        <nav id="mobile-menu" aria-label="Main (mobile)" className={`menu-panel ${menuOpen ? "open" : ""}`}>
          <ul>
            {LINKS.map((l) => (
              <li key={l.href}>
                <a href={l.href} onClick={() => setMenuOpen(false)}>
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <section
        ref={sectionRef}
        className={`hero ${intro ? "hin" : ""}`}
        aria-label="Intro"
        onPointerMove={onMove}
        onPointerLeave={onLeave}
      >
        <h1 className="sr-only-h1">Joseph Studio — Njuma Joseph</h1>
        <div ref={stageRef} className="hero-stage">
          <div className="hero-layer" style={{ transform: BACK_T }}>
            <p
              className={`hero-name n1 ${intro ? "jin" : ""}`}
              aria-hidden="true"
              style={{
                left: fit ? `${fit.jl}px` : "clamp(16px, 2.8vw, 40px)",
                fontSize: fit ? `${fit.fs}px` : "clamp(64px, 12vw, 240px)",
                top: fit?.jt !== undefined ? `${fit.jt}px` : undefined,
              }}
            >
              Joseph
            </p>
          </div>
          <div className="hero-layer" style={{ transform: MID_T }}>
            {/* eslint-disable-next-line @next/next/no-img-element -- cut-out sized by CSS height, not a fixed box */}
            <img
              className={`fig ${intro ? "fin" : ""}`}
              src="/media/hero-joseph.webp"
              alt="Njuma Joseph"
              fetchPriority="high"
              style={
                fit?.figH !== undefined
                  ? { height: `${fit.figH}px`, left: `${fit.figX}px`, bottom: `${fit.figB}px` }
                  : undefined
              }
            />
          </div>
          <div className="hero-layer" style={{ transform: FRONT_T }}>
            <p
              className={`hero-name n2 ${intro ? "sin" : ""}`}
              aria-hidden="true"
              style={
                fit?.sFs !== undefined
                  ? { fontSize: `${fit.sFs}px`, right: `${fit.sRight}px`, top: `${fit.sTop}px` }
                  : undefined
              }
            >
              Studio<span className="tm">™</span>
            </p>
          </div>
        </div>
      </section>

      {intro && (
        <div className="intro" aria-hidden="true">
          <div
            ref={winRef}
            className="js-win"
            onAnimationEnd={(e) => {
              if (e.animationName === "jsGrow") setIntroDone(true);
            }}
          >
            <span className="js-txt">JS</span>
          </div>
        </div>
      )}
    </div>
  );
}
