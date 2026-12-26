# GGDS illustrations

The drawings for the GGDS documentation site: small line drawings for empty states and page heads (`spots/`), one for each of Ghana's 16 regions (`regions/`), and scenes with people (`scenes/`).

**Every drawing here is a concept.** They were drafted to test the brief, and each one is redrawn and signed off by the illustrator, Gemini-DNA, before it is used on the site. A drawing that has been redrawn and signed off is listed in [`SIGNED-OFF.md`](SIGNED-OFF.md).

- **The rules:** [`ILLUSTRATION_BRIEF.md`](ILLUSTRATION_BRIEF.md). It covers the grid, the line, the gold print offset, the animation, who and what the drawings show, and what must never be drawn.
- **The regions:** [`regions/REGIONS-NOTES.md`](regions/REGIONS-NOTES.md). For each region it gives the subject, its sources, what is shown, how symbols and folklore designs are avoided, and what people from that region should check.
- **Licence:** the drawings are CC BY 4.0, "Illustrations by Gemini-DNA". The code that animates them is Apache-2.0, like the rest of GGDS. See [`LICENCE.md`](LICENCE.md).

## On the site: switched off until signed off

The documentation site places seven spot drawings (`docs/spots.mjs`: 03, 05, 06, 07, 08, 09 and 10), but only when they are switched on in [`sign-off.json`](sign-off.json). Until then the built site has no drawing, none of their CSS or script, and no credit. To see them, build once with `ILLUSTRATIONS=1 pnpm run build:docs`. To switch them on for good, once the spots are redrawn and listed in `SIGNED-OFF.md`, set `"drawings": true` and `"signedOffBy"` (who, and the date) in `sign-off.json`, and rebuild: each page with a drawing then says "Illustrations by Gemini-DNA, CC BY 4.0". Region drawings have their own switch, `docs/map/region-review.json`.

## How to redraw and submit

1. **Fork** [ghana-gds/ggds](https://github.com/ghana-gds/ggds) on GitHub, then clone your fork.
2. **Make a branch** for one group of drawings, for example `git switch -c illustrations-regions-north`.
3. **Redraw** in any tool, on the grid for the kind of drawing:
   - spots: `0 0 96 96`;
   - regions: `0 0 160 120`;
   - scenes: `0 0 360 240`.

   Then hand-finish the SVG as the brief says, section 2.6: one `<svg>` root with the standard attributes, `<path>` elements only, `pathLength="1"` on every line, one gold accent first, and no text, images or editor metadata. Keep the same file name, so the site picks it up.
4. **Look at it moving.** From the repository root, run `pnpm install`, then open `docs/illustrations/index.html` (spots and scenes) or `docs/illustrations/regions/index.html` (regions) through a local server, for example `npx serve docs/illustrations`. Replay each drawing and check it with reduced motion turned on.
5. **Check it.** `node --test tests/unit/illustrations.test.mjs` checks every drawing against the brief: the grid, the line style, exactly one gold accent, the allowed elements and the size budget. Fix anything it reports. The same check runs on your pull request.
6. **Sign off.** Add each finished drawing to `SIGNED-OFF.md` with the date. Every commit needs a sign-off line, so commit with `git commit -s` (see [CONTRIBUTING.md](../../CONTRIBUTING.md)).
7. **Push and open a pull request** from your fork to `ghana-gds/ggds` `main`. Say which drawings it covers and anything a regional reviewer should look at. The maintainers review and merge it.

## Before a region drawing goes live

It needs two things: your sign-off, and a check by people from that region. Check these first:
- **Savannah (Larabanga Mosque) and Upper West (Wa Naa's Palace):** the custodians' consent.
- **Bono East (the sacred monkeys) and Greater Accra (figurative coffins):** the communities' agreement.
- **Central, Ashanti and Volta:** that no plain shape happens to match a real Asafo motif, adinkra symbol or named kente pattern.

`REGIONS-NOTES.md` has the full list.
