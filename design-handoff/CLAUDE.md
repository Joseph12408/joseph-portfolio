# Joseph Studio™ — portfolio site (design handoff)

Personal portfolio for **Njuma Joseph** (brand: Joseph Studio™). The design was made on a Claude design canvas, section by section. This folder holds the design as it stands. The job now is to build it as a real website and produce the two AI transition clips.

## What's in this folder

| Path | What it is |
| --- | --- |
| `design/*.dc.html` | One design-canvas component per section (see "Reading the design files") |
| `design/Main.dc.html` | Design system and spec sheet: palette, type, spacing, grid, motion |
| `design/Sitemap.dc.html` | The sitemap (v2) and where the build differs from it |
| `design/FullPage.dc.html` | All sections stacked, with transitions: hero stacking reveal, Services → Contact black wipe, slow drift on the big headers |
| `design/Transitions.dc.html` | Storyboard of the five section-to-section transitions, with exact timings in its `paint()` function |
| `design/canvas.json` | Board layout of the canvas (reference only) |
| `assets/` | Images and video used by the design |
| `docs/higgsfield-transitions-guide.md` | Step-by-step guide for generating the spin and flip clips with the Higgsfield API, then wiring all five transitions to scroll |

## Reading the design files

Each `.dc.html` is a small component, not a page to ship:

- markup lives inside `<x-dc>`, styles inside `<helmet>`;
- `{{ name }}` binds to values returned by `renderVals()` in the `class Component extends DCLogic` script;
- `componentDidMount` holds the animation and measuring code (IntersectionObserver reveals, tilt, `fit()` text sizing);
- `data-props` on the script tag lists the canvas tweaks and their defaults;
- `/_blob/<id>` URLs are the files in `assets/` (map below).

Rebuild them as components. Copy the values (sizes, easings, delays, copy) exactly; don't copy the canvas plumbing.

| Blob id | File |
| --- | --- |
| f82912c442443a34d381304754151e7e | assets/hero-joseph.webp (current hero: Joseph, black tee) |
| 48caad30cc3a88f8f4723c583c658a78 | assets/hero-joseph-b-high-angle.webp (hero variant B: black shirt, high angle) |
| f8830b361a2be3e76626d87c6c8cc773 | assets/about-figure-placeholder.png (placeholder, to be replaced by Joseph's photo) |
| 5625787f9d4613058d285ad293f0211e | assets/tools-head-placeholder.png (placeholder, chest up) |
| d40a0931d495a863abf8275b33af3026 | assets/shortlist-recording.mp4 |
| cbf039ab4f81366694b034ed979375b0 | assets/shortlist-poster.jpg |
| aaaeb2d8a1cc069e33d683e6a598f73b / 8e534e21f502954fa2c1142512a9cfc6 | assets/about-dither-colour.png / about-dither-mono.png (optional pixel effect, off by default) |
| 29774b1e18de22ca47271a585941ac0b | assets/old-hero-placeholder.webp (old placeholder, used only in the storyboard) |

## Design system (from Main.dc.html)

- **Colour:** black and white. Ink `#0A0A0A`, paper `#FAFAFA`, grey text `#6A6A6A`, lines `#DADADA`, panel `#F0F0F0`. Contact and footer are white on black.
- **Type:** Archivo (variable, width 62–125, weight 400–900) for big uppercase headings, condensed; Bricolage Grotesque for headings and the JS logo; IBM Plex Mono for labels and numbers. Don't swap in Inter or Space Grotesk.
- **Motion:** easing `cubic-bezier(.16,1,.3,1)`; staggered fade-ups as sections enter; masked letter slide-ups on big words; every animation has a reduced-motion fallback.

## Sections, in order

1. **Nav + Hero** (`Hero.dc.html`; variant `HeroB.dc.html`, not yet chosen): JS logo, links, "Let's talk" button; JOSEPH behind the figure, STUDIO™ in front; 3D tilt follows the cursor; logo-window intro reveal on load.
2. **Who I Am** (`About.dc.html`): big header, full-body photo with blob trackers pointing to labels, word-by-word statement.
3. **Tools** (`ToolsC.dc.html`): chest-up photo with nine floating tool logos; brand colour only on hover.
4. **Work** (`Projects.dc.html`): Shortlist featured with the screen recording in a browser frame, links to https://shortlist.ink; two "coming soon" slots.
5. **Services** (`Services.dc.html`): three fanned frosted-glass cards.
6. **Contact + Footer** (`Contact.dc.html`): email josephnjuma793@gmail.com, copy button, optional form, social links, giant wordmark.

Social links show only the platform name; the handle lives in the URL alone:
Instagram https://www.instagram.com/filthy_wayne/ · TikTok https://www.tiktok.com/@datboipayne · X https://x.com/joe_narcs · LinkedIn (URL still needed).

## Proposed stack

Next.js (App Router) + TypeScript + Tailwind CSS, GSAP with ScrollTrigger for the scroll transitions, Lenis for smooth scroll, deployed on Vercel. Confirm with Joseph before scaffolding.

## Transitions

All five are scroll-driven (pinned and scrubbed), not timed. 03–05 are pure code; 01 (360° spin) and 02 (break and flip) use generated video clips turned into frames. Full steps: `docs/higgsfield-transitions-guide.md`. Timings: `design/Transitions.dc.html`, `paint()`.

## Higgsfield API rules

- The key goes in `.env.local` as `HF_KEY="<key id>:<key secret>"`. Add `.env*` to `.gitignore`. Never commit it, print it, or use it in browser code. Generation runs from a local script (`scripts/`), never from the live site.
- Joseph has a prepaid dollar balance. Before every paid request, show the estimated cost and get his OK.
- Download every output the same day: files are deleted after 7 days.

## Still open

- Joseph's own photos for Who I Am (full body) and Tools (chest up), plus the shots in the guide.
- Pick Hero or HeroB.
- LinkedIn URL; optional GitHub link; domain name.
- Shortlist's real tech stack (the "Built with" tags are a guess; React probably wasn't used).
- Nav: change FAQ to Contact; mobile menu.
- Wire the contact form (Resend or Formspree).
- 404 page reusing the logo-window transition.
- Lenis logo for the Tools section.
