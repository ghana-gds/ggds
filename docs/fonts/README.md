# The documentation's font

`noto-sans-ggds-docs.woff2` is Noto Sans (version 2.015, variable weight 400 to 700), subset for the GGDS
documentation site, where the CSS calls it "GGDS Docs Sans". It is used on the documentation's own text only.
GGDS components and every website built with GGDS keep the fonts already on each device: nothing here is part of
`@ggds/css`.

Licence: SIL Open Font License 1.1, in `OFL.txt` next to the font. Copyright 2022 The Noto Project Authors.

## What it covers

- Basic Latin, Latin-1 and Latin Extended-A;
- every letter of Ghana's written languages: Ɓ ɓ Ɔ ɔ Ɖ ɖ Ɗ ɗ Ǝ ǝ ə Ɛ ɛ Ƒ ƒ Ɣ ɣ Ɩ ɩ Ƙ ƙ Ŋ ŋ Ʋ ʋ Ƴ ƴ Ʒ ʒ, and ʼ;
- the caron vowels (U+01CD to U+01DC), ǹ, ḿ, ẽ, ỹ and the under-dot letters ẹ ọ ụ ị ṣ;
- every combining mark (U+0300 to U+036F), so tones stack on any letter: ɔ́ ɛ̀ Ɔ̃ ŋ̀;
- general punctuation, the currency signs (₵ among them), ™ and −.

It keeps the weight axis and the layout features `kern`, `mark`, `mkmk`, `ccmp`, `locl`, `liga`, `case` and `tnum`.
`tests/unit/docs-font.test.mjs` checks that every letter in `packages/html/strings/` and ₵ is in it.

## How it was made

From the subset the prototype used (`noto-sans-ggds-docs.woff2`, 102,588 bytes, itself a subset of Noto Sans
2.015), with fontTools 4.69.1 and Brotli 1.2.1. The result is 47,740 bytes, and the same bytes every time:

```
pyftsubset noto-sans-ggds-docs.woff2 --flavor=woff2 --output-file=noto-sans-ggds-docs.woff2 \
  --layout-features=kern,mark,mkmk,ccmp,locl,liga,case,tnum \
  --unicodes=U+0020-007E,U+00A0-017F,U+0181,U+0186,U+0189-018A,U+018E,U+0190-0192,U+0194,U+0196,U+0198-0199,U+01B2-01B4,U+01B7,U+01CD-01DD,U+01F8-01F9,U+0253-0254,U+0256-0257,U+0259,U+025B,U+0263,U+0269,U+028B,U+0292,U+02BC,U+02C6-02DD,U+0300-036F,U+1E3E-1E3F,U+1E62-1E63,U+1EB8-1EBD,U+1EC8-1ECD,U+1EE4-1EE5,U+1EF8-1EF9,U+2000-206F,U+20A0-20CF,U+2122,U+2212
```
