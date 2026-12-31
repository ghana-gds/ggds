// Builds regions/index.html, the specimen for the 16 region drawings, from regions/*.svg and regions/regions.json.
// Run: node build-regions.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
const here = new URL(".", import.meta.url).pathname;
const dir = here + "regions/";
const regions = JSON.parse(readFileSync(dir + "regions.json", "utf8"));
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
// Decorative: the visible caption carries the meaning
// (aria-hidden and focusable are already in each file)
const inline = (svg, stat) => svg.trim().replace(/<svg/, `<svg${stat ? " data-illus-static" : ""}`);

// WCAG contrast of the line colour against each ground and fill it crosses
const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const ink = "#14213d";
const grounds = [["Paper #faf7f0 (asked for)", "#faf7f0"], ["Docs paper #fbf8f2 (--docs-paper)", "#fbf8f2"], ["White #ffffff", "#ffffff"], ["Gold accent #fcd116 (lines cross it)", "#fcd116"]];
const contrast = grounds.map(([n, g]) => [n, ratio(ink, g).toFixed(2)]);
const goldOnPaper = ratio("#fcd116", "#faf7f0").toFixed(2);

let total = 0;
// A region whose drawing shows a place with living custodians is withheld until they agree: its file is not
// published, and its card says why.
const withheld = (r) => `<li class="rg-card" id="i-${r.slug}">
<h3>${esc(r.name)} <small>${r.slug}.svg</small></h3>
<p class="rg-concept"><strong>Drawing withheld.</strong> ${esc(r.withheld)}</p>
<p><span class="rg-label">${esc(r.label)}:</span> ${esc(r.caption)}</p>
</li>`;
const cards = regions.map((r) => {
  if (r.withheld) return withheld(r);
  const raw = readFileSync(dir + r.slug + ".svg");
  const gz = gzipSync(raw, { level: 9 }).length; total += gz;
  const svg = raw.toString("utf8");
  return `<li class="rg-card" id="i-${r.slug}">
<h3>${esc(r.name)} <small>${r.slug}.svg</small></h3>
<figure>
<div class="rg-stages">
 <div class="rg-stage rg-paper">${inline(svg)}</div>
 <div class="rg-stage rg-white" style="--illus-size:120px">${inline(svg, true)}<span>120 px, white</span></div>
</div>
<figcaption><span class="rg-label">${esc(r.label)}:</span> ${esc(r.caption)}</figcaption>
</figure>
<p class="rg-concept">Concept, for review by people from the region</p>
<p class="rg-meta">${raw.length.toLocaleString("en-GB")} B, <strong>${gz} B gzipped</strong> <button type="button" class="replay" data-for="${r.slug}">Replay<span class="vh"> ${esc(r.name)}</span></button></p>
</li>`;
}).join("\n");

const rows = regions.map((r) => `<li class="docs-regionlist__item"><details class="docs-regionlist__more"><summary class="docs-regionlist__summary"><span class="docs-regionlist__name">${esc(r.name)}</span> <span class="docs-regionlist__capital"><span class="vh">, capital </span>${esc(r.capital)}</span></summary>
<div class="rg-row">${r.withheld ? "" : inline(readFileSync(dir + r.slug + ".svg", "utf8"))}<p><strong>${esc(r.label)}:</strong> ${esc(cap(r.caption))}</p></div></details></li>`).join("\n");

const html = `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>GGDS region drawings: concept specimen</title>
<link rel="stylesheet" href="../illustration.css">
<link rel="stylesheet" href="region-illus.css">
<style>
:root { --paper: #faf7f0; --rule: #e2d9c8; --ink: #14213d; --ink-2: #2e3a52; --muted: #4a5568; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--paper); color: var(--ink); font: 1rem/1.5 "Noto Sans", system-ui, sans-serif; }
.top, main, .foot { max-width: 76rem; margin: 0 auto; padding: 0 1.25rem; }
.top { padding-top: 2rem; }
.kicker { color: var(--muted); font-size: .875rem; margin: 0; }
h1 { font-size: clamp(2rem, 5vw, 3rem); font-weight: 400; letter-spacing: -.03em; margin: .25rem 0 .75rem; line-height: 1.1; }
h2 { font-size: 1.75rem; font-weight: 400; margin: 2.5rem 0 .5rem; padding-top: 1.25rem; border-top: 1px solid var(--rule); }
.lead { max-width: 44em; font-size: 1.125rem; color: var(--ink-2); }
.concept { border-left: 4px solid #fcd116; background: #f3ede2; padding: .75rem 1rem; max-width: 60em; }
.legend { padding-left: 1.1rem; color: var(--ink-2); font-size: .9375rem; max-width: 60em; }
a { color: #005f8f; }
.vh { position: absolute !important; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.rg-grid { list-style: none; margin: 1rem 0 0; padding: 0; display: grid; gap: 1rem; grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr)); }
.rg-card { background: #fff; border: 1px solid var(--rule); border-radius: 6px; padding: 1rem; }
.rg-card h3 { font-size: 1.125rem; font-weight: 600; margin: 0 0 .5rem; } .rg-card h3 small { color: var(--muted); font-weight: 400; font-size: .8125rem; margin-left: .25rem; }
figure { margin: 0; }
.rg-stages { display: flex; flex-wrap: wrap; align-items: flex-end; gap: .75rem; }
.rg-stage { border-radius: 4px; }
.rg-paper { background: var(--paper); padding: .5rem; }
.rg-white { background: #fff; border: 1px solid var(--rule); padding: .25rem; display: grid; justify-items: center; gap: .125rem; }
.rg-white span { font-size: .75rem; color: var(--muted); }
figcaption { margin-top: .625rem; font-size: .9375rem; color: var(--ink-2); }
.rg-label { font-weight: 600; color: var(--ink); }
.rg-concept { margin: .5rem 0 0; font-size: .8125rem; color: var(--muted); border-left: 3px solid #fcd116; padding-left: .5rem; }
.rg-meta { margin: .5rem 0 0; font-size: .8125rem; color: var(--muted); display: flex; align-items: center; justify-content: space-between; gap: .5rem; }
.replay { font: inherit; font-size: .9375rem; min-height: 44px; padding: .5rem 1rem; border: 2px solid var(--ink); border-radius: 4px; background: #fff; color: var(--ink); cursor: pointer; }
.replay:focus-visible, summary:focus-visible { outline: 3px solid #ffbf47; outline-offset: 2px; box-shadow: 0 0 0 6px #0b0c0c; }
table { border-collapse: collapse; font-size: .9375rem; margin: .5rem 0; } th, td { text-align: left; padding: .375rem .75rem; border-bottom: 1px solid var(--rule); } td:last-child { font-variant-numeric: tabular-nums; }
/* The region list, as on the docs home page (simplified copy of docs.css) */
.docs-regionlist { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: minmax(0, 1fr); column-gap: 1.5rem; }
@media (min-width: 48em) { .docs-regionlist { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.docs-regionlist__item { border-top: 1px solid var(--rule); }
.docs-regionlist__summary { display: flex; align-items: center; gap: .75rem; min-height: 44px; cursor: pointer; list-style: none; }
.docs-regionlist__summary::-webkit-details-marker { display: none; }
.docs-regionlist__summary::after { content: "+"; margin-left: auto; color: #005f8f; font-size: 1.375rem; width: 1.5rem; text-align: center; }
details[open] > .docs-regionlist__summary::after { content: "\\2212"; }
.docs-regionlist__name { font-weight: 600; } .docs-regionlist__capital { color: var(--muted); font-size: .9375rem; }
.rg-row { display: flex; flex-wrap: wrap; gap: 1rem; align-items: center; padding: .25rem 0 1rem; --illus-size: 160px; }
.rg-row p { margin: 0; flex: 1 1 12rem; color: var(--ink-2); font-size: .9375rem; }
.foot { padding: 2rem 1.25rem 3rem; color: var(--muted); font-size: .875rem; }
</style>
<script src="region-illus.js" defer></script>
<script>
document.addEventListener("DOMContentLoaded", function () {
  var play = window.ggdsRegionPlay || function () {};
  var grid = function (slug) { return document.querySelectorAll(slug === "all" ? ".rg-paper svg" : "#i-" + slug + " .rg-paper svg"); };
  grid("all").forEach(play);
  document.addEventListener("click", function (e) { var b = e.target.closest(".replay"); if (b) grid(b.getAttribute("data-for")).forEach(play); });
});
</script>
</head>
<body>
<header class="top">
<p class="kicker">GGDS design research · 24 December 2026 · docs-only until 0.7.0</p>
<h1>Region drawings: concept specimen</h1>
<p class="lead">Sixteen small line drawings, one for each region, for the list “The 16 regions and their capitals” on the documentation site. Each one shows that region’s place or craft from <code>REGION_FACTS.json</code>, at the same size and level of detail. A drawing draws itself on when its row is opened, and again each time it is reopened.</p>
<p class="concept"><strong>Concept, for review by people from each region.</strong> These drawings test the <a href="../../ILLUSTRATION_BRIEF.md">illustration brief</a>. They are not final and not for release. No real adinkra symbol, kente pattern, Asafo motif or other folklore design is drawn: see <a href="REGIONS-NOTES.md">the notes</a>.</p>
<ul class="legend">
<li>160 × 120 grid, 2-unit monoline in <code>currentColor</code>, round caps and joins, <code>pathLength="1"</code> on every stroke, one gold accent (#fcd116) behind the lines.</li>
<li><strong>The GGDS signature, print registration:</strong> the gold is the key form itself, printed exactly 4 units down and right of its outline, flat and crisp, like a second colour pass that missed its register. Same offset, same direction, in every drawing.</li>
<li>Decorative (<code>aria-hidden="true"</code>, <code>focusable="false"</code>): the visible caption is the fact and carries the meaning.</li>
<li>Draw-on: the gold prints first (150 ms), then each line draws in 0.8 s with a 30 ms stagger, about 1.25 s in all, eased. Shown finished with reduced motion, without JavaScript, and as plain lines in forced colours.</li>
<li>All 16 together: ${total.toLocaleString("en-GB")} B gzipped (${Math.round(total / 16)} B on average).</li>
</ul>
<table><caption class="vh">Line contrast</caption><thead><tr><th scope="col">Ink lines #14213d on</th><th scope="col">Contrast</th></tr></thead><tbody>
${contrast.map(([n, v]) => `<tr><td>${esc(n)}</td><td>${v} : 1</td></tr>`).join("\n")}
</tbody></table>
<p class="legend" style="list-style:none;padding:0">The gold accent carries no meaning (forced colours remove it); against paper it measures ${goldOnPaper} : 1, which is why no information depends on it.</p>
<p><button type="button" class="replay" data-for="all">Replay every drawing</button></p>
</header>
<main>
<section aria-labelledby="h-grid"><h2 id="h-grid">All 16, at 160 px on paper and 120 px on white</h2>
<ul class="rg-grid">
${cards}
</ul>
</section>
<section aria-labelledby="h-list"><h2 id="h-list">As it works in the region list</h2>
<p class="legend" style="list-style:none;padding:0">Open a region. The drawing draws on as the row opens; close and reopen it to see it again.</p>
<ul class="docs-regionlist">
${rows}
</ul>
</section>
</main>
<footer class="foot"><p>Drawings: GGDS concept artwork, not released. Built by <code>illustrations/build-regions.mjs</code>.</p></footer>
</body>
</html>
`;
writeFileSync(dir + "index.html", html);
console.log("regions/index.html", html.length, "bytes;", "total gz", total, contrast.map((c) => c.join(" ")).join("; "), "gold/paper", goldOnPaper);
