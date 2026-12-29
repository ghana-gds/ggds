// Builds @ggds/illustrations from the signed-off drawings in docs/illustrations (drawings.json lists them): spots
// (96 by 96), scenes (360 by 240, a moment in a service with people in it) and the regions.
//
//   dist/svg/<name>.svg       each drawing as a standalone SVG file, at its drawn size and in GGDS's text colour,
//                             for <img> and CMSs
//   dist/index.js             one named export per drawing (mobileMoney, regionAshanti, ...) and svg(): bundlers
//                             keep only the drawings a site imports
//   dist/all.js               ILLUSTRATIONS (every drawing by name), NAMES and illustration(name), for templates
//   dist/illustrations.json   { name: { kind, viewBox, width, height, body, alt: { en } } }, for Python and PHP
//
// Alt text ships in English only. The French drafts in drawings.json ship (as alt.fr) once a French speaker has
// checked them and frChecked is set to true.
//
// The drawings use GGDS's classes: the root ggds-illustration (and ggds-illustration--region), the gold shape
// ggds-illustration__accent. The accent keeps fill="#fcd116" as a presentation attribute, the weakest rule there is,
// so a drawing still has its gold with no stylesheet (in an <img>, an email, a CMS preview); with GGDS's CSS the
// token --ggds-color-illustration-accent wins, and steps down in dark mode.
//
// A drawing is shipped only if drawings.json lists it and docs/illustrations/sign-off.json is switched on. The
// package test (tests/unit/illustrations-package.test.mjs) also checks every one against SIGNED-OFF.md.
// No dependencies.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, '..', '..', 'docs', 'illustrations');
const dist = join(here, 'dist');
const { version } = JSON.parse(readFileSync(join(here, 'package.json'), 'utf8'));
const list = JSON.parse(readFileSync(join(here, 'drawings.json'), 'utf8'));
const signOff = JSON.parse(readFileSync(join(source, 'sign-off.json'), 'utf8'));
const regions = JSON.parse(readFileSync(join(source, 'regions', 'regions.json'), 'utf8'));

export const KINDS = { spot: { viewBox: '0 0 96 96', width: 96, height: 96 }, region: { viewBox: '0 0 160 120', width: 160, height: 120 }, scene: { viewBox: '0 0 360 240', width: 360, height: 240 } };
// The drawing rules every root shares (the illustration brief, 2.6): the package writes them back on every drawing.
const ROOT = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
// The drawings' own classes, as GGDS's: the gold accent, the pale tint, the ground, hair, skin and coloured lines; a class with no GGDS name
// stops the build, so a new fill class gets a GGDS rule before it ships.
const CLASSES = {
  'illus-a': 'ggds-illustration__accent', 'illus-t': 'ggds-illustration__tint', 'illus-g': 'ggds-illustration__ground',
  'illus-h': 'ggds-illustration__hair', 'illus-s': 'ggds-illustration__skin',
  'illus-s2': 'ggds-illustration__skin--2', 'illus-s3': 'ggds-illustration__skin--3', 'illus-l': 'ggds-illustration__line',
  'illus-l-g': 'ggds-illustration__line--ground', 'illus-l-s': 'ggds-illustration__line--skin', 'illus-l-t': 'ggds-illustration__line--tint',
  'illus-l-s2': 'ggds-illustration__line--skin-2', 'illus-l-s3': 'ggds-illustration__line--skin-3',
};

const camel = (name) => name.replace(/-([a-z0-9])/g, (_, c) => c.toUpperCase());
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** The inner SVG of one source drawing, with GGDS's classes. Stops if the drawing is not what the brief allows. */
function body(file, kind) {
  const svg = readFileSync(join(source, file), 'utf8').trim();
  const open = svg.match(/^<svg\b[^>]*>/)?.[0];
  if (!open || !svg.endsWith('</svg>')) throw new Error(`${file}: not one <svg> element`);
  if (!open.includes(`viewBox="${KINDS[kind].viewBox}"`)) throw new Error(`${file}: a ${kind} is drawn on the ${KINDS[kind].viewBox} grid`);
  if (!open.includes(ROOT)) throw new Error(`${file}: the root must set ${ROOT}`);
  const inner = svg.slice(open.length, -'</svg>'.length);
  if (/<(?!\/?(?:path|g)\b)/.test(inner)) throw new Error(`${file}: only <path> and <g> are allowed inside a drawing`);
  return inner.replace(/class="([^"]*)"/g, (_, c) => `class="${c.split(' ').map((x) => {
    if (!CLASSES[x]) throw new Error(`${file}: the class "${x}" has no GGDS name yet (add it to CLASSES and to illustration.css)`);
    return CLASSES[x];
  }).join(' ')}"`);
}

if (signOff.drawings !== true) throw new Error('docs/illustrations/sign-off.json has the drawings switched off: none can ship');

const drawings = [
  ...list.spots.map((s) => ({ name: s.name, kind: 'spot', file: join('spots', s.source.replace(/^spots\//, '')), alt: s.alt })),
  ...(list.scenes ?? []).map((s) => ({ name: s.name, kind: 'scene', file: join('scenes', s.source.replace(/^scenes\//, '')), alt: s.alt })),
  ...regions.filter((r) => !r.withheld).map((r) => {
    const fr = list.regionsFr[r.slug];
    if (!fr) throw new Error(`drawings.json: no French alt text for the ${r.name} region`);
    return { name: `region-${r.slug}`, kind: 'region', file: join('regions', `${r.slug}.svg`), alt: { en: `${r.name} Region: ${r.caption}.`, fr: `Région ${r.name} : ${fr}.` } };
  }),
].map((d) => ({ ...d, ...KINDS[d.kind], body: body(d.file, d.kind), alt: list.frChecked === true ? d.alt : { en: d.alt.en } }));

const names = new Set();
for (const d of drawings) {
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(d.name)) throw new Error(`"${d.name}": names are lower case and hyphenated`);
  if (names.has(d.name)) throw new Error(`"${d.name}" is listed twice`);
  names.add(d.name);
}

rmSync(dist, { recursive: true, force: true });
mkdirSync(join(dist, 'svg'), { recursive: true });
const banner = `/*! @ggds/illustrations ${version} | drawings CC BY 4.0, Illustrations by GGDS | code Apache-2.0 | https://github.com/ghana-gds/ggds */`;
const cls = (d) => `ggds-illustration${d.kind === 'spot' ? '' : ` ggds-illustration--${d.kind}`}`;

for (const d of drawings) {
  writeFileSync(join(dist, 'svg', `${d.name}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="${d.width}" height="${d.height}" viewBox="${d.viewBox}" color="#14213d" ${ROOT}>${d.body}</svg>\n`);
}

const helper = `
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/**
 * A drawing as SVG markup. drawing: one of this package's exports. options.class: more classes (ggds-draw, with
 * ggds-motion.css, draws its lines as it comes into view). Without options.alt the drawing is decorative and hidden
 * from screen readers, as it should be beside words that say the same; with options.alt (one of the drawing's alt
 * texts, or your own) it is announced as an image.
 */
export function svg(drawing, options = {}) {
  const cls = [drawing.class, options.class].filter(Boolean).join(' ');
  const a11y = options.alt ? \`role="img" aria-label="\${esc(options.alt)}"\` : 'aria-hidden="true" focusable="false"';
  return \`<svg class="\${esc(cls)}" width="\${drawing.width}" height="\${drawing.height}" viewBox="0 0 \${drawing.width} \${drawing.height}" ${ROOT} \${a11y}>\${drawing.body}</svg>\`;
}
`;
const record = (d) => `{ kind: '${d.kind}', class: '${cls(d)}', width: ${d.width}, height: ${d.height}, alt: ${JSON.stringify(d.alt)}, body: '${d.body}' }`;
writeFileSync(join(dist, 'index.js'), `${banner}
// Generated by packages/illustrations/build.mjs from the signed-off drawings in docs/illustrations.
${drawings.map((d) => `export const ${camel(d.name)} = ${record(d)};`).join('\n')}
${helper}`);

const type = `{ readonly kind: 'spot' | 'region' | 'scene'; readonly class: string; readonly width: number; readonly height: number; readonly alt: { readonly en: string; readonly fr?: string }; readonly body: string }`;
writeFileSync(join(dist, 'index.d.ts'), `${banner}
/** A GGDS drawing: its kind, root class, drawn size, alt text (English; French once checked), and inner SVG. */
export type Illustration = ${type};
${drawings.map((d) => `/** ${d.alt.en} */\nexport declare const ${camel(d.name)}: Illustration;`).join('\n')}
/** A drawing as SVG markup: decorative (hidden from screen readers) unless options.alt is given. */
export declare function svg(drawing: Illustration, options?: { class?: string; alt?: string }): string;
`);

writeFileSync(join(dist, 'all.js'), `${banner}
// Every drawing, by name. For templates that choose drawings by name; elsewhere import single drawings from
// "@ggds/illustrations".
import * as all from './index.js';

/** Every drawing, by name. */
export const ILLUSTRATIONS = {
${drawings.map((d) => `  '${d.name}': all.${camel(d.name)},`).join('\n')}
};

/** Every drawing's name. */
export const NAMES = Object.keys(ILLUSTRATIONS);

/** A drawing by name, as SVG markup (see svg() in "@ggds/illustrations"). An unknown name throws. */
export function illustration(name, options = {}) {
  if (!(name in ILLUSTRATIONS)) throw new Error(\`@ggds/illustrations: there is no drawing called "\${name}"\`);
  return all.svg(ILLUSTRATIONS[name], options);
}
`);
writeFileSync(join(dist, 'all.d.ts'), `${banner}
import type { Illustration } from './index.js';
/** Every drawing, by name. */
export declare const ILLUSTRATIONS: Readonly<Record<string, Illustration>>;
/** Every drawing's name. */
export declare const NAMES: readonly string[];
/** A drawing by name, as SVG markup. An unknown name throws. */
export declare function illustration(name: string, options?: { class?: string; alt?: string }): string;
`);

writeFileSync(join(dist, 'illustrations.json'), `${JSON.stringify(Object.fromEntries(drawings.map((d) => [d.name, { kind: d.kind, class: cls(d), viewBox: d.viewBox, width: d.width, height: d.height, alt: d.alt, body: d.body }])), null, 1)}\n`);

const gz = drawings.map((d) => gzipSync(d.body, { level: 9 }).length);
console.log(`illustrations: ${drawings.filter((d) => d.kind === 'spot').length} spots, ${drawings.filter((d) => d.kind === 'scene').length} scenes and ${drawings.filter((d) => d.kind === 'region').length} region drawings, ${Math.min(...gz)}–${Math.max(...gz)} B each gzipped → ${dist}`);
