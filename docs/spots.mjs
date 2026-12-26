// Spot drawings (docs/illustrations/spots): small line drawings beside a heading that says the same thing, so they
// are decorative (inline SVG, aria-hidden). They are concepts until the illustrator, Gemini-DNA, redraws and signs
// them off (D21), so they ship only when docs/illustrations/sign-off.json says "drawings": true, or for one build
// with ILLUSTRATIONS=1. Off: nothing here runs, and site/ has no drawing, no spots.css or spots.js, and no credit.
//
// The drawings are placed last, in the built pages, at the places below. Each place is found by what the page
// already has (a heading, a band), and the build stops if one is missing, so no drawing silently goes astray.
// A section never has more than one drawing, and the homepage's hero has none.
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/** The credit, shown on every page with a drawing, only when the drawings are switched on. */
export const CREDIT = 'Illustrations by <a href="https://github.com/gemini-dna">Gemini-DNA</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>';

/** Whether the drawings are switched on: sign-off.json, or ILLUSTRATIONS=1 for one build. */
export function illustrationsOn(root, env = process.env) {
  const s = JSON.parse(readFileSync(join(root, 'docs', 'illustrations', 'sign-off.json'), 'utf8'));
  if (s.drawings === true && !s.signedOffBy) throw new Error('docs/illustrations/sign-off.json: "drawings" is true, so "signedOffBy" must say who signed them off, and when');
  return env.ILLUSTRATIONS === '1' || s.drawings === true;
}

/**
 * Where each drawing goes. heading: a heading (tag, and its text or id) that the drawing sits beside, inside it, after
 * its words. band/before: the first `before` after `band` in the page. hook: an empty element the page leaves for a
 * drawing (the search page's no-results state, stage 7); the place is skipped while the page has no hook.
 * ground: the colour behind the drawing (paper, paper2, or brand50 in the starter box), checked in the browser tests. still: never draws on.
 */
export const PLACES = [
  { page: '404.html', drawing: '08-signpost', heading: { tag: 'h1', text: 'Page not found' }, still: true },
  { page: 'contribute/index.html', drawing: '09-feedback', heading: { tag: 'h1', text: 'Contribute' } },
  { page: 'patterns/addresses/index.html', drawing: '05-address', heading: { tag: 'h1', text: 'Ask for an address' } },
  { page: 'components/field/index.html', drawing: '03-form', heading: { tag: 'h2', id: 'ex-1-text-input' } },
  { page: 'make-a-website/index.html', drawing: '10-office', heading: { tag: 'h2', id: 'starter-h' }, ground: 'brand50' },
  { page: 'index.html', drawing: '06-deadline', band: 'docs-band--deadline', before: '<p class="docs-measure">', ground: 'paper2' },
  { page: 'search/index.html', drawing: '07-search', hook: '<span data-docs-spot="07-search"></span>' },
];

/** A spot drawing as inline, decorative SVG in its wrapper (a span, so it may sit inside a heading). */
export function spot(root, name, { ground = 'paper', still = false } = {}) {
  const file = join(root, 'docs', 'illustrations', 'spots', `${name}.svg`);
  if (!existsSync(file)) throw new Error(`docs: docs/illustrations/spots/${name}.svg is missing`);
  const svg = readFileSync(file, 'utf8').trim()
    .replace(' xmlns="http://www.w3.org/2000/svg"', '')
    .replace('<svg ', `<svg aria-hidden="true" focusable="false"${still ? ' data-illus-static' : ''} `);
  return `<span class="docs-spot${ground === 'paper' ? '' : ` docs-spot--${ground}`}">${svg}</span>`;
}

const fail = (page, what) => { throw new Error(`docs: ${page}: the drawing's place (${what}) is not there`); };

/** html with the drawing put at its place. */
function place(root, html, p) {
  const art = spot(root, p.drawing, p);
  if (p.heading) {
    const { tag, text, id } = p.heading;
    const found = [...html.matchAll(new RegExp(`<${tag}((?:\\s[^>]*)?)>([\\s\\S]*?)</${tag}>`, 'g'))]
      .filter((m) => (id ? new RegExp(`\\sid="${id}"`).test(m[1]) : m[2].trim() === text));
    if (found.length !== 1) fail(p.page, `${tag} ${id ? `#${id}` : `"${text}"`}, found ${found.length} times`);
    const [whole, attrs, inner] = found[0];
    const withClass = /\sclass="/.test(attrs) ? attrs.replace(/\sclass="/, ' class="docs-spothead ') : `${attrs} class="docs-spothead"`;
    return html.replace(whole, () => `<${tag}${withClass}><span class="docs-spothead__text">${inner}</span>${art}</${tag}>`);
  }
  if (p.band) {
    const from = html.indexOf(p.band);
    const at = from === -1 ? -1 : html.indexOf(p.before, from);
    if (at === -1) fail(p.page, `${p.before} in ${p.band}`);
    return `${html.slice(0, at)}${art}\n${html.slice(at)}`;
  }
  return html.replace(p.hook, () => art);
}

/** Puts every drawing in its page, with its stylesheet, its script and the credit. Does nothing when off. */
export function placeSpots({ root, site, on }) {
  if (!on) return [];
  const placed = [];
  for (const p of PLACES) {
    const file = join(site, p.page);
    if (!existsSync(file)) fail(p.page, 'the page');
    let html = readFileSync(file, 'utf8');
    if (p.hook && !html.includes(p.hook)) continue;
    html = place(root, html, p);
    const base = '../'.repeat(p.page.split('/').length - 1);
    if (!html.includes('</head>')) fail(p.page, '</head>');
    html = html.replace('</head>', () => `  <link rel="stylesheet" href="${base}assets/spots.css">\n  <script type="module" src="${base}assets/spots.js"></script>\n</head>`);
    if (!html.includes('\n</div>\n</main>')) fail(p.page, 'the end of the main content');
    html = html.replace('\n</div>\n</main>', () => `\n<p class="docs-credit">${CREDIT}</p>\n</div>\n</main>`);
    writeFileSync(file, html);
    placed.push(p.page);
  }
  const css = readFileSync(join(root, 'docs', 'css', 'spots.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.trimEnd()).filter(Boolean).join('\n');
  writeFileSync(join(site, 'assets', 'spots.css'), `${css}\n`);
  copyFileSync(join(root, 'docs', 'spots.js'), join(site, 'assets', 'spots.js'));
  return placed;
}
