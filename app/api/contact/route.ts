/**
 * The contact form: emails each message to Joseph through Resend (https://resend.com), so the visitor never
 * leaves the page. Hitting Reply in the inbox answers the visitor directly.
 *
 * Environment (set in Vercel → Project → Settings → Environment Variables):
 *   RESEND_API_KEY   required; without it this route answers 503 and the form shows a "couldn't send" message
 *   CONTACT_TO       where messages go (defaults to the address shown on the site)
 *   CONTACT_FROM     sender; defaults to Resend's test sender, which can only deliver to the Resend account's own
 *                    email. After verifying a domain in Resend, set e.g. "Joseph Studio <hello@yourdomain.com>".
 */

const NEEDS = ["Website", "Landing page", "App", "Other"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Best-effort limit per IP: 5 messages per 10 minutes on each server instance.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > MAX_PER_WINDOW;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  // Bots fill the hidden "company" field; people never see it. Pretend it worked.
  if (str(body.company, 200)) return Response.json({ ok: true });

  const name = str(body.name, 100);
  const email = str(body.email, 200);
  const message = str(body.message, 5000);
  const need = NEEDS.includes(str(body.need, 40)) ? str(body.need, 40) : "";

  if (!name) return Response.json({ error: "Please add your name." }, { status: 400 });
  if (!EMAIL_RE.test(email)) return Response.json({ error: "That email address doesn’t look right." }, { status: 400 });
  if (message.length < 10) return Response.json({ error: "Please write a little more about what you need." }, { status: 400 });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (limited(ip)) return Response.json({ error: "Too many messages. Please try again in a few minutes." }, { status: 429 });

  const key = process.env.RESEND_API_KEY;
  if (!key) return Response.json({ error: "not_configured" }, { status: 503 });

  const to = process.env.CONTACT_TO || "josephnjuma793@gmail.com";
  const from = process.env.CONTACT_FROM || "Joseph Studio <onboarding@resend.dev>";
  const subject = `New enquiry${need ? ` · ${need}` : ""} from ${name}`;
  const text = `${message}\n\n${name} · ${email}${need ? `\nNeeds: ${need}` : ""}\n\nSent from the contact form on your portfolio.`;
  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.6;color:#0A0A0A">
<p style="margin:0 0 4px;font:500 12px monospace;letter-spacing:.12em;text-transform:uppercase;color:#6A6A6A">New enquiry${need ? ` · ${esc(need)}` : ""}</p>
<p style="margin:0 0 16px"><strong>${esc(name)}</strong> · <a href="mailto:${esc(email)}">${esc(email)}</a></p>
<p style="margin:0 0 16px;white-space:pre-wrap">${esc(message)}</p>
<p style="margin:0;color:#6A6A6A;font-size:13px">Reply to this email to answer ${esc(name)} directly.</p>
</div>`;

  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], reply_to: email, subject, text, html }),
  });
  if (!r.ok) {
    console.error("contact: Resend error", r.status, (await r.text()).slice(0, 300));
    return Response.json({ error: "send_failed" }, { status: 502 });
  }
  return Response.json({ ok: true });
}
