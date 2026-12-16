@AGENTS.md

# Joseph Studio™ portfolio

Single-page portfolio for Njuma Joseph. Next.js 16 (App Router) + TypeScript + Tailwind v4, Lenis smooth scroll, GSAP installed for the scroll transitions.

- Design handoff (source of truth for sizes, easings, copy): `design-handoff/CLAUDE.md` and `design-handoff/design/*.dc.html`.
- Sections live in `components/` (Hero, About, Tools, Work, Services, Contact); `components/Site.tsx` holds the page-level scroll transitions from `FullPage.dc.html`. Styles are in `app/globals.css`, one block per section.
- Assets are served from `public/media/`.
- The transitions run on every screen at least 520px tall (not with reduced motion). Who I Am and Tools are pinned one-screen sections everywhere (`.scr-m`); wide screens (≥1100px) use the design's layouts and also pin Services, while phones and tablets use compact layouts with Services stacked. Tools logo positions live in `POS` in `components/Tools.tsx` (wide, then phone).

## Higgsfield API

- Key lives in `.env.local` as `HF_CREDENTIALS` (key-id:key-secret). `HF_KEY` is also accepted. Never print, log, commit or ship it to browser code.
- Generation runs only from local scripts in `scripts/`, never from the site.
- Before every paid request, show Joseph the estimated cost and get his OK.
- Download outputs the same day: Higgsfield deletes them after 7 days.

## Generated media (Higgsfield)

- `public/media/about-joseph.webp` (mirrored, so the bag is on the left) and `tools-joseph.webp` are generated from the real hero photo with `bytedance/seedream/v5.0/pro/edit`, keyed with `scripts/cutout.py`.
- The spin (01) and flip (02) are Kling 3.0 Pro clips (`kling-video/v3.0/pro/image-to-video`, first + last frame), turned into transparent frames in `public/media/frames/` by `scripts/frames.py`. Frame counts and sizes in `lib/frames.ts` must match those files.
- Clip key frames are composed so each pose sits in the clip frame exactly as it sits in its box on the site (fit to height and centred, or fit to width and bottom-aligned); `aspectBox` in `lib/scenes.ts` relies on that.
- `scripts/hf.ts run <endpoint> <job.json> <out> --upload key=path` runs a job; inputs, sources and outputs live in `generated/` (git-ignored), and `generated/spend.json` logs every paid run.
- Price check before any run: `node scripts/hf.ts estimate <endpoint> <job.json>` (free). The model catalogue is `GET https://api.higgsfield.ai/models`.
