# Portfolio transitions with the Higgsfield API

Dec 13, 2026 · @Joseph Njuma

## Overview

Only two of the five transitions need the Higgsfield API: the 360° spin (Hero → Who I Am) and the break-and-flip (Who I Am → Tools). The other three are built in code with no AI. The API makes **videos and images, not 3D models**, so both moves are made as short generated clips of you, cut out, turned into frames and played by scroll.

| Transition | Built with | Needs the API |
| --- | --- | --- |
| 01 Hero → Who I Am: 360° spin | A generated turntable clip of you, played by scroll | Yes, one video |
| 02 Who I Am → Tools: break and flip | A generated clip of your upper body tipping toward the camera, played on the top half while the legs drop away | Yes, one or two videos |
| 03 Tools → Work: logos gather, double circle reveal | Code (GSAP + CSS clip-path) | No |
| 04 Work → Services: cut, spin, deal | Code (CSS 3D) | No |
| 05 Services → Contact: split-flap | Code (CSS 3D tiles) | No |

The API is used once, offline, to make the clips. The live site never calls it, so visitors cost you nothing and your keys never reach the browser.

A true 3D model of you (any angle, a real mechanical flip) is not in the API's catalog. Higgsfield's 3D tools (Image to 3D, rigging) run on a higgsfield.ai plan's credits instead. The video route here gets a more photoreal result for these two moves anyway.

## Higgsfield API basics

The API is a separate product from higgsfield.ai, with its own US-dollar balance; plan credits don't apply to it and it doesn't use them ([help center](https://higgsfield.ai/creator-hub/help-center/integrations/what-is-the-higgsfield-api)).

| Item | Detail |
| --- | --- |
| Billing | Prepaid dollar balance, minimum top-up $5. Video is priced per second of output, images per image. Only successful generations are charged; failed ones are refunded. Funds expire one year after you add them. |
| Keys | Created in the API console ([open.higgsfield.ai](https://open.higgsfield.ai)). The secret is shown once: save it straight away. Keep it out of the website's code. |
| Base URL | `https://api.higgsfield.ai` |
| Auth header | `Authorization: Key <API_KEY_ID>:<API_KEY_SECRET>` |
| Flow | Submit JSON to a model endpoint → get `request_id` and `status_url` → poll or receive a webhook → download `video.url` when `status` is `completed`. |
| Statuses | `queued`, `in_progress`, then one of `completed`, `failed`, `nsfw`, `canceled`. |
| Input images | `POST /files/generate-upload-url` → `PUT` the file to `upload_url` → pass `public_url` as `image_url`. JPEG, PNG and WebP are accepted. |
| Output retention | 7 days, then files are deleted. Download every clip as soon as it finishes. |
| Limits | 20 concurrent requests per key. |
| SDKs | Python `pip install higgsfield-client`; Node `npm install @higgsfield/client` (server-side only). |
| Retries | Send an `Idempotency-Key` header (a UUID) so a resend after a timeout can't bill twice. |

Minimal Python call (Kling 3.0 Standard image-to-video):

```python
# export HF_KEY="your-key-id:your-key-secret"
import higgsfield_client

result = higgsfield_client.subscribe(
    "kling-video/v3.0/std/image-to-video",
    arguments={
        "image_url": "<public_url of your first frame>",
        "last_image_url": "<public_url of your last frame>",
        "prompt": "...",
        "duration": 5,
        "sound": "off",
    },
)
print(result["video"]["url"])  # download this within 7 days
```

## Step 1: Photos to shoot

Good source frames decide how real the clips look, because the video model keeps your face and clothes from the first frame. Shoot everything in one session so the outfit, lighting and hair match across every section.

- **Outfit:** the black shirt and grey trousers from the hero photo. Avoid green clothing: the clips are made on a green background and green gets cut out with it.
- **Light:** even and soft, no hard shadows on the face; daylight from a window or two lamps either side.
- **Background:** plain wall. We remove it, so it only needs to be clean.
- **Camera:** on a tripod or a stack of books, 3 m away at chest height for W and T; held high above you, looking down, for H. Leave space around you in every frame.

| Shot | Pose (the same as the current design) | Used for |
| --- | --- | --- |
| H. Hero | Camera held high above you, looking down; full body, hands in pockets, looking up into the lens. Your high-angle photo already works. | Hero, and the first frame of the spin |
| W. Who I Am | Eye level, full body, standing with a bag strap over one shoulder, one hand in a pocket and the other on the hip, like the Who I Am placeholder | Who I Am, the last frame of the spin and the first frame of the flip |
| T. Tools | Eye level, chest up, facing the camera, like the Tools placeholder | Tools, and the last frame of the flip |

Each clip runs from one section's photo to the next one's, so the motion flows straight out of the current design: H → W for the spin, the top half of W → T for the flip.

## Step 2: Generate the spin and the flip

Both clips use Kling image-to-video with a set first and last frame, so each clip starts and ends exactly on the pose the site needs.

**Prepare the frames first.** Cut yourself out of shots H, W and T and place the cut-out on a flat green background (#00B140), 9:16, 1080 × 1920. The green lets us cut the background out of every video frame cleanly later. Upload each frame with `/files/generate-upload-url` and keep its `public_url`.

### Clip 1: the 360° spin

| Setting | Value |
| --- | --- |
| Endpoint | `kling-video/v3.0/std/image-to-video` (or `kling-video/o3/first-last-frame`) |
| `image_url` | Shot H (hero, high angle) on green |
| `last_image_url` | Shot W (Who I Am pose) on green |
| `duration` | 5 |
| `sound` | `off` |
| `cfg_scale` | 0.6 (stays closer to the prompt) |

Prompt:

```text
The man turns on the spot through one full 360-degree rotation at an even speed while the camera glides smoothly down from a high overhead angle to eye level. He ends standing relaxed and facing the camera, in the final pose. Feet stay in place. Plain flat green studio background, even soft light, no shadows on the background.
```

Check the result frame by frame: the face should stay yours, and the turn should be smooth with no jump between back and front. If the turn stalls or reverses, regenerate. If it keeps drifting, split it into two 5 s clips (H → a view of your back, then back view → W) and join them.

### Clip 2: the break and flip

A video model can't literally snap a person in half, so the site does the break and the clip supplies the realistic motion of the top half.

| Setting | Value |
| --- | --- |
| Endpoint | `kling-video/v3.0/std/image-to-video` |
| `image_url` | Shot W on green, cropped from the waist up |
| `last_image_url` | Shot T on green (chest up), framed larger |
| `duration` | 3 |
| `sound` | `off` |

Prompt:

```text
The man's upper body tips forward toward the camera in one smooth, fast motion, rotating forward from the waist, then settles upright in a chest-up close-up facing the camera. Static camera. Plain flat green studio background.
```

On the site, a crack line draws across your waist, the legs drop away as a cut-out, and the top half plays this clip while it scales up to the Tools position. If the motion looks unnatural, fall back to a simple push-in: the same frames with the prompt "slow camera push-in from waist-up to chest-up, the man stays still".

## Step 3: Turn the clips into web assets

Each clip becomes a numbered set of transparent WebP frames that the site draws on a canvas as you scroll, the same technique Apple uses on its product pages. A video file can't be scrubbed smoothly backwards in every browser, and frames can.

1. **Download** the MP4 from `video.url` straight away (it is deleted after 7 days).
2. **Key out the green** and export frames at 24 fps, 900 px tall:

```bash
ffmpeg -i spin.mp4 -vf "chromakey=0x00B140:0.12:0.06,despill=green,scale=-2:900,fps=24" -c:v libwebp -lossless 0 -quality 82 frames/spin_%03d.webp
```

3. **Check the edges:** open a few frames on white and on black. Green fringing in the hair means raising the second number in `chromakey` slightly (0.12 → 0.15).
4. **Trim** to the frames you need. A 5 s spin at 24 fps is 120 frames; dropping to every second frame (60) still looks smooth when scrolled and halves the weight.
5. **Budget:** about 40–60 KB a frame, so roughly 3 MB for the spin and 1.5 MB for the flip. Load them after the hero has appeared, and show the still cut-out until they arrive.
6. **Mobile:** serve 600 px tall frames and every third frame to phones.

Blender is not needed for this route. It comes in only if you later make a true 3D model.

## Step 4: Wire each transition to scroll

Every transition is a GSAP ScrollTrigger timeline with `pin: true` and `scrub: true`, so it holds the page for about one screen of scrolling and plays forward or backward with the wheel. Lenis smooths the scroll so the scrubbing feels continuous. The storyboard board on the canvas already has the timings for 03–05; those carry over directly.

Shared frame player for 01 and 02:

```js
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
gsap.registerPlugin(ScrollTrigger);

function framePlayer(canvas, urls) {
  const ctx = canvas.getContext("2d");
  const imgs = urls.map((u) => Object.assign(new Image(), { src: u }));
  return (p) => {
    const img = imgs[Math.round(p * (imgs.length - 1))];
    if (img.complete) { ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(img, 0, 0, canvas.width, canvas.height); }
  };
}
```

1. **Hero → Who I Am (spin):** pin the hero. Over the timeline, swap the still cut-out for the canvas, play the spin frames 0 → 1, move and scale the canvas from the hero position to the Who I Am middle column, slide JOSEPH out left and STUDIO™ out right, then fade in the trackers.
2. **Who I Am → Tools (break and flip):** draw the crack line across the waist; drop the leg cut-out down and fade it; on the top half, play the flip frames while scaling it to the Tools head position; at the end swap to the Tools photo and pop the logos in one by one.
3. **Tools → Work:** logos fly into one focal point (staggered), then a black `clip-path: circle()` grows from it, the white one follows close behind, then Work's own entrance plays. The figure stays until the black covers it.
4. **Work → Services:** two lines draw through the Shortlist frame, the three strips spin on a CSS 3D carousel (fast, two turns) and land as the fanned cards; card content fades in once they settle.
5. **Services → Contact:** a grid of tiles flips in random order; each tile's back is a slice of Contact.

Respect `prefers-reduced-motion`: replace every pinned timeline with a plain cut between sections and show the still photos.

## Costs and order of work

Both clips together should cost about $2 including retries, well inside the $5 minimum top-up. Rates are per second of output, from the API console's Kling listing; the console's estimate endpoint gives the exact price before each run.

| Clip | Model | Rate | Per attempt | Expected attempts | Total |
| --- | --- | --- | --- | --- | --- |
| Spin, 5 s | Kling 3.0 Standard image-to-video | $0.042–$0.063 / s | $0.21–$0.32 | 4 | about $0.85–$1.25 |
| Flip, 3 s | Kling 3.0 Standard image-to-video | $0.042–$0.063 / s | $0.13–$0.19 | 4 | about $0.50–$0.75 |
| Upgrade if Standard looks soft | Kling 3.0 Pro image-to-video | $0.056–$0.084 / s | spin $0.28–$0.42 | as needed | — |

- [ ] Shoot photos A–E in one session
- [ ] Cut out A and D and place them on green (Claude can do this)
- [ ] Create an API key in the console and save it somewhere safe
- [ ] Upload the frames and run one test spin
- [ ] Review the spin; adjust the prompt or split it into two halves if needed
- [ ] Generate the flip
- [ ] Download both MP4s the same day
- [ ] Key out the green and export WebP frames
- [ ] Build transitions 03–05 in code (no API needed, can start now)
- [ ] Wire 01 and 02 to scroll with the frame player
- [ ] Test on a phone and with reduced motion turned on

## Sources

- [What is the Higgsfield API (help center)](https://higgsfield.ai/creator-hub/help-center/integrations/what-is-the-higgsfield-api): billing, keys, models, retention, limits
- [Meet the Higgsfield API (blog)](https://higgsfield.ai/blog/higgsfield-api): setup steps and starting rates
- [Quickstart](https://docs.higgsfield.ai/docs/quickstart.md): auth header, request and status shape
- [Requests and lifecycle](https://docs.higgsfield.ai/docs/concepts/requests.md): statuses, `video.url`, 7-day retention
- [File uploads](https://docs.higgsfield.ai/docs/concepts/file-uploads.md): upload URL flow and formats
- [Webhooks](https://docs.higgsfield.ai/docs/how-to/webhooks.md): `hf_webhook` and payload
- [Client libraries](https://docs.higgsfield.ai/docs/how-to/sdk.md): Python and TypeScript SDKs
- [Kling 3.0 Standard image-to-video](https://docs.higgsfield.ai/docs/models/kling-3/standard-image-to-video): `image_url`, `last_image_url`, duration, sound
- [Kling 3.0 endpoints](https://docs.higgsfield.ai/docs/models/kling-3) and [Kling O3 endpoints](https://docs.higgsfield.ai/docs/models/kling-o3)
- [API console model listing with per-second prices](https://open.higgsfield.ai/models/kling-video/v2.5-turbo/standard/image-to-video/playground)
- [Higgsfield CLI](https://github.com/higgsfield-ai/cli): where the 3D models live (account credits, not the API)
