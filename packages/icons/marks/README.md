# GGDS marks

National marks for government services. These are **not** icons: the icon
build (`packages/icons/build.mjs`) reads only `packages/icons/src/` and never sweeps this
folder into the icon set. Do not redraw, recolour or rearrange them.

| File | What it is | Source | Licence |
|---|---|---|---|
| `ghana-arms.svg` | The full coat of arms of Ghana, for 96 px wide and above | Wikimedia Commons, `Coat_of_arms_of_Ghana.svg`, with only a `viewBox` added | Use restricted (see below) |
| `ghana-arms-mark.svg` | The official coat of arms for the banner, the header and the footer: `ghana-arms.svg` byte for byte, under the name sites already link to | Copied by `scripts/marks.py`; never rounded or redrawn | Use restricted (see below) |
| `ghana-seal.svg` | The home hero's tone-on-tone seal (decorative) | Derived from the coat of arms artwork | Use restricted (see below) |

## Restrictions

- **Coat of arms** (`ghana-arms.svg`, `ghana-arms-mark.svg`, `ghana-seal.svg`): for official Government of Ghana services only. NITA sign-off is
  still being obtained: do not use these on a non-government service, and do not lift the
  eagles or the shield out of the artwork on their own. The drawn mark that
  `ghana-arms-mark.svg` used to hold was retired on 20 December 2026: it must not come back.
  The seal (`ghana-seal.svg`) and the footer's watermark of the arms are decorative: it is always `alt=""` /
  `aria-hidden` and never the only thing that says a page is official.
