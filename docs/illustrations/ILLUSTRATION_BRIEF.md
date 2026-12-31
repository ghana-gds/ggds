# GGDS illustration brief

The brief for illustrators commissioned to draw for the Ghana Government Design System (GGDS). It sets out what the drawings are for, how they are built, who and what they show, and how they are reviewed and released.

Status: design research, 24 December 2026. The working files are in `illustrations/`, with the specimen sheet at `illustrations/index.html`.
- The 10 object spots are a proposed starting set.
- The 6 scenes with people are **concept artwork, for review by Ghanaian illustrators and people from each region**. They test this brief and are not final.

Rules this brief follows:
- `CULTURAL_DESIGN_FOUNDATIONS.md` §2a, §3 and §4;
- `DESIGN_DECISION_LOG.md` D3 (0.6.1 is docs-only), D15 and D16 (no kente as decoration; all 16 regions on equal terms).

---

## 1. Purpose: every drawing explains a task

GGDS drawings are not decoration. Each one helps someone understand a government task faster than words alone: paying, proving who you are, giving an address, finding a service, making a complaint.

**The removal test.** Before a drawing is accepted, cover it and read the page.
- If the page loses nothing, the drawing has no job, so it is not used.
- If the page becomes harder to scan or less reassuring (for example, "this is the page where I pay", "this went through", "this page does not exist"), the drawing earns its place.

Every drawing in the library is filed with the task it serves and the GGDS pattern it belongs to.

**What drawings are for:**
- **Orientation:** the first thing on a pattern page, a start page or an empty state shows what the page is about.
- **Reassurance:** confirmation, success, "nothing found" and "page not found". A calm drawing lowers the stress of a failed or finished task.
- **Explanation:** a scene shows a real Ghanaian situation the words describe, such as paying a stallholder by mobile money or handing a card across a counter.

**What drawings are not for:** filling space, branding, carrying information that is not also in the text, or standing for the nation.

---

## 2. Style rules

### 2.1 Character

The drawings are a steady monoline: calm, precise and warm, not sketchy and not corporate.
- They are drawn with a steady hand on a grid. They are not hand-lettered or wobbly.
- Each drawing has one flat accent shape behind the lines, printed slightly out of register.
- People are drawn simply and with dignity.

### 2.2 Line

| Rule | Value |
|---|---|
| Stroke | 2 units, at every size of the source grid (2 px when shown at 1:1) |
| Caps and joins | Round caps, round joins, always |
| Colour | `currentColor`. The drawing takes the text colour of wherever it sits, so it works on light, dark and forced-colour grounds with no change. |
| Corners | Large objects: radius 5 (phones: 7). Small parts: radius 2–4. No sharp corners on objects; joins at angles are rounded by the join. |
| Keylines | Straight horizontal and vertical lines sit on **odd** coordinates. A 2-unit stroke then fills whole pixels at 96 px and whole half-pixels at 48 px, so spots stay crisp at both sizes. |
| Detail | If a line disappears at the smallest size (48 px for spots, 240 px for scenes), remove it. |
| Limbs (people) | Arms and legs are one stroke of fixed width: a 2-unit outline with skin or cloth inside, so elbows, knees and hands are rounded by the join. Arms are 6 units wide, sleeves 8, legs 7; long skirts and trousers seated are 12. |

### 2.3 The one-accent rule: the GGDS print-registration signature

GGDS's signature is a **second colour pass that lands slightly off the line work**, like the gold screen or block of a printed poster, signboard or cloth that missed its register. It is what makes a GGDS drawing GGDS's own: flat, crisp-edged colour that visibly "misses" its line, always in the same direction.

- **One** accent shape per drawing. Scenes may add **one** secondary tint (cloth, for example), which is not offset.
- **Shape:** the accent is the drawing's key form itself, redrawn as one flat shape: the same outline as its line (the phone screen, the photo frame, the pin, the lens, the dye bowl, the doorway). It is never a separate decorative blob, a sun added for colour, or a background panel.
- **Offset: exactly 4 units down and right** (`translate(4 4)` applied to the key form's outline, baked into the path) in every drawing, on every grid (96, 160, 360). So line and colour miss each other by the same amount, in the same direction, everywhere.
- **Edge:** flat and crisp. No texture, grain, crayon, gradient, shadow or rough edge. Textured colour is another design family's register, not GGDS's.
- **Size:** medium, so it reads at the smallest size (48 px spots, 120 px region drawings). As a guide, it covers 4–15% of a spot's 96 × 96 grid, and 240–450 units² on the 160 × 120 grid. It is kept equal across a set.
- It sits **behind** the lines (first in painter's order).
- It **never carries meaning alone**. The drawing must read the same with the accent removed (forced colours remove it).
- *Status:* every drawing in the library follows this rule: the 10 spots, the 16 region drawings and the six concept scenes. In the scenes the gold is the close-up phone circle, the identity card, the map pin, the speech bubble, the bus-shelter roof and the top sign; key forms that had a ground knockout lost it, so the offset gold shows.

### 2.4 Proportion, angle, composition

- **Angle:** front-on or true side view (flat orthographic). No perspective boxes, isometric views or three-quarter objects. Simple overlap shows depth.
- **People:** about 7 heads tall for adults and 6 for teenagers. Heads 20 × 24 units in scenes. Natural posture, hands doing the task.
- **Composition:** one subject, one action, read left to right. The task (phone, card, address) sits near the optical centre. Leave the ground line clear at the edges.

### 2.5 Grid, sizes and safe area

| Type | Grid (viewBox) | Shown at | Safe area | Use |
|---|---|---|---|---|
| Spot | `0 0 96 96` | 48–96 px (192 px for specimens) | 8 units each side: the live area is 8–88 | Empty states, pattern page heads, confirmation, cards |
| Scene | `0 0 360 240` | 240–480 px | 16 units at the sides; ground line at y = 214 | Pattern pages, start pages, 404 |
| Hero | `0 0 720 360` (proposed) | full measure | 24 units | One per site at most, on a start page; commissioned separately |

### 2.6 How to build in SVG

- Draw on the grid in any tool, then **hand-finish the SVG**. Remove all editor metadata, ids, `<defs>` you do not need, transforms on every path, and `style` attributes.
- Root: `<svg xmlns viewBox fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="illus">`.
- **Every stroked element is a `<path pathLength="1">`.** It is a path, not a rect or circle, so the draw-on animation behaves the same everywhere.
- **Fills, by class.** Each fill carries a fallback colour attribute, so the file still works as an `<img>`:

| Class | What it fills | Default colour |
|---|---|---|
| `illus-a` | The accent | `#fcd116` |
| `illus-t` | The one secondary tint | `#dceff9` |
| `illus-g` | Ground knockouts, so a figure hides what is behind it | `#fbf8f2` |
| `illus-s1` / `illus-s2` / `illus-s3` | Skin | See §3 |
| `illus-h` | Dark hair | `#14213d` |

- The accent path has `stroke="none"`.
- **Order** is painter's order: accent first, then the setting, then each figure, then the task object. In scenes, group each of these in a `<g>`: the animation staggers by group.
- **No `<text>`**, no embedded fonts, no raster images. Letters that must appear (GH₵) are drawn as paths. The ₵ is a C with one vertical stroke through it.
- **Accessibility markup is added where the drawing is used, not in the file.**
  - Informative: `role="img"` plus a `<title>`.
  - Decorative: `aria-hidden="true"` and `focusable="false"`.

---

## 3. Colour

GGDS palette only. Values from `@ggds/css` and the docs prototype (`prototypes/a-refined-weave/docs.css`):

| Role | Light ground | Dark ground | Token or source |
|---|---|---|---|
| Lines | `#14213d` (ink) | `#fbf8f2` (paper) | `--ggds-color-text`, `--docs-paper` |
| Ground | `#fbf8f2` paper, or `#ffffff` | `#14213d` | `--docs-paper`, `--ggds-color-surface` |
| Accent | `#fcd116` gold | `#00496e` deep blue | `--ggds-color-flag-gold`, `--ggds-color-brand-800` |
| Secondary tint | `#dceff9` | `#2e3a52` | `--ggds-color-brand-100`, `--docs-ink-2` |
| Alternative accent (to vary a page) | `#dceff9` | `#00496e` | brand 100 / 800 |

**The accent gold is used as a colour, not as a flag.** It never appears with red and green in a drawing.

**Line contrast, measured** (WCAG ratio; the target is ≥3:1 for graphical objects, against every ground and fill the lines cross):

| Lines on | Ratio |
|---|---|
| Ink on paper | 15.07 |
| Ink on white | 15.97 |
| Ink on accent gold | 10.86 |
| Ink on tint | 13.51 |
| Paper lines on the dark ground | 15.07 |
| Paper lines on the dark accent | 9.10 |
| Paper lines on the dark tint | 10.75 |

**Skin.** Three tones, all mid-range, chosen so that both ink lines (light mode) and paper lines (dark mode) keep ≥3:1 against them:

| Tone | Value | Ink lines | Paper lines |
|---|---|---|---|
| Skin 1 | `#b07752` | 4.26 | 3.53 |
| Skin 2 | `#a8704f` | 3.88 | 3.89 |
| Skin 3 | `#9c6645` | 3.35 | 4.50 |

- The tones vary between people, as people vary.
- No tone is assigned to a role, region or group, and none is used to signal anything.
- Darker tones would fail the ink-line contrast. Illustrators who need a wider range should keep facial and hand detail to the outline, or propose adjusted values that pass both checks.

Hair:
- Dark hair is a solid `#14213d` fill.
- Grey or white hair is drawn as outline only, with a ground fill.
- Headwear is ground or tint.

---

## 4. People: the cast

### 4.1 Principles

- **Ordinary Ghanaians doing ordinary things, competently.** Nobody is shown as needy, grateful or helpless. Officers help; citizens act.
- **Faces:** simple and dignified. The concept set uses no facial features at all: head shape, ear, hair or headwear, and a natural tilt toward the task. No caricature, exaggerated lips or noses, or "cute" proportions.
- **Disability is shown as part of life:**
  - a wheelchair user using a phone like everyone else;
  - a person with a white cane or a hearing aid in the queue;
  - a person with a prosthetic leg on a motorbike.
  Never as a symbol of need, never only in the "help" or "accessibility" drawing. The wheelchair is drawn accurately: a large rear wheel with a hand rim, front castors, footrest, push handles.
- **Dress across the country, worn as everyday clothing,** not as costume:
  - the northern smock (fugu or batakari);
  - kaba and slit;
  - suits and office wear;
  - hijab and long dresses;
  - school uniform;
  - work clothes (dispatch rider, fisherman, farmer, nurse, trader, artisan);
  - jeans and T-shirts.
- **Balance is counted, not hoped for.** Every scene is entered in the tracking table (§4.3) before review. Across any 20 scenes, aim for:
  - roughly equal numbers of women and men;
  - every age band (children, young people, adults, older people) in at least three scenes;
  - at least four scenes that include a disabled person;
  - settings from the north, middle belt, coast, forest and savannah, urban and rural;
  - no single group's dress in more than a quarter of the scenes.

### 4.2 Places (from all regions)

Draw generic, recognisable places, not named buildings:
- **District assembly office:** a counter, a noticeboard, a waiting bench.
- **Trotro station or bus stop:** a shelter and a minibus.
- **Market:** stalls with bowls of tomatoes, plantain, onions and fabric.
- **Clinic or CHPS compound.**
- **Savannah farm:** shea trees, a baobab, millet or yam mounds.
- **Fishing beach:** canoes and nets.
- **City office:** a desk, a laptop and files.
- **Others:** a school gate, a savannah compound with round thatched houses, a forest-belt town street, a post office or MoMo kiosk, a home kitchen table.

### 4.3 Cast-tracking table

The concept scenes in this folder, filled in. Illustrators extend this table for every scene they draw.

| # | Scene (pattern) | Person | Gender | Age band | Disability | Dress | Setting | Belt |
|---|---|---|---|---|---|---|---|---|
| 1 | Pay at the market (take a payment) | Customer | Woman | Adult | — | Kaba and slit, headwrap | Market stall, plantain and tomatoes | Forest, urban |
| 1 | | Stallholder | Woman | Older | — | Headwrap, blouse | | |
| 2 | Ghana Card at the counter (Ghana Card number) | Applicant | Man | Older | — | Smock (fugu), cap, grey beard | District assembly office | Any; dress from the north |
| 2 | | Officer | Woman | Young adult | — | Office blouse, lanyard, hair in a bun | | |
| 3 | Finding an address (addresses) | Dispatch rider | Man | Young adult | — | Work jacket, trousers, boots, cap | Savannah compound, baobab, motorbike | Savannah, north, rural town |
| 4 | Writing to an office (make a complaint, contact us) | Office worker | Woman | Adult | — | Hijab, long dress | City office desk | Coast, urban |
| 5 | Trotro stop (sign in, find a service) | Student | Girl | Teenager | — | School uniform, backpack, short hair | Bus shelter, trotro | Urban, any region |
| 5 | | Commuter | Man | Adult | Wheelchair user | Shirt, trousers | | |
| 6 | Fork in the path (page not found) | Fisherman | Man | Adult | — | T-shirt, shorts, brimmed hat, paddle | Fishing beach, canoe, palm | Coast, rural |

**Count for the six concept scenes:**
- **Gender:** 5 women or girls, 4 men.
- **Age:** 1 teenager, 2 young adults, 4 adults, 2 older people.
- **Disability:** 1 wheelchair user.
- **Belts:** north (dress) and savannah, forest, coast, urban and rural.

**Gaps the commissioned set must fill:**
- children under 12;
- a visible disability other than mobility (blind or partially sighted, Deaf, a prosthesis);
- an older woman as the main actor;
- the middle belt and Volta and Oti settings;
- a farm scene;
- a clinic.

---

## 5. What to avoid

| Avoid | Why | Instead |
|---|---|---|
| Stereotypes: drumming, dancing, carrying loads on the head as the default "Ghanaian" act | Reduces people to a picture postcard | People doing the government task the page is about |
| Poverty imagery: bare feet, torn clothes, crumbling walls, crowds waiting | Government services are for everyone; it also misrepresents | Ordinary, well-kept clothes and places, at every income |
| Tokenism: one "diverse" figure added to a scene that does not need them | Reads as box-ticking | Plan balance across the library with the tracking table |
| National symbols: the flag, the coat of arms, the Black Star as a logo, the real Ghana Card's design, Parliament House, Independence Arch | Protected, and they make a page look official when it may not be | Generic objects: an "identity card" with a photo outline and lines, a plain office building |
| Kente or any named cloth as decoration, backgrounds or borders | Contested origins; one cloth must not stand for a plural nation (D15, D16) | Cloth appears only as what people wear, drawn plainly. Smock strips are drawn as the garment's construction, not as a pattern. |
| Adinkra, goldweights or other symbols as decoration | Each has meaning; consultation needed (§4 of the foundations) | Leave them out |
| Text inside drawings (signs, screens, labels) | It needs translation into every GGDS language, and screen readers miss it | Blank signs, lines for text. The only exception is GH₵, a symbol, drawn as paths. |
| Brand logos, real phone models, real network colours (MTN yellow and so on) | Endorsement | Generic phones; mobile money shown by GH₵ and a pay button |
| Sacred sites, shrines, festivals as backdrops | Restricted or sacred subjects | Everyday civic places |

---

## 6. Accessibility

### 6.1 Decorative or informative

| Use | Markup | Rule |
|---|---|---|
| **Decorative**: the drawing repeats a heading next to it ("Page not found" plus a signpost) | `aria-hidden="true" focusable="false"`, or `<img alt="">` | Most spots are decorative |
| **Informative**: the drawing adds something the text does not say | `role="img"` plus `<title>`, or `<img alt="…">` | Most scenes are informative on pattern pages |

### 6.2 Alt text

Say what happens, in one or two plain sentences: who, doing what, and the one detail that matters. Do not start with "Illustration of". Do not describe style or colour. Name dress and disability only when they matter to the scene's purpose, which in a library built for balance they usually do.

Good examples (from this set):
- *"A woman in a kaba and slit pays a stallholder at a market by mobile money. A close-up of her phone shows an amount in Ghana cedis, GH₵, and a pay button."*
- *"A school student and a man in a wheelchair wait at a trotro stop, each using a phone."*
- *"A signpost with two blank arrows pointing different ways."* (spot, when informative)

Avoid:
- "Happy Ghanaian people" (says nothing, assumes a feeling);
- "Illustration of a disabled man" (defines him by disability and leaves out what he is doing).

### 6.3 Forced colours, dark mode and contrast

- **Lines are `currentColor`.** On dark grounds they follow the text colour. The accent, tint and ground knockouts switch by custom property (`.illus-dark`, or `prefers-color-scheme` with `.illus-auto`).
- **Forced colours** (Windows high contrast):
  - lines become `CanvasText`;
  - accent, tint, skin and hair fills are removed;
  - knockouts and limb interiors become `Canvas`.
  The drawing becomes a clean line drawing that keeps every meaning (screens: `illustrations/screens/forced-colors-*.png`).
- **Lines are ≥3:1** against every ground and fill they cross (§3).

### 6.4 Motion

- One "draws itself" animation per drawing, played **once**, when the drawing comes into view. Never looping, never on hover.
- Under `prefers-reduced-motion: reduce` there is no animation: the finished drawing shows.
- **With JavaScript off, or before the script runs, drawings are complete.** Only the script hides them, and only just before playing them.

---

## 7. Animation rules

| Property | Value |
|---|---|
| Method | `stroke-dasharray: 1 2` and `stroke-dashoffset` 1.05 → 0 on `pathLength="1"` paths |
| Duration | 1.2 s for spots, 1.4 s for scenes, 0.8 s for region drawings (30 ms stagger, about 1.25 s in all with the 150 ms print) |
| Easing | Ease-out: `cubic-bezier(.22,.61,.36,1)` |
| Stagger | 70 ms per path for spots; 200 ms per group for scenes (setting, then people, then the task) |
| Order | **The gold prints first**: the accent fades in over 150 ms (`--illus-print`), then the lines draw over it. Tint, skin, hair and limbs fade in over 0.5–0.6 s, starting at about half the line duration. |
| Trigger | `illustration.js` (418 B gzipped) adds `.illus--pending` to each drawing, then `.illus--play` when 35% of it is in view; once only |
| Opt out | `data-illus-static` on any drawing that should never animate (all size specimens; anything above a form) |
| Never | Loops, parallax, bouncing, animated faces or bodies, animation that delays a task |

---

## 8. Files and performance budget

| Asset | Budget (gzip -9) | Measured in this set |
|---|---|---|
| Spot | ≤ 3 KB | 302–362 B each |
| Scene | ≤ 8 KB | 808–1,172 B each |
| `illustration.css` | ≤ 3 KB | 1,343 B |
| `illustration.js` | ≤ 1 KB | 418 B |

- **Files:** `spots/NN-name.svg`, `scenes/NN-name.svg`, lower-case and hyphenated, named by task, not appearance.
- **Inline or image:** inline the SVG where it should follow the text colour or animate. Use `<img src>` where neither matters; it then shows its fallback colours.
- **Rendering:** no filters, masks, clip paths, gradients or embedded images.

---

## 9. Licence proposal

- **Drawings:** Creative Commons Attribution 4.0 (CC BY 4.0). Any government site, partner or citizen may reuse and adapt them. The code (`illustration.css`, `illustration.js`) is Apache-2.0, like the rest of GGDS.
- **Credit line** (on the Illustration page and in the release notes, not on every use): *"Illustrations by GGDS, CC BY 4.0"*, for the signed-off drawings (D21, changed by the owner on 29 December 2026: the drawings are the owner's own work).
- **Contracts** give the Government of Ghana the right to release under CC BY 4.0. Illustrators keep their moral right to be named. A fee covers the starter library; later additions are commissioned the same way.
- **The concept scenes** in this folder are drafts, not for release, so they carry no licence. They are replaced by the commissioned work.

---

## 10. Process

1. **Brief** (this document) is agreed by the GGDS maintainers and NITA.
2. **Test sheet.** Two or three Ghanaian illustrators each draw a three-scene test sheet:
   - take a payment;
   - Ghana Card number at a counter;
   - page not found.
   Each sheet also has five spots, all to this brief. Paid.
3. **Review with users and the community.** Show the sheets to citizens in at least three regions (one northern, one middle-belt, one coastal), to disabled people's organisations and to GGDS adopters. Ask:
   - "what is happening here?";
   - "who is this for?";
   - "does anything feel wrong?".
4. **Pick** one illustrator (or a lead and a second) on the review's findings, not on style alone.
5. **Starter library:** about 20 scenes and about 40 spots (§11), drawn in two rounds with a review between them.
6. **Fairness review.** A panel of people from different regions, languages and faiths, with disabled people included, checks:
   - the tracking table;
   - dress accuracy (the smock, kaba and hijab are checked by people who wear them);
   - places;
   - anything that reads as a stereotype.
   Changes are made before release.
7. **Release** (§12). Each later addition goes through steps 6 and 7.

---

## 11. First scene list (about 20, each tied to a GGDS pattern)

| # | Scene | Pattern | Type |
|---|---|---|---|
| 1 | Paying a stallholder by mobile money | take-a-payment | Scene (concept drawn) |
| 2 | Handing a card across a district assembly counter | ghana-card-number | Scene (concept drawn) |
| 3 | A rider checking a digital address | addresses | Scene (concept drawn) |
| 4 | Writing to a public office from a desk | make-a-complaint, contact-us | Scene (concept drawn) |
| 5 | Checking a service at a trotro stop | sign-in, find-a-service | Scene (concept drawn) |
| 6 | Pausing at a fork in the path | page-not-found-and-errors | Scene (concept drawn) |
| 7 | Typing a phone number to get a code (an older woman, at home) | phone-numbers | Scene |
| 8 | Signing in on a shared phone at a MoMo kiosk | sign-in | Scene |
| 9 | Searching and finding nothing (a farmer with a phone under a shea tree) | search-results | Scene |
| 10 | Filling in a form at a clinic reception (a Deaf patient, a nurse) | ask-for-information | Scene |
| 11 | Uploading a document from a phone (a trader, a receipt) | publish-a-document | Scene |
| 12 | Being passed to a national platform (a student applying for a placement) | going-to-a-national-platform | Scene |
| 13 | Getting a confirmation (a parent at a school gate) | confirmation (part of take-a-payment and others) | Scene |
| 14 | Choosing a region and district (a family in the Volta or Oti region) | regions and districts (proposed, 0.7.0) | Scene |
| 15 | A deadline in the calendar (a small business owner) | dates and deadlines (proposed) | Scene |
| 16 | Reading a service page in a Ghanaian language | language switcher | Scene |
| 17 | A blind citizen using a screen reader | accessibility statement | Scene |
| 18 | An officer at a laptop publishing a notice | publish-a-document | Scene |
| 19 | Service unavailable: an office closed on a public holiday | page-not-found-and-errors (503) | Scene |
| 20 | Calling a contact centre (a man with a hearing aid) | contact-us | Scene |
| — | Spots 1–10 (this set): mobile money, identity card, form, receipt, address, deadline, search, signpost, feedback, office | the same patterns | Spots |
| — | About 30 more spots: padlock (sign in), code on a phone (OTP), upload, download, printer, envelope, phone call, USSD keypad, house with a digital address plate, district map outline (generic), clock (office hours), closed sign (blank), wheelchair-accessible entrance, language bubbles, a ballot box (generic), a bus, a clinic, a school, a well or tap, a farm, a fishing canoe, a laptop, a shield (security), a question bubble (help), a thumbs-up or smile scale for ratings (no five-point stars, to keep clear of the Black Star), a cedi coin, a bank card, a document with a seal (generic) | | Spots |

---

## 12. Release plan

| Version | What ships | Where |
|---|---|---|
| **0.6.1** (docs only, D3) | A few uses on the documentation site, using the 10 spots (people scenes only once commissioned and reviewed):<br>• page not found (signpost);<br>• empty search results (search);<br>• contribute (feedback);<br>• the take-a-payment and addresses pattern pages (mobile money, address). | The documentation site's own CSS and JS (`docs-` scope). No new public token, class or file in `@ggds/*`. |
| **0.7.0** | The library as **public GGDS assets**:<br>• the commissioned scenes and spots;<br>• `illus-*` classes and custom properties (`--illus-accent`, `--illus-tint`, `--illus-ground`, `--illus-skin-1…3`, `--illus-hair`);<br>• `illustration.css` and `illustration.js`;<br>• a **Foundations → Illustration** page (this brief's rules for adopters, with the specimen);<br>• the credit line and the CC BY 4.0 licence. | `@ggds/css` (classes), a new `@ggds/illustrations` package (SVG files), the docs site |
| **Later** | Commissioned additions through the same review; translations of alt text alongside the GGDS language files | |

---

## Appendix A. Concept iteration notes (lead illustrator)

These are the notes from drawing the spots and the concept scenes: what went wrong at each render, and what was changed. They are kept so the commissioned illustrators can see what the rules are protecting against.

**Spots** (3–5 rounds each):
- **Mobile money:**
  - The first GH₵ was 12 units tall and touched the phone frame. The letters went to 10 units with 3-unit gaps, and the ₵ was rebuilt as an arc with a centred vertical.
  - A pay pill was added so the screen reads as a payment, not a sticker.
- **Calendar:** dashes for days read as lines of text, so they became 2-unit dots on a 12-unit grid. The dot next to the ringed day was removed so the ring breathes.
- **Office:** this took the most rounds.
  - A gold block behind the whole building was too heavy, so the accent moved to the doorway.
  - A one-storey version read as a house. The final two-storey block has a canopy and a row of windows, which reads as an office.
  - A shade tree stands beside it, in place of a flagpole.
- **Search:** the page outline stops where it meets the lens, so no line crosses the gold.
- **Across the set:** large-object corners were standardised at radius 5 (phone 7), and straight keylines were moved to odd coordinates for crisp 48 px rendering.

**Scenes** (4 rounds; render, critique, refine):
- **Round 1 to 2:** arms drawn as closed shapes read as sashes across the body, and no two arms had the same width.
  - Fix: the limb primitive (§2.2), a fixed-width outline with skin or cloth inside. This made every arm, leg and hand consistent and allowed natural elbows.
  - The accent in scene 6 was hidden by a knockout, so the sign boards became line only.
  - In scene 5 a full gold panel overpowered the people; it became a circle behind the two phones, which ties the two people to the same task.
- **Round 2 to 3:**
  - The elder's beard read as a chin strap; it became an outline-only beard (grey).
  - His sleeve became a proper bell sleeve with the smock's strip lines.
  - Pointed tents became round thatched houses with walls above the compound wall.
  - The fisherman's hand to his chin read as a phone call; it became a hand on the hip, a clearer "pausing" pose.
  - A net bundle read as a shield; it became a canoe paddle.
- **Round 3 to 4:**
  - The plantain became a hanging bunch of four fingers.
  - The baobab went from a tuft to a broad trunk with thick, stubby limbs.
  - The motorbike was rebuilt with a tank, seat, engine block and rear box, because it read as a bicycle.
  - In scene 6 the palm and canoe were moved so the path passes behind the canoe and the left side holds only the figure.

**Honest assessment of the concept scenes:**
- **Strongest:**
  - 2 (Ghana Card at the counter): clear action, a dignified elder, the smock reads;
  - 4 (writing to an office): a calm, natural seated pose, the hijab reads;
  - 1 (pay at the market): the GH₵ close-up carries the task.
- **Need a human illustrator's hand most:**
  - 6 (the fork): the path geometry is diagrammatic, and the pause gesture is stiff;
  - 3 (the address): the motorbike and baobab are serviceable, not beautiful;
  - 5 (the trotro stop): the wheelchair is accurate but the man's seated posture is rigid, and the trotro is a box.
- **Across all six:**
  - featureless faces are safe but impersonal;
  - hands are round ends, not hands;
  - the dress is correct in outline, but cloth has no weight or fall.
  These are exactly the qualities a commissioned Ghanaian illustrator should bring.
