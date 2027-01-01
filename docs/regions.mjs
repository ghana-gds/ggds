// The map of Ghana's 16 regions and the list under it (0.6.2, decision D16), on a page of their own, regions.html,
// which the homepage and the footer link to, and the page of sources.
// All 16 regions are drawn the same and listed alphabetically: none stands for the whole country.
//
// What is shown depends on one setting, REGION_DETAILS (docs/map/region-review.json, or REGION_DETAILS=1 for one
// build). Off, the default until people from the regions have reviewed the facts: each region's name and capital,
// and nothing else. On: the languages, festivals and one place, craft or tradition for each region, and a drawing
// for each region whose drawing is not withheld (regions.json "withheld"). A withheld drawing is never published,
// whatever the setting.
//
// Data, all in docs/map/: ghana-regions.json (the shapes, ODbL, see LICENCE.md), label-sets.json (labels for small
// maps), regions.json (names, capitals, the drawings' captions), region-facts.json (the facts and their sources).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const json = (dir, f) => JSON.parse(readFileSync(join(dir, f), 'utf8'));

export const MAP_CREDIT_HTML = 'Region boundaries: <a href="https://www.geoboundaries.org/">geoBoundaries</a> (gbOpen), from © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> <span class="docs-nowrap">(<a href="https://www.openstreetmap.org/copyright">ODbL</a>)</span>.';
const LICENCE_LINE = 'Facts gathered from official Government of Ghana sources and state media, written in our own words. Part of GGDS, Apache-2.0.';

export const slugOf = (name) => `region-${name.toLowerCase().replace(/\s+/g, '-')}`;

/** Split a region's display_text into its parts, keeping the researched wording. It always reads:
    "Name. Capital: X. <created>. Languages include Y. Festivals: Z. Craft|Place|Tradition: W." */
function parse(r) {
  const m = r.display_text.match(/^(.+?)\. Capital: (.+?)\. (.+?)\. Languages include (.+?)\. Festivals: (.+?)\. (Craft|Place|Tradition): (.+?)\.$/);
  if (!m || m[1] !== r.name || m[2] !== r.capital.value) throw new Error(`docs/map/region-facts.json: display_text for ${r.name} does not parse`);
  // A festival no official source gives a month for is kept, marked for the regional review (as REGION_FACTS.md does).
  const festivals = r.festivals.filter((f) => /regional review/i.test(f.timing ?? '')).reduce((t, f) => {
    const name = f.name.replace(/\s*\(.*\)$/, '');
    const at = t.indexOf(name);
    if (at < 0) throw new Error(`docs/map/region-facts.json: festival ${name} is not in ${r.name}'s display text`);
    const end = t.indexOf(' and ', at) > at ? t.indexOf(' and ', at) : t.length;
    return `${t.slice(0, end)} (to be confirmed in the regional review)${t.slice(end)}`;
  }, m[5]);
  return { created: m[3].replace(/^Created in /, 'In '), languages: m[4], festivals, kind: m[6], craft: m[7] };
}

/** Each fact's sources, once each, with their publishers. */
const evidence = (list) => {
  const seen = new Map();
  for (const e of list.flatMap((x) => x.evidence ?? [])) if (!seen.has(e.url)) seen.set(e.url, e);
  return [...seen.values()];
};

/** Everything the map, the list and the sources page need. details: the REGION_DETAILS setting. */
export function loadRegions(dir, { details }) {
  const map = json(dir, 'ghana-regions.json');
  const sets = json(dir, 'label-sets.json');
  const list = json(dir, 'regions.json');
  const facts = json(dir, 'region-facts.json');
  const byName = (a, b) => a.name.localeCompare(b.name);
  const names = (a) => a.map((r) => r.name).join(', ');
  if (list.length !== 16 || names(list) !== names([...map.regions].sort(byName)) || names(list) !== names(facts)) throw new Error('docs/map: regions.json, region-facts.json and ghana-regions.json must name the same 16 regions, alphabetically');
  for (const f of facts) if (f.licence !== LICENCE_LINE) throw new Error(`docs/map/region-facts.json: the licence line for ${f.name} has changed`);
  const regions = list.map((r, i) => {
    const f = facts[i];
    if (f.capital.value !== r.capital) throw new Error(`docs/map: ${r.name}'s capital differs between regions.json and region-facts.json`);
    const drawing = details && !r.withheld && existsSync(join(dir, 'drawings', `${r.slug}.svg`)) ? `${r.slug}.svg` : null;
    const more = details ? parse(f) : null;
    const sources = [['Capital', evidence([f.capital])]];
    if (more) sources.push(['Created', evidence([f.created])], ['Languages', evidence([f.languages])], ['Festivals', evidence(f.festivals)], [more.kind, evidence([f.craft_or_tradition])]);
    return { ...r, n: i + 1, id: slugOf(r.name), drawing, more, sources };
  });
  return { map, sets, regions, details };
}

/** Path data, smaller: points rounded to whole units of the 400 × 582 viewBox (about 1 px at the map's size), then
    written as relative moves. Rounding the absolute points first keeps every shared border identical. */
function shortPath(d) {
  return d.split('M').filter(Boolean).map((sub) => {
    const n = sub.replace(/Z/g, '').trim().split(/\s+/).map(Number);
    const pts = [];
    for (let i = 0; i < n.length; i += 2) {
      const q = [Math.round(n[i]), Math.round(n[i + 1])];
      const l = pts.at(-1);
      if (!l || l[0] !== q[0] || l[1] !== q[1]) pts.push(q);
    }
    let out = `M${pts[0][0]} ${pts[0][1]}l`;
    pts.slice(1).forEach((q, i) => {
      const dx = q[0] - pts[i][0], dy = q[1] - pts[i][1];
      out += `${i && dx >= 0 ? ' ' : ''}${dx}${dy >= 0 ? ' ' : ''}${dy}`;
    });
    return `${out}z`;
  }).join('');
}

// Labels: the alphabetic baseline is placed so each line box is centred on its point (Noto Sans: ascender 1069,
// descender 293 per 1000 units), the same in every browser engine.
const baseline = (y, n, lh, fs) => +(y - ((n - 1) * lh) / 2 + (fs * (1.069 - 0.293)) / 2).toFixed(2);
const leaderPath = (l) => (l ? `<path class="docs-map__leader" d="M${l[0]} ${l[1]}L${l[2]} ${l[3]}"/>` : '');
const text = (cls, id, x, y, lines, lh) => `<text class="${cls}" data-region="${id}" x="${x}" y="${y}">${lines.map((l, i) => `<tspan x="${x}" dy="${i ? lh : 0}">${esc(l)}</tspan>`).join('')}</text>`;

function fullLabels(R) {
  const { size, weight, lineHeight } = R.map.labelFont;
  return `<g class="docs-map__labels docs-map__labels--full" aria-hidden="true" font-size="${size}" font-weight="${weight}" text-anchor="middle">${R.map.regions.map((r) => {
    const b = r.labelBox;
    return `${leaderPath(b.leader)}${text(`docs-map__label${b.inside ? '' : ' docs-map__label--outside'}`, slugOf(r.name), b.x, baseline(b.y, b.lines.length, lineHeight, size), b.lines, lineHeight)}`;
  }).join('')}</g>`;
}

/** Smaller maps (under 440 px wide): names where they fit at 11 px or more; otherwise the region's number in the
    list. "compact" for maps 340–439 px wide, "tiny" for narrower ones. */
function setLabels(R, set) {
  const { size, lineHeight, labels } = R.sets[set];
  return `<g class="docs-map__labels docs-map__labels--${set}" aria-hidden="true" font-size="${size}" font-weight="${R.map.labelFont.weight}" text-anchor="middle">${R.map.regions.map((r) => {
    const b = labels[r.name];
    return `${leaderPath(b.leader)}${text(`docs-map__label${b.kind === 'number' ? ' docs-map__label--num' : ''}${b.leader ? ' docs-map__label--outside' : ''}`, slugOf(r.name), b.x, baseline(b.y, b.text.length, lineHeight, size), b.text, lineHeight)}`;
  }).join('')}</g>`;
}

/** The credit for what the list shows: the facts' line when they are published, the capitals' line when not. */
const factsCredit = (R, base) => (R.details
  ? `<strong>Draft, to be checked by people from each region.</strong> Facts gathered from <a href="${base}region-sources.html">official Government of Ghana sources</a> and state media, written in our own words. Part of GGDS, Apache-2.0.`
  : `Capitals from <a href="${base}region-sources.html">official Government of Ghana sources</a> and state media. Part of GGDS, Apache-2.0.`);

/**
 * The map, for the hero's right-hand column. From 64rem the map is the control: each region is a link to its row in
 * the list, and with JavaScript (docs/regions.js) hovering or focusing shows its name and capital, and, with the
 * details published, choosing it opens a card of its facts. Below 64rem a picture of the map (the same shapes,
 * through <use>, aria-hidden and without tab stops) sits above the list, which is the control.
 */
export function mapBlock(R, { skipTo }) {
  const hint = R.details ? 'Choose a region to see its capital, languages and festivals.' : 'Choose a region to see its capital.';
  return `<div class="docs-hero__map">
<figure class="docs-map docs-map--draw" id="docs-regions-map" tabindex="-1" aria-label="Map of Ghana’s 16 regions">
<svg class="docs-map__defs" aria-hidden="true" focusable="false" width="0" height="0"><defs>${R.map.regions.map((r) => `<path id="shape-${slugOf(r.name)}" pathLength="1" d="${shortPath(r.d)}"/>`).join('')}</defs></svg>
<p class="docs-map__skip"><a href="#${skipTo}">Skip the map and the list of regions</a></p>
<p class="docs-map__hint" id="docs-map-hint">${hint}<span class="ggds-visually-hidden docs-map__keys"></span></p>
<div class="docs-map__frame">
<svg class="docs-map__svg" viewBox="${R.map.viewBox}" role="group" aria-label="Map of Ghana’s 16 regions. Each region is a link to its entry in the list." aria-describedby="docs-map-hint">
<g class="docs-map__regions">${R.map.regions.map((r) => { const g = R.regions.find((x) => x.name === r.name); return `<a class="docs-map__region" href="#${g.id}" id="map-${g.id}" aria-label="${esc(g.name)}, capital ${esc(g.capital)}"><use class="docs-map__shape" href="#shape-${g.id}"/></a>`; }).join('')}</g>
<g class="docs-map__rings" aria-hidden="true"><use class="docs-map__ring docs-map__ring--hot"/><use class="docs-map__ring docs-map__ring--sel"/></g>
${fullLabels(R)}
${setLabels(R, 'compact')}
</svg>
<svg class="docs-map__picture" viewBox="${R.map.viewBox}" aria-hidden="true" focusable="false">${R.map.regions.map((r) => `<use class="docs-map__pic" href="#shape-${slugOf(r.name)}" data-region="${slugOf(r.name)}"/>`).join('')}${setLabels(R, 'compact')}${setLabels(R, 'tiny')}</svg>
${['compact', 'tiny'].map((k) => `<p class="docs-map__key docs-map__key--${k}" aria-hidden="true">${R.regions.filter((r) => R.sets[k].labels[r.name].kind === 'number').map((r) => `<span><b>${r.n}</b> ${esc(r.name)}</span>`).join(' ')}</p>`).join('')}
</div>
<figcaption class="docs-caption docs-map__credit"><span>${MAP_CREDIT_HTML}</span></figcaption>
</figure>
${R.details ? `<div class="docs-regionpanel" id="docs-regionpanel" role="region" aria-labelledby="docs-regionpanel-h" hidden>
<div class="docs-regionpanel__top"><h2 class="docs-regionpanel__h" id="docs-regionpanel-h" tabindex="-1">Region</h2><button class="docs-regionpanel__close" type="button">Close<span class="ggds-visually-hidden"> the facts</span></button></div>
<div class="docs-regionpanel__body"></div>
<p class="docs-small docs-regionnote">${factsCredit(R, '')}</p>
</div>
` : ''}<p class="docs-map__tip" id="docs-map-tip" aria-hidden="true" hidden></p>
</div>`;
}

/** One row per region, every row the same. With the details published: a disclosure that opens to the region's
    drawing (unless withheld) and its facts. Without: the number on the map, the name and the capital. "Back to the map"
    is the row's last line, outside the disclosure, so a row reached from the map without JavaScript, still closed,
    has its way back too. */
function row(R, r) {
  const label = `<span class="docs-regionlist__num" aria-hidden="true">${r.n}</span><span class="docs-regionlist__label"><span class="docs-regionlist__name">${esc(r.name)}</span><span class="docs-sr-inline">, capital</span> <span class="docs-regionlist__capital">${esc(r.capital)}</span></span>`;
  const back = `<p class="docs-regionlist__back"><a class="docs-regionlist__back-wide" href="#map-${r.id}">Back to the map<span class="ggds-visually-hidden">, ${esc(r.name)}</span></a><a class="docs-regionlist__back-narrow" href="#docs-regions-map">Back to the map<span class="ggds-visually-hidden"> from ${esc(r.name)}</span></a></p>`;
  if (!R.details) return `<li class="docs-regionlist__item" id="${r.id}"><div class="docs-regionlist__row">${label}</div>${back}</li>`;
  const m = r.more;
  const art = r.drawing
    ? `<figure class="docs-regionlist__art"><div class="docs-regionlist__draw"><img src="regions/${r.drawing}" width="160" height="120" alt="" loading="lazy"></div><figcaption class="docs-regionlist__caption"><span class="docs-regionlist__kind">${esc(r.label)}:</span> ${esc(r.caption)}</figcaption></figure>`
    : '';
  return `<li class="docs-regionlist__item" id="${r.id}"><details class="docs-regionlist__more" name="docs-regions"><summary class="docs-regionlist__summary">${label}<span class="docs-sign" aria-hidden="true"></span></summary>
<div class="docs-regionlist__body${art ? '' : ' docs-regionlist__body--text'}">${art}
<div class="docs-regionlist__text">
<dl class="docs-regionlist__facts"><div class="docs-regionlist__cap"><dt>Capital</dt><dd>${esc(r.capital)}</dd></div><div><dt>Created</dt><dd>${esc(m.created)}</dd></div><div><dt>Languages include</dt><dd>${esc(m.languages)}</dd></div><div><dt>Festivals</dt><dd>${esc(m.festivals)}</dd></div><div class="docs-regionlist__craft"><dt>${esc(m.kind)}</dt><dd>${esc(m.craft)}</dd></div></dl>
<p class="docs-regionlist__sources"><a href="region-sources.html#sources-${r.slug}">Sources<span class="ggds-visually-hidden"> for ${esc(r.name)}</span></a></p>
</div></div></details>${back}</li>`;
}

/** The alphabetical list below the map: the no-JavaScript target of every region link. */
export function regionList(R) {
  const intro = R.details
    ? '<span class="docs-regionband__wide">Choose a region on the map, or open one here, to see its capital, languages, festivals and one thing it is known for.</span><span class="docs-regionband__narrow">Tap a region on the map, or open one here, to see its capital, languages, festivals and one thing it is known for.</span>'
    : '';
  return `<section class="docs-band docs-regionband${R.details ? '' : ' docs-regionband--plain'}" aria-labelledby="regions-list">
<div class="ggds-container">
<div class="docs-regionband__head">
<h2 class="docs-h2" id="regions-list" tabindex="-1">The 16 regions and their capitals</h2>
<p class="docs-regionband__intro">${intro}${intro ? ' ' : ''}Government websites serve people in all 16 regions, on equal terms: no region, people or language stands for the whole country.</p>
</div>
<div class="docs-regionlist"><ol class="docs-regionlist__col">${R.regions.slice(0, 8).map((r) => row(R, r)).join('')}</ol><ol class="docs-regionlist__col" start="9">${R.regions.slice(8).map((r) => row(R, r)).join('')}</ol></div>
<p class="docs-small docs-regionnote">${factsCredit(R, '')}</p>
<ul class="docs-next"><li><a href="patterns/addresses.html">Ask for a region in a form: the addresses pattern</a></li><li><a href="contribute.html">Suggest a correction</a></li></ul>
</div>
</section>`;
}

/** The regions page: what it is for and the map, then the list. The map's skip link goes to the list. */
export function regionsHero(R) {
  const what = R.details
    ? 'each one’s capital, and, as a draft for people from the regions to check, its languages, festivals and one thing it is known for'
    : 'each one with its capital';
  return `<section class="docs-hero docs-hero--regions" aria-labelledby="regions-h1">
<div class="ggds-container docs-hero__grid">
<div class="docs-hero__text">
<p class="docs-hero__purpose">Who government websites serve</p>
<h1 class="docs-display" id="regions-h1">The 16 regions</h1>
<p class="docs-lead">Government of Ghana websites serve people in all 16 regions, on equal terms. Here are all 16, drawn the same and listed alphabetically: ${what}.</p>
<ul class="docs-next"><li><a href="patterns/addresses.html">Ask for a region in a form</a></li><li><a href="region-sources.html">Where the facts come from</a></li></ul>
</div>
${mapBlock(R, { skipTo: 'regions-list' })}
</div>
</section>
${regionList(R)}`;
}

/** The sources page: for every region, the sources of what the regions page shows (only the capital until the details
    are published), each with its publisher and what it says. */
export function regionSourcesBody(R) {
  const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };
  return `<h1>Sources for the regions</h1>
<p class="ggds-lead ggds-measure">Where the <a href="regions.html">regions page</a>’s ${R.details ? 'facts about each region' : 'regional capitals'} come from. Every source is an official Government of Ghana website or state media, read on the date given.</p>
<p class="ggds-measure">${R.details ? LICENCE_LINE : 'Capitals from official Government of Ghana sources and state media. Part of GGDS, Apache-2.0.'} The map’s boundaries are credited under it on the regions page: ${MAP_CREDIT_HTML}</p>
${R.regions.map((r) => `<section class="docs-sources" aria-labelledby="sources-${r.slug}">
<h2 id="sources-${r.slug}">${esc(r.name)}</h2>
<dl class="docs-sources__list">${r.sources.map(([what, list]) => `<dt>${esc(what)}</dt>${list.map((e) => `<dd><a href="${esc(e.url)}">${esc(e.publisher)}</a> <span class="docs-sources__host">(${esc(host(e.url))}, read ${esc(e.read)})</span>: ${esc(e.says)}</dd>`).join('')}`).join('')}</dl>
</section>`).join('\n')}`;
}

/** Focus turns a region's label white on navy; generated, one selector per region. Hover keeps the ink label on
    the pale gold preview. And the line drawing on first load: each region's border draws itself a little after
    the one before. */
export function mapCss(R) {
  const white = R.map.regions.map((r) => { const id = slugOf(r.name); return `.docs-map__svg:has(#map-${id}:focus-visible) .docs-map__label:not(.docs-map__label--outside)[data-region="${id}"]`; }).join(',\n');
  const delays = R.map.regions.map((r, i) => `.docs-map--draw .docs-map__region:nth-child(${i + 1}) use { animation-delay: ${(i * 0.035).toFixed(3)}s, ${(0.55 + i * 0.035).toFixed(3)}s; }`).join('\n');
  return `${white} { fill: var(--ggds-color-text-inverse); }\n@media (prefers-reduced-motion: no-preference) and (forced-colors: none) {\n${delays}\n}\n`;
}
