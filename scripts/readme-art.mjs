// Draws the README's pictures (.github/assets/*.svg) from GGDS itself: its own icons (@ggds/icons), the institution
// colours (@ggds/themes), the number of components, patterns and icons, and the real size of the built files. Run
// after pnpm run build, whenever those change:
//
//   pnpm run readme:art
//
// Every picture is a plain SVG with its own background, so it reads the same in GitHub's light and dark modes. The
// banner's badges float once and stop, and not at all for people who ask for less motion.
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
const themes = JSON.parse(readFileSync(join(root, 'packages', 'themes', 'dist', 'themes.json'), 'utf8'));
const THEMES = Array.isArray(themes) ? themes : themes.themes ?? Object.values(themes);
const count = (dir) => readdirSync(join(root, 'packages', 'html', dir), { withFileTypes: true }).filter((d) => d.isDirectory()).length;
const components = count('components');
const patterns = count('patterns');
const icons = Object.keys(ICONS).length;
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
const cssGz = gzipSync(readFileSync(join(root, 'packages', 'css', 'dist', 'ggds.min.css'))).length;
const jsGz = gzipSync(Buffer.concat(readdirSync(join(root, 'packages', 'js', 'dist')).filter((f) => f.endsWith('.js')).map((f) => readFileSync(join(root, 'packages', 'js', 'dist', f))))).length;

// GGDS 0.7.0's look: its system font stack (it ships no web font), warm paper, ink, and a gold line under the dark band.
const FONT = `font-family="system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans', Ubuntu, Cantarell, 'Helvetica Neue', Arial, sans-serif"`;
const RED = '#ce1126';
const GOLD = '#fcd116';
const GREEN = '#006b3f';
const INK = '#14213d';
const BLUE = '#005f8f';
const PAPER = '#fbf8f2';
const LINE = '#d5dbe5';
const MUTED = '#4a5568';
/** A GGDS icon at (x, y), size s, in colour c. */
const icon = (name, x, y, s, c, w = 2) => `<g transform="translate(${x} ${y}) scale(${s / 24})" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</g>`;
/** One of GGDS's drawings (@ggds/illustrations) at (x, y), w wide, its lines drawing themselves in once. */
const DRAWINGS = JSON.parse(readFileSync(join(root, 'packages', 'illustrations', 'dist', 'illustrations.json'), 'utf8'));
const drawing = (name, x, y, w) => {
  const d = DRAWINGS[name];
  const [, , vw, vh] = d.viewBox.split(' ').map(Number);
  return `<svg x="${x}" y="${y}" width="${w}" height="${(w * vh) / vw}" viewBox="${d.viewBox}" color="${INK}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="draw">${d.body}</svg>`;
};
const write = (name, svg) => { writeFileSync(join(out, name), `${svg.trim()}\n`); console.log(`  .github/assets/${name}`); };

// ---------------------------------------------------------------------------------------------------------------
// The banner: the name, and a government website on a computer and a phone in 0.7.0's app frame, with a drawing.
// Position on the outer group, animation on the inner one: a CSS transform would replace the SVG one.
const chip = (x, y, iconName, text, w, delay) => `<g transform="translate(${x} ${y})"><g class="float" style="animation-delay:${delay}s">
    <rect width="${w}" height="44" rx="22" fill="#ffffff" stroke="${LINE}" stroke-width="1.5"/>
    ${icon(iconName, 14, 11, 22, BLUE)}
    <text x="46" y="28.5" fill="${INK}" font-size="16" font-weight="700">${text}</text>
  </g></g>`;
write('banner.svg', `
<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="440" viewBox="0 0 1280 440" role="img" aria-labelledby="t d">
  <title id="t">GGDS: Ghana Government Design System</title>
  <desc id="d">Build government services people trust, on any phone, for everyone. A government website on a computer and a phone, built from GGDS parts, beside one of its drawings.</desc>
  <defs>
    <filter id="shadow" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="12" stdDeviation="14" flood-color="${INK}" flood-opacity=".18"/></filter>
    <clipPath id="screen"><rect x="0" y="0" width="430" height="290" rx="12"/></clipPath>
    <clipPath id="phone"><rect x="0" y="0" width="128" height="250" rx="18"/></clipPath>
    <clipPath id="round"><rect width="1280" height="440" rx="20"/></clipPath>
  </defs>
  <style>
    @media (prefers-reduced-motion: no-preference) {
      .float { animation: float 3.2s ease-in-out 2; }
      .rise { animation: rise .9s cubic-bezier(.2,.8,.2,1) both; }
      .draw path[pathLength] { stroke-dasharray: 1; animation: draw 2.4s ease-in-out .3s both; }
    }
    @keyframes float { 50% { transform: translateY(-8px); } }
    @keyframes rise { from { opacity: 0; transform: translateY(18px); } }
    @keyframes draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
  </style>
  <g clip-path="url(#round)" ${FONT}>
  <rect width="1280" height="440" rx="20" fill="${PAPER}" stroke="${LINE}"/>
  <rect width="1280" height="34" fill="${INK}"/><rect y="34" width="1280" height="5" fill="${GOLD}"/>
  <g transform="translate(64 11)"><rect width="18" height="12" fill="${RED}"/><rect y="4" width="18" height="4" fill="${GOLD}"/><rect y="8" width="18" height="4" fill="${GREEN}"/></g>
  <text x="92" y="22" fill="#ffffff" font-size="13.5">An open design system for the websites of the Government of Ghana</text>

  <g transform="translate(64 84)">
    <rect width="236" height="34" rx="17" fill="#ffffff" stroke="${LINE}" stroke-width="1.5"/>
    <circle cx="20" cy="17" r="5" fill="${GOLD}"/>
    <text x="34" y="22.5" fill="${INK}" font-size="15" font-weight="700">Open source · Version ${version}</text>
  </g>
  <text x="60" y="230" fill="${INK}" font-size="132" font-weight="800" letter-spacing="-4">GGDS</text>
  <text x="64" y="278" fill="${INK}" font-size="32" font-weight="700">Ghana Government Design System</text>
  <text x="64" y="322" fill="${MUTED}" font-size="21">Build government services people trust:</text>
  <text x="64" y="352" fill="${MUTED}" font-size="21">on any phone, any connection, for everyone.</text>
  <text x="64" y="396" fill="${BLUE}" font-size="15" font-weight="600">For ministries, departments and agencies · Maintained by NITA</text>

  <g transform="translate(640 78)"><g class="rise" filter="url(#shadow)">
    <g clip-path="url(#screen)">
      <rect width="430" height="290" fill="${PAPER}"/>
      <rect width="430" height="22" fill="#e9edf2"/>
      <circle cx="14" cy="11" r="4" fill="#f2675f"/><circle cx="28" cy="11" r="4" fill="#f7c04a"/><circle cx="42" cy="11" r="4" fill="#5ac05a"/>
      <rect x="64" y="6" width="220" height="10" rx="5" fill="#ffffff"/>
      <rect y="22" width="430" height="14" fill="${INK}"/><rect y="36" width="430" height="3" fill="${GOLD}"/>
      <rect y="39" width="430" height="34" fill="#ffffff"/>
      <circle cx="22" cy="56" r="10" fill="${BLUE}"/>
      <rect x="38" y="49" width="88" height="7" rx="3.5" fill="${BLUE}"/><rect x="38" y="60" width="54" height="5" rx="2.5" fill="#c3ccd6"/>
      <rect x="250" y="53" width="34" height="6" rx="3" fill="${INK}"/><rect x="292" y="53" width="34" height="6" rx="3" fill="${INK}"/><rect x="334" y="53" width="34" height="6" rx="3" fill="${INK}"/>
      ${icon('search', 396, 46, 18, BLUE)}
      <rect y="73" width="430" height="2" fill="${BLUE}"/>
      <rect x="22" y="92" width="120" height="6" rx="3" fill="${BLUE}"/>
      <rect x="22" y="106" width="220" height="16" rx="4" fill="${INK}"/><rect x="22" y="128" width="160" height="16" rx="4" fill="${INK}"/>
      <rect x="22" y="154" width="210" height="6" rx="3" fill="#9aa5b8"/><rect x="22" y="166" width="180" height="6" rx="3" fill="#9aa5b8"/>
      ${[0, 1, 2, 3].map((i) => `<rect x="${262 + (i % 2) * 82}" y="${92 + Math.floor(i / 2) * 44}" width="72" height="34" rx="6" fill="#ffffff" stroke="${LINE}"/><rect x="${270 + (i % 2) * 82}" y="${102 + Math.floor(i / 2) * 44}" width="46" height="5" rx="2.5" fill="${BLUE}"/><rect x="${270 + (i % 2) * 82}" y="${112 + Math.floor(i / 2) * 44}" width="56" height="4" rx="2" fill="#c3ccd6"/>`).join('')}
      ${[0, 1, 2].map((i) => `<rect x="${22 + i * 136}" y="192" width="124" height="80" rx="8" fill="#ffffff" stroke="${LINE}" stroke-width="1.5"/>
      ${icon(['certificate', 'cedi', 'calendar'][i], 34 + i * 136, 204, 20, BLUE)}
      <rect x="${34 + i * 136}" y="234" width="80" height="6" rx="3" fill="${BLUE}"/><rect x="${34 + i * 136}" y="248" width="96" height="4" rx="2" fill="#c3ccd6"/><rect x="${34 + i * 136}" y="258" width="70" height="4" rx="2" fill="#c3ccd6"/>`).join('')}
    </g>
  </g></g>

  <g transform="translate(1104 160)"><g class="rise" style="animation-delay:.25s" filter="url(#shadow)">
    <rect x="-8" y="-8" width="144" height="266" rx="24" fill="#0b1220"/>
    <g clip-path="url(#phone)">
      <rect width="128" height="250" fill="${PAPER}"/>
      <rect width="128" height="30" fill="${INK}"/><rect y="30" width="128" height="3" fill="${GOLD}"/>
      <circle cx="16" cy="15" r="7" fill="#ffffff"/><rect x="28" y="12" width="50" height="6" rx="3" fill="#ffffff"/>
      ${[0, 1, 2].map((i) => `<rect x="10" y="${44 + i * 54}" width="108" height="46" rx="6" fill="#ffffff" stroke="${LINE}"/><rect x="18" y="${56 + i * 54}" width="64" height="6" rx="3" fill="${BLUE}"/><rect x="18" y="${68 + i * 54}" width="80" height="4" rx="2" fill="#c3ccd6"/>`).join('')}
      <rect y="210" width="128" height="40" fill="#ffffff" stroke="${LINE}"/><rect y="210" width="26" height="2.5" fill="${BLUE}"/>
      ${icon('home', 6, 217, 14, BLUE)}${icon('search', 31, 217, 14, MUTED)}${icon('services', 56, 217, 14, MUTED)}${icon('phone', 81, 217, 14, MUTED)}${icon('menu', 106, 217, 14, MUTED)}
    </g>
  </g></g>

  ${drawing('mobile-money', 496, 290, 96)}
  ${chip(640, 384, 'shield-check', 'WCAG 2.2 AA', 176, 0)}
  ${chip(830, 384, 'star', `${icons} icons`, 140, .6)}
  ${chip(984, 384, 'edit', `${Object.keys(DRAWINGS).length} drawings`, 160, .9)}
  ${chip(1112, 104, 'sliders', `${THEMES.length} themes`, 148, 1.2)}
  </g>
</svg>`);

// ---------------------------------------------------------------------------------------------------------------
// The numbers: what GGDS gives you, each with its GGDS icon.
const STATS = [
  ['grid', String(components), 'components'],
  ['clipboard', String(patterns), 'patterns'],
  ['star', String(icons), 'icons'],
  ['edit', String(Object.keys(DRAWINGS).length), 'drawings'],
  ['sliders', String(THEMES.length), 'institution themes'],
  ['shield-check', 'WCAG 2.2', 'AA, on every change'],
  ['energy', kb(cssGz), 'of CSS, gzipped'],
  ['code', kb(jsGz), 'of optional script'],
];
const cardW = 149;
const gap = 12;
write('stats.svg', `
<svg xmlns="http://www.w3.org/2000/svg" width="${STATS.length * (cardW + gap) - gap}" height="148" viewBox="0 0 ${STATS.length * (cardW + gap) - gap} 148" role="img" aria-labelledby="t">
  <title id="t">${STATS.map(([, v, l]) => `${v} ${l}`).join(', ')}</title>
  <g ${FONT}>
  ${STATS.map(([ic, value, label], i) => `<g transform="translate(${i * (cardW + gap)} 0)">
    <rect x=".75" y=".75" width="${cardW - 1.5}" height="146.5" rx="12" fill="#ffffff" stroke="${LINE}" stroke-width="1.5"/>
    ${icon(ic, 20, 22, 26, BLUE)}
    <text x="20" y="98" fill="${INK}" font-size="${value.length > 6 ? 24 : 32}" font-weight="800">${value}</text>
    <text x="20" y="124" fill="${MUTED}" font-size="13" font-weight="600">${label}</text>
  </g>`).join('\n  ')}
  </g>
</svg>`);

// ---------------------------------------------------------------------------------------------------------------
// The themes: every institution's colour, the only thing that changes between government websites.
const sw = 98;
write('themes.svg', `
<svg xmlns="http://www.w3.org/2000/svg" width="${THEMES.length * (sw + 8) - 8 + 48}" height="150" viewBox="0 0 ${THEMES.length * (sw + 8) - 8 + 48} 150" role="img" aria-labelledby="t">
  <title id="t">${THEMES.length} institution themes: ${THEMES.map((t) => t.shortName).join(', ')}</title>
  <rect width="100%" height="150" rx="16" fill="${PAPER}" stroke="${LINE}"/>
  <g ${FONT}>
  ${THEMES.map((t, i) => `<g transform="translate(${24 + i * (sw + 8)} 24)">
    <rect width="${sw}" height="72" rx="10" fill="${t.color}"/>
    <rect y="62" width="${sw}" height="10" fill="${t.deep ?? t.color}"/>
    <rect width="${sw}" height="4" rx="2" fill="${GOLD}"/>
    <text x="${sw / 2}" y="98" text-anchor="middle" fill="#1f2937" font-size="12.5" font-weight="700">${t.shortName}</text>
    <text x="${sw / 2}" y="114" text-anchor="middle" fill="#6b7280" font-size="11">${t.color}</text>
  </g>`).join('\n  ')}
  </g>
</svg>`);

// ---------------------------------------------------------------------------------------------------------------
// How it fits together: tokens → styles → components → patterns → your website.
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
<svg xmlns="http://www.w3.org/2000/svg" width="${LAYERS.length * (lw + lg) - lg}" height="170" viewBox="0 0 ${LAYERS.length * (lw + lg) - lg} 170" role="img" aria-labelledby="t">
  <title id="t">How GGDS fits together: ${LAYERS.map(([, n]) => n).join(', then ')}</title>
  <g ${FONT}>
  ${LAYERS.map(([ic, name, line, small], i) => {
    const last = i === LAYERS.length - 1;
    return `<g transform="translate(${i * (lw + lg)} 0)">
    <rect width="${lw}" height="170" rx="18" fill="${last ? INK : '#ffffff'}" stroke="${last ? INK : LINE}" stroke-width="1.5"/>
    ${icon(ic, 30, 32, 28, last ? GOLD : BLUE)}
    <text x="24" y="104" fill="${last ? '#ffffff' : INK}" font-size="22" font-weight="800">${name}</text>
    <text x="24" y="128" fill="${last ? '#d6e6f2' : MUTED}" font-size="14">${line}</text>
    <text x="24" y="150" fill="${last ? GOLD : '#6b7280'}" font-size="12.5" font-weight="700">${small}</text>
  </g>${last ? '' : `
  ${icon('arrow-right', i * (lw + lg) + lw + 6, 73, 24, '#94a3b8')}`}`;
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
  <defs><linearGradient id="ng" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e40035"/><stop offset=".55" stop-color="#dc087d"/><stop offset="1" stop-color="#7b1ef0"/></linearGradient></defs>
  <g ${FONT}>
  ${STACK.map(([key, name], i) => {
    const l = STACK_LOGOS[key];
    const dark = key === 'react';
    return `<g transform="translate(${i * (tw + 8)} 0)">
    <rect width="${tw}" height="112" rx="14" fill="${dark ? '#20232a' : '#ffffff'}" stroke="#dbe2ea"/>
    <g transform="translate(${tw / 2 - 18} 18) scale(1.5)"><path fill="${key === 'angular' ? 'url(#ng)' : l.colour}" d="${l.path}"/></g>
    <text x="${tw / 2}" y="92" text-anchor="middle" fill="${dark ? '#ffffff' : '#1f2937'}" font-size="13.5" font-weight="700">${name}</text>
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
