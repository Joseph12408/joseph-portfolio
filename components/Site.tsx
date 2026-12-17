"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Hero from "./Hero";
import About from "./About";
import Tools from "./Tools";
import Work from "./Work";
import Services from "./Services";
import Contact from "./Contact";
import { DRIFT, deal, flap, flip, gather, spin, type Scene } from "@/lib/scenes";
import { forceReveal } from "@/lib/useReveal";
import { frames } from "@/lib/frames";

gsap.registerPlugin(ScrollTrigger);
// Phones show and hide their toolbars while scrolling; don't re-measure the page for that.
ScrollTrigger.config({ ignoreMobileResize: true });

// The five transitions run on every screen tall enough for a pinned section (wide screens use the
// design's layouts, phones and tablets compact ones), unless the visitor prefers reduced motion.
const TRANSITIONS = "(min-height: 520px) and (prefers-reduced-motion: no-preference)";
const REDUCED = "(prefers-reduced-motion: reduce)";
// Extra scroll each transition holds for, in screens, on top of the one screen it always takes.
const HOLD = 0.6;
const BUILDERS = [spin, flip, gather, deal, flap];

const idle = (fn: () => void) => {
  if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(fn, { timeout: 600 });
  else setTimeout(fn, 60);
};

/**
 * Scroll transitions between the sections (design/Transitions.dc.html), driven by GSAP ScrollTrigger
 * with Lenis smooth scrolling. Each one plays on its own fixed layer, built ahead of time from clones
 * of the two sections, while the page scrolls through a spacer underneath.
 */
function enableTransitions(root: HTMLElement, hero: HTMLElement, host: HTMLElement) {
  root.classList.add("tr-on");
  const spacers = Array.from(root.querySelectorAll<HTMLElement>(".tr-spacer"));
  const secs = ["about", "tools", "work", "services", "contact"].map((id) => document.getElementById(id)!);
  const As = [hero, ...secs.slice(0, 4)];
  const layers = BUILDERS.map(() => {
    const d = document.createElement("div");
    d.className = "scene";
    d.setAttribute("aria-hidden", "true");
    d.inert = true;
    host.append(d);
    return d;
  });
  const scenes: (Scene | null)[] = BUILDERS.map(() => null);
  let queued: number[] = [];
  let warmers: ScrollTrigger[] = [];
  let triggers: ScrollTrigger[] = [];

  // ScrollTrigger can fire onToggle while a trigger is still being created (when the page loads already
  // scrolled into a transition), so the trigger is passed in directly rather than read from `triggers`.
  const build = (i: number, st: ScrollTrigger | undefined = triggers[i]) => {
    if (!st) return;
    const layer = layers[i];
    layer.replaceChildren();
    layer.className = "scene";
    layer.removeAttribute("style");
    // Laid out but invisible while building, so the scene can measure its pieces.
    layer.classList.remove("on", "warm");
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    const scene = BUILDERS[i]({ layer, A: As[i], B: secs[i], start: st.start, end: st.end, vw, vh, k: vw / 880 });
    scene.paint(st.progress);
    layer.classList.toggle("on", !!st.isActive);
    layer.classList.toggle("warm", !!warmers[i]?.isActive);
    scenes[i] = scene;
  };

  triggers = spacers.map((sp, i) =>
    ScrollTrigger.create({
      trigger: sp,
      // The first one starts a pixel in, so the live hero (intro, tilt) is what shows at the very top.
      start: i === 0 ? "top bottom-=1" : "top bottom",
      end: "bottom top",
      onToggle: (self) => {
        if (self.isActive) {
          forceReveal(As[i].id);
          forceReveal(secs[i].id);
          if (!scenes[i]) build(i, self);
        }
        layers[i].classList.toggle("on", !!self.isActive);
      },
      onUpdate: (self) => scenes[i]?.paint(self.progress),
    }),
  );

  // A screen before each transition, paint its layer almost invisibly so its first real frame is ready.
  warmers = spacers.map((sp, i) =>
    ScrollTrigger.create({
      trigger: sp,
      start: "top bottom+=30%",
      end: "bottom top-=30%",
      onToggle: (self) => {
        if (self.isActive && !scenes[i]) build(i);
        layers[i].classList.toggle("warm", !!self.isActive);
      },
    }),
  );

  // Clones go stale when the layout changes: rebuild after every refresh, the active one first.
  const buildQueued = () => {
    const i = queued.shift();
    if (i === undefined) return;
    if (!scenes[i]) build(i);
    idle(buildQueued);
  };
  const onRefresh = () => {
    scenes.fill(null);
    layers.forEach((l) => l.classList.remove("on", "warm"));
    const active = triggers.findIndex((t) => t.isActive);
    if (active >= 0) build(active);
    queued = BUILDERS.map((_, i) => i).filter((i) => i !== active);
    idle(buildQueued);
  };
  ScrollTrigger.addEventListener("refresh", onRefresh);
  // The spin and flip clips: load their frames once the page has settled.
  idle(() => {
    frames("spin");
    frames("flip");
  });

  // Content can change height (images, fonts, the contact form): re-measure when it does.
  let t = 0;
  const ro = new ResizeObserver(() => {
    clearTimeout(t);
    t = window.setTimeout(() => ScrollTrigger.refresh(), 150);
  });
  ro.observe(root);
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  ScrollTrigger.refresh();

  return () => {
    clearTimeout(t);
    ro.disconnect();
    ScrollTrigger.removeEventListener("refresh", onRefresh);
    triggers.forEach((tr) => tr.kill());
    warmers.forEach((tr) => tr.kill());
    layers.forEach((l) => l.remove());
    queued = [];
    root.classList.remove("tr-on");
  };
}

/** Without the transitions, the giant headings drift slower than the page (design/FullPage.dc.html). */
function enableDrift(root: HTMLElement) {
  const heads = Array.from(root.querySelectorAll<HTMLElement>(".shh"));
  const update = () => {
    const vh = window.innerHeight;
    for (const h of heads) {
      const r = h.getBoundingClientRect();
      const cur = parseFloat(h.dataset.drift || "0") || 0;
      const mid = r.top - cur + r.height / 2;
      if (mid < -400 || mid > vh + 400) continue;
      const v = (mid - vh / 2) * DRIFT;
      h.dataset.drift = v.toFixed(1);
      h.style.transform = `translate3d(0,${v.toFixed(1)}px,0)`;
    }
  };
  gsap.ticker.add(update);
  return () => {
    gsap.ticker.remove(update);
    heads.forEach((h) => {
      h.style.transform = "";
      h.dataset.drift = "0";
    });
  };
}

export default function Site() {
  const rootRef = useRef<HTMLElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current!;
    const mm = gsap.matchMedia();
    mm.add({ on: TRANSITIONS, reduce: REDUCED }, (ctx) => {
      const { on, reduce } = ctx.conditions as { on: boolean; reduce: boolean };
      if (on) return enableTransitions(root, heroRef.current!, hostRef.current!);
      if (!reduce) return enableDrift(root);
    });
    return () => mm.revert();
  }, []);

  const spacer = <div className="tr-spacer" aria-hidden="true" style={{ "--hold": HOLD } as React.CSSProperties} />;
  return (
    <main ref={rootRef} className="fp">
      <div ref={heroRef}>
        <Hero />
      </div>
      {spacer}
      <About />
      {spacer}
      <Tools />
      {spacer}
      <Work />
      {spacer}
      <Services />
      {spacer}
      <Contact />
      <div ref={hostRef} />
    </main>
  );
}
