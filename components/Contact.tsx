"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useReveal } from "@/lib/useReveal";
import { scrollToTarget } from "./SmoothScroll";

const EMAIL = "josephnjuma793@gmail.com";

// Social links show only the platform name; the handle lives in the URL alone.
// LinkedIn shows up once its URL is filled in.
const LINKEDIN_URL: string | null = null;
const SOCIALS = [
  { name: "Instagram", href: "https://www.instagram.com/filthy_wayne/" },
  { name: "TikTok", href: "https://www.tiktok.com/@datboipayne" },
  { name: "X", href: "https://x.com/joe_narcs" },
  ...(LINKEDIN_URL ? [{ name: "LinkedIn", href: LINKEDIN_URL }] : []),
];

export default function Contact() {
  const { ref: rootRef, cls } = useReveal<HTMLElement>({ replay: true });
  const wmRef = useRef<HTMLParagraphElement>(null);
  const wmtRef = useRef<HTMLSpanElement>(null);
  const [copied, setCopied] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Size the wordmark so "JOSEPH STUDIO™" spans the full width at any screen size, whatever font has loaded.
  const fitWm = useCallback(() => {
    const wm = wmRef.current;
    const wmt = wmtRef.current;
    if (!wm || !wmt) return;
    wm.style.fontSize = "100px";
    const w = wmt.getBoundingClientRect().width / (parseFloat(getComputedStyle(wmt).scale) || 1);
    const avail = wm.clientWidth * 0.98;
    if (w > 0) wm.style.fontSize = `${Math.floor(((100 * avail) / w) * 10) / 10}px`;
  }, []);

  useEffect(() => {
    fitWm();
    document.fonts?.ready.then(fitWm);
    const ro = new ResizeObserver(fitWm);
    if (wmRef.current) ro.observe(wmRef.current);
    return () => {
      ro.disconnect();
      clearTimeout(copyTimer.current);
    };
  }, [fitWm]);

  const copy = () => {
    const done = () => {
      setCopied(true);
      clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 1800);
    };
    if (navigator.clipboard) navigator.clipboard.writeText(EMAIL).then(done, done);
    else done();
  };

  // No form service is wired yet (Resend or Formspree later). Until then the form opens the
  // visitor's email app with the message filled in, so nothing typed here gets lost.
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const need = f.get("need");
    const subject = `New enquiry${need ? ` · ${need}` : ""} from ${f.get("name")}`;
    const body = `${f.get("message")}\n\n${f.get("name")} · ${f.get("email")}`;
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  return (
    <section id="contact" ref={rootRef} className={`sec ct-sec ${cls}`} aria-labelledby="contact-title">
      <div className="wrap ct-wrap">
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div className="fd ct-label">
            <p style={{ color: "#9A9A9A" }}>(06)</p>
            <p>Contact</p>
          </div>
          <div className="chl" />
        </div>

        <h2 id="contact-title" className="ct-title">
          <span className="cln">
            <span className="clt" style={{ transitionDelay: ".2s" }}>
              Got an idea?
            </span>
          </span>
          <span className="cln">
            <span className="clt" style={{ transitionDelay: ".32s" }}>
              Let’s build it.
            </span>
          </span>
        </h2>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <p className="fd ct-sub" style={{ transitionDelay: ".55s" }}>
            Email me
          </p>
          <div className="fd" style={{ transitionDelay: ".65s", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "16px 28px" }}>
            <a className="em" href={`mailto:${EMAIL}`}>
              {EMAIL} <span className="ea" aria-hidden="true">↗</span>
            </a>
            <button className="btn" type="button" onClick={copy} aria-live="polite">
              {copied ? "Copied ✓" : "Copy email"}
            </button>
          </div>
        </div>

        <div className="fd" style={{ transitionDelay: ".8s", display: "flex", flexDirection: "column", gap: 24 }}>
          <div>
            <button className="btn" type="button" onClick={() => setFormOpen((o) => !o)} aria-expanded={formOpen} aria-controls="contact-form">
              {formOpen ? "Close the form ×" : "Prefer a form?"}
            </button>
          </div>
          <div className={`fm ${formOpen ? "open" : ""}`} id="contact-form">
            <div className="fi">
              {sent ? (
                <div className="ok">
                  <p className="t">Your email app should now be open.</p>
                  <p className="s">
                    Hit send there and I’ll get back to you soon. Nothing opened? Write to {EMAIL}.
                  </p>
                </div>
              ) : (
                <form className="ct-form" onSubmit={submit}>
                  <div className="frow">
                    <label className="fld">
                      <span>Name</span>
                      <input type="text" name="name" autoComplete="name" required />
                    </label>
                    <label className="fld">
                      <span>Email</span>
                      <input type="email" name="email" autoComplete="email" required />
                    </label>
                  </div>
                  <fieldset>
                    <legend>What do you need?</legend>
                    <div className="opts">
                      {["Website", "Landing page", "App", "Other"].map((v) => (
                        <label className="opt" key={v}>
                          <input type="radio" name="need" value={v} />
                          <span>{v}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  <label className="fld">
                    <span>Message</span>
                    <textarea name="message" rows={3} required />
                  </label>
                  <div>
                    <button className="btn solid" type="submit">
                      Send message ↗
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>

        <footer className="ftr">
          <div className="chl" />
          <p className="fd" style={{ transitionDelay: "1s", fontSize: 14, color: "#BDBDBD" }}>
            © 2026 Njuma Joseph
          </p>
          <nav aria-label="Social">
            <ul>
              {SOCIALS.map((s, i) => (
                <li key={s.name} className="fd" style={{ transitionDelay: `${(1.12 + i * 0.07).toFixed(2)}s` }}>
                  <a className="sl" href={s.href} target="_blank" rel="noopener">
                    {s.name} <span aria-hidden="true">↗</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <a
            className="top fd"
            style={{ transitionDelay: "1.4s" }}
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              scrollToTarget(0);
            }}
          >
            Back to top <span aria-hidden="true">↑</span>
          </a>
        </footer>
      </div>

      <p className="wm" ref={wmRef} aria-hidden="true">
        <span className="wmt" ref={wmtRef}>
          Joseph Studio<span className="tm2">™</span>
        </span>
      </p>
    </section>
  );
}
