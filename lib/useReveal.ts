"use client";

import { useEffect, useRef, useState } from "react";

const FORCE = "jsr:reveal";

/** Show a section in its revealed state at once, without its entrance animation. */
export function forceReveal(id: string) {
  if (id) window.dispatchEvent(new CustomEvent(FORCE, { detail: id }));
}

type Options = {
  /** Play again every time the section re-enters view; reset (without animating) once fully out of view. */
  replay?: boolean;
};

/**
 * Section entrance, as in the design: adds `rv` when the section comes into view.
 * Returns the className to put on the section root.
 */
export function useReveal<T extends HTMLElement>({ replay = false }: Options = {}) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  const [instant, setInstant] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let dead = false;
    let shown = false;
    const show = () => {
      shown = true;
      setInstant(false);
      setInView(true);
    };
    const reset = () => {
      if (!shown) return;
      shown = false;
      setInstant(true);
      setInView(false);
      requestAnimationFrame(() => requestAnimationFrame(() => !dead && setInstant(false)));
    };

    if (!("IntersectionObserver" in window)) {
      show();
      return;
    }

    const io = replay
      ? new IntersectionObserver(
          (es) => {
            const e = es[es.length - 1];
            if (e.isIntersecting && e.intersectionRatio >= 0.1) show();
            else if (!e.isIntersecting) reset();
          },
          { threshold: [0, 0.1] },
        )
      : new IntersectionObserver(
          (es) => {
            if (es.some((e) => e.isIntersecting)) {
              show();
              io.disconnect();
            }
          },
          { threshold: 0.15 },
        );
    io.observe(el);

    // A scroll transition has already played this section's entrance: jump to the revealed state.
    const onForce = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== el.id || shown) return;
      shown = true;
      setInstant(true);
      setInView(true);
      requestAnimationFrame(() => requestAnimationFrame(() => !dead && setInstant(false)));
      if (!replay) io.disconnect();
    };
    window.addEventListener(FORCE, onForce);

    // Safety net: if the observer stays silent but the section is on screen, reveal anyway.
    const safety = setTimeout(() => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) show();
    }, 1200);

    return () => {
      dead = true;
      clearTimeout(safety);
      io.disconnect();
      window.removeEventListener(FORCE, onForce);
    };
  }, [replay]);

  return { ref, inView, cls: `${inView ? "rv" : ""}${instant ? " nt" : ""}` };
}

export function usePrefersReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduce(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return reduce;
}
