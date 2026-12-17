"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useReveal } from "@/lib/useReveal";
import { scrollToTarget } from "./SmoothScroll";

const EMAIL = "josephnjuma793@gmail.com";

// Social links show only the platform name; the handle lives in the URL alone.
// WhatsApp comes first: it's what most people reach for. The link opens a chat with a greeting filled in.
const WHATSAPP = `https://wa.me/237680337268?text=${encodeURIComponent("Hi Joseph, I found you through your portfolio.")}`;
const SOCIALS = [
  { name: "WhatsApp", href: WHATSAPP },
  { name: "Instagram", href: "https://www.instagram.com/filthy_wayne/" },
  { name: "TikTok", href: "https://www.tiktok.com/@datboipayne" },
  { name: "X", href: "https://x.com/joe_narcs" },
  { name: "LinkedIn", href: "https://www.linkedin.com/in/njuma-joseph-540505331/" },
];

type FormState = { status: "idle" | "sending" | "sent" } | { status: "error"; message: string };

export default function Contact() {
  const { ref: rootRef, cls } = useReveal<HTMLElement>({ replay: true });
  const wmRef = useRef<HTMLParagraphElement>(null);
  const wmtRef = useRef<HTMLSpanElement>(null);
  const [copied, setCopied] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<FormState>({ status: "idle" });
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

  // Sends through /api/contact (Resend) to Joseph's inbox without leaving the page; the visitor only sees a confirmation.
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (form.status === "sending") return;
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setForm({ status: "sending" });
    try {
      const r = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(f),
      });
      if (r.ok) return setForm({ status: "sent" });
      const { error } = (await r.json().catch(() => ({}))) as { error?: string };
      // Validation and rate-limit messages are written for the visitor; anything else is a sending problem.
      const own = r.status === 400 || r.status === 429;
      setForm({
        status: "error",
        message: own && error ? error : `Something went wrong sending that. Please try again, or email ${EMAIL}.`,
      });
    } catch {
      setForm({ status: "error", message: `Couldn’t reach the server. Check your connection, or email ${EMAIL}.` });
    }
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
              {form.status === "sent" ? (
                <div className="ok" role="status">
                  <p className="t">Thanks, message received.</p>
                  <p className="s">I’ll get back to you soon.</p>
                </div>
              ) : (
                <form className="ct-form" onSubmit={submit}>
                  <div className="frow">
                    <label className="fld">
                      <span>Name</span>
                      <input type="text" name="name" autoComplete="name" required maxLength={100} />
                    </label>
                    <label className="fld">
                      <span>Email</span>
                      <input type="email" name="email" autoComplete="email" required maxLength={200} />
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
                    <textarea name="message" rows={3} required minLength={10} maxLength={5000} />
                  </label>
                  {/* Left empty by people (it's hidden); bots fill it in, and the server drops those messages. */}
                  <label className="hp" aria-hidden="true">
                    Company
                    <input type="text" name="company" tabIndex={-1} autoComplete="off" />
                  </label>
                  <div className="ct-send">
                    <button className="btn solid" type="submit" disabled={form.status === "sending"}>
                      {form.status === "sending" ? "Sending…" : "Send message ↗"}
                    </button>
                    {form.status === "error" && (
                      <p className="ct-err" role="alert">
                        {form.message}
                      </p>
                    )}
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
