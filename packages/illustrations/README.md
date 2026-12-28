# @ggds/illustrations

**Documentation:** [Illustration component](https://ghana-gds.github.io/ggds/components/illustration.html)

The drawings of GGDS, the Ghana Government Design System: small line drawings to put beside a heading or a message,
for the moments people meet on every government website (paying, a Ghana Card, a form, a receipt, an address, a
deadline, searching, a wrong turn, feedback, an office), and drawings of 14 of Ghana's regions. Each one is a few
hundred bytes. Only drawings signed off by the GGDS owner are in the package; Savannah's and Upper West's are
withheld until their custodians agree.

## Install

```sh
npm install @ggds/illustrations
```

The `ggds-illustration` classes that size the drawings and colour their accent are in
[`@ggds/css`](https://www.npmjs.com/package/@ggds/css).

## What is in it

| Import | What it is |
|---|---|
| `@ggds/illustrations` | One export per drawing (`signpost`, `regionVolta`, …) and `svg()`: only the drawings you import are bundled |
| `@ggds/illustrations/all` | `ILLUSTRATIONS` (every drawing by name), `NAMES` and `illustration(name)`, for templates |
| `@ggds/illustrations/svg/<name>.svg` | Each drawing as a standalone SVG file, for `<img>` and CMSs |
| `@ggds/illustrations/illustrations.json` | Every drawing with its size and alt text, for Python, PHP and other languages |

## Use the drawings

```js
import { signpost, svg } from '@ggds/illustrations';

svg(signpost); // decorative: hidden from screen readers, beside words that say the same
svg(signpost, { alt: signpost.alt.en }); // informative: announced as an image
svg(signpost, { class: 'ggds-draw' }); // with ggds-motion.css, the lines draw themselves as it comes into view
```

Each drawing's lines are the colour of the text around it. Its gold accent comes from
`--ggds-color-illustration-accent`, which steps down in dark mode; without GGDS's CSS (in an `<img>`), the accent is
still gold and the lines are GGDS's text colour.

## Licence and credit

The drawings are licensed [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (`LICENCE-DRAWINGS.md`); the
code is Apache-2.0. Credit the drawings once on your site:

> Illustrations by Gemini-DNA, CC BY 4.0

They show places, crafts and traditions of Ghana but contain no real adinkra symbol, named kente pattern or other
folklore design; see `LICENCE-DRAWINGS.md` for what the licence does not cover.

Alt text is in English for now. French drafts are in `drawings.json`; they ship once a French speaker has checked them.
