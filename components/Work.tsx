"use client";

import { useEffect, useRef } from "react";
import { useReveal } from "@/lib/useReveal";

// The "Built with" tags are a guess until Shortlist's real stack is confirmed (see design-handoff/CLAUDE.md).
const STACK = ["Next.js", "TypeScript", "Tailwind CSS", "Python"];

export default function Work() {
  const { ref: rootRef, cls } = useReveal<HTMLElement>({ replay: true });
  const mediaRef = useRef<HTMLAnchorElement>(null);
  const bubRef = useRef<HTMLDivElement>(null);
  const vidRef = useRef<HTMLVideoElement>(null);
  const reduce = useRef(false);

  useEffect(() => {
    reduce.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Browsers only autoplay muted video; set it on the element itself so it always starts.
    const v = vidRef.current;
    if (v) {
      v.muted = true;
      v.play().catch(() => {});
    }
  }, []);

  // The screenshot tilts gently toward the cursor and a "Visit" bubble follows it.
  const onMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    const media = mediaRef.current;
    if (!media) return;
    const r = media.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    const bub = bubRef.current;
    if (bub) {
      bub.style.transform = `translate(${x}px,${y}px)`;
      bub.style.opacity = "1";
      bub.style.scale = "1";
    }
    if (!reduce.current)
      media.style.transform = `rotateY(${((x / r.width - 0.5) * 5).toFixed(2)}deg) rotateX(${((0.5 - y / r.height) * 4).toFixed(2)}deg)`;
  };
  const onLeave = () => {
    const bub = bubRef.current;
    if (bub) {
      bub.style.opacity = "0";
      bub.style.scale = "0.4";
    }
    if (mediaRef.current) mediaRef.current.style.transform = "";
  };

  return (
    <section id="work" ref={rootRef} className={`sec ${cls}`} aria-labelledby="work-title">
      <div className="wrap wk-wrap">
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div className="wk-top">
            <div className="fd wk-label" style={{ transitionDelay: "0s" }}>
              <p style={{ color: "var(--ash)" }}>(04)</p>
              <h2 id="work-title">Work</h2>
            </div>
            <p className="fd wk-lead" style={{ transitionDelay: ".1s" }}>
              Things I’ve designed, built and shipped.
            </p>
          </div>
          <div className="hl" />
        </div>

        <article style={{ display: "flex", flexDirection: "column", gap: "clamp(28px, 3.5vw, 44px)" }}>
          <div className="wk-top" style={{ gap: 24 }}>
            <h3 aria-label="Shortlist" className="wk-title">
              {"Shortlist".split("").map((ch, i) => (
                <span className="lm" key={i} aria-hidden="true">
                  <span className="lt" style={{ transitionDelay: `${(0.25 + i * 0.05).toFixed(2)}s` }}>
                    {ch}
                  </span>
                </span>
              ))}
            </h3>
            <p className="fd lbl" style={{ transitionDelay: ".5s", paddingBottom: 12 }}>
              01 · Featured · shortlist.ink
            </p>
          </div>

          <div style={{ perspective: 1600 }}>
            <a
              ref={mediaRef}
              className="mlink med"
              href="https://shortlist.ink"
              target="_blank"
              rel="noopener"
              aria-label="Visit shortlist.ink (opens in a new tab)"
              onPointerMove={onMove}
              onPointerLeave={onLeave}
            >
              <div className="browser-bar">
                <i />
                <i />
                <i />
                <span>shortlist.ink</span>
              </div>
              <video
                ref={vidRef}
                src="/media/shortlist-recording.mp4"
                poster="/media/shortlist-poster.jpg"
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
                aria-label="Screen recording of the Shortlist website"
              />
              <div className="bub" ref={bubRef} aria-hidden="true">
                Visit ↗
              </div>
            </a>
          </div>

          <div className="feat">
            <p className="fd feat-lead" style={{ transitionDelay: ".9s" }}>
              An AI resume builder that gets people past the ATS bots.
            </p>
            <div className="feat-grid">
              <div className="fd feat-item" style={{ transitionDelay: "1s" }}>
                <p className="lbl">Role</p>
                <p className="v">Founder · Design · Development</p>
              </div>
              <div className="fd feat-item" style={{ transitionDelay: "1.1s" }}>
                <p className="lbl">What it does</p>
                <p className="v">ATS keyword optimisation · Job-to-resume matching · Resume scoring</p>
              </div>
              <div className="span2 feat-item" style={{ gap: 12 }}>
                <p className="fd lbl" style={{ transitionDelay: "1.2s" }}>
                  Built with
                </p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {STACK.map((s, i) => (
                    <span key={s} className="fd tag" style={{ transitionDelay: `${(1.31 + i * 0.06).toFixed(2)}s` }}>
                      {s}
                    </span>
                  ))}
                </div>
              </div>
              <div className="fd span2" style={{ transitionDelay: "1.65s" }}>
                <a className="visit" href="https://shortlist.ink" target="_blank" rel="noopener">
                  Visit site ↗
                </a>
              </div>
            </div>
          </div>
        </article>

        <div className="more">
          <div className="fd soon" style={{ transitionDelay: "1.8s" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <p className="lbl">02 · Coming soon</p>
              <h3>Client website</h3>
            </div>
            <p className="note">Added with the client’s permission</p>
          </div>
          <div className="fd soon" style={{ transitionDelay: "1.92s" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <p className="lbl">03 · Coming soon</p>
              <h3>Concept project</h3>
            </div>
            <p className="note">A self-initiated design and build</p>
          </div>
        </div>
      </div>
    </section>
  );
}
