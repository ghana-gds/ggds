# Region drawings: notes for review

These are 16 concept drawings, one for each region, for the list "The 16 regions and their capitals" on the docs home page. They are **concept artwork, for review by people from each region**, and are not for release.

- **Specimen:** `index.html`, built by `../build-regions.mjs` from `*.svg` and `regions.json`.
- **Screens:** `screens/`. The grid of all 16 at 120 px (`consistency-120.png`) is kept privately while two drawings are withheld (see "Withheld drawings").
- **Integration files:**
  - `region-illus.css` (277 B gzipped) builds on `../illustration.css`;
  - `region-illus.js` (506 B gzipped) draws a drawing on when its `<details>` row opens, and again each time it reopens.

## How the set is built

- **Grid:** 160 × 120 viewBox. Ground line at y = 107 on an odd coordinate. Live area from 10 to 150 across.
- **Line:** a 2-unit monoline in `currentColor`, round caps and joins. Every stroke is a `<path pathLength="1">`. Coordinates are whole numbers or one decimal.
- **Accent: the GGDS print-registration signature (revision 3).**
  - One gold shape (`illus-a`, #fcd116) per drawing. It is the drawing's **key form itself**: the same outline as its line, baked in **exactly 4 units down and right**, flat and crisp-edged, behind the lines.
  - So colour and line visibly "miss" each other the same way in every drawing, like a second print pass slightly off register.
  - It is never a separate blob, sun or panel, and never textured.
  - Measured at 1:1 it covers 396–672 units² (2–3.5% of the frame), and most drawings fall between 500 and 650.
  - It carries no meaning, and forced colours remove it.
  - **Order:** the gold prints first, a 150 ms fade, then the lines draw over it.
- **Ground (revision 2):** every drawing has a ground or horizon line and one small context cue (grass, stones, the sun, a rod, a bench, a stall rack, water). Frame margins are the same in all 16: x 12–148, ground at y 107 (Bono's cut ground at y 72, Western's water at y 92).
- **Markup:** `aria-hidden="true" focusable="false"` is in each file. The visible caption (the fact from `regions.json`, taken from the docs list) carries the meaning.
- **Motion:** the gold prints first (150 ms); then each line draws for 0.8 s with a 30 ms stagger, about 1.25 s in all, eased with `cubic-bezier(.22,.61,.36,1)`.
  - Closed rows hold their drawing hidden, so it never flashes finished before playing.
  - Under reduced motion, or with no JavaScript, the drawing is shown finished.
- **Equal weight (measured):**
  - every drawing has 8 to 11 stroked paths and fills the same frame;
  - ink darkness at 120 px is 7.2–11.8% of the area (most 8.5–10.5%). The set was evened out by removing lines from the darkest (the smock) and adding context to the lightest (Begho).
  - every drawing is 403 to 613 B gzipped, all under the 700 B budget;
  - no drawing is larger, more ornate or more detailed than another.

| Drawing | Gold is the… | Gold (units²) | Ink at 120 px | Strokes | gzip |
|---|---|---|---|---|---|
| Ahafo | bird's body | 625 | 8.7% | 11 | 556 B |
| Ashanti | dye bowl | 628 | 10.2% | 10 | 613 B |
| Bono | unearthed pot | 661 | 7.2% | 10 | 490 B |
| Bono East | monkey's body | 554 | 8.6% | 11 | 552 B |
| Central | appliqué circle | 534 | 11.8% | 9 | 445 B |
| Eastern | large bead | 448 | 10.8% | 8 | 520 B |
| Greater Accra | coffin's tail fin | 454 | 10.0% | 9 | 488 B |
| North East | footing stone | 509 | 7.8% | 8 | 580 B |
| Northern | stack of strip | 672 | 11.6% | 8 | 403 B |
| Oti | one house | 396 | 9.0% | 9 | 565 B |
| Savannah | lower (mihrab) tower | 647 | 8.5% | 10 | 480 B |
| Upper East | dyed band | 570 | 10.3% | 9 | 588 B |
| Upper West | entrance | 582 | 9.1% | 9 | 484 B |
| Volta (Wli Falls) | plunge pool | 568 | 9.8% | 9 | 517 B |
| Western | one house | 640 | 10.0% | 9 | 468 B |
| Western North | understorey crown | 528 | 9.1% | 9 | 514 B |

**On the 8–15% gold target.** Measured against each drawing's own box, gold is 2–5%. In round 1 the gold fills that were judged too dominant (the Ashanti square, the Savannah tower, the fish) were 9–20% by the same measure. So the 8–15% figure, applied to the whole drawing, produces exactly the large fills the review asked to remove. I matched the qualitative rule ("small or medium, on the key detail, never a large fill, equal across the set") and kept every drawing's gold within a narrow band. If 8–15% is meant of the subject object itself (the pot, the bead, the doorway), most accents fall inside it.

### Contrast (WCAG ratio, ink lines #14213d)

| Ground | Ratio |
|---|---|
| Paper #faf7f0 | 14.93 |
| Docs paper #fbf8f2 | 15.07 |
| White | 15.97 |
| Gold accent (lines cross it) | 10.86 |

- All of these clear 3:1.
- The gold against paper measures only 1.38, which is why it carries no information.
- Forced colours were checked: `screens/forced-colors-card.png`.

### What the sources gave and what they did not

The official sources cited in `REGION_FACTS.json` name these places and crafts, but mostly do not describe their shapes.
- **Shapes the sources describe:**
  - Shiare: "houses, made of rocks and clay are built on a terrace, formed along the contour of the mountain" (ORCC);
  - the adinkra calabash stamp with a handle on the back, the badie-bark dye, and the cord-wrapped comb that rules the cloth into squares (general reference: check with makers in the region);
  - the Krobo clay moulds with rows of hollows, each holding a cassava leaf stem that burns away to leave the hole (general reference: check with makers in the region);
  - smock strips sewn edge to edge, wide at shoulder and hem (general reference: check with makers in the region);
  - fish among the coffin forms (general reference: check with makers in the region).
- **Pages that only name the subject:**
  - The UNESCO tentative-list pages refused automated access (HTTP 403).
  - GMMB's "other monuments" page only names the Nalerigu wall and Wa Naa's Palace.
  - The GTA pages only name Larabanga, Wa Naa's Palace, Asumura and Boabeng-Fiema.
- **Where shapes come from general knowledge:** the shapes of the Larabanga Mosque, Wa Naa's Palace, the Nalerigu wall, Nzulezu, the Bolga basket handle, the rockfowl, the colobus and Begho come from my general knowledge of these places, not from a cited page. Each is flagged below. These are the first things a reviewer should check.

---

## 1. Ahafo: `ahafo.svg`

- **Subject:** the Asumura white-necked rockfowl conservation site, near Akrodie.
- **Sources:** visitghana.com/ahafo-region (names the site and the bird only).
- **Shows:** a white-necked rockfowl (*Picathartes gymnocephalus*) standing on a rock: long neck, long legs, long tail, bare head. A boulder with an overhang, and a mud nest cup fixed to the rock under the overhang. Two forest leaves, grass at the foot of the rock (revision 2: bird enlarged, gold now 380 units², level with the set).
- **Accent:** on the bare head. The real bird's head is yellow, so the gold is apt.
- **Symbols:** none. It is a bird and a rock.
- **Reviewer, check:**
  - whether people at Asumura would recognise the bird and its rock-face nest;
  - whether a nest should be shown at all (a sensitive breeding site);
  - whether the gold on the head (which is yellow in life) is right, or should go on the nest.

## 2. Ashanti: `ashanti.svg`

- **Subject:** Adinkra cloth printing at Ntonso.
- **Sources:** the official sources for this region's fact are listed in `regions.json`.
- **Shows (revision 2):**
  - a length of plain cloth laid flat, ruled into six squares by the comb;
  - five squares printed with rows of plain dots, one still empty;
  - small stones holding two corners (the source says the cloth is held with nails and stones);
  - the comb, lying below the cloth;
  - a calabash stamp in side view, with its curved face and stick handle, resting on the dye bowl.
  - **Gold is on the dye.**
- **Avoiding symbols:**
  - The stamp is drawn **edge-on**, so its carved face, the symbol, is never visible.
  - The printed squares hold only a 3 × 3 grid of plain dots. This is not an adinkra symbol, and was chosen because no symbol is made of a dot grid.
  - No concentric circles, spirals, hearts, crosses or knots (forms that match real symbols) are used anywhere.
- **Reviewer, check:**
  - whether a dot grid could be mistaken for a real stamp at Ntonso;
  - whether the stick handle (a small pyramid of sticks with a tie) is right;
  - whether the dye bowl should be the boiling pot instead.

## 3. Bono: `bono.svg`

- **Subject:** the Hani archaeological site, with remains of the old settlement of Begho.
- **Sources:** gmmb.gov.gh archaeological sites page (names Begho as an excavated settlement); visitghana.com/bono-region.
- **Shows (revision 2):**
  - the ground in section: a low trench with stepped edges, soil layers and pebbles;
  - a pot coming out of the trench floor, rim first (**gold on the pot**);
  - survey pegs with a taut string line;
  - a ranging pole leaning in the trench;
  - the spoil heap with a trowel stuck in it, and grass on the surface.
- **Symbols:** none. Generic archaeological method, with a plain undecorated pot.
- **Reviewer, check:**
  - The pot is an inference. Pottery is the commonest find at West African sites, but the cited page lists no finds for Begho. If people at Hani would rather show a known Begho find, or the mounds of the old town, change it.
  - This drawing is the most diagrammatic in the set.

## 4. Bono East: `bono-east.svg`

- **Subject:** the Boabeng-Fiema Monkey Sanctuary, north of Nkoranza.
- **Sources:** visitghana.com/bono-east-region (names the sanctuary and its "sacred monkeys"; does not name species).
- **Shows (revision 2):**
  - a monkey sitting hunched on a branch, with a round head, short muzzle, ear, arms down to the branch, knee up, and a long tail hanging almost to the ground;
  - the forest edge: a trunk with roots, a leafy crown, leaves at the branch tip, grass.
  - **Gold is on the monkey's body** (revision 3: the key form; earlier, on a leaf).
  - The silhouette suits either the mona or the black-and-white colobus, the two species usually named for the sanctuary.
- **Symbols:** none. No face detail, nothing comic. The animals are protected as sacred, and the drawing is plain and respectful.
- **Reviewer, check:**
  - which monkey people of Boabeng and Fiema would expect (colobus or mona);
  - whether they are content to have the sacred monkeys drawn at all.
  - Two earlier poses read as a person, then as a lizard; the hunched sitting monkey replaced both.

## 5. Central: `central.svg`

- **Subject:** Asafo company flags, shown at festivals such as Aboakyer. (The fact no longer mentions appliqué; the drawing's appliqué shapes are to be redrawn as a plain flag.)
- **Sources:**
  - brooklynmuseum.org/objects/188917;
  - si.edu Asafo flag record;
- **Shows:** a cloth flag on a pole planted in a mound, with soft waved edges, a border band, three plain appliqué shapes (a circle, a triangle, an oblong) and short ties at the free edge.
  - Gold is on the circle (380 units², the same as the set).
  - Small marks near the circle made it read as a sun, so they were removed.
- **Avoiding motifs:**
  - Real Asafo flags carry figurative scenes (animals, people, proverbs) and often a canton holding the Union flag or the Ghana flag. **None of these is drawn: no figures, no canton, no flag-in-a-flag.**
  - The three shapes are deliberately the plainest geometry, so the drawing shows the technique (shapes sewn on cloth inside a border), not any company's flag. This keeps clear of company identity and of folklore under Act 690.
- **Reviewer, check:**
  - whether an Asafo member would accept this as "an Asafo flag" without a motif, or whether it reads as a generic banner;
  - whether to show a fringe or a sawtooth edge;
  - whether the flag should be carried rather than on a fixed pole.

## 6. Eastern: `eastern.svg`

- **Subject:** Krobo glass bead making.
- **Sources:** the official sources for this region's fact are listed in `regions.json`.
- **Shows (revision 2):**
  - a bead stall rack (two posts and a rod) with two strands of touching round beads hanging from it, a short one and a long one, with a larger bead at the bottom (**gold on that bead**);
  - a clay mould in section on the ground, with four hollows, three with a bead just fired in them;
  - two loose beads.
  - The touching beads replace the spaced "balloons on a string". The bead-filled hollows replace the cassava stems, which read as a fence.
- **Avoiding named designs:**
  - The beads are plain circles: no stripes, eyes, dots or "writing bead" decoration, which can be named designs.
  - An earlier version had a cross line on each bead. It read as a crosshair, so it was removed.
- **Reviewer, check:**
  - whether the mould reads as a mould, not a box;
  - whether the stems are right;
  - whether plain round beads are too generic: a Krobo bead maker might prefer a recognisable bead shape (for example a barrel bead) with plain bands.

## 7. Greater Accra: `greater-accra.svg`

- **Subject:** figurative coffins, made at Teshie and Nungua.
- **Sources:** the official sources for this region's fact are listed in `regions.json`.
- **Shows (revision 2):**
  - a fish-shaped coffin on two sawhorses in the workshop;
  - a double lid seam along its length and two carrying handles, so it reads as a coffin, not a fish on legs;
  - fins, gill line and eye;
  - wood shavings and a plane on the floor.
  - **Gold on the tail fin only.**
- **Accent:** on the body (the coffins are painted in strong colours).
- **Symbols:** none.
  - The fish is one of the forms the source names, and is not tied to a named workshop or a real commission.
  - It is shown in the workshop, not at a funeral, and with no people.
- **Reviewer, check:**
  - whether Ga reviewers find a coffin appropriate in a cheerful list (it is a celebrated craft, but it is funerary);
  - whether the fish should be another form (a cocoa pod or a canoe, for example);
  - whether the lid seam reads.

## 8. North East: `north-east.svg`

- **Subject:** the Nalerigu Defence Wall.
- **Sources:** gmmb.gov.gh/other-monuments (lists it; no description).
- **Shows (revision 2):**
  - one long, low earthen wall running across the frame, with a weathered top and a ruined, lower stretch in the middle;
  - rough, irregular stones set in the earth face in loose courses;
  - rubble in the ruined stretch, grass at its foot.
  - **Gold on the large footing stone** (revision 3; earlier, on the sun). The earlier rounded stones on a gold fill read as cheese.
- **Accent:** on the left stretch.
- **Symbols:** none. No date is shown, because the date is disputed.
- **Reviewer, check:**
  - The wall's real build is from my general knowledge: stone set in mud, now in remnants. Check its true height, the stone size, and whether it is stone-faced or mostly earth.
  - Whether the breach misrepresents its present state.
  - Whether a reviewer from Nalerigu would add something that marks it as this wall and not any old wall.

## 9. Northern: `northern.svg`

- **Subject:** smock (fugu, batakari) weaving, shared across the north.
- **Sources:** the official sources for this region's fact are listed in `regions.json`.
- **Shows:**
  - a smock hung on a rod, with wide short sleeves, a V neck, and vertical seams marking the narrow woven strips as bands;
  - beside it, a length of woven strip folded in a stack, with warp stripes along it.
  - The accent is behind the stack.
  - The loom itself is left to Volta, so the two drawings do not repeat each other.
- **Avoiding named designs:**
  - **The neck and chest embroidery is deliberately left out.** Embroidery designs can carry meaning.
  - The strip lines are the garment's construction (the brief's rule), not a pattern.
- **Reviewer, check:**
  - the cut: whether the side flare, the sleeve and the V neck are right, or whether a round neck is more usual;
  - whether a folded stack of strip, rather than a wound strip, is how weavers in Tamale and Daboya keep it;
  - whether to show the narrow loom after all.

## 10. Oti: `oti.svg`

- **Subject:** Shiare, a hill village with terraced houses of stone and clay.
- **Sources:** orcc.gov.gh/tourism-and-culture ("made of rocks and clay ... built on a terrace, formed along the contour of the mountain"); visitghana.com/oti-region.
- **Shows (revision 2):**
  - a steep hillside cut into five terraces, rising to the hill top;
  - four larger flat-roofed houses with doors, one per terrace (**gold on one house front**);
  - rough stones in the terraced slope.
- **Symbols:** none. The ORCC oral-history claims are not used.
- **Reviewer, check:**
  - roof form (flat or thatched? the source does not say);
  - house size and spacing;
  - whether the hill should rise to two peaks (the "Breast Mountains").
  - An earlier symmetrical version looked like a stepped pyramid and was dropped.

## 11. Savannah: `savannah.svg`

- **Subject:** Larabanga Mosque, one of the old mosques of northern Ghana. (Not to be used until its custodians agree.)
- **Sources:** whc.unesco.org/en/tentativelists/1395 (refused automated access); gmmb.gov.gh/other-monuments; visitghana.com/savannah-region (names it only).
- **Shows (revision 2):** the building only, front-on:
  - two pyramidal towers with rounded tops, the left taller;
  - two broad, rounded conical buttresses on a low wall;
  - **gold on the lower (mihrab) tower** (revision 3: the key form; earlier, on the sun).
  - wooden spikes (timbers) projecting from towers and buttresses;
  - the line of the dark base band;
  - a small low doorway.
  - The earlier thin cones read as chimneys.
- **Respect:** no people, no crescent or other added sign, no decoration, and nothing comic. It is a place of worship and is drawn as architecture.
- **Reviewer, check:**
  - The form is from my knowledge of the mosque, not a cited description: the number and placement of towers and buttresses, the spike rows, the doorway.
  - The custodians and the Larabanga community should approve the drawing before any use. It may be preferable not to depict a mosque at all, in which case the row could take Mole National Park, also in Savannah.

## 12. Upper East: `upper-east.svg`

- **Subject:** Bolga basket weaving, centred on Bolgatanga.
- **Sources:** the official sources for this region's fact are listed in `regions.json`.
- **Shows:**
  - a round basket with a flared side and a rim band;
  - a tall arched handle wrapped in close turns;
  - one dyed band with a diagonal weave texture (the accent);
  - a tied bundle of grass stalks beside it, the raw material.
- **Avoiding named designs:**
  - Only plain bands and an even diagonal weave are drawn.
  - No patterned motifs, and no Sirigu wall designs (the source says basket colours follow Sirigu painted walls, which are a designed tradition in their own right).
- **Reviewer, check:**
  - The leather-wrapped handle is from general knowledge, not the source.
  - Whether the flare and proportions match the common market basket.
  - Whether weavers would prefer to see the basket in progress.

## 13. Upper West: `upper-west.svg`

- **Subject:** Wa Naa's Palace in Wa, built in the Sudanic style. (Not to be used until its custodians agree.)
- **Sources:** gmmb.gov.gh/other-monuments (listed); visitghana.com/upper-west-region ("impressive Sudanese architecture").
- **Shows (revision 2):** the building only, front-on:
  - a long earthen front with a flat roof and a smooth, gently rounded parapet: **no crenellations**;
  - rounded conical buttresses at the corners and along the wall;
  - a raised centre block over an arched entrance (**gold in the entrance**);
  - projecting timber (toron), as side sticks and as beam ends seen end-on;
  - two small arched windows.
  - The earlier pointed pinnacles read as a European castle.
- **Respect:** no people, no regalia, no royal symbols, nothing comic. It is the seat of the Wa Naa and is drawn as architecture.
- **Reviewer, check:**
  - The form is from my general knowledge, not a cited description: number and height of the pinnacles, whether the centre is raised, the shape of the entrance, the window positions.
  - That it does not read as a "castle" or fort.
  - The Wa Naa's palace should approve the drawing before use. If depicting the palace is not welcome, Dumba of the Wala is the noted alternative.

## 14. Volta: `volta.svg`

- **Subject:** Wli Falls (chosen by the owner in revision 4).
- **Why it changed:** the owner chose Wli Falls over the kente drawings. The earlier loom drawing, with its gold on the woven strip, sat too close to the loom composition another design family uses for its crafts drawing. The loom and the strip-joining option are retired, and kept outside this folder.
- **Sources:** the official sources for this region's fact are listed in `regions.json`.
- **Shows:**
  - a tall fall dropping from a cliff edge between two rock faces, drawn as three falling lines;
  - forest crowns along the cliff top, and trees at its foot on both sides;
  - splash at the base, and the plunge pool with ripples;
  - **gold on the pool**, printed 4 units down and right of its outline.
  - No people and no invented features.
- **Symbols:** none.
- **Reviewer, check:**
  - whether a single drop is right, or whether people near Wli would expect the upper and lower falls;
  - the shape of the cliff, and whether its face should show rock or vegetation;
  - the forest character, and whether the pool should be wider;
  - that the caption in `regions.json` is updated with the new fact (it still describes kente until the content editor's change lands).

## 15. Western: `western.svg`

- **Subject:** Nzulezu, a village built on stilts over a lake.
- **Sources:** the official sources for this region's fact are listed in `regions.json`.
- **Shows:**
  - two houses with pitched thatch roofs on a raised walkway;
  - stilts down into the lake, the water line with ripples;
  - a dugout canoe on the water;
  - a raffia palm.
  - The accent is behind one house.
- **Symbols:** none.
- **Reviewer, check:**
  - house walls (raffia or bamboo panels: should they show?);
  - roof pitch;
  - whether the walkway runs as a single central boardwalk;
  - the stilt height above the water.
  - The details are from general knowledge, because the UNESCO page could not be read.

## 16. Western North: `western-north.svg`

- **Subject:** Bia National Park, part of a UNESCO biosphere reserve.
- **Sources:** visitghana.com/western-north-region; BirdLife data zone factsheet for Bia National Park and Resource Reserve.
- **Shows (revision 2):**
  - a tall emergent tree with plank buttress roots and a layered crown outline (no fill);
  - a second tall tree with its own small buttresses;
  - a trail running into the trees;
  - a sapling in front;
  - **gold on the understorey tree's crown** (revision 3; earlier, on a leaf).
  - an understorey tree;
  - a hanging liana and low ferns.
  - No animals are drawn, so none is invented.
- **Symbols:** none.
- **Reviewer, check:**
  - whether the drawing should name its animals (Bia is known for forest elephants and primates), or whether forest alone is right;
  - whether the tree reads as rainforest, not as savannah or a cartoon "cloud" tree.

---

## What to review first

1. **Savannah and Upper West:** depicting a mosque and a palace needs the consent of their custodians, whatever the drawing quality. Their forms are from general knowledge, not a cited source.
2. **Central (Asafo):** whether a flag without a figurative motif is still recognisably Asafo.
3. **Ashanti (adinkra) and Volta (kente):** that the plain dot grid and plain stripes do not accidentally match any real stamp or named strip.
4. **Bono (Begho):** the pot is inferred, not sourced, and the drawing is the most diagrammatic.
5. **North East (Nalerigu):** whether the wall's construction and present state are right.
6. **Bono East and Greater Accra:** sacred animals and a funerary object. Ask whether the communities are content to have them drawn.

## Review log (lead illustrator, four rounds)

- **Round 1 to 2:**
  - The seated colobus read as a person, so it was redrawn on all fours.
  - Crossed beads read as crosshairs, so they became plain beads.
  - A spiral strip coil read as a snail, so it became a folded stack.
  - The basket's grass bundle read as a rainbow, so it became straight stalks.
  - Bead-shaped stitch dashes on the flag read as text, so they were removed.
- **Round 2 to 3:**
  - The adinkra stamp floated like a lamp, so it was lowered to dip into the dye bowl.
  - Hexagonal wall stones read as honeycomb, so they became rounded stones.
  - The symmetrical Shiare hill read as a stepped pyramid, so it became a one-sided terraced slope.
- **Round 3 to 4:**
  - The Shiare hill line was brought down behind the roofs.
  - The bead mould's stems were shortened, so the mould reads less like a crown.
  - Each drawing was checked at 120 px: every line survives.

## Revision 2 (coordinator review)

What changed across the set:
- **One gold role:**
  - gold is now always a small or medium shape on the key detail (dye, pot, leaf, circle, bead, fin, smock strips, house, doorway, woven strip, basket band, head), or the sun behind for the mosque and the wall;
  - the large fills (tower, fish, wall, canopy, cloth square) are gone;
  - gold now covers 243–429 units² in every drawing (round 1: 113–2,600).
- **Every drawing has a ground and a context cue,** with the same frame margins.
- **Density was evened out at 120 px:** 8–11 strokes, 6.9–11.7% ink. (The grid is kept privately while two drawings are withheld.)
- **Redrawn:** Ashanti, Bono, Bono East, Eastern, Greater Accra, North East, Oti, Savannah, Upper West, Western North.
- **Polished:** Ahafo, Central, Northern, Upper East, Volta, Western.

Rendering checks:
- **Rendered side by side** at 120 and 320 px after every round.
- **Seen and fixed along the way:**
  - the monkey read as a person;
  - the beads read as grapes, and the mould as a keypad;
  - the wall stones read as tiles;
  - Oti's stones read as rain, then as pills;
  - the smock's stripe stubs read as buttons.

## Revision 3: the GGDS signature, the Volta options, and the weakest three

**Why.** The drawings must be clearly GGDS's own and stay out of another design family's territory. That family uses thin black lines with a textured, crayon-like colour fill, one drawing per collection, and its crafts drawing is a loom with the accent on the woven strip.

**The signature: print registration.**
- The gold is the key form itself, flat and crisp, printed exactly **4 units down and right** of its own outline.
- It prints first (150 ms), then the lines draw over it.
- It reads as a deliberate second colour pass, as on the screen-printed posters, signboards and stamped and printed cloth seen across Ghana. It is never a texture.
- It is applied to all 16 region drawings and the 10 spots; from revision 4, to the six concept scenes as well.
- `ILLUSTRATION_BRIEF.md` §2.3 and §7 now state the offset, the shape rule and the order.
- `illustration.css` changes:
  - the accent now fades in first over `--illus-print` (150 ms), and every line's delay is shifted by the same amount;
  - the file is 1,343 B gzipped (budget 3 KB);
  - `illustration.js` is unchanged.
- `region-illus.css` timing changes: 0.8 s lines, 30 ms stagger.
- The before-and-after picture is kept privately, because it shows a withheld drawing.

**Spots.** Each spot's gold is now its key form shifted by 4:
- the phone screen (a screen outline was added), the photo frame, the clipboard clip, the tick circle, the map pin, the ringed day, the lens, the top sign, the speech bubble, the doorway;
- 301–376 B gzipped each. `../index.html` was rebuilt.

**Volta, two options without a loom frame** (`volta.svg` is kept unchanged in the list until the owner picks):
- **Option A, `volta-a.svg` (retired in revision 4):** kente at Agotime Kpetoe.
  - Two finished narrow strips are being sewn edge to edge, with diagonal stitches along the joined seam, a needle and thread at the open end, and a spool.
  - A third strip unrolls from its roll; the gold is on the unrolled strip.
  - Only plain stripes; no named or recognisable pattern; no hands.
  - **Sources:** the official sources for this region's fact are listed in `regions.json`.
  - Reviewer: check that weavers would recognise strip-joining as kente-making, and the stitch.
- **Option B, `volta-b.svg` (chosen in revision 4, now `volta.svg`):** Wli Falls.
  - A tall fall drops from a cliff edge between rock faces, with forest on the cliff top and at its foot, into the plunge pool; the gold is on the pool.
  - Source: visitghana.com/volta-region ("Wli Falls, the highest waterfall in Ghana", one of the key destinations).
  - "Near Hohoe" is general knowledge; the GTA page gives no location.
  - Choosing it means changing Volta's fact to Wli Falls.
  - Reviewer: the single drop versus the upper and lower falls, the cliff shape, the forest.

**The weakest three, raised:**
- **Bono:** now one clear moment.
  - A hand-held trowel eases the edge of a pot out of the trench floor, with stepped trench walls behind; the gold is on the pot.
  - The hand is lines only, a simple mitten with a thumb and cuff.
  - Earlier marks on the pot read as a face, so they were removed.
- **Central:** the flag now flies.
  - A strong double wave, visible at 120 px; a bold border band following the wave; a fringe on the free edge; a ball finial; ties to the pole.
  - Plain circle, triangle and oblong, with the gold on the circle.
- **Ashanti:** the stamping action.
  - A hand (lines only) rocks the calabash stamp, tilted, onto the one empty square.
  - The stamp shows a curved face, three sticks, and a tied grip in the hand, so it no longer reads as a lamp.
  - The gold is on the dye bowl.

**Other changes in this round:**
- **Gold moved onto the key form:**
  - the sun is gone from Savannah (gold now on the mihrab tower) and from North East (now on the footing stone);
  - the leaf is gone from Bono East (now on the monkey's body) and Western North (now on the understorey crown);
  - Ahafo's gold is now the bird's body.
- **Gold sizes evened out:** the mihrab tower was shortened, the Oti houses made taller, the fin, footing stone and large bead enlarged, and the pot made smaller.

## Revision 4: Volta settled, scenes brought into line

- **Volta:** the owner chose **Wli Falls**.
  - `volta.svg` is now the Wli Falls drawing.
  - The loom drawing and the strip-joining option are retired outside the deliverable folder, which holds exactly 16 SVGs.
  - The Volta options section is removed from the specimen.
  - `regions.json` was not touched: the content editor owns its captions, and Volta's caption will change with the re-sourced fact.
- **Scenes:** the six concept scenes now carry the signature too.
  - The gold is each scene's key form shifted 4 down and right: the close-up phone circle, the identity card, the map pin, the speech bubble, the bus-shelter roof, and the top sign.
  - The card, pin, bubble and roof had ground knockout fills that would have hidden the offset gold; those fills were removed.
  - Two group `transform`s (the GH₵ letters in scene 1, the path and signpost in scene 6) were baked into their paths, so no file uses transforms.
  - Scenes are 770–1,097 B gzipped (budget 8 KB).
  - The scene and spot screenshots in `../screens/` were retaken after the animation finished.
- **Rule check, all 32 SVGs pass** (16 regions, 10 spots, 6 scenes):
  - one root `<svg>` with viewBox, `fill="none"`, `stroke="currentColor"`, `stroke-width="2"`, round caps and joins, and class `illus`;
  - only `svg`, `g` and `path` elements;
  - `pathLength="1"` on every stroked path, except `illus-l-*` limb strokes;
  - exactly one `illus-a` path, `fill="#fcd116"`, `stroke="none"`, first;
  - no style attributes, comments, links or transforms;
  - every file within its budget (regions ≤ 700 B, spots ≤ 3 KB, scenes ≤ 8 KB).

## Facts and sources (24 December 2026)

Every region's fact now rests on official Government of Ghana sources and state media only; they are listed for each region in `regions.json`. Shapes described above as "general reference" come from the illustrator's own knowledge and must be checked with makers or custodians in the region.

- **Central:** the fact is now "Asafo company flags, shown at festivals such as Aboakyer". It no longer mentions appliqué, so the plain shapes on the flag are a drawing choice, not a claim. Redraw them, or keep the flag plain, as the regional reviewers advise.
- **Savannah and Upper West:** the facts say "Sudanic style", not "mud". The earth-built forms are still right for these buildings, but check them with the custodians.

## Withheld drawings (25 December 2026)

Two drawings show places with living custodians: the Larabanga Mosque (Savannah) and Wa Naa's Palace (Upper West).
Their files are not published until the custodians agree. They are kept privately, unchanged, with the two screens
that show them, and are restored here once consent is given.

- **If the custodians agree:** restore `savannah.svg` or `upper-west.svg`, remove `withheld` from its entry in
  `regions.json`, and run `node build-regions.mjs`. The GGDS owner redraws it with any changes the custodians ask for.
- **If they decline:** Savannah's drawing becomes Mole National Park, and Upper West's the Dumba of the Wala, after
  the regional review.
- The facts themselves (the names of the mosque and the palace) stay, because they come from official sources.
