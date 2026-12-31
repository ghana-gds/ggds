# The regions map: source

- **Data:** geoBoundaries, Ghana ADM1, gbOpen: the 16 regions. The boundaries represent 2021; geoBoundaries last updated the source data on 19 January 2023. File: `geoBoundaries-GHA-ADM1_simplified.geojson`, from https://www.geoboundaries.org/.
- **Underlying source:** © OpenStreetMap contributors (https://www.openstreetmap.org/copyright).
- **Processing** (`ghana-regions.json`): longitude scaled by cos 8°; borders simplified with shapely's `coverage_simplify` at tolerance 0.015, which keeps the topology, so neighbouring regions share their borders exactly; fitted to a 400 × 582 viewBox. " Region" is removed from the names, which are in alphabetical order. Label positions were placed by hand for the full names (`labelBox`) and, for maps narrower than 440 px, chosen by `label-sets.json` (names where they fit at 11 px or more, otherwise the region's number in the list).
- **Not an official map.** Lake Volta is not drawn. Before 1.0, ask the Survey and Mapping Division (Lands Commission) whether its official regional boundaries can be used instead; that would settle accuracy and licence together.
- **geoBoundaries' metadata file** for gbOpen GHA ADM1 is not yet in this folder: it could not be fetched for this release without an outside request. Its record states "CC BY-SA 2.0"; OpenStreetMap, its source, has used the ODbL since 2012, so both apply (see LICENCE.md). Add the metadata file before the region details are switched on (`region-review.json`).

The credit, shown under the map: "Region boundaries: geoBoundaries (gbOpen), from © OpenStreetMap contributors (ODbL)."
