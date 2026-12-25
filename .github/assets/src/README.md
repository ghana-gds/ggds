# Sources for the README's pictures

`scripts/readme-art.mjs` draws `.github/assets/*.svg` from GGDS itself and from these two files.

## `noto-sans-readme.woff2`

Noto Sans, the variable font (weights 400 to 700) that the documentation uses for its own pages. It is cut down to
the characters the pictures use: basic Latin, the middle dot, dashes, quotes, the ellipsis, the cedi sign and the
right arrow. It is embedded in each picture, because GitHub shows pictures as images, and images cannot load fonts.

- © 2022 The Noto Project Authors, under the SIL Open Font License 1.1 ([`OFL.txt`](OFL.txt)).
- To make it again, with [fonttools](https://github.com/fonttools/fonttools), from the full Noto Sans variable font:

  ```sh
  pyftsubset NotoSans[wdth,wght].ttf --unicodes="U+0020-007E,U+00A0,U+00B7,U+00D7,U+2013,U+2014,U+2018,U+2019,U+201C,U+201D,U+2026,U+20B5,U+2192" \
    --layout-features='kern,liga,tnum,lnum' --flavor=woff2 --output-file=noto-sans-readme.woff2
  ```

## `ghana-regions.json`

The 16 regions of Ghana, as SVG paths in a 400 × 582 box, for the map in the banner.

- **Data:** [geoBoundaries](https://www.geoboundaries.org/), Ghana ADM1, gbOpen. The boundaries represent 2021.
- **Underlying source:** © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
- **Licence:** geoBoundaries lists the file under CC BY-SA 2.0. The OpenStreetMap data underneath is under the
  [Open Database Licence (ODbL 1.0)](https://opendatacommons.org/licenses/odbl/1-0/). These licences cover only this
  file and the map drawn from it. GGDS's code stays Apache-2.0.
- **Credit shown with the map:** "Region boundaries: geoBoundaries (gbOpen), from © OpenStreetMap contributors
  (ODbL)".
- **Processing:**
  - the longitude is scaled by cos 8°;
  - the borders are simplified together, so shared borders match;
  - the result is fitted to the box, rounded to whole units, and written as relative path commands.
- **Not official.** The map is a picture of the 16 regions, not an official boundary map. It will be checked against
  the Survey and Mapping Division's map.
