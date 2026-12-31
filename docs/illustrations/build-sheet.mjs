// Builds index.html, the specimen sheet, from spots/*.svg and scenes/*.svg. Run: node build-sheet.mjs
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
const here = new URL(".", import.meta.url).pathname;
const spots = [
  ["01-mobile-money", "Mobile money payment", "A mobile phone showing an amount in Ghana cedis, GH₵, with a button to pay.", "Take a payment"],
  ["02-id-card", "Identity card", "An identity card with a photo outline and lines of details.", "Ghana Card number"],
  ["03-form", "Form on a clipboard", "A form on a clipboard with two of three boxes ticked.", "Ask for information"],
  ["04-receipt", "Confirmation receipt", "A receipt with a tick at the top: the payment or application went through.", "Confirmation pages"],
  ["05-address", "Address on a map", "A map pin over one plot on a simple street grid.", "Addresses"],
  ["06-deadline", "Calendar deadline", "A calendar page with one day ringed and ticked: the deadline.", "Dates and deadlines (proposed)"],
  ["07-search", "Search a document", "A magnifying glass held over a page of text.", "Search results, no results"],
  ["08-signpost", "Signpost", "A signpost with two blank arrows pointing different ways.", "Page not found"],
  ["09-feedback", "Feedback", "A speech bubble with a pen writing beside it.", "Make a complaint, contribute"],
  ["10-office", "Public office", "A plain two-storey office building with a shade tree beside the entrance.", "Contact us, find a service"],
];
const scenes = JSON.parse(existsSync(here + "scenes/scenes.json") ? readFileSync(here + "scenes/scenes.json", "utf8") : "[]");
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const load = (dir, f) => readFileSync(`${here}${dir}/${f}.svg`, "utf8").trim();
const size = (dir, f) => { const b = readFileSync(`${here}${dir}/${f}.svg`); return [b.length, gzipSync(b, { level: 9 }).length]; };
// decorative copy (aria-hidden) or informative copy (role=img + title)
const inline = (svg, { title, id, cls = "", stat = false } = {}) => {
  let s = svg.replace(/class="illus([^"]*)"/, (m, rest) => `class="illus${rest}${cls ? " " + cls : ""}"${stat ? " data-illus-static" : ""}`);
  return title
    ? s.replace(/<svg([^>]*)>/, `<svg$1 role="img" aria-labelledby="${id}"><title id="${id}">${esc(title)}</title>`)
    : s.replace(/<svg/, '<svg aria-hidden="true" focusable="false"');
};
const kb = (n) => (n / 1024).toFixed(2) + " KB";
function section(kind, list, dir, sizes, budget) {
  const rows = list.map(([f, name, alt, pattern]) => {
    const svg = load(dir, f), [raw, gz] = size(dir, f);
    const ok = gz <= budget;
    const cells = sizes.map((px) => `<div class="cell" style="--illus-size:${px}px">${inline(svg, { stat: true })}<span>${px} px</span></div>`).join("");
    return `<article class="item" id="i-${f}">
<h3>${esc(name)} <small>${f}.svg</small></h3>
<div class="grounds">
 <div class="g light">${cells}</div>
 <div class="g dark illus-dark">${cells}</div>
 <div class="g forced">${cells}</div>
</div>
<div class="play"><div class="stage" style="--illus-size:${sizes[1]}px">${inline(svg, { title: alt, id: "t-" + f })}</div><button type="button" class="replay" data-for="${f}">Replay drawing</button></div>
<dl><dt>Alt text</dt><dd>${esc(alt)}</dd><dt>Use with</dt><dd>${esc(pattern)}</dd><dt>Size</dt><dd>${raw.toLocaleString("en-GB")} B raw, <strong>${gz.toLocaleString("en-GB")} B gzipped</strong> (budget ${kb(budget)}: ${ok ? "within" : "OVER"})</dd></dl>
</article>`;
  }).join("\n");
  return rows;
}
const html = `<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>GGDS illustration specimen: spots and concept scenes</title>
<link rel="stylesheet" href="illustration.css">
<link rel="stylesheet" href="specimen.css">
<script src="illustration.js" defer></script>
<script src="specimen.js" defer></script>
</head>
<body>
<header class="top">
<p class="kicker">GGDS design research · 24 December 2026 · docs-only until 0.7.0</p>
<h1>Illustration specimen</h1>
<p class="lead">Ten object spots and six concept scenes, drawn to <a href="../ILLUSTRATION_BRIEF.md">the illustration brief</a>. Each drawing is shown at its working sizes on the paper ground, on the dark ground and as forced colours draw it, then once more with its draw-on animation, its alt text and its file size.</p>
<ul class="legend"><li><b>Paper</b> #fbf8f2, ink #14213d, accent #fcd116 (GGDS flag gold)</li><li><b>Dark</b> #14213d, lines #fbf8f2, accent #00496e (GGDS brand 800)</li><li><b>Forced colours</b> simulated here: Canvas and CanvasText, fills removed. Real emulation: <code>screens/forced-colors-spot.png</code> and <code>screens/forced-colors-scene.png</code></li></ul>
<p><button type="button" class="replay" data-for="all">Replay every drawing</button></p>
</header>
<main>
<section aria-labelledby="h-spots"><h2 id="h-spots">Spots, 96 × 96 grid</h2>
<p class="note">Shown at 48, 96 and 192 px. Objects only, no people. Informative copies carry <code>role="img"</code> and a <code>&lt;title&gt;</code>; the size specimens are decorative (<code>aria-hidden</code>).</p>
${section("spot", spots, "spots", [48, 96, 192], 3072)}
</section>
${scenes.length ? `<section aria-labelledby="h-scenes"><h2 id="h-scenes">Scenes, 360 × 240 grid</h2>
<p class="concept"><strong>Concept, for review by Ghanaian illustrators and people from each region.</strong> These are the lead illustrator's concept drawings, made to test the brief. They are not final artwork and are not for release.</p>
${section("scene", scenes.map((s) => [s.file, s.name, s.alt, s.pattern]), "scenes", [240, 480], 8192)}
</section>` : ""}
</main>
<footer class="foot"><p>Drawings: GGDS, proposed licence CC BY 4.0 (see the brief). Concept stage, not released.</p></footer>
</body>
</html>
`;
writeFileSync(here + "index.html", html);
console.log("index.html", html.length, "bytes");
