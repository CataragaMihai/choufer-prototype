# DESIGN.md: Choufer homepage hero, 3D showroom prototype

Status: **approved by Mihai 2026-12-04 with overrides** (see Decisions log). Build in progress (ui-ux agent v5.2, full build).
Sources: `website_overview.md`, `answers.md`, `design/reference-friend.jpg`, `board/index.html` (direction D), `CC/Handoffs/Handoff - Choufer.md`, the GLB files (inspected: materials, textures, credits), APA `Webapp-claude/DESIGN.md` (the bar for wow, loading, theme switch).

## ASSUMED (decided by the agent; Mihai approved the file 2026-12-04, overrides marked)
1. **3 words:** warm, unhurried, assured.
2. **Fonts (confirmed by Mihai):** Young Serif (display) + Figtree (everything else). Reasons in Tokens > Type.
3. **Default theme is Day.** A stored choice wins (localStorage, applied before first paint). The OS dark setting is not followed, because the open sky is the brand image (same call Mihai made on APA: default light).
4. **Night sky is generated** (a shader gradient with a warm horizon). There is no night HDRI. The day HDR stays the environment map at low intensity, so reflections never swap. Upgrade: a Poly Haven CC0 blue-hour HDRI (2k).
5. **Switching to Night turns the headlights on**, unless the visitor has already switched them by clicking the car.
6. ~~Paint follows the fleet~~ **Overridden by Mihai:** all cars white, with Moldovan plates front and rear (white plate, black characters, blue band on the left with the flag and "MD"; invented numbers CHF 001/002/003).
7. **Labels name the model on screen (confirmed by Mihai):** "Lexus NX", "BYD Seal U", "Tesla Model S". The fleet's BMW X4 has no model, so the Tesla stands in for it. The client's BYD is a Seal 05 (a saloon), but the model is a Seal U (an SUV).
8. **"My own car" is the 4th slot:** a matte clay copy of the Lexus geometry with no brand finish. Its dot is a ring, not a filled dot.
9. **Placeholder data:** 4 seats, 3 bags, "EN"; "Transfers from €XX", "Driver for a day from €XX". The WhatsApp number is a placeholder in one constant.
10. **The page is a single-viewport hero:** no nav links and no sections below it. Desktop has an inset rounded frame. The phone runs full-bleed with no frame.
11. **No idle auto-rotate.** The car turns once on arrival and then holds still. This avoids WCAG 2.2.2 moving content and keeps dial 2 calm.
12. **Touch:** dragging on the stage turns the car, and swiping on the info card changes car. One gesture per surface, so there is no conflict.
13. **The carousel wraps:** next from the last slot goes to the first, with no dead ends.
14. ~~Optimised model copies~~ **Overridden by Mihai:** the prototype loads the original GLBs from `../3dmodels/` as they are ("we will make it lighter later"). The loading states must carry a 72 MB first load; phones are at risk.

## Intent
- **Purpose:** a demo of the homepage hero for the client. The visitor meets a car on an open-air turntable, flips between the company cars (and "my own car"), turns the car, plays with Lights and Day/Night, then taps **Book a ride**, which opens WhatsApp with a prefilled message. Success: the client says "that's it", and a tourist leaves with the feeling "Moldova feels inviting".
- **Audience:** foreign tourists (EU, US), arriving from Instagram, Google and Maps, on phones and laptops equally. English only.
- **Dial:** 2 (discreet). There is ONE signature moment, the showroom. All chrome stays calm (product-surface level).
- **References:** the client's image (`design/reference-friend.jpg`): car on a dark glossy turntable under an open cloudy sky, rounded frame, black pill top-left, stacked frosted pills top-right, frosted info bar with big numbers, small units and italic labels, dots underneath. Blacklane: quiet confidence, nothing shouts.
- **Anti-references:** cheap taxi, busy tour agency, EV configurator coldness (this sells rides, not cars), AI glass dashboards.
- **APA bar (match its standard, not its look):** content usable from the first paint; a skeleton that holds until the 3D is ready, then a choreographed reveal; theme tokens set before paint and a smooth, synced theme switch; one accent; 60 fps; a live 3D phone with its own composition; loading measured.

## Direction: "Open-air showroom"
Direction D from the board, upgraded. A real 3D car stands on a dark polished turntable under a real Moldovan-feeling sky (the HDRI). Glass chrome floats over the scene. The concept carried everywhere: **a calm driveway, not a dealership.** The warm serif type, friendly copy ("Bringing the car around") and the deep green are what make it hospitality and stop it reading as automotive retail.

What changes from the board sketch: real 3D instead of a flat SVG; a left-aligned headline instead of centred text competing with the car; a car twice the sketch's size on desktop; switching is spatial (cars drive across the floor), not a swap; and loading, error, keyboard and reduced-motion states are all specified.

## Signature moment: the showroom

**Desktop 1440×900** (frame 1416×876 at a 12 px inset)
- The sky fills the top ~58%. The turntable's far edge sits on a soft curved horizon at **y ≈ 56–58%**.
- The car sits centred with a 3/4 front view (front toward the lower right, rest yaw ≈ −35°). Its projected width is **≈ 50% of the frame** (~700 px), roof at y ≈ 46%, tyre contact at y ≈ 72%. The reflection runs down to the bar.
- The headline sits top-left in the sky; the pills stack top-right; arrow buttons sit at the car's mid-height, 32 px from the frame edges; the bar runs along the bottom with dots below it.
- Camera: vertical fov 28° (a long lens, no distortion), height 1.35 m, looking ~6° down. Distance is computed from the car's bounding box to hit the 50% width (recomputed on resize, per car, so all cars read the same size).

**Phone 390×844** (its own composition, not a shrink)
- The canvas is full-bleed behind everything. The car sits in the band between the segmented control and the dots, with projected width **≈ 88% of the viewport** (~343 px). The view is more frontal (rest yaw ≈ −28°) so the car reads compact and tall. The camera uses `setViewOffset` so the car centre lands mid-band, not mid-screen.
- The car's reflection runs under the glass card, which blurs it. That is intended.

**Frames that must look perfect (wow gate, desktop + phone)**
- F1 first paint: chrome, CSS sky, the ghost and progress on the floor.
- F2 mid-arrival: the car half-way in, swinging into its yaw, lights coming up.
- F3 rest: the hero still. It must be screenshot-worthy.
- F4 mid-switch: two cars crossing on the floor with both reflections.
- F5 Night with lights on: pools of light on the wet-looking floor.
- F6 "My own car": the clay car.

**Reduced motion:** the car appears in place without the drive or the swing. The bar crossfades, theme changes are a 300 ms crossfade, drag-to-turn still works (1:1, no inertia).

## Tokens

### Colour (hue 152, deep green; neutrals tinted toward it)
| Token | Day | Night | Use |
|---|---|---|---|
| `--page` | oklch(0.935 0.008 152) #e6ebe7 | oklch(0.155 0.009 152) #090d0a | margin around the desktop frame |
| `--ink` | oklch(0.21 0.012 152) #141a16 | oklch(0.975 0.006 152) #f4f8f5 | text on glass, headline |
| `--muted` | oklch(0.40 0.014 152) #424a44 | oklch(0.82 0.012 152) #bfc6c0 | italic labels, units, price sub |
| `--glass` | oklch(0.97 0.006 152 / 0.80) | oklch(0.215 0.010 152 / 0.78) | pills, bar, card, arrows |
| `--glass-hover` | alpha 0.88 | alpha 0.86 | hover (fine pointer only) |
| `--glass-edge` | oklch(1 0 0 / 0.55) 1 px top-inner highlight | oklch(1 0 0 / 0.10) | the material's lit edge |
| `--accent` (CTA fill) | oklch(0.40 0.080 152) #205431 | oklch(0.80 0.105 152) #89d19c | Book a ride, focus ring, active segment dot |
| `--accent-hover` | oklch(0.44 0.085 152) #28603a | oklch(0.84 0.10 152) #98deaa | CTA hover |
| `--on-accent` | #f4f8f5 | oklch(0.20 0.03 152) #0b1a0f | CTA text |
| `--pill-solid` (logo pill, active segment) | `--ink` fill + `--paper` text | paper fill + ink text (inverts) | anchors |
| `--floor` | oklch(0.17 0.006 152) #0e100e | oklch(0.14 0.005 152) #080a08 | 3D floor base colour |
| `--dot` | paper at 45% | same | inactive dots (always over the dark floor) |

Night sky shader: top oklch(0.20 0.03 240) #081822, mid oklch(0.27 0.035 230) #132a34, horizon glow oklch(0.42 0.06 60) #65452a (a narrow warm band, "town lights at dusk").
CSS sky fallback before the HDR (day): `linear-gradient(#7da4c0 0%, #d1e1e9 56%, #0e100e 57%)`. Night uses the shader colours, so the hand-off is invisible.
Paint: grey oklch(0.58 0.006 250) #787b7e (metallic, keep the model's metalness and roughness); white oklch(0.94 0.004 95) #ecebe8; black oklch(0.19 0.004 250) #121416. Clay oklch(0.86 0.012 152) #cbd3cd, roughness 0.7, metalness 0.

**Contrast, measured as the worst case (glass composited over pure white and over pure black):**
| Pair | Worst | Best |
|---|---|---|
| Day ink on glass | 10.1 (over black) | 16.5 |
| Day muted on glass | 5.25 | 8.6 |
| Night ink on glass | 8.0 (over white) | 17.2 |
| Night muted on glass | 4.94 | 10.6 |
| CTA text day / night | 8.27 / 10.02 | |
| CTA fill vs glass (button edge) | 5.09 day / 4.78 night | |
| Logo pill | 16.5 | |
| Headline ink on day sky | 7.2 (blue sky) | 17.2 (white cloud) |
| Night headline on night sky | 8.0 (horizon glow) | 16.8 |
| Dots on floor | 18.5 | |

The day headline sits on the photo, so verify it on the render: sample the 1440 and 390 screenshots behind the headline box. The darkest pixel must give ≥ 3:1 for the H1 and ≥ 4.5:1 for the lede. If it fails, add a soft radial haze (`--page` at 0–35% alpha) behind the copy block, and nothing more.

### Type
- **Young Serif 400** (display: H1, the car name, the wordmark) + **Figtree 400/500/600 + italic 400/500** (everything else). Both checked on Google Fonts; Figtree has true italics. Load: `display=swap`, preconnect, plus a fallback with `size-adjust` (Georgia for Young Serif, system-ui for Figtree).
- **Why this pair:** the client asked for simple, friendly, warm. Young Serif's soft, heavy old-style shapes read like a winery label or a hotel welcome card. That is the hospitality cue that turns a car-configurator layout into a travel service. Figtree is friendly, clear at 14 px over glass, and has the italic that the reference's labels need.
  - Schibsted Grotesk alone (the board default for D) makes the page read as an EV configurator, which is the main risk of this layout.
  - Marcellus SC is engraved caps: stiff, thin over a busy sky, and less friendly.
  - Neither chosen font is on the reflex ban list.
- Scale (rem, fluid only on the H1):

| Token | Desktop | Phone | Face, leading, tracking |
|---|---|---|---|
| `--fs-display` (H1) | `clamp(2.5rem, 1.6rem + 3.2vw, 4.25rem)` → 68 px at 1440 | 40 px (32 px when the screen is under 740 px tall) | Young Serif, lh 1.04, −0.015em, `text-wrap: balance` |
| `--fs-stat` (stat number) | 2.25rem 36 px | 1.75rem 28 px | Figtree 600, lh 1, −0.02em, `tabular-nums` |
| `--fs-title` (car name) | 1.75rem 28 px | 1.5rem 24 px | Young Serif, lh 1.1, −0.01em |
| `--fs-lede` | 1.25rem 20 px | 1rem 16 px | Figtree 400, lh 1.5 (1.55 at night), max 40ch, `text-wrap: pretty` |
| `--fs-ui` (pills, CTA) | 1rem 16 px | 1rem | Figtree 500 (CTA 600), 0 tracking |
| `--fs-label` (units, italic labels, price) | 0.875rem 14 px | 0.875rem | Figtree italic 400 for labels, 500 upright for units, +0.01em |
| `--fs-legal` (credits) | 0.75rem 12 px | 0.75rem | Figtree 400, +0.02em |

Units sit beside the number on its baseline (`4`<small>seats</small>), the italic label sits under it, as in the reference.

### Space, radius, depth, layers
- Space: 4, 8, 12, 16, 24, 32, 48, 64 (`--space-xs`…`--space-3xl`). Gutters: desktop 24 inside the frame, phone 16.
- Radius: frame 28; bar and card 22; pills and buttons full (999); arrows are circles. The concentric rule doesn't apply: the bar is a separate surface inset 24.
- Glass material: `backdrop-filter: blur(20px) saturate(1.4)`, a 1 px inset top highlight (`--glass-edge`), and a shadow only on the bar and card (`0 12px 32px -12px oklch(0.15 0.01 152 / 0.35)`). Pills have no shadow. Never stack glass on glass.
- Z-index: canvas 0, stage overlays (ghost, hint) 10, chrome 100, live region (visually hidden).

### Motion tokens
- `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`; `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)`; hover `ease`.
- Durations: press 100 ms; hover 150 ms; UI state 260 ms; text swap out 140 / in 240 ms; theme UI 600 ms; theme scene 900 ms.
- Springs (own ~25-line critically damped integrator in JS; no library): `pos` (car slot) damping 1.0, response 0.55 s; arrival response 0.9 s; user-yaw return damping 0.8, response 0.4 s (Apple's rotation values).

## Layout

### Desktop ≥ 1024 (art-directed at 1440×900; check 1280×720, 1920×1080)
```
┌ page margin 12 ───────────────────────────────────────────────────────┐
│┌ frame r28 ──────────────────────────────────────────────────────────┐│
││ [Choufer]                                      ┌ Company cars    ●┐ ││  logo pill top-left 24/24, h44
││                                                │ My own car       │ ││  pills: right 24, top 24, w 264, gap 8
││ Choose your ride,                              │ Lights        💡 │ ││
││ enjoy the journey.          (sky)              │ Day ◐ Night      │ ││
││ Discover Moldova with your private,            └──────────────────┘ ││
││ English-speaking driver.                                           ││  H1 left 56, top 132
││ (‹)              ═══════ car ≈ 50% width ═══════               (›) ││  arrows 52 px, x 32, at car mid-height
││ ─────────────── turntable horizon ~57% ───────────────             ││
││                     reflection    · Drag to turn ·                 ││  hint chip under the car
││ ┌ bar r22 h104 ──────────────────────────────────────────────────┐ ││  bar left/right 24, bottom 52
││ │ Lexus NX        4 seats  3 bags   EN      Transfers from €XX  [Book a ride ◯→] │
││ │ Company car·Grey Passengers Large luggage Your driver speaks  Driver for a day from €XX │
││ └────────────────────────────────────────────────────────────────┘ ││
││   3D: “2025 Lexus NX 350h” by Ddiaz Design · CC BY-NC-SA 4.0   ● ● ● ○   ││ credits left, dots centred, bottom 20
│└─────────────────────────────────────────────────────────────────────┘│
└───────────────────────────────────────────────────────────────────────┘
```
- Bar: a grid `auto 1fr auto`: name block (min 200) | stats centred, gap 40 | price + CTA, gap 20. Padding 0 32.
- 1024–1199: stats gap 24, H1 clamps down; pills width 232.
- 1920: the frame grows and the car stays at 50% width (the computed distance takes care of it); H1 caps at 68 px; chrome keeps its fixed sizes.
- 600–1023 (tablet): desktop structure; the bar wraps to two rows (name + stats / price + CTA right-aligned); arrows stay.

### Phone < 600 (art-directed at 390×844; check 375×667, 430×932, 360×780, landscape)
```
 [Choufer]                        (💡)(◐)     top: safe + 12; icon buttons 44
 Choose your ride,                             H1 40 px, left 16
 enjoy the journey.
 Discover Moldova with your private,           lede 16 px
 English-speaking driver.
 [ Company cars | My own car ]                 segmented h44, left 16
        ════ car ≈ 88% width ════              band between segment and dots
            reflection
            ● ● ● ○                            dots, 16 above the card
 ┌ card r22, inset 12, pad 18 ────────────┐
 │ Lexus NX                     (‹) (›)   │  name 24 + italic sub; 44 px arrows
 │ Company car · Grey                     │
 │ 4 seats   3 bags    EN                 │  stats: 3 equal columns
 │ Passengers Large luggage Your driver speaks │
 │ Transfers from €XX      [Book a ride]  │  price left, CTA right h48
 │ 3D: Lexus NX 350h by Ddiaz Design · CC BY-NC-SA │  credits 12 px
 └────────────────────────────────────────┘ bottom: 12 + safe-area
```
- Short phones (height < 740): the H1 goes to 32 px, and the segmented control moves into the card's header row (in place of the italic sub). The car band stays ≥ 190 px.
- Landscape phones (height < 500): two columns. The car is in the left 60% (the camera shifts with `setViewOffset`); the right 40% stacks the H1 (28 px), the card and the dots. Lights and Day/Night stay top-right.
- `100svh`, `viewport-fit=cover`, safe-area padding; no page scroll (the hero is the page); `overscroll-behavior: none` on html (stops swipe-back navigation stealing horizontal gestures).

## 3D scene (vanilla three r170, import map)
- Renderer: antialias; `outputColorSpace` sRGB; **`NeutralToneMapping`** (keeps paint colours true; it was made for product renders), exposure Day 1.0 / Night 0.85; pixel ratio min(dpr, 1.75) desktop, min(dpr, 2) phone. **Render on demand:** a frame is drawn only while a spring, inertia, tween or resize is active. Idle costs 0 GPU.
- Environment: `sky_day.hdr` (2048×1024) through RGBELoader to PMREM, used as `scene.environment`. Background: a large inverted sphere with one ShaderMaterial that samples the same equirect texture and mixes it with the night gradient via `uMix` (one object, so Day/Night is one uniform). The 2k HDR is soft at 1440: set `uBlur` (mip bias) by eye so the sky reads as a long-lens background, not as pixelation. If it still looks muddy, fetch the 4k version (open risk 4).
- Floor: a `Reflector` disc (radius ~25 m, texture at 0.5× canvas on desktop, 0.33× on phone), under a second disc in `--floor` colour, roughness 0.35, opacity 0.80 day / 0.62 night (more mirror at night, a "just rained" look). Set the radius by eye so its edge sits just under the HDR horizon as a soft curve (as in the reference). Add a turntable ring: a 2 cm groove at r = 3.0 m, `--floor` + 0.06 L, a quiet detail that says "turntable".
- Grounding: a **baked contact shadow per car**, rendered once at load (depth from below plus blur, three's contact-shadow example) onto a plane parented to the car, so it turns with it. Hide Tesla's own `CarShadow.001`.
- Lights: Day uses the environment only (add one directional "sun" aligned to the HDR sun at a low intensity if the paint looks flat). Night: environment 0.22, a warm overhead SpotLight (`warm spot` #fce4c4, penumbra 0.8) and a cool rim from behind. No shadow maps anywhere.
- Materials, on load: drop `transmission` (glass becomes transparent at opacity ~0.35; transmission costs a full extra render pass); any material flagged BLEND with alpha 1 becomes opaque (APA lesson: depth-sort see-through bugs); real glass keeps `transparent` with `depthWrite: false`. Set paint colour by material name per car.
- Headlights (`lights` config per car):
  - The Lexus has `EmissiveFront` (and `StopLight` for the rear).
  - The BYD has only `Tail_Light_Emis`; its headlight materials (`HL_Map`, `LED_gls_inner_light_glass`, `Black_HL_Light`) need a visual probe to pick which one gets emissive.
  - The Tesla has no emissive material: probe `Lamp_Glass_13` / `Body_Lamp_9`.
  - On every car: two SpotLights at the headlight positions (car-local offsets in config), aimed forward and down, so pools of light appear on the floor and in the reflection. Add two additive sprite glows at the lamps (no bloom pass).
- Clay car: clone the Lexus scene graph (shared geometry), with one override material in clay; no lights emissive, but the spot pools still work.
- Pre-warm before the reveal: `renderer.compileAsync(scene, camera)` and `initTexture` on every texture, so there's no hitch on the first frame.

## Components and states
Every control is a native `<button>` or `<a>`. Each control's states: default, hover (fine pointer only), focus-visible, active (pressed), disabled (none needed, the carousel wraps), loading (where noted).

| Component | Spec | States |
|---|---|---|
| Logo pill | `<a href="/">` "Choufer", Young Serif 19 px, h44, pad 0 20, `--pill-solid` | hover: none; focus ring |
| Mode pair "Company cars / My own car" | two buttons with `aria-pressed`, inside one glass container; a solid thumb (`--pill-solid`) slides behind the pressed one. Desktop: a vertical stack (thumb moves in y); phone: horizontal. The state comes from the slot: mine ⇔ My own car. "Company cars" returns to the last company car seen. | pressed / unpressed; thumb slide 260 ms ease-out; label colour 160 ms |
| Headlights (the car itself; no button since 2026-12-04) | Click or tap the car in view: a press that moves < 6 px and lasts < 300 ms over the car's box (ray in car space) toggles the lights; anything longer is drag-to-turn. Fine pointers: `cursor: pointer` over the car, `grab` elsewhere, `grabbing` while dragging. Keyboard on the focused stage: Enter, Space or L. The live region says "Headlights on/off". The hint chip teaches both: "Click/Tap the car for lights · drag to turn". "My own car" (clay) toggles its floor pools. | off, on; Night turns them on unless the visitor has toggled them |
| Day/Night | desktop: a pill holding a 2-option mini segment "Day / Night" with a sliding thumb; phone: a 44 px icon button with sun/moon cross-over, `aria-pressed` on "Night". | day, night |
| Arrow buttons | 52 px glass circles (44 in the phone card), chevron 20 px stroke 1.5, `aria-label="Previous car" / "Next car"` | hover: the chevron nudges 2 px in its direction; press scale 0.96 |
| Dots | buttons, 8 px visual / 44×44 hit area, `aria-label="Lexus NX"`, `aria-current="true"` on the active one. A single active indicator (a 20×8 pill) slides between positions. The "My own car" dot is a 1.5 px ring. | inactive, active, hover (dot to 70% alpha), focus |
| Info bar / card | `<section aria-roledescription="slide" aria-label="1 of 4: Lexus NX">`; `<h2>` the car name; a `<dl>` for stats; price; CTA; credits | content swap on change (see Motion); a not-yet-loaded car shows its text anyway |
| CTA "Book a ride" | `<a>` to `https://wa.me/<NUMBER>?text=<encoded>`, `target="_blank" rel="noopener"`, `aria-label="Book a ride on WhatsApp"`. A pill with a trailing 32 px circle holding the WhatsApp glyph. Message: "Hi Choufer! I'd like to book a ride with the {car name}. Where from, where to and when: " (for mine: "…with a driver for my own car."). | hover: fill to `--accent-hover`, the circle nudges +2 px x; press 0.97; focus ring |
| Hint chip | "Drag to turn" (touch: "Drag the car to turn it"), glass, 14 px, under the car | fades in 400 ms after the first arrival; out 200 ms on the first drag, or after 6 s; shown once per session |
| Stage | a `<div role="group" aria-roledescription="carousel" aria-label="Choose a car" tabindex="0">` wrapping the canvas (`aria-hidden`), described by a hidden hint: "Drag to turn the car. Left and right arrows change car; Shift with the arrows turns it." | focus ring on the frame inner edge; cursor `grab` / `grabbing` |
| Credits | 12 px; the title links to the Sketchfab source and the licence links to the CC page. Text from `asset.extras` (author, licence, title). Always visible, swaps with the car. | link hover underline |
| Live region | visually hidden, `aria-live="polite"`: "Lexus NX, 1 of 4" on a settled change (not while scrubbing); loading milestones every 25% | |

## Motion spec
| What | Trigger | Property | Duration / curve | Reduced motion |
|---|---|---|---|---|
| Press | pointerdown / Enter / Space | `transform: scale(.97)` | 100 ms ease-out, release 160 ms | keep (no travel) |
| Hover glass | `(hover:hover) and (pointer:fine)` | background-color | 150 ms ease | keep |
| CTA hover | same | background-color; icon translateX(2px) | 150 ms ease / 200 ms ease-out | colour only |
| Segment thumb | state change | transform | 260 ms `--ease-out` | instant position, label colour 160 ms |
| UI entrance (first paint) | fonts ready (cap 800 ms) | opacity 0→1, translateY 8→0 | 360 ms `--ease-out`, stagger 60 ms: logo, H1, lede, pills, bar, dots | opacity only, 200 ms, no stagger |
| Car arrival (first car) | model compiled | `pos` 1→0 (drives in from the right slot), with the yaw swing coupled; exposure 0.6→target | spring response 0.9 s; exposure 900 ms ease-out | appears in place; exposure is set, not animated |
| Car switch | arrow, dot, key, wheel, swipe | `pos` spring + text swap | see choreography | text crossfade 200 ms, car swaps instantly |
| Drag to turn | pointer drag on the stage | car yaw | 1:1 (360° per 1.1× stage width); release inertia ×0.95 per 16.7 ms frame until < 0.5°/s | 1:1, no inertia |
| Text swap (bar/card) | settled index change (or crossing the 0.5 point while scrubbing) | out: opacity, translateX(∓8px), blur 2px; in: opposite | out 140 ms ease-out; in 240 ms ease-out, delay 120 ms, stagger 40 ms name → stats → price | 200 ms crossfade |
| Dot indicator | index change | transform | 300 ms `--ease-out` | instant |
| Lights on | toggle | emissive 0→target; spot intensity 0→target; glow sprites | emissive 140 ms ease-out; pools 420 ms ease-out, delay 60 | 120 ms, all together |
| Lights off | toggle | same, reversed | 200 ms ease-out | 120 ms |
| Day/Night | toggle | scene: `uMix`, env intensity, exposure, spot/rim intensity, floor opacity; UI: `--glass`, `--ink`, `--page`, logo inversion (background-color, color, border-color) | scene 900 ms `--ease-in-out`; UI 600 ms ease; both start the same frame | scene 300 ms linear crossfade; UI 300 ms |
| Sun/moon icon | toggle | the outgoing icon rotates −90°, scales 0.8 and fades; the incoming one comes from 90° to 0 | 300 ms `--ease-out`, blur 2→0 px | crossfade 150 ms |
| Hint chip | first arrival | opacity, translateY 4→0 | 400 ms in / 200 ms out | opacity only |
| Loading ghost | while loading | opacity 0.35↔0.55 | 2.4 s ease-in-out loop. **Stop the animation when hidden** (APA lesson: an infinite keyframe overrode the hide) | static at 0.45 |
| Progress hairline | load progress | `transform: scaleX(p)` | 200 ms linear per update | same |

Never: `transition: all`, `ease-in` on UI, bounce on chrome, animated layout properties, input locked during motion.

## Car-switch choreography
- **Model:** one float `pos` (the current slot, wrapped). Each car `i` sits at `x = wrapDist(i − pos) × W`, `yaw = restYaw + 20° × clamp(wrapDist(i − pos), −2, 2) + userYaw_i`. W is the visible floor width at the car's depth plus one car length, so at rest the neighbours are fully off-frame. Cars with |offset| > 1.2 are `visible = false`. Rotating the coupled yaw makes the cars swing as if driving a gentle curve. The arrival yaw settle (a "parking" turn) falls out of the same formula.
- **Next (desktop, 1440):**
  - 0 ms: the spring retargets `pos` to i+1. The outgoing car accelerates left, swinging away; the incoming car enters from the right, swinging toward rest.
  - 0–140 ms: the bar text leaves (out to the left).
  - 120–400 ms: the new text arrives from the right with a stagger.
  - ~450 ms: the two cars cross; both reflections are visible (F4).
  - ~850 ms: the incoming car is settled to under 0.5% (the spring's natural tail; no hard stop).
  - The dot indicator slides 300 ms. The outgoing car's `userYaw` springs back to 0 while it leaves.
- **Interrupt:** any new input retargets the same spring from its live value and velocity. Nothing restarts and nothing is locked. Pressing next twice quickly arrives two slots on, passing through the middle car.
- **Trackpad (wheel `deltaX`):** scrubs `pos` 1:1 (`pos += deltaX / (stageWidth × 0.9)`), with no spring while the input is live. After 120 ms with no events, snap to `round(pos + project(v))`, capped at ±1 slot from where the gesture began (macOS momentum can't fling past two cars); the spring starts with the gesture's velocity. Vertical wheel does nothing.
- **Touch (card swipe, phone):** direction lock at 10 px; horizontal movement scrubs `pos` 1:1 (card width = 1 slot); release goes to the next slot if |Δ| > 30% of the card or velocity > 0.11 px/ms, otherwise back; the spring hands off velocity.
- **Keys:** ← / → anywhere (ignored when focus is in a text field), Home/End go to the first/last slot, Shift+←/→ on the stage turns 15°.
- **Unloaded target:** the bar text switches at once; the slot shows the ghost and progress (HTML positioned at the slot's projected centre). When ready, the car drives in from the next slot over, like any switch.

## Day/Night choreography
- t=0: `data-theme` flips on `<html>` and is saved. The CSS tokens transition (600 ms), the scene tween starts (900 ms `--ease-in-out`), and the icon crosses over (300 ms).
- Scene, Day→Night: `uMix` 0→1; env 1.0→0.22; exposure 1.0→0.85; warm spot and rim 0→target; floor opacity 0.80→0.62.
- At 400 ms, if Lights hasn't been touched, the lights come on (Lights motion).
- Night→Day is the exact reverse; the automatic lights go off only if they were turned on automatically.
- Brightness eases, never jumps (Apple: no abrupt brightness change). One render loop drives both the scene and a single CSS progress variable only if a sync drift is visible; otherwise both run on their own clocks from the same start frame.

## Loading, empty, error
1. **0 ms (HTML):** tokens and theme are applied before paint (inline script in `<head>`). All chrome renders with real content: the H1, the lede, the pills and the bar with the Lexus data (text comes from config, so the bar needs no skeleton). The CTA works. The stage shows the CSS sky and floor.
2. **HDR + three ready:** the canvas fades in over the CSS sky (400 ms). The floor and ring are present.
3. **The car is downloading:** the ghost appears on the floor (a car-shaped soft shadow ellipse, breathing), and above it, centred at the car: "Bringing the car around" + `42%` (tabular-nums, min-width 4ch) + a 160 px hairline progress bar. The bytes come from the loader's `onProgress` (python http.server sends Content-Length). If the total is unknown, the bar shimmers instead (a 1.4 s sweep, as in APA).
4. **Downloaded, parsing and compiling:** the label changes to "Almost ready" and the bar fills.
5. **Slow (8 s after start):** a sub-line adds "It's a detailed 3D car, a few more seconds." No time cap: the arrival always plays in full (APA rule).
6. **Ready:** the ghost and label fade out (300 ms), then the arrival plays.
7. **Lazy cars:** 1.5 s after the first arrival, load the BYD, then the Tesla, one after the other (`requestIdleCallback`, 2 s timeout). The clay car is ready as soon as the Lexus is.
- **Error (a GLB fails):** in place of the ghost: "This car didn't load." + a [Try again] glass button that retries that car only. The bar, the other cars and the CTA keep working.
- **No WebGL / context lost:** the stage keeps the CSS sky and floor, with the message "Your browser can't show the 3D cars here. You can still book a ride below." The carousel still switches the bar's text. On `webglcontextlost`, show the same message; on restore, rebuild.
- **Empty:** not applicable. The data is static config and there is always a car slot.

## Accessibility
- One `h1` (the headline), an `h2` per slide (the car name); landmarks: a `header` (logo + controls) and a `main` (stage + bar).
- Tab order: logo, mode pair, Lights, Day/Night, previous arrow, stage, next arrow, dots, CTA, credits links. Focus order matches the visual order on both layouts.
- **Focus ring on glass and over the 3D:** two rings, `box-shadow: 0 0 0 2px var(--accent), 0 0 0 4px var(--page-contrast)` (paper on Night, ink on Day). It reaches ≥ 3:1 against any backdrop, sky or floor. Measured: accent vs glass ≥ 4.78 in the worst case.
- Contrast is measured as the worst case (table above). On the render, re-check the headline over the photo.
- `prefers-reduced-motion`: the variants in the Motion table. `prefers-reduced-transparency`: glass alpha 0.96 and no blur. `prefers-contrast: more`: solid glass + 1 px border at `--ink` 40%.
- Targets: 44×44 on touch for everything (dots included, via a pseudo-element); 24×24 minimum on desktop (all controls are 44+ anyway).
- Dragging has single-pointer alternatives: the arrows, dots and keys change the car. Turning the car is a bonus, not a function, and it also works with Shift+arrows.
- `lang="en"`; the canvas is `aria-hidden`; the live region announces "Lexus NX, 1 of 4" only on a settled change.
- Nothing flashes; there are no moving loops after load except the loading ghost, which stops once loaded.

## Performance
- **Measured facts:**
  - Lexus: 72 MB, 908k triangles, 18 PNG textures (one 4096², ten 2048²), about **343 MB of GPU texture memory**.
  - BYD: 22 MB, 180k triangles, ~61 MB GPU.
  - Tesla: 9 MB, 207k triangles, ~21 MB GPU.
  - The Reflector draws the scene twice.
- **Recommended before the build** (ASSUMED 14, needs OK): make optimised copies in `prototype/assets/models/` with `npx @gltf-transform/cli optimize` (prune, dedup, textures to WebP at max 2048, the 4096 down to 2048, meshopt compression; add `--simplify` only after a visual check). Expected: Lexus ≈ 8–15 MB and ≈ 90 MB of GPU memory. The originals stay untouched. Load with `MeshoptDecoder`. Without this, expect a 3–10 s first load locally, and phones (iOS Safari) may lose the WebGL context on the Lexus.
- **Budgets:** 60 fps at 1440 on an M-series laptop during a switch (two cars plus the reflection), ≤ 12 ms per frame; a phone (iPhone 12+) ≥ 45 fps during a switch. Idle is 0 frames (render on demand). INP < 200 ms. LCP is the H1 text (< 1.5 s; the chrome doesn't wait for 3D).
- Order: HTML/CSS/fonts → three + HDR → Lexus → (idle) BYD → Tesla. Only one car is in the scene graph unless it is within 1.2 slots of `pos`.
- If the phone is over budget, in order: drop the reflector to 0.25×, pixel ratio to 1.5, then hide the turntable ring reflection. Never drop the smoothness of the switch.
- three r170 comes from jsDelivr via the import map (the demo needs a network connection; vendor it if offline demos matter).

## Skill plan
Core tools (always): plan, Impeccable (read in full), rules, motion, audit. `CC` = `Obsidian Vault/Claude Code`; `IMP` = `Agent Workspace/Skills/ui-ux/sources/impeccable/reference`. Plan-phase files were read in full for this plan.

| File | Why (signal) | Phase | Read? / took |
|---|---|---|---|
| `~/.claude/skills/apple-design/SKILL.md` | 3D object, drag, springs, glass materials | Plan + Build | read: spring `pos` with velocity handoff, momentum projection capped at ±1, rotation spring 0.8/0.4, glass weight (bar/card heavier than pills), never glass on glass, eased brightness on theme change |
| `~/.claude/skills/high-end-visual-design/SKILL.md` | premium, polished | Plan + Build | read: button-in-button CTA icon, floating glass islands; **rejected** its banned-font list, mandatory scroll reveals, double-bezel everywhere and py-24 (dial 2, one viewport; Impeccable and the rulings win) |
| `IMP/typography.md` | new font pair | Plan | read: 3-word procedure, fallback `size-adjust`, tabular-nums |
| `IMP/color-and-contrast.md` | new palette, glass contrast | Plan | read: OKLCH, neutrals tinted toward 152, dark mode is not inverted (night lowers chroma and raises the accent's L) |
| `~/.claude/skills/emil-design-eng/SKILL.md` | the signature moment | Build | to read |
| `~/.claude/skills/animate/SKILL.md` + `RECIPES.md` (button press, tab indicator, crossfade, tooltip) | press, segment thumb, text swap, hint chip | Build | to read |
| `IMP/spatial-design.md`, `IMP/responsive-design.md` | every full build; two art-directed layouts | Build | to read |
| `~/.claude/skills/mobile-native/SKILL.md` | phones are half the audience; svh, safe areas, touch, swipe-back | Build | to read |
| `IMP/interaction-design.md` | loading states, focus | Build | to read |
| `IMP/motion-design.md` | timing, reduced motion | Build | to read |
| `IMP/ux-writing.md` | loading/error copy, CTA label | Build | to read |
| `~/.claude/skills/performance-optimization/SKILL.md` | 3D, heavy assets, budgets | Build | to read |
| `~/.claude/skills/break-ui/SKILL.md` + `CATALOG.md` | car names, prices, credits are data | Audit | to read (long model names, "€1,250", long author names) |
| `~/.claude/skills/gstack-design-review/SKILL.md`, `CC/Plugins/ecc/ecc/skills/make-interfaces-feel-better/SKILL.md` | full-build critique + polish | Audit | to read |
| `~/.claude/skills/review-animations/SKILL.md` | the switch, arrival, theme | Audit | to read |

Not routed on purpose: motion-foundations/-patterns/-advanced (no scroll storytelling); frontend-ui-engineering (no framework, one static page); redesign-existing-projects (new build); imagegen (no generated assets); ui-ux-pro-max board (the client's board already exists and the client is choosing on it).

## Verification (audit inputs)
- **Engines:** Chrome and Safari (real Safari for `backdrop-filter` and WebGL), plus a real iPhone over LAN (`python3 -m http.server` from the Choufer folder, open `http://<ip>:8000/prototype/`). `playwright-cli` works for WebGL screenshots (lesson 2026-11-03).
- **Sizes:** 1440×900, 1280×720, 1920×1080, 1024×768, 768×1024, 390×844, 375×667, 430×932, 844×390.
- **Scrub:** record the switch, arrival and theme change at 60 fps and step frame by frame (F1–F6). Look for: a pop on arrival, a crossing hitch, text and car out of sync, a brightness jump.
- **Frame-time:** rAF deltas plus long-animation-frame entries during a switch at 1440 and on the phone.
- **Worst cases:** a 30-character car name, a price "from €1,250", a long author credit, the "My own car" slot, Night with lights on the white BYD behind the glass.

## Open risks
1. **Licence:** the Lexus and BYD are CC BY-NC-SA 4.0, which blocks a commercial launch (fine for a private demo). The Tesla is CC BY 4.0. Credits are on the page for all three. The live site needs bought or own models.
2. **Fleet mismatch:** no BMW X4 model (the Tesla stands in), the BYD body differs (Seal U vs Seal 05), and the Lexus is an NX 350h vs the fleet's NX 300 (same body, fine).
3. **Weight:** without optimised copies the Lexus may crash or stall phones (343 MB GPU). See Performance.
4. **Sky resolution:** the 2k HDR as a backplate is ~5× upscaled at 1440. Judge it on the render; the fix is the 4k HDR or a deliberate long-lens blur.
5. **Headlight materials** on the BYD and Tesla must be found by a visual probe (pick the material, light it, screenshot); the spot pools work regardless.
6. **Trackpad horizontal scroll** may trigger browser back/forward in Safari despite `overscroll-behavior`; test it, and fall back to `preventDefault` on horizontal wheel events over the stage.
7. **Contrast of the headline over the photo** can only be confirmed on the render.

## Decisions needed (Mihai / client) before the build
Resolved 2026-12-04 (see the log): 1 (originals kept, optimise later), 2, 3, 4 (all white + MD plates), 6 (Day). Still open: 5.

1. Approve the optimised model copies in `prototype/assets/models/` (strongly recommended).
2. The font pair: Young Serif + Figtree (recommended) vs the board's options. The client may still pick on the board; the swap is two CSS variables.
3. Car labels: name the model shown (recommended for honesty) or the client's fleet names? Showing the Tesla is acceptable for a demo.
4. Paint the cars in the fleet colours (grey, white, black)? Recommended.
5. Real numbers: seats, bags, "from" prices, the WhatsApp number. Placeholders are used until then.
6. Default theme Day, or follow the OS?

## Decisions log
- 2026-12-04 · Mihai (relayed): direction D (the client's reference), dial 2, the showroom as the one moment, deep green, Day/Night switch, the Lexus first, real Sketchfab GLBs, the WhatsApp CTA, no door opening, the hero copy as given.
- 2026-12-04 · Mihai: approved DESIGN.md. Overrides: original GLBs as they are (optimise later); labels name the model shown; ALL cars white with Moldovan plates (CHF 001-003) front and rear; fonts Young Serif + Figtree. Everything else as planned.
- 2026-12-04 · ui-ux agent (plan): everything marked ASSUMED above; worst-case glass contrast measured; one spring `pos` drives the switch, arrival, wheel and swipe; render on demand; per-car baked contact shadow; NeutralToneMapping.
- 2026-12-04 · ui-ux agent (build), deviations from this plan, each checked on renders:
  - Camera frames a fixed reference car (the Lexus), not each car, so the three cars keep their true relative sizes.
  - Slot spacing is half the visible width + 0.62 car lengths (not width + a length): at rest the neighbours are off-frame, and mid-switch both cars are in view instead of an empty floor.
  - Floor disc radius 24 m; the veil is lighter (#232624-ish) and more mirror-like toward the edge (grazing angles), as in the reference.
  - Night horizon band narrowed (0 to 2.2% of elevation) and the night key light made near-neutral, so the white cars stay white at night.
  - Light pools are additive decals ahead of each lamp (the floor veil is unlit), faded out for cars away from the centre (at grazing angles they read as streaks).
  - Plates: a plane with a CanvasTexture. Tesla: placed on its own (hidden) US plate meshes, tilt included. Lexus and BYD: on the frontmost surface across the plate footprint (covers the Lexus "Lexus Nx" dealer plates; the BYD front sits 3 cm proud of the grille bars).
  - CSS theme transition 900 ms with the sky's ease-in-out curve (was 600 ms ease): the ink used to flip before the sky darkened.
  - Short phones: dots narrower; ≤ 400 px and landscape drop the CTA's icon circle so the price fits; landscape hides the lede and puts credits in the card.
- 2026-12-04 · Mihai (round 2, Safari review): (1) "Move the cars slightly higher": the camera now lifts the car until the nearest ground point of a head-on car sits 5% of the height (min 18 px) above the first UI element under it (bar, dots, or the mode pill on short phones). The car must also stay clear of the headline's text lines (checked against an SUV silhouette at rest), so on short desktops it slides right first, then gets slightly smaller. The side arrows never sit on the lede. Slot spacing now uses the far frame edge, so the neighbours stay hidden when the car is off-centre. (2) "Redesign the light mode, it looks cheap": Day is now a pale polished stone floor (warm #ebe7e0 at the centre, cooling to #d4d9dd at the edge, about 12-20% faint reflection), with a plain haze below the horizon instead of the photo's mirror ground, so the disc edge reads as one clean curve. Sky grade: saturation x1.2, deeper blue overhead. A real key light: sun 2.2, front-left and high (env 0.85), so the white paint has form. The contact shadow is softer on stone (0.72). The ring is a faint engraved line (0.22). Dots and the desktop credit use theme tokens (ink on Day, paper on Night). Night is unchanged. (3) "Remove the Lights button; clicking the car toggles them": done, see the components table.
