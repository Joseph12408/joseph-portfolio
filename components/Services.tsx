"use client";

import { useEffect, useRef } from "react";
import SectionHead from "./SectionHead";
import { useReveal } from "@/lib/useReveal";

const icon = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  viewBox: "0 0 24 24",
  "aria-hidden": true,
};

export default function Services() {
  const { ref: rootRef, cls } = useReveal<HTMLElement>({ replay: true });
  const fanRef = useRef<HTMLDivElement>(null);

  // Scale the fanned cards down when the fan has less room than the 620px it was designed at.
  useEffect(() => {
    const fan = fanRef.current;
    if (!fan) return;
    const fit = () => {
      const fs = Math.min(1, fan.clientHeight / 620, fan.clientWidth / 1040);
      fan.style.setProperty("--fs", fs > 0 ? fs.toFixed(3) : "1");
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(fan);
    return () => ro.disconnect();
  }, []);

  return (
    <section id="services" ref={rootRef} className={`sec scr ${cls}`} aria-labelledby="services-title">
      <div className="pin">
      <div className="wrap sv-wrap">
        <SectionHead
          id="services-title"
          title="Services"
          num="05"
          intro="Three ways I can help. Pick the one that fits, or tell me what you need."
        />

        <div className="fan" ref={fanRef}>
          <div className="halo" aria-hidden="true" />

          <article className="cd c1" tabIndex={0}>
            <div className="cd-top">
              <span className="ic">
                <svg {...icon}>
                  <path d="M3 9.5 4.5 4h15L21 9.5" />
                  <path d="M3 9.5c0 1.4 1.1 2.5 2.5 2.5S8 10.9 8 9.5c0 1.4 1.1 2.5 2.5 2.5S13 10.9 13 9.5c0 1.4 1.1 2.5 2.5 2.5S18 10.9 18 9.5c0 1.4 1.3 2.5 3 2.5" />
                  <path d="M5 12v8h14v-8" />
                  <path d="M10 20v-4h4v4" />
                </svg>
              </span>
              <span className="cd-num">01</span>
            </div>
            <div className="cd-body">
              <h3>Business websites</h3>
              <p>A website that makes your business look as good as it is. For small businesses that need to look credible and win customers.</p>
            </div>
            <div className="pv lite">
              <div className="pv-bar">
                <span className="dot" />
                <span className="dot" />
                <span className="dot" />
                <span className="url">yourbusiness.com</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6, paddingBottom: 14 }}>
                <span className="bar" style={{ width: "72%", height: 10 }} />
                <span className="bar" style={{ width: "48%" }} />
              </div>
              <div className="chips">
                <span className="chip">Built from scratch</span>
                <span className="chip">Phone-first</span>
                <span className="chip">Grows with you</span>
              </div>
            </div>
            <a className="go" href="#contact">
              Let’s talk ↗
            </a>
          </article>

          <article className="cd c2 dark" tabIndex={0}>
            <div className="cd-top">
              <span className="ic">
                <svg {...icon}>
                  <path d="M12 15 9 12c1.5-4.5 4.5-8 10-9-1 5.5-4.5 8.5-9 10" />
                  <path d="M9 12H5l3-4h4" />
                  <path d="M12 15v4l4-3v-4" />
                  <path d="M6 17c-1.5 1-2 3-2 3s2-.5 3-2" />
                </svg>
              </span>
              <span className="cd-num">02</span>
            </div>
            <div className="cd-body">
              <h3>Landing pages &amp; product sites</h3>
              <p>A launch page that explains your product in seconds. For startups and founders shipping something new.</p>
            </div>
            <div className="pv dkp">
              <p className="f-bric" style={{ fontSize: 18, fontWeight: 500, letterSpacing: "-0.01em", textAlign: "center" }}>
                Launch day
              </p>
              <p style={{ fontSize: 12, lineHeight: 1.45, textAlign: "center", opacity: 0.6, padding: "6px 12px 14px" }}>
                Clear story, motion that shows, built to turn visits into sign-ups.
              </p>
              <div className="chips" style={{ justifyContent: "center" }}>
                <span className="chip dk solid">Get early access</span>
                <span className="chip dk">Watch demo</span>
              </div>
            </div>
            <a className="go" href="#contact">
              Let’s talk ↗
            </a>
          </article>

          <article className="cd c3" tabIndex={0}>
            <div className="cd-top">
              <span className="ic">
                <svg {...icon}>
                  <path d="m8 8-4 4 4 4" />
                  <path d="m16 8 4 4-4 4" />
                  <path d="m13.5 5-3 14" />
                </svg>
              </span>
              <span className="cd-num">03</span>
            </div>
            <div className="cd-body">
              <h3>Frontend &amp; mobile builds</h3>
              <p>Extra hands for your product team. React and React Native work for teams and fellow founders.</p>
            </div>
            <div className="pv code">
              <p className="f-mono" style={{ fontSize: 12, lineHeight: 1.7, opacity: 0.85 }}>
                <span style={{ opacity: 0.5 }}>01</span>&nbsp; export default function{" "}
                <span style={{ textDecoration: "underline", textUnderlineOffset: 3 }}>App</span>() {"{"}
                <br />
                <span style={{ opacity: 0.5 }}>02</span>&nbsp; &nbsp; return &lt;Screen typed clean /&gt;
                <br />
                <span style={{ opacity: 0.5 }}>03</span>&nbsp; {"}"}
              </p>
              <div className="chips" style={{ paddingTop: 14 }}>
                <span className="chip dk">Next.js</span>
                <span className="chip dk">React Native</span>
                <span className="chip dk">TypeScript</span>
              </div>
            </div>
            <a className="go" href="#contact">
              Let’s talk ↗
            </a>
          </article>
        </div>

        <p className="fd sv-foot" style={{ transitionDelay: "1s" }}>
          Not sure which fits? <a href="#contact">Let’s talk it through ↗</a>
        </p>
      </div>
      </div>
    </section>
  );
}
