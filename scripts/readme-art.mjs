// Draws the README's pictures (.github/assets/*.svg) from GGDS itself: its own icons (@ggds/icons), the institution
// colours (@ggds/themes), the number of components, patterns and icons, and the real size of the built files. Run
// after pnpm run build, whenever those change:
//
//   pnpm run readme:art
//
// Every picture is a plain SVG with its own background, so it reads the same in GitHub's light and dark modes. In
// the banner the map's borders draw once and stop, and not at all for people who ask for less motion.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { ICONS } from '../packages/icons/dist/all.js';
import { STACK_LOGOS } from '../docs/stack-logos.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = join(root, '.github', 'assets');
mkdirSync(out, { recursive: true });

const { version } = JSON.parse(readFileSync(join(root, 'packages', 'css', 'package.json'), 'utf8'));
// The banner shows the documentation's design, which arrives in 0.6.1. Until the packages say 0.6.1, it names that
// draft; from then on it follows the packages again.
const NEXT = '0.6.1';
const newer = (x, y) => { const [a, b] = [x, y].map((v) => v.split('.').map(Number)); for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i]; return false; };
const shown = newer(NEXT, version) ? NEXT : version;
const themes = JSON.parse(readFileSync(join(root, 'packages', 'themes', 'dist', 'themes.json'), 'utf8'));
const THEMES = Array.isArray(themes) ? themes : themes.themes ?? Object.values(themes);
const count = (dir) => readdirSync(join(root, 'packages', 'html', dir), { withFileTypes: true }).filter((d) => d.isDirectory()).length;
const components = count('components');
const patterns = count('patterns');
const icons = Object.keys(ICONS).length;
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
const cssGz = gzipSync(readFileSync(join(root, 'packages', 'css', 'dist', 'ggds.min.css'))).length;
const jsGz = gzipSync(Buffer.concat(readdirSync(join(root, 'packages', 'js', 'dist')).filter((f) => f.endsWith('.js')).map((f) => readFileSync(join(root, 'packages', 'js', 'dist', f))))).length;

// The look of the documentation (Direction A): paper, ink, one blue, hairline rules, the flag's colours as a thin
// stripe, and gold as the one accent, printed slightly offset under the line drawing like a print registration.
// Noto Sans, the documentation's own font, is embedded in each picture (.github/assets/src/README.md says why).
const FONT_DATA = readFileSync(join(out, 'src', 'noto-sans-readme.woff2')).toString('base64');
const FONT_FACE = `<style>@font-face{font-family:"GGDS Docs Sans";src:url(data:font/woff2;base64,${FONT_DATA}) format("woff2");font-weight:400 700}</style>`;
const FONT = `font-family="'GGDS Docs Sans', 'Noto Sans', 'Segoe UI', -apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif"`;
const RED = '#ce1126';
const GOLD = '#fcd116';
const GREEN = '#006b3f';
const BLUE = '#005f8f';
const DEEP = '#00334d';
const INK = '#14213d';
const INK2 = '#2e3a52';
const MUTED = '#4a5568';
const PAPER = '#fbf8f2';
const PAPER2 = '#f3ede2';
const RULE = '#e2d9c8';
const FRAME = '#cfc3ad';
const LAND = '#e3ebf2';
/** A GGDS icon at (x, y), size s, in colour c. */
const icon = (name, x, y, s, c, w = 2) => `<g transform="translate(${x} ${y}) scale(${s / 24})" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</g>`;
/** An icon with the gold dot printed first, offset down and right: the documentation's signature. */
const signed = (name, x, y, s, c) => `<circle cx="${x + s / 2 + s * 0.16}" cy="${y + s / 2 + s * 0.16}" r="${s * 0.36}" fill="${GOLD}"/>${icon(name, x, y, s, c)}`;
const flag = (w, h = 6, y = 0) => `<rect y="${y}" width="${w / 3}" height="${h}" fill="${RED}"/><rect x="${w / 3}" y="${y}" width="${w / 3}" height="${h}" fill="${GOLD}"/><rect x="${(2 * w) / 3}" y="${y}" width="${w / 3}" height="${h}" fill="${GREEN}"/>`;
const write = (name, svg) => { writeFileSync(join(out, name), `${svg.trim()}\n`); console.log(`  .github/assets/${name}`); };
const MAP = JSON.parse(readFileSync(join(out, 'src', 'ghana-regions.json'), 'utf8'));

// ---------------------------------------------------------------------------------------------------------------
// The banner: the documentation's homepage, in one picture. The headline on the left; on the right, the map of all
// 16 regions, its gold printed first and offset, then its borders drawn once (not at all for people who ask for less
// motion).
const BW = 1280;
const BH = 560;
const mapScale = 372 / 582;
write('banner.svg', `
<svg xmlns="http://www.w3.org/2000/svg" width="${BW}" height="${BH}" viewBox="0 0 ${BW} ${BH}" role="img" aria-labelledby="t d">
  <title id="t">GGDS: Ghana Government Design System</title>
  <desc id="d">The design system for Government of Ghana websites. Build government websites people can trust. A map of all 16 regions of Ghana.</desc>
  ${FONT_FACE}
  <style>
    @media (prefers-reduced-motion: no-preference) {
      .gold { animation: print .15s ease-out both; }
      .border { stroke-dasharray: 1; animation: draw 1.6s cubic-bezier(.4,0,.2,1) .15s both; }
      .land { animation: print .6s ease-out .9s both; }
    }
    @keyframes print { from { opacity: 0; } }
    @keyframes draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
  </style>
  <defs><clipPath id="round"><rect width="${BW}" height="${BH}" rx="20"/></clipPath></defs>
  <g clip-path="url(#round)">
  <rect width="${BW}" height="${BH}" fill="${PAPER}"/>
  ${flag(BW, 6)}
  <g ${FONT}>
    <text x="64" y="66" fill="${INK}" font-size="26" font-weight="700" letter-spacing="-.5">GGDS</text>
    <rect x="144" y="44" width="1.5" height="28" fill="${FRAME}"/>
    <text x="160" y="65" fill="${INK}" font-size="18">Ghana Government Design System</text>
    <g transform="translate(478 42)">
      <rect width="112" height="30" rx="3" fill="none" stroke="#a8742a" stroke-width="1.5"/>
      <text x="56" y="20.5" text-anchor="middle" fill="#7a4a00" font-size="15" font-weight="600">Draft ${shown}</text>
    </g>
    <rect y="100" width="${BW}" height="1" fill="${RULE}"/>
    <text x="64" y="166" fill="${BLUE}" font-size="20" font-weight="600">The design system for Government of Ghana websites</text>
    <g fill="${INK}" font-size="70" letter-spacing="-2.9">
      <text x="60" y="246">Build government</text>
      <text x="60" y="318">websites people</text>
      <text x="60" y="390">can trust</text>
    </g>
    <text x="64" y="446" fill="${INK2}" font-size="20">Tested page parts, their code and guidance on using them, for</text>
    <text x="64" y="474" fill="${INK2}" font-size="20">ministries, departments and agencies. Free, for any phone.</text>
    <rect x="64" y="504" width="620" height="1" fill="${RULE}"/>
    <text x="64" y="532" fill="${MUTED}" font-size="15">${components} components · ${patterns} patterns · ${icons} icons · ${THEMES.length} institution themes · WCAG 2.2 AA</text>
  </g>
  <g transform="translate(930 120) scale(${mapScale.toFixed(4)})">
    <g class="gold" transform="translate(12 12)" fill="${GOLD}">${MAP.regions.map((r) => `<path d="${r.d}"/>`).join('')}</g>
    <g class="land" fill="${LAND}">${MAP.regions.map((r) => `<path d="${r.d}"/>`).join('')}</g>
    <g fill="none" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round">${MAP.regions.map((r) => `<path class="border" pathLength="1" d="${r.d}"/>`).join('')}</g>
  </g>
  <g ${FONT} font-size="13" fill="${MUTED}" text-anchor="end">
    <text x="1216" y="514">All 16 regions, on equal terms.</text>
    <text x="1216" y="534">Boundaries: geoBoundaries, © OpenStreetMap contributors (ODbL)</text>
  </g>
  <rect x=".5" y=".5" width="${BW - 1}" height="${BH - 1}" rx="19.5" fill="none" stroke="${RULE}"/>
  </g>
</svg>`);

// ---------------------------------------------------------------------------------------------------------------
// The numbers: what GGDS gives you, each with its GGDS icon, in one panel divided by hairlines.
const STATS = [
  ['grid', String(components), 'components'],
  ['clipboard', String(patterns), 'patterns'],
  ['star', String(icons), 'icons'],
  ['sliders', String(THEMES.length), 'institution themes'],
  ['shield-check', 'WCAG 2.2', 'AA, on every change'],
  ['energy', kb(cssGz), 'of CSS, gzipped'],
  ['code', kb(jsGz), 'of optional JavaScript'],
];
const SW = 1280;
const col = (SW - 32) / STATS.length;
write('stats.svg', `
<svg xmlns="http://www.w3.org/2000/svg" width="${SW}" height="168" viewBox="0 0 ${SW} 168" role="img" aria-labelledby="t">
  <title id="t">${STATS.map(([, v, l]) => `${v} ${l}`).join(', ')}</title>
  ${FONT_FACE}
  <rect x=".5" y=".5" width="${SW - 1}" height="167" rx="16" fill="${PAPER}" stroke="${RULE}"/>
  <g ${FONT}>
  ${STATS.map(([ic, value, label], i) => `<g transform="translate(${16 + i * col} 0)">
    ${i ? `<rect x="0" y="28" width="1" height="112" fill="${RULE}"/>` : ''}
    ${signed(ic, 24, 30, 26, BLUE)}
    <text x="24" y="110" fill="${INK}" font-size="${value.length > 6 ? 27 : 34}" letter-spacing="-1">${value}</text>
    <text x="24" y="136" fill="${MUTED}" font-size="14">${label}</text>
  </g>`).join('\n  ')}
  </g>
</svg>`);

// ---------------------------------------------------------------------------------------------------------------
// The themes: every institution's colour, the only thing that changes between government websites.
const sw = 98;
const TW = THEMES.length * (sw + 8) - 8 + 48;
write('themes.svg', `
<svg xmlns="http://www.w3.org/2000/svg" width="${TW}" height="150" viewBox="0 0 ${TW} 150" role="img" aria-labelledby="t">
  <title id="t">${THEMES.length} institution themes: ${THEMES.map((t) => t.shortName).join(', ')}</title>
  ${FONT_FACE}
  <rect x=".5" y=".5" width="${TW - 1}" height="149" rx="16" fill="${PAPER}" stroke="${RULE}"/>
  <g ${FONT}>
  ${THEMES.map((t, i) => `<g transform="translate(${24 + i * (sw + 8)} 24)">
    <rect width="${sw}" height="72" rx="4" fill="${t.color}"/>
    <rect y="62" width="${sw}" height="10" fill="${t.deep ?? t.color}"/>
    <text x="${sw / 2}" y="98" text-anchor="middle" fill="${INK}" font-size="12.5" font-weight="600">${t.shortName}</text>
    <text x="${sw / 2}" y="114" text-anchor="middle" fill="${MUTED}" font-size="11">${t.color}</text>
  </g>`).join('\n  ')}
  </g>
</svg>`);

// ---------------------------------------------------------------------------------------------------------------
// How it fits together: tokens → styles → components → patterns → your website, numbered as the documentation
// numbers a list.
const LAYERS = [
  ['sliders', 'Tokens', 'colours, type, spacing', '@ggds/tokens'],
  ['code', 'Styles', 'one stylesheet, any site', '@ggds/css'],
  ['grid', 'Components', `${components} tested parts`, 'header, forms, cards…'],
  ['clipboard', 'Patterns', `${patterns} whole tasks`, 'apply, complain, search…'],
  ['building', 'Your website', 'in your colour', 'any framework'],
];
const lw = 220;
const lg = 36;
write('layers.svg', `
<svg xmlns="http://www.w3.org/2000/svg" width="${LAYERS.length * (lw + lg) - lg}" height="176" viewBox="0 0 ${LAYERS.length * (lw + lg) - lg} 176" role="img" aria-labelledby="t">
  <title id="t">How GGDS fits together: ${LAYERS.map(([, n]) => n).join(', then ')}</title>
  ${FONT_FACE}
  <g ${FONT}>
  ${LAYERS.map(([ic, name, line, small], i) => {
    const last = i === LAYERS.length - 1;
    return `<g transform="translate(${i * (lw + lg)} 0)">
    <rect x=".75" y=".75" width="${lw - 1.5}" height="174.5" rx="12" fill="${last ? DEEP : PAPER}" stroke="${last ? DEEP : RULE}" stroke-width="1.5"/>
    <circle cx="38" cy="40" r="15" fill="${last ? GOLD : 'none'}" stroke="${last ? GOLD : INK}" stroke-width="1.5"/>
    <text x="38" y="45.5" text-anchor="middle" fill="${INK}" font-size="15" font-weight="600">${i + 1}</text>
    ${last ? icon(ic, 172, 26, 28, GOLD) : signed(ic, 172, 26, 28, BLUE)}
    <text x="24" y="104" fill="${last ? '#ffffff' : INK}" font-size="23" letter-spacing="-.6">${name}</text>
    <text x="24" y="130" fill="${last ? '#d6e6f2' : INK2}" font-size="14">${line}</text>
    <text x="24" y="154" fill="${last ? GOLD : BLUE}" font-size="13" font-weight="600">${small}</text>
  </g>${last ? '' : `
  ${icon('arrow-right', i * (lw + lg) + lw + 6, 76, 24, FRAME)}`}`;
  }).join('\n  ')}
  </g>
</svg>`);

// ---------------------------------------------------------------------------------------------------------------
// Works with your stack: each framework's logo in its colours (trademarks of their owners; from Simple Icons,
// credited in the README).
const STACK = [['html', 'HTML'], ['react', 'React'], ['nextjs', 'Next.js'], ['vue', 'Vue'], ['svelte', 'Svelte'], ['angular', 'Angular'], ['astro', 'Astro'], ['django', 'Django'], ['wordpress', 'WordPress'], ['laravel', 'Laravel']];
const tw = 104;
write('stack.svg', `
<svg xmlns="http://www.w3.org/2000/svg" width="${STACK.length * (tw + 8) - 8}" height="112" viewBox="0 0 ${STACK.length * (tw + 8) - 8} 112" role="img" aria-labelledby="t">
  <title id="t">Works with ${STACK.map(([, n]) => n).join(', ')}</title>
  ${FONT_FACE}
  <defs><linearGradient id="ng" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e40035"/><stop offset=".55" stop-color="#dc087d"/><stop offset="1" stop-color="#7b1ef0"/></linearGradient></defs>
  <g ${FONT}>
  ${STACK.map(([key, name], i) => {
    const l = STACK_LOGOS[key];
    const dark = key === 'react';
    return `<g transform="translate(${i * (tw + 8)} 0)">
    <rect x=".5" y=".5" width="${tw - 1}" height="111" rx="10" fill="${dark ? '#20232a' : PAPER}" stroke="${dark ? '#20232a' : RULE}"/>
    <g transform="translate(${tw / 2 - 18} 18) scale(1.5)"><path fill="${key === 'angular' ? 'url(#ng)' : l.colour}" d="${l.path}"/></g>
    <text x="${tw / 2}" y="92" text-anchor="middle" fill="${dark ? '#ffffff' : INK}" font-size="13.5" font-weight="600">${name}</text>
  </g>`;
  }).join('\n  ')}
  </g>
</svg>`);
// ---------------------------------------------------------------------------------------------------------------
// Made in Ghana: a badge in the flag's colours, red, gold with the black star, and green (shields.io badges have
// only two colours).
const star = (cx, cy, r) => Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 5;
  const d = i % 2 ? r * 0.382 : r;
  return `${(cx + d * Math.cos(a)).toFixed(2)},${(cy + d * Math.sin(a)).toFixed(2)}`;
}).join(' ');
const MADE = 56, STAR = 22, GHANA = 48;
const bw = MADE + STAR + GHANA;
write('made-in-ghana.svg', `
<svg xmlns="http://www.w3.org/2000/svg" width="${bw}" height="20" viewBox="0 0 ${bw} 20" role="img" aria-labelledby="t">
  <title id="t">Made in Ghana</title>
  <clipPath id="r"><rect width="${bw}" height="20" rx="3"/></clipPath>
  <g clip-path="url(#r)">
    <rect width="${MADE}" height="20" fill="${RED}"/>
    <rect x="${MADE}" width="${STAR}" height="20" fill="${GOLD}"/>
    <rect x="${MADE + STAR}" width="${GHANA}" height="20" fill="${GREEN}"/>
  </g>
  <polygon points="${star(MADE + STAR / 2, 10.6, 7)}" fill="#000000"/>
  <g fill="#ffffff" font-family="Verdana, Geneva, 'DejaVu Sans', sans-serif" font-size="11" text-anchor="middle">
    <text x="${MADE / 2}" y="14">Made in</text>
    <text x="${MADE + STAR + GHANA / 2}" y="14">Ghana</text>
  </g>
</svg>`);
console.log('readme art: done');
