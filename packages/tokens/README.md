# @ggds/tokens

[![npm](https://img.shields.io/npm/v/@ggds/tokens)](https://www.npmjs.com/package/@ggds/tokens)
[![Licence: Apache-2.0](https://img.shields.io/badge/licence-Apache--2.0-blue)](https://github.com/ghana-gds/ggds/blob/main/LICENSE.md)

**Documentation:** [ghana-gds.github.io/ggds](https://ghana-gds.github.io/ggds/) · [Foundations](https://ghana-gds.github.io/ggds/foundations.html)

The design tokens of GGDS, the Ghana Government Design System: its colours, text sizes, spacing, radii, shadows
and motion as named values, with the rule that decides whether a colour can be an institution's colour.

You only need this package on its own if you build your own styles or tools. [`@ggds/css`](https://www.npmjs.com/package/@ggds/css)
already includes every token.

> **Draft, version 0.1.** GGDS is NITA guidance in preparation. Names may change before version 1.0; each change
> is listed in the [changelog](https://github.com/ghana-gds/ggds/blob/main/CHANGELOG.md).

## Install

```sh
npm install @ggds/tokens
```

## What is in it

| Import | What it is |
|---|---|
| `@ggds/tokens/tokens.css` | Every token as a CSS custom property, such as `--ggds-color-brand-700` |
| `@ggds/tokens/tokens.json` | The source, in the W3C design tokens format (DTCG) |
| `@ggds/tokens/tokens.dark.json` | The colours dark mode changes, in the same format and groups |
| `@ggds/tokens/tokens.dark.flat.json` | Those colours resolved to their final values, for other tools |
| `@ggds/tokens/tokens.flat.json` | Every token resolved to its final value, for other tools |
| `@ggds/tokens/compat-site.css` | Aliases for older token names, for sites moving to GGDS |
| `@ggds/tokens/institution.mjs` | The institution colour rule, as code |
| `@ggds/tokens/lib.mjs` | Helpers to read the tokens and check colour contrast (Node) |

## Use the tokens in CSS

```css
@import "@ggds/tokens/tokens.css";

.my-panel {
  padding: var(--ggds-space-4);
  color: var(--ggds-color-text);
  border-inline-start: 4px solid var(--ggds-color-brand-700);
}
```

Every name starts with `--ggds-`. Tokens that refer to other tokens are written as `var()`, so overriding one
token also updates the tokens that depend on it.

Use the colour roles, not the brand scale, in your own CSS: `--ggds-color-accent` for blue text and lines,
`--ggds-color-accent-subtle` for a blue tint, `--ggds-color-action` for a filled control, and
`--ggds-color-status-<name>-text` for status text. They have the same values as the brand scale in light mode, and
the right ones in dark mode.

## Dark mode

Dark mode is opt-in. Add `data-ggds-mode` to `<html>`:

```html
<html lang="en" data-ggds-mode="auto">   <!-- follow each person's device setting -->
<html lang="en" data-ggds-mode="dark">   <!-- dark always -->
```

Without the attribute a website stays light, so its own colours never meet a dark page it did not ask for. Before
you turn it on, check that your own CSS uses GGDS tokens rather than fixed colours. The attribute also works on one
element, for a dark section of a light page.

Every colour pair GGDS uses is checked in dark mode too, to the same minimums. The institution colour is replaced,
where it is text or a line on the page, by a light shade of it (`--ggds-color-institution-light`, which every theme
sets). The hero and the footer keep the institution's deep shade.

## Make a theme from an institution's colour

```js
import { checkInstitutionColour, institutionCss, institutionTokens } from '@ggds/tokens/institution.mjs';

checkInstitutionColour('#7fb3d5');   // { ok: false, suggestion: '#577b92', accent, deep, checks: [...] }
institutionCss('#006e35');           // CSS to load after ggds.css
institutionCss('#006e35', { slug: 'my-agency', name: 'My Agency' }); // only for data-ggds-theme="my-agency"
institutionTokens('#006e35');        // the same colours as W3C design tokens, for Figma
```

No code to write? Use `npx @ggds/themes '#006e35'`, or the
[theme builder](https://ghana-gds.github.io/ggds/themes.html#make-a-theme). Both use this file. It has no Node
imports, so it also runs in the browser.

The colour must have at least 4.5:1 contrast on white, because the header shows the institution's name in it. The
deep shade, used behind white text in the footer, is darkened only as far as 7:1 contrast needs, so it keeps the
colour's hue. Put the CSS in a stylesheet, not an inline style: GGDS pages run under a Content Security Policy that
blocks inline styles.

## API

### `@ggds/tokens/institution.mjs`

| Export | What it does |
|---|---|
| `institutionColourProblems(hex)` | Why a `#rrggbb` colour cannot be an institution colour, as an array of messages; `[]` when it can |
| `institutionPalette(hex)` | `{ accent, deep, light }`: the colour, a deep shade of it for the footer, and a light shade for dark mode. Throws for a colour that fails the rule |
| `checkInstitutionColour(hex)` | Everything about a candidate colour, without throwing: `{ ok, colour, problems, suggestion, accent, deep, light, checks }`. Each check is `{ id, label, fg, bg, ratio, min, pass }` |
| `suggestInstitutionColour(hex)` | The lightest shade with the same hue that passes the rule (the colour itself when it passes) |
| `institutionCss(hex, { slug, name })` | A stylesheet that sets the institution colour: for the whole site, or with `slug` only for elements marked `data-ggds-theme="<slug>"` |
| `institutionTokens(hex, { name })` | The colours as W3C design tokens (DTCG), named `color.institution.default`, `color.institution.deep` and `color.institution.light` |
| `SLUG` | The pattern a theme name must match: lower-case letters, digits and hyphens |
| `MIN_ON_WHITE` | `4.5`: the contrast the colour needs on white |
| `MIN_WHITE_ON_DEEP`, `MIN_GOLD_ON_DEEP` | `7` and `4.5`: the contrast white text and the gold accent need on the deep shade |
| `DARK_SURFACE`, `MIN_LIGHT_ON_DARK` | The lightest dark mode surface, `#161f29`, and `4.5`: the contrast the light shade needs on it |
| `GOLD` | The flag gold, `#fcd116` (a placeholder until the flag colours are officially specified) |

### `@ggds/tokens/lib.mjs`

For build tools in Node. No dependencies.

| Export | What it does |
|---|---|
| `loadTokens(path)` | Reads a DTCG token file |
| `flatten(tree)` | Every token as `{ path, type, value, description }` |
| `resolveAll(tokens)` | A map from dotted path to resolved token, following `{a.b.c}` references |
| `withMode(tokens, mode)` | The flattened tokens with a mode's values (such as `tokens.dark.json`) in place: `{ tokens, changed }` |
| `cssName(path)` | The custom property name: `color.text.default` → `--ggds-color-text` |
| `cssValue(token, all)` | A token's value written as CSS |
| `contrast(a, b)` | The WCAG 2.2 contrast ratio between two `#rrggbb` colours (also in `@ggds/tokens/color.mjs`, which has no imports and runs in the browser, with `normaliseHex()`) |
| `luminance(hex)` | The relative luminance of a `#rrggbb` colour |

## Accessibility

Every colour pair GGDS uses is listed in `tokens.json` with its minimum contrast: 4.5:1 for text, 3:1 for borders
and focus lines. GGDS's tests check each pair, and no version is released while one falls short.

## Related packages

- [`@ggds/css`](https://www.npmjs.com/package/@ggds/css): the component styles, built on these tokens
- [`@ggds/themes`](https://www.npmjs.com/package/@ggds/themes): ready-made institution themes
- [`@ggds/js`](https://www.npmjs.com/package/@ggds/js): the optional script
- [`@ggds/astro`](https://www.npmjs.com/package/@ggds/astro): the page parts as Astro components

## Contributing and support

Report problems and ask questions in [GitHub issues](https://github.com/ghana-gds/ggds/issues), and see
[Contribute](https://ghana-gds.github.io/ggds/contribute.html) and [Versions and support](https://ghana-gds.github.io/ggds/versions.html). Report security problems
privately: [security policy](https://github.com/ghana-gds/ggds/security/policy).

## Licence

Apache-2.0. The flag, the coat of arms and institutions' logos are not covered: see `LICENSE.md` in the package.
