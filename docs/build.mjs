// Builds the GGDS documentation site into site/: component pages with live examples, every example as its own
// page (what the browser tests check), foundations, and the example sites. The site uses GGDS itself and
// runs under a strict CSP: no inline scripts, styles or style attributes. No dependencies.
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateRawSync, gzipSync } from 'node:zlib';
import { loadAgencies, writeAgencyPages } from './agencies.mjs';
import { contrast, cssName, flatten, loadTokens, resolveAll } from '../packages/tokens/lib.mjs';
import { DEFAULT_THEME, getTheme, themes } from '../packages/themes/index.mjs';
import { institutionCss, institutionTokens } from '../packages/tokens/institution.mjs';
import { drift } from '../packages/themes/sync.mjs';
import { esc, icon } from './parts.mjs';
import { docsFooter, docsMasthead } from './chrome.mjs';
import { guideLayout } from './guide.mjs';
import { indexedPages, searchIndex } from './search-index.mjs';
import { ICONS } from '../packages/icons/dist/all.js';
import { homeCss, seeItWork, themeSection } from './home.mjs';
import { loadRegions, mapCss, regionSourcesBody, regionsHero } from './regions.mjs';
import { notFoundBody, rootRelative } from './not-found.mjs';
import { illustrationsOn, placeSpots, spot } from './spots.mjs';
import { SHOWCASES, showcaseCss, showcaseFiles, showcasePages, showcaseThemes } from './showcase.mjs';
import { STARTER, starterFiles } from './starter.mjs';
import { starterModules } from './starter-bundle.mjs';
import { SITE_SCHEMA } from './starter-site.mjs';
import { BUILDER_CSS, builderBody } from './builder.mjs';
import { highlightCode } from './highlight.mjs';
import { catalogueCard, filterPanel, journeyStrip } from './catalogue.mjs';
import { componentPreviews, patternPreviews, usedInPreviews } from './previews.mjs';
import { FRAMEWORK, frameworkHome, frameworkTables } from './framework.mjs';
import { STACKS, stackLogo, stackLogoFile, stacksSection } from './stacks.mjs';
import { makeZip } from './zip.mjs';
import { pageBuildersBody } from './page-builders.mjs';
import { RULES } from '../packages/check/rules.mjs';
import { QUESTIONS as RETURN_QUESTIONS } from './first-return/questions.mjs';
import { exampleReport } from './first-return/example-report.mjs';
import { roadmapBody } from './roadmap.mjs';
import { wordpressBody } from './wordpress.mjs';
import { LANGUAGES as GGDS_LANGUAGES, STRINGS as GGDS_STRINGS, TRANSLATIONS as GGDS_TRANSLATIONS } from '../packages/html/strings/build.mjs';

/** The developers' guide on languages: how GGDS's own text is translated in each package, and how far each language is. */
function languagesSection() {
  const total = Object.keys(GGDS_STRINGS).length;
  const pre = (label, text) => `<pre class="docs-code" tabindex="0" aria-label="${esc(label)}"><code>${esc(text)}</code></pre>`;
  const rows = GGDS_LANGUAGES.map((l) => {
    const done = l.code === 'en' ? total : Object.keys(GGDS_TRANSLATIONS[l.code] ?? {}).length;
    return `<tr><th scope="row">${esc(l.name)}</th><td lang="${esc(l.code)}">${esc(l.own)}</td><td><code>${esc(l.code)}</code></td><td class="ggds-table__numeric">${done} of ${total}</td><td>${l.checked ? 'Checked by a speaker' : '<strong class="ggds-tag ggds-tag--warning">Needs a speaker</strong>'}</td></tr>`;
  }).join('\n');
  return `<h2 id="languages">Languages</h2>
<div class="ggds-prose">
<p>GGDS writes some text itself: "Skip to main content", the banner, "Menu", "There is a problem", "Error:" and the like. All of it is in one list, <code>packages/html/strings/en.json</code>, so it can be translated once and used by every package. A text with no translation yet is shown in English.</p>
<p>Translations are written by people who speak the language, never by a machine alone. The names of the languages below, and every translation, are marked as needing a speaker until one has checked them.</p>
</div>
<div class="ggds-table-wrap" role="region" aria-labelledby="languages-caption" tabindex="0"><table class="ggds-table ggds-table--stack">
<caption class="ggds-table__caption" id="languages-caption">GGDS's own text in each language</caption>
<thead><tr><th scope="col">Language</th><th scope="col">Its own name</th><th scope="col">Code</th><th scope="col">Texts translated</th><th scope="col">Checked</th></tr></thead>
<tbody>${rows}</tbody></table></div>
<h3>Django</h3>
<p>ggds-django comes with a gettext catalogue for each language. Turn on Django's translation and the GGDS parts follow the request's language:</p>
${pre('Django settings', `LANGUAGES = [("en", "English"), ("tw", "Twi"), ("ee", "Ewe")]
MIDDLEWARE = [..., "django.middleware.locale.LocaleMiddleware", ...]
# urls.py: urlpatterns = i18n_patterns(...), so /tw/... is the Twi page

{% ggds_language_switcher %}   {# every language in LANGUAGES, linked to this page #}`)}
<h3>React and Next.js</h3>
${pre('React', `import { Header, LanguageSwitcher, stringsFor } from '@ggds/react';

const strings = stringsFor(lang);   // English wherever a language has no translation yet
<LanguageSwitcher languages={[{ code: 'en', href: '/' }, { code: 'tw', href: '/tw/' }]} current={lang} strings={strings} />
<Header name="Example Agency" nav={nav} strings={strings} />`)}
<h3>Astro</h3>
${pre('Astro', `---
import Header from '@ggds/astro/Header.astro';
import { stringsFor } from '@ggds/astro/strings.mjs';
const strings = stringsFor(Astro.currentLocale ?? 'en');
---
<Header name="Example Agency" nav={nav} strings={strings} />`)}
<h3>HTML, WordPress and other websites</h3>
<p>The text is in the HTML you copy: translate it there, and set <code>&lt;html lang&gt;</code> to the page's language. The character count's words are attributes on the field (<code>data-ggds-remaining-other</code> and the others).</p>
<h3>Translate GGDS</h3>
<p>Each language has its own file, such as <code>packages/html/strings/tw.json</code>, with the same keys as <code>en.json</code>. Keep every <code>{placeholder}</code>: the build stops if a translation loses one. See <a href="${repo}/blob/main/CONTRIBUTING.md#translations">Translations</a> in the contributing guide.</p>`;
}
import { STACK_LOGOS } from './stack-logos.mjs';
import { demoPlaceholders, demoThemes, setups, tutorialBody, tutorialFiles } from './tutorial.mjs';

/** A JPEG's width and height, from its frame header (SOF marker). */
function jpegSize(buf) {
  for (let i = 2; i + 9 < buf.length;) {
    if (buf[i] !== 0xff) { i++; continue; }
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    i += 2 + buf.readUInt16BE(i + 2);
  }
  throw new Error('not a JPEG with a frame header');
}

// The documentation uses GGDS's own icons (@ggds/icons) wherever an icon helps people find their way.
/** A card's icon (ggds-card--icon): a GGDS icon in the institution-coloured circle. */
const cardIcon = (name) => {
  if (!ICONS[name]) throw new Error(`docs: there is no icon called "${name}" in @ggds/icons`);
  return `<span class="ggds-card__icon">${icon(name)}</span>`;
};
/** Words with an icon before (or, for arrows, after) them: <span class="ggds-with-icon">. */
const withIcon = (name, words, after = false) => `<span class="ggds-with-icon">${after ? '' : icon(name)}<span>${words}</span>${after ? icon(name) : ''}</span>`;

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = join(root, 'site');
const componentsDir = join(root, 'packages', 'html', 'components');
// Where people get GGDS: the version they download, and the repository with its releases page.
const { version } = JSON.parse(readFileSync(join(root, 'packages', 'css', 'package.json'), 'utf8'));
const repo = 'https://github.com/ghana-gds/ggds';

// Example sites are built from docs/example-sites.json, a cleaned copy of the MoCDTI platform's settings
// (pnpm run sync:examples): no logos, contact details, web addresses or identification banner, so they cannot pass
// for the real sites. They are built only with GGDS_AGENCY_SITES=1: until the real sites go live, "What you can
// build" is the showcase (docs/showcase.mjs), and MoCDTI and its agencies are themes. Otherwise they are left out,
// and so is every link to them.
const { agencies, dir } = await loadAgencies(root);
const EXAMPLES = process.env.GGDS_AGENCY_SITES === '1' && agencies.length > 0;
// The regions' facts beyond the name and capital, and the region drawings, are published only once people from the
// regions have reviewed them (docs/map/region-review.json: "details"). REGION_DETAILS=1 shows them for one build.
// Off: the map and the list show each region's name and capital, and nothing else. Withheld drawings never ship.
const REGION_DETAILS = process.env.REGION_DETAILS === '1' || JSON.parse(readFileSync(join(root, 'docs', 'map', 'region-review.json'), 'utf8')).details === true;
/** html when the example sites are built, nothing otherwise. */
const ifExamples = (html) => (EXAMPLES ? html : '');
/** Guidance text: keeps or removes the parts marked <!-- examples -->…<!-- /examples -->. */
const forExamples = (html) => html.replace(/<!-- examples -->([\s\S]*?)<!-- \/examples -->/g, (_, inner) => ifExamples(inner));

rmSync(site, { recursive: true, force: true });
mkdirSync(join(site, 'assets', 'js'), { recursive: true });
mkdirSync(join(site, 'assets', 'themes'), { recursive: true });
// Retired in 0.6.2: no page links these any more. They stay as empty sheets so an old cached page or bookmark gets no 404.
for (const f of ['woven-site.css', 'woven.css']) writeFileSync(join(site, 'assets', f), '/* Retired in GGDS 0.6.2. No page uses this file. */\n');

/** A source file under docs/, read as text. The build stops if it is missing, so no page is written without it. */
function docsSource(name) {
  const file = join(root, 'docs', name);
  if (!existsSync(file)) throw new Error(`docs: docs/${name} is missing`);
  return readFileSync(file, 'utf8');
}
/** text with find replaced once by replacement. The build stops if find is not there, so nothing is skipped unseen. */
function replaceOnce(text, find, replacement, where) {
  const at = text.indexOf(find);
  if (at === -1) throw new Error(`docs: ${where}: expected ${JSON.stringify(find.slice(0, 60))}, not found`);
  return text.slice(0, at) + replacement + text.slice(at + find.length);
}
/** A page's GGDS footer marked docs-exit-host: its bottom space gives way to the exit bar below it (exit-bar.css). */
const exitHost = (html, where) => replaceOnce(html, '<footer class="ggds-footer">', '<footer class="ggds-footer docs-exit-host">', where);

// What the bare pages load instead of docs.css, so the documentation's own look never reaches them: the example
// pages get examples.css, and the showcase, starter preview and example sites the exit bar (starter-preview.css).
writeFileSync(join(site, 'assets', 'examples.css'), docsSource('examples.css'));
writeFileSync(join(site, 'assets', 'starter-preview.css'), docsSource('exit-bar.css'));
if (EXAMPLES) writeFileSync(join(site, 'assets', 'example-sites.css'), docsSource('example-sites.css'));

// The documentation's own stylesheets: docs/css/base.css with one part for the page's type, comments stripped, in
// one file per type, so a page loads only what its type uses. Written at the end of the build (writeDocsCss), when
// the generated rules are complete. Every documentation page links assets/docs.css first; the end of the build points
// it at its type's file.
const DOCS_CSS = { page: 'docs.css', home: 'docs-home.css', index: 'docs-index.css', component: 'docs-component.css', foundations: 'docs-foundations.css', search: 'docs-search.css', changelog: 'docs-changelog.css', roadmap: 'docs-roadmap.css' };
const DOCS_PARTS = { page: ['base', 'guide', 'page'], home: ['base', 'home'], index: ['base', 'index'], component: ['base', 'guide', 'component'], foundations: ['base', 'guide', 'foundations'], search: ['base', 'search'], changelog: ['base', 'guide', 'changelog'], roadmap: ['base', 'guide', 'roadmap'] };
/** A documentation page's type, from its path under site/. */
function docsType(url) {
  if (url === 'index.html' || url === 'regions.html') return 'home';
  if (url === 'search.html') return 'search';
  if (url === 'roadmap.html') return 'roadmap';
  if (url === 'changelog.html' || url === 'changelog-earlier.html') return 'changelog';
  if (/^(components|patterns)\/index\.html$/.test(url)) return 'index';
  if (/^(components|patterns)\/[^/]+\.html$/.test(url) || url === 'get-started/tutorial.html') return 'component';
  if (/^(foundations|colour|typography|themes|icons)\.html$/.test(url)) return 'foundations';
  return 'page';
}
const stripCss = (css) => `${css.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.trimEnd()).filter(Boolean).join('\n')}\n`;
/** Rules the build makes for a page type (example frame heights, token samples), filled in as pages are built. */
const docsGenerated = {};

// The documentation's own font (docs/fonts/README.md): Noto Sans, subset, with its licence next to it. Used by the
// docs' own text only; GGDS components keep the fonts already on the device.
mkdirSync(join(site, 'assets', 'fonts'), { recursive: true });
for (const f of ['noto-sans-ggds-docs.woff2', 'OFL.txt']) {
  if (!existsSync(join(root, 'docs', 'fonts', f))) throw new Error(`docs: docs/fonts/${f} is missing`);
  copyFileSync(join(root, 'docs', 'fonts', f), join(site, 'assets', 'fonts', f));
}

// The documentation's own text containers and tables, marked with a docs- class, so the docs CSS can style them
// without a single .ggds- selector: ggds-main, ggds-prose, ggds-measure, ggds-lead and ggds-table, where the
// documentation uses them for its own text, keep their GGDS class and gain docs-main, docs-prose and so on.
const DOCS_MARKS = { 'ggds-main': 'docs-main', 'ggds-prose': 'docs-prose', 'ggds-measure': 'docs-measure', 'ggds-lead': 'docs-lead', 'ggds-table': 'docs-table' };
const markDocsText = (html) => html.replace(/ class="([^"]*)"/g, (whole, value) => {
  const tokens = value.split(/\s+/).filter(Boolean);
  const add = tokens.filter((t) => DOCS_MARKS[t] && !tokens.includes(DOCS_MARKS[t])).map((t) => DOCS_MARKS[t]);
  return add.length ? ` class="${[...tokens, ...add].join(' ')}"` : whole;
});

// Assets
copyFileSync(join(root, 'packages', 'css', 'dist', 'ggds.css'), join(site, 'assets', 'ggds.css'));
// The opt-in stylesheets (ggds-app.css: the app frame's parts; ggds-motion.css: the scroll effects): only the
// examples of their parts load them.
const BUNDLES = JSON.parse(readFileSync(join(root, 'packages', 'css', 'dist', 'components.json'), 'utf8')).bundles;
for (const f of Object.keys(BUNDLES)) copyFileSync(join(root, 'packages', 'css', 'dist', f), join(site, 'assets', f));
const bundleOf = (part) => Object.keys(BUNDLES).find((f) => BUNDLES[f].includes(part));
for (const f of readdirSync(join(root, 'packages', 'js', 'dist')).filter((f) => f.endsWith('.js'))) {
  copyFileSync(join(root, 'packages', 'js', 'dist', f), join(site, 'assets', 'js', f));
}
for (const f of readdirSync(join(root, 'packages', 'themes', 'dist')).filter((f) => f.endsWith('.css'))) {
  copyFileSync(join(root, 'packages', 'themes', 'dist', f), join(site, 'assets', 'themes', f));
}
// Each theme's design tokens (for Figma), and the institution colour rule for the theme builder (theme-builder.js
// imports it as it is, so the page and the packages cannot disagree).
cpSync(join(root, 'packages', 'themes', 'dist', 'tokens'), join(site, 'assets', 'themes', 'tokens'), { recursive: true });
mkdirSync(join(site, 'assets', 'theme-rule'), { recursive: true });
// As .js, which every static host serves as JavaScript (not all know .mjs, and browsers refuse a module without it).
for (const f of ['color', 'institution']) {
  writeFileSync(join(site, 'assets', 'theme-rule', `${f}.js`), readFileSync(join(root, 'packages', 'tokens', `${f}.mjs`), 'utf8').replaceAll("from './color.mjs'", "from './color.js'"));
}

// The themes must still match the platform's agency profiles (skipped when the platform is not available).
const themeDrift = drift();
if (themeDrift?.length) throw new Error(`packages/themes/themes.json is out of date with the platform (run pnpm run sync:themes):\n  ${themeDrift.join('\n  ')}`);
writeFileSync(join(site, 'assets', 'example-logo.svg'),
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="#00496e"/><path d="M24 10l4 10h10l-8 6 3 11-9-7-9 7 3-11-8-6h10z" fill="#fcd116"/></svg>\n');

// Meta comments: <!-- key: value; key: value -->
function meta(text) {
  const m = text.match(/^<!--\s*([\s\S]*?)\s*-->\n?/);
  const data = {};
  if (m) for (const part of m[1].split(';')) { const i = part.indexOf(':'); if (i > 0) data[part.slice(0, i).trim()] = part.slice(i + 1).trim(); }
  return { data, body: m ? text.slice(m[0].length) : text };
}

export const slugify = (t) => t.toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const GROUPS = ['Page structure', 'Navigation', 'Forms', 'Content'];

/** Gives every h2 an id and, when there are three or more, adds an "On this page" list beside the content. */
function withContents(body) {
  // A page's heading and introduction come first, then "On this page", the same on every page.
  const intro = body.match(/^\s*<h1[\s\S]*?<\/h1>\s*(?:<p class="ggds-lead[^"]*">[\s\S]*?<\/p>\s*)?/)?.[0] ?? '';
  body = body.slice(intro.length);
  const used = new Set();
  const items = [];
  const html = body.replace(/<h2(\s[^>]*)?>([\s\S]*?)<\/h2>/g, (whole, attrs = '', inner) => {
    let id = attrs.match(/\sid="([^"]+)"/)?.[1];
    if (!id) { id = slugify(inner) || 'section'; while (used.has(id)) id += '-2'; attrs += ` id="${id}"`; }
    used.add(id);
    items.push([id, inner.replace(/<[^>]+>/g, '').trim()]);
    return `<h2${attrs}>${inner}</h2>`;
  });
  if (items.length < 3) return intro + html;
  // A disclosure, so on a phone it takes one line until opened; docs.js opens it on wide screens, where it sits
  // beside the content.
  return `${intro}<div class="docs-with-contents">
<nav class="docs-contents" aria-label="On this page">
<details class="docs-contents__details">
  <summary class="docs-contents__title">On this page</summary>
  <ul class="docs-contents__list">${items.map(([id, t]) => `<li><a href="#${id}">${esc(t)}</a></li>`).join('')}</ul>
</details>
</nav>
<div class="docs-with-contents__body">
${html}
</div>
</div>`;
}

/** Previous and next links at the end of a page. */
const pager = (prev, next) => `<nav class="docs-pager" aria-label="Previous and next pages">
${prev ? `<a class="docs-pager__link docs-pager__link--prev" href="${prev.href}"><span class="docs-pager__dir">Previous</span> ${esc(prev.label)}</a>` : '<span></span>'}
${next ? `<a class="docs-pager__link docs-pager__link--next" href="${next.href}"><span class="docs-pager__dir">Next</span> ${esc(next.label)}</a>` : ''}
</nav>`;

/** A complete page. depth: how many folders below site/. bare: body is the whole page content. */
/** Breadcrumbs (the GGDS component): Home, then crumbs [{ label, href }]. The page's <h1> names the page itself. */
function breadcrumbs(crumbs, base) {
  const items = [{ label: 'Home', href: `${base}index.html` }, ...crumbs];
  return `<nav class="ggds-breadcrumbs" aria-label="Breadcrumb">
  <ol class="ggds-breadcrumbs__list">
    ${items.map((c) => `<li class="ggds-breadcrumbs__item"><a class="ggds-breadcrumbs__link" href="${c.href}">${esc(c.label)}</a></li>`).join('\n    ')}
  </ol>
</nav>
`;
}

/** A complete page. depth: how many folders below site/. bare: body is the whole page content. crumbs: the pages above this one.
 * bareCss: what a bare page loads in place of docs.css (paths from site/), never the documentation's own look. */
function shell({ title, depth, body, extraCss = [], bare = false, bodyClass = '', bareCss = ['assets/examples.css'], current = '', lead, noindex = false, toc = false, scripts = [], feedback = {}, crumbs = null, page = '', home = title === 'Home' }) {
  const base = '../'.repeat(depth);
  // A guide page (docs/guide.mjs): page is its path from site/. Its section's side menu, title, lead and pager.
  const guide = !bare && page ? guideLayout({ url: page, base, pager }) : null;
  if (guide) crumbs ??= guide.crumbs;
  // Documentation pages follow the institution chosen on the homepage: themes.css and theme-pref.js (docs/theme-pref.js).
  const siteTheme = bare ? [] : [`${base}assets/themes/themes.css`];
  const docsCss = bare ? bareCss.map((h) => `${base}${h}`) : [`${base}assets/docs.css`];
  // Documentation pages load their docs stylesheet first: it names the docs-reset layer before GGDS's layers, so
  // that layer is the lowest of all, and GGDS's own rules always win over it. Docs rules outside it are unlayered,
  // so they still come after GGDS's (layered) rules, wherever the file sits. Bare pages keep their order.
  const css = [...new Set(bare ? [`${base}assets/ggds.css`, ...siteTheme, ...docsCss, ...extraCss] : [...docsCss, `${base}assets/ggds.css`, ...siteTheme, ...extraCss])].map((h) => `<link rel="stylesheet" href="${h}">`).join('\n  ');
  // The menu (docs/chrome.mjs): one item for each reason people come, each a section with its own page. Every page
  // marks its section (current), so people always know where they are.
  const content = bare ? body : markDocsText(`<a class="ggds-skip-link" href="#main">Skip to main content</a>
${docsMasthead({ base, version, current, title, search: title !== 'Search' })}
<main id="main" tabindex="-1">
${lead ?? ''}${body || crumbs ? `<div class="ggds-main ggds-container">
${crumbs ? breadcrumbs(crumbs, base) : ''}${(guide?.wrap ?? String)(toc ? withContents(body) : body)}
</div>` : ''}
<p class="ggds-container docs-top"><a href="#main">Back to top</a></p>
<div class="ggds-container docs-feedback">
<p>Something wrong, unclear or missing? <a href="${repo}/issues/new?title=${encodeURIComponent(feedback.title ?? `${title}: `)}">${withIcon('comment', 'Report a problem with this page')}</a>${feedback.source ? ` or <a href="${repo}/edit/main/${feedback.source}">suggest a change to it on GitHub</a>` : ''}. You need a GitHub account.</p>
</div>
</main>
${docsFooter({ base, version, groups: [
    { label: 'Get started', href: `${base}get-started.html`, links: [{ label: 'Get started', href: `${base}get-started.html` }, { label: 'For developers', href: `${base}get-started/developers.html` }, { label: 'For designers', href: `${base}get-started/designers.html` }, { label: 'Tutorial', href: `${base}get-started/tutorial.html` }] },
    { label: 'Make a website', href: `${base}make-a-website.html`, links: [{ label: 'Make your website', href: `${base}builder.html` }, { label: 'WordPress', href: `${base}wordpress.html` }, { label: 'Page builders', href: `${base}page-builders.html` }, EXAMPLES ? { label: 'Example sites', href: `${base}agencies/index.html` } : { label: 'Showcase: what you can build', href: `${base}showcase/index.html` }, { label: 'Register of government websites', href: `${base}register.html` }] },
    { label: 'Components and patterns', href: `${base}components/index.html`, links: [...GROUPS.map((g) => ({ label: g, href: `${base}components/index.html#${slugify(g)}` })), { label: 'Patterns', href: `${base}patterns/index.html` }] },
    { label: 'Foundations', href: `${base}foundations.html`, links: [{ label: 'Foundations', href: `${base}foundations.html` }, { label: 'Themes', href: `${base}themes.html` }, { label: 'Icons', href: `${base}icons.html` }] },
    { label: 'Standards', href: `${base}standards.html`, links: [{ label: 'Government Digital Presence Framework', href: `${base}framework.html` }, { label: 'Prepare your first return', href: `${base}first-return.html` }, { label: 'Service Standard', href: `${base}service-standard.html` }, { label: 'Social media and digital presence', href: `${base}digital-presence.html` }, { label: 'Maturity model', href: `${base}maturity-model.html` }, { label: 'Buying a website or service', href: `${base}buying.html` }, { label: 'Accessibility conformance', href: `${base}conformance.html` }, { label: 'Testing with people', href: `${base}research-plan.html` }] },
    { label: 'About GGDS', href: `${base}changelog.html`, links: [{ label: 'What\u2019s new', href: `${base}changelog.html` }, { label: 'Contribute', href: `${base}contribute.html` }, { label: 'Roadmap', href: `${base}roadmap.html` }, { label: 'Versions and support', href: `${base}versions.html` }, { label: 'Fast pages', href: `${base}performance.html` }, { label: 'Accessibility statement', href: `${base}accessibility.html` }, { label: 'Search', href: `${base}search.html` }] },
  ] })}`);
  return highlightCode(`<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(title)} | GGDS</title>${noindex ? '\n  <meta name="robots" content="noindex, nofollow">' : ''}${bare ? '' : `\n  <script src="${base}assets/theme-pref.js"></script>\n  <link rel="preload" href="${base}assets/fonts/noto-sans-ggds-docs.woff2" as="font" type="font/woff2" crossorigin>`}
  ${css}
  <script type="module" src="${base}assets/js/auto.js"></script>${bare ? '' : `\n  <script type="module" src="${base}assets/docs.js"></script>`}${scripts.map((js) => `\n  <script type="module" src="${base}${js}"></script>`).join('')}
</head>
<body${bare ? (bodyClass ? ` class="${bodyClass}"` : '') : ` class="docs${home ? ' docs-home' : ''}"`}>
${content}
</body>
</html>
`);
}

// Example links: an example's markup uses real website addresses ("/services/"), which do not exist on this site.
// In the rendered example each one opens a small page that says where the link would go and links back, so no
// example link leads to "not found". The HTML shown for copying keeps the real addresses.
function exampleLinks(c, e) {
  const dir = join(site, 'examples', c.slug, 'links');
  // Links first, then forms, so a link inside a form (such as "I do not have a Ghana Card") is caught too.
  const rewrite = (body, tags) => body.replace(new RegExp(`<(${tags})\\b([^>]*?)\\s(href|action)="(\\/[^"]*)"([^>]*)>([\\s\\S]*?)<\\/\\1>`, 'g'), (whole, tag, before, attr, address, after, inside) => {
    const path = address.split('#')[0];
    const file = `${e.slug}-${path.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'home'}.html`;
    const text = inside.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const label = tag === 'form' ? (/role="search"/.test(before + after) ? 'Search results' : 'The next page of the form') : (text.replace(/ – home$/, '') || 'Home');
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, file), shell({ title: `${label} (example link)`, depth: c.slug.split('/').length + 2, bare: true, body: `<main class="ggds-main ggds-container" id="main" tabindex="-1">
<h1>${esc(label)}</h1>
<div class="ggds-notice"><p class="ggds-notice__title"><span class="ggds-visually-hidden">Information:</span> You followed a link in an example</p>
<p>On a real website this opens <code>${esc(address)}</code>. In the documentation it comes here instead.</p></div>
<p><a href="../${e.file}">Back to the example</a></p>
</main>` }));
    return `<${tag}${before} ${attr}="links/${file}"${after}>${inside}</${tag}>`;
  });
  return rewrite(rewrite(e.body, 'a'), 'form');
}

// Components
const loadParts = (dir) => readdirSync(join(dir, 'examples')).filter((f) => f.endsWith('.html')).sort().map((f) => {
  const e = meta(readFileSync(join(dir, 'examples', f), 'utf8'));
  return { file: f, slug: f.replace(/\.html$/, ''), title: e.data.title ?? f, layout: e.data.layout ?? 'main', height: Number(e.data.height ?? 300), themes: e.data.themes === 'true', states: e.data.states === 'true', body: e.body.trim() };
});
// A bare <pre><code> in a component's guidance (icon's) becomes a documentation code block, like every other one: it
// scrolls inside itself, so the page never scrolls sideways at 320 px, and gets Copy and Wrap lines.
const docsPre = (html, name) => html.replace(/<pre><code>/g, `<pre class="docs-code" tabindex="0" aria-label="Code for ${esc(name)}"><code>`);
// The illustration page shows the drawings, so it is built only while they are switched on (docs/illustrations/sign-off.json).
const drawingsOn = illustrationsOn(root);
const components = readdirSync(componentsDir, { withFileTypes: true }).filter((d) => d.isDirectory() && (d.name !== 'illustration' || drawingsOn)).map((d) => {
  const dir = join(componentsDir, d.name);
  const g = meta(readFileSync(join(dir, 'guidance.html'), 'utf8'));
  const refFile = join(dir, 'component.json');
  if (!existsSync(refFile)) throw new Error(`${d.name}: component.json is missing (its stylesheet, classes, frameworks and tests)`);
  const group = g.data.group ?? 'Content';
  if (!GROUPS.includes(group)) throw new Error(`${d.name}: unknown group "${group}"`);
  if (!g.data.icon) throw new Error(`component ${d.name}: add "icon: <name>" (from @ggds/icons) to its guidance.html meta`);
  return { slug: d.name, name: g.data.name ?? d.name, icon: g.data.icon, status: g.data.status ?? 'beta', order: Number(g.data.order ?? 99), group, summary: g.data.summary ?? '',
    related: (g.data.related ?? '').split(',').map((r) => r.trim()).filter(Boolean), guidance: docsPre(g.body, g.data.name ?? d.name), examples: loadParts(dir), ref: JSON.parse(readFileSync(refFile, 'utf8')) };
}).sort((a, b) => GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group) || a.order - b.order);
for (const c of components) for (const r of c.related) if (!components.some((x) => x.slug === r)) throw new Error(`${c.slug}: related component "${r}" does not exist`);

// What the status tags mean (the components overview explains them; every component page links there).
const STATUS = {
  stable: ['ggds-tag--success', 'Used on government websites built with GGDS and not expected to change. Any change is listed below and in What’s new.'],
  beta: ['ggds-tag--info', 'Works, is tested, and is ready to use on government websites. It may still change before version 1.0, after research or the accessibility audit.'],
  alpha: ['ggds-tag--warning', 'New: tested automatically, but not yet used on a government website. It may change after research with the people who use it. Tell us how it works for you.'],
};

// The changelog, by version. A line ending in <!-- components: header, hero --> is listed on those components'
// pages too; GitHub and the What's new page do not show the marker.
const changelog = [];
{
  let v = '';
  for (const line of readFileSync(join(root, 'CHANGELOG.md'), 'utf8').split('\n')) {
    const h = line.match(/^## (?:Version (\S+)|(Unreleased))/);
    if (h) v = h[1] ?? h[2];
    else if (v && /^- /.test(line)) {
      const m = line.match(/\s*<!--\s*components:\s*([^>]*?)\s*-->\s*$/);
      changelog.push({ version: v, text: line.slice(2).replace(/\s*<!--[\s\S]*?-->\s*$/, ''), components: m ? m[1].split(',').map((x) => x.trim()) : [] });
    }
  }
}
const firstVersion = changelog.at(-1)?.version ?? version;
const mdInline = (t) => esc(t).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>');
const changesFor = (slug) => changelog.filter((c) => c.components.includes(slug));

// Accessibility tests. Automated: run on every change by CI (pnpm test); a failure stops the change. Manual: the
// checks the external audit (D-09) makes; a component.json "manual" entry records a result once it is done.
const behaviourSpec = readFileSync(join(root, 'tests', 'browser', 'behaviour.spec.ts'), 'utf8');
const AUTOMATED = [
  'WCAG 2.2 A and AA rules (axe), at desktop and phone widths, on every example',
  'No sideways scrolling on a 320px screen, also with a wide font, on every example',
  'Every approved colour pair meets its contrast minimum, for every institution theme',
  'No inline scripts or styles, so it runs under a strict Content Security Policy',
];
const MANUAL = [
  ['keyboard', 'Keyboard only'],
  ['nvda', 'NVDA screen reader with Firefox or Chrome (Windows)'],
  ['jaws', 'JAWS screen reader with Chrome (Windows)'],
  ['voiceover', 'VoiceOver screen reader with Safari (iPhone)'],
  ['talkback', 'TalkBack screen reader with Chrome (Android)'],
  ['zoom', 'Zoom to 400%, and increased text spacing'],
  ['forced-colours', 'Windows contrast themes (forced colours)'],
  ['voice', 'Voice control (Voice Access or Dragon)'],
];
const RESULTS = { pass: ['ggds-tag--success', 'Passed'], issues: ['ggds-tag--warning', 'Passed with issues'], fail: ['ggds-tag--danger', 'Failed'] };

// A long section that folds on phones (0.6.2): the heading stays outside, so it is still a heading and a link target,
// and what follows is a disclosure, open in the HTML. Without JavaScript and on wider screens everything shows;
// on phones docs.js closes it, and a link to the section opens it again. The summary says what is inside.
const phoneFold = (what, html) => `<details class="docs-fold" open data-phone-fold>
<summary class="docs-fold__summary"><span class="docs-fold__show">Show ${what}</span><span class="docs-fold__hide">Hide ${what}</span></summary>
${html}
</details>`;

function accessibilityTests(c) {
  // A test run in groups is named `<name> (pages 1 to 10)`, and so on: the name alone still counts.
  for (const t of c.ref.tests) if (![`test('${t}'`, `test(\`${t}\``, `test(\`${t} (`].some((s) => behaviourSpec.includes(s))) throw new Error(`${c.slug}: component.json names a test that does not exist: "${t}"`);
  const auto = [...AUTOMATED, ...c.ref.tests.map((t) => `Behaviour test: “${t}”`)];
  const manual = MANUAL.map(([key, label]) => {
    const r = c.ref.manual?.[key];
    const [cls, word] = r ? RESULTS[r.result] ?? ['', r.result] : ['', 'Not tested yet'];
    return `<tr><th scope="row">${esc(label)}</th><td><strong class="ggds-tag ${cls}">${word}</strong></td><td>${r ? esc([r.date, r.by, r.notes].filter(Boolean).join('. ')) : 'Waiting for the external audit with disabled people (decision D-09).'}</td></tr>`;
  }).join('\n');
  const done = MANUAL.filter(([key]) => c.ref.manual?.[key]).length;
  return { done, html: `<h2 id="accessibility-tests">Accessibility tests</h2>
${phoneFold(`the ${auto.length} automated tests and the ${MANUAL.length} checks by people`, `<h3>Automated, on every change</h3>
<p>These run each time GGDS changes. A change that fails one is not accepted.</p>
<ul>${auto.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
<h3>By people, with assistive technology</h3>
<p>${done ? `${done} of ${MANUAL.length} checks done.` : 'Automated tests find only some of the barriers people meet. These checks are still to be done.'}</p>
<div class="ggds-table-wrap" role="region" tabindex="0" aria-labelledby="manual-caption-${c.slug}">
<table class="ggds-table ggds-table--stack">
<caption class="ggds-table__caption" id="manual-caption-${c.slug}">Manual accessibility checks for ${esc(c.name.toLowerCase())}</caption>
<thead><tr><th scope="col">Check</th><th scope="col">Result</th><th scope="col">Notes</th></tr></thead>
<tbody>
${manual}
</tbody>
</table>
</div>`)}` };
}

// Sizes of the stylesheets a site can load one by one.
const gz = (file) => `${(gzipSync(readFileSync(file)).length / 1024).toFixed(1)} KB`;
const cssDist = join(root, 'packages', 'css', 'dist');
const djangoTags = readFileSync(join(root, 'packages', 'django', 'src', 'ggds_django', 'templatetags', 'ggds.py'), 'utf8');
const astroDir = join(root, 'packages', 'astro', 'src');

function useIt(c) {
  const r = c.ref;
  const bundle = bundleOf(r.css);
  const css = bundle
    ? `<code>${bundle}</code> includes it${bundle === 'ggds-app.css' ? ", with the app frame's other parts" : ''}: load it after <code>ggds.css</code>, only where it is used (${gz(join(cssDist, bundle.replace(/\.css$/, '.min.css')))} with gzip, minified). <code>ggds.css</code> does not include it. To load only this part: <code>components/${r.css}.css</code> (${gz(join(cssDist, 'components', `${r.css}.min.css`))}).`
    : r.css
    ? `<code>ggds.css</code> includes it. To load only the parts you use: <code>core.css</code>, then <code>components/${r.css}.css</code> (${gz(join(cssDist, 'components', `${r.css}.min.css`))} with gzip, minified)${['navigation', 'field'].includes(r.css) ? `, which also holds ${r.css === 'navigation' ? 'breadcrumbs, pagination and tab links' : 'text inputs, radios and checkboxes'}` : ''}.`
    : `<code>core.css</code> (${gz(join(cssDist, 'core.min.css'))} with gzip, minified): the tokens and the layout helpers below.`;
  const astroNames = [...new Set((r.astro ?? '').match(/<([A-Z][A-Za-z]+)/g)?.map((m) => m.slice(1)) ?? [])];
  for (const n of astroNames) if (!existsSync(join(astroDir, `${n}.astro`))) throw new Error(`${c.slug}: Astro component ${n} does not exist`);
  for (const t of (r.django ?? '').match(/{%\s*(ggds_[a-z_]+)/g) ?? []) {
    const tag = t.replace(/{%\s*/, '');
    if (!new RegExp(`def ${tag}\\(`).test(djangoTags)) throw new Error(`${c.slug}: Django tag ${tag} does not exist`);
  }
  const code = (label, text) => `<pre class="docs-code" tabindex="0" aria-label="${esc(label)}"><code>${esc(text)}</code></pre>`;
  return `<h2 id="use-it">Use it</h2>
<dl class="docs-facts">
  <dt>Stylesheet</dt><dd>${css}</dd>
  <dt>JavaScript</dt><dd>${r.javascript ? esc(r.javascript) : 'None needed.'}</dd>
</dl>
<h3>HTML</h3>
<p>Copy the HTML under each example above. It works in any website.</p>
<h3>Astro</h3>
${r.astro ? `<p>With <code>@ggds/astro</code>:</p>\n${code(`Astro for ${c.name}`, `${astroNames.map((n) => `import ${n} from '@ggds/astro/${n}.astro';`).join('\n')}\n\n${r.astro}`)}` : '<p>No Astro component: copy the HTML.</p>'}
<h3>React and Next.js</h3>
${REACT[c.slug] ? `<p>With <code>@ggds/react</code>:</p>\n${code(`React for ${c.name}`, `import { ${REACT[c.slug][0]} } from '@ggds/react';\n\n${REACT[c.slug][1]}`)}` : '<p>No React component: switch the HTML under an example to <strong>JSX (React)</strong> and copy it.</p>'}
<h3>Django</h3>
${r.django ? `<p>With <code>ggds-django</code> (<code>{% load ggds %}</code>):</p>\n${code(`Django for ${c.name}`, r.django)}` : '<p>No template tag: copy the HTML into your template.</p>'}`;
}

/** @ggds/react: the components for each GGDS component, and a short example (tests/unit/react.test.mjs checks the HTML). */
const REACT = {
  'skip-link': ['SkipLink', '<SkipLink />'],
  banner: ['Banner', '<Banner shortName="Example Agency" host="www.example.gov.gh" official />'],
  header: ['Header', `<Header name="Example Agency" initials="EA" current="/services/"
  nav={[{ label: 'Services', href: '/services/' }, { label: 'About', href: '/about/' }]} />`],
  hero: ['Hero', `<Hero title="What do you need to do?" purpose="We license businesses and protect consumers."
  search={{ action: '/search/', label: 'Search Example Agency' }}
  tasks={[{ label: 'Apply for a licence', href: '/services/licence/' }]} />`],
  footer: ['Footer', `<Footer name="Example Agency" purpose="We license businesses and protect consumers."
  contact={{ email: 'info@example.gov.gh', moreHref: '/contact/' }}
  bar={[{ label: 'Accessibility', href: '/accessibility/' }, { label: 'Privacy', href: '/privacy/' }]} />`],
  'tab-bar': ['TabBar', `<TabBar tabs={[
  { label: 'Home', href: '/', icon: 'home', current: true },
  { label: 'Services', href: '/services/', icon: 'services' },
  { label: 'Search', href: '/search/', icon: 'search' },
]} />`],
  breadcrumbs: ['Breadcrumbs', `<Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Services', href: '/services/' }]} />`],
  field: ['TextInput, Textarea, Select', `<TextInput id="phone" name="phone" type="tel" label="Mobile phone number"
  hint="For example, 024 123 4567" width="medium" autoComplete="tel"
  error={errors.phone} />   {/* the error message, aria-invalid and aria-describedby follow */}`],
  choices: ['Radios, Checkboxes', `<Radios name="reply" legend="How should we reply?" error={errors.reply}
  items={[{ value: 'sms', label: 'SMS' }, { value: 'email', label: 'Email' }]} />`],
  'error-summary': ['ErrorSummary', `{/* First in <main>. It takes the focus when errors appear; nothing shows without errors. */}
<ErrorSummary errors={[{ href: '#phone', text: 'Enter your mobile phone number' }]} />`],
  button: ['Button, ButtonGroup', `<ButtonGroup>
  <Button type="submit">Continue</Button>
  <Button variant="secondary">Save as draft</Button>
</ButtonGroup>
<Button href="/services/licence/apply/">Start now</Button>`],
  notice: ['Notice', `<Notice type="warning" title="This fee has not been confirmed">
  <p>Contact us before you pay.</p>
</Notice>`],
  tag: ['Tag', '<Tag type="success">In force</Tag>'],
  card: ['Card, CardGrid', `<CardGrid>
  <Card icon="store" href="/services/permits/" title="Apply for a business permit">
    Who needs one, what it costs and how to apply online.
  </Card>
</CardGrid>`],
  icon: ['Icon', `<Icon name="download" />   {/* hidden from screen readers: put words beside it */}`],
  'page-heading': ['PageHeading, KeyFigures', `<PageHeading eyebrow="Owusu Trading Enterprise · EX-BN-2024-0081" title="Welcome back, Ama">
  <KeyFigures inverse figures={[{ value: '3', label: 'applications in progress' }, { value: 'GH₵ 1,250', label: 'paid this year' }]} />
</PageHeading>`],
  'key-figures': ['KeyFigures', `<KeyFigures figures={[
  { value: '755 mm', label: 'average rainfall', change: '7% above normal' },
  { value: '3', label: 'regions with a flood warning', danger: true },
]} />`],
  progress: ['Progress', '<Progress current={3} total={4} />   {/* "Question 3 of 4" */}'],
  timeline: ['Timeline', `<Timeline stages={[
  { title: 'Application and payment received', when: '10 November 2026', state: 'done' },
  { title: 'A fisheries officer checks your answers', when: 'Within 5 working days', state: 'current' },
  { title: 'Your licence arrives by SMS', when: 'By 31 December 2026' },
]} />`],
  meter: ['Meter', `<td className="ggds-table__numeric">812</td>
<td><Meter value={812} max={1100} /></td>`],
  steps: ['Steps', `<Steps urgent steps={[
  { icon: 'arrow-up', title: 'Move to higher ground', text: 'Take your family, your Ghana Card and your medicines.' },
  { icon: 'energy', title: 'Switch off the electricity', text: 'At the main switch, if it is safe to reach.' },
]} />`],
  'task-list': ['TaskList', `<TaskList tasks={[
  { label: 'Your details', href: '/apply/details/', status: 'completed' },
  { label: 'Upload your documents', href: '/apply/documents/', status: 'inProgress' },
  { label: 'Pay the fee', status: 'cannotStart', hint: 'You can pay once the other sections are complete' },
]} />   {/* "You have completed 1 of 3 sections." */}`],
  'password-input': ['PasswordInput', `<PasswordInput id="password" name="password" label="Password"
  error={errors.password} />   {/* the Show button appears once the page's JavaScript runs */}`],
  'code-input': ['CodeInput', `<CodeInput id="code" name="code" label="Enter the code we sent you"
  hint="We sent a 6-digit code to 024 *** 4567. It expires in 10 minutes." error={errors.code} />`],
  dialog: ['Dialog, Button', `{/* Cancel comes first, and closes it */}
<Dialog id="delete-draft" open={open} onClose={() => setOpen(false)} warning
  title="Delete this draft?" action="/drafts/delete/"
  actions={<Button variant="warning" type="submit">Delete draft</Button>}>
  <p>Your answers will be deleted. You cannot get them back.</p>
</Dialog>`],
  'timeout-warning': ['TimeoutWarning', `{/* On every signed-in page: 20 minutes, warned 2 minutes before */}
<TimeoutWarning timeout={1200} keepAlive="/session/keep-alive/" signOut="/signed-out/" />`],
};

function reference(c) {
  const rows = (list) => list.map(([k, v]) => `<tr><th scope="row"><code>${esc(k)}</code></th><td>${esc(v)}</td></tr>`).join('\n');
  const table = (id, caption, head, list) => `<div class="ggds-table-wrap" role="region" tabindex="0" aria-labelledby="${id}">
<table class="ggds-table ggds-table--stack">
<caption class="ggds-table__caption" id="${id}">${caption}</caption>
<thead><tr><th scope="col">${head}</th><th scope="col">What it does</th></tr></thead>
<tbody>
${rows(list)}
</tbody>
</table>
</div>`;
  const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const what = `the ${count(c.ref.classes.length, 'class', 'classes')}${c.ref.states.length ? ` and ${count(c.ref.states.length, 'state', 'states')}` : ''}`;
  return `<h2 id="classes">Classes and states</h2>
${phoneFold(what, `${table(`classes-${c.slug}`, `Classes for ${esc(c.name.toLowerCase())}`, 'Class', c.ref.classes)}
${c.ref.states.length ? table(`states-${c.slug}`, `States of ${esc(c.name.toLowerCase())}`, 'State', c.ref.states) : ''}`)}`;
}

const heights = new Set();
// Each example's height in its frame, measured on a phone (390 px screen) and a computer (1440 px) by
// docs/measure-frames.mjs, so each frame is as tall as its example from the start: nothing is cut off, and nothing
// moves when the example loads. 8 px to spare, for fonts that differ a little between devices. Without a measurement,
// the example's own height meta. docs.js grows a frame whose example is taller at another width.
const MEASURED = existsSync(join(root, 'docs', 'example-heights.json')) ? JSON.parse(readFileSync(join(root, 'docs', 'example-heights.json'), 'utf8')) : {};
const phoneHeights = new Set();
// The tutorial's themed page (docs/tutorial.mjs) keeps its own fixed height.
heights.add(640);
const sidenav = (current) => `<nav class="docs-sidenav" aria-label="Components">
  <p class="docs-sidenav__all"><a href="index.html">All components</a></p>
  ${GROUPS.map((g) => `<p class="docs-sidenav__group">${g}</p>
  <ul class="docs-sidenav__list">
    ${components.filter((c) => c.group === g).map((c) => `<li><a class="docs-sidenav__link" href="${c.slug}.html"${c.slug === current ? ' aria-current="page"' : ''}>${esc(c.name)}</a></li>`).join('\n    ')}
  </ul>`).join('\n  ')}
</nav>`;

/** Writes each example as its own page under site/examples/<dir>/ and returns the example sections. */
function examplePages(owner, dir, depthPrefix) {
  mkdirSync(join(site, 'examples', dir), { recursive: true });
  return owner.examples.map((e) => {
    const measured = MEASURED[`examples/${dir}/${e.file}`];
    const desktop = measured?.desktop ? measured.desktop + 8 : e.height;
    const phone = measured?.phone ? measured.phone + 8 : null;
    heights.add(desktop);
    if (phone) phoneHeights.add(phone);
    const linked = exampleLinks({ slug: dir }, e);
    const body = e.layout === 'bare' ? linked : `<main class="ggds-main ggds-container" id="main" tabindex="-1">\n${linked}\n</main>`;
    const depth = dir.split('/').length + 1;
    const up = '../'.repeat(depth);
    const bundle = bundleOf(owner.ref?.css);
    const extraCss = [...(bundle ? [`${up}assets/${bundle}`] : []), ...(e.themes ? [`${up}assets/themes/themes.css`] : [])];
    writeFileSync(join(site, 'examples', dir, e.file), shell({ title: `${owner.name}: ${e.title}`, depth, body, bare: true, extraCss }));
    // A states example draws focus without a keyboard (docs-state-focus); the HTML to copy leaves that class out.
    const shown = e.states ? e.body.replace(/ docs-state-focus/g, '').replace(/<p class="docs-state-label">[^<]*<\/p>\n/g, '') : e.body;
    return `
<section class="docs-example" aria-labelledby="ex-${e.slug}">
  <h2 class="docs-example__title" id="ex-${e.slug}">Example: ${esc(e.title)}</h2>
  <div class="docs-viewsw" role="group" aria-label="Width of “${esc(e.title)}”" data-pending><button class="docs-viewsw__button" type="button" data-width="desktop" aria-pressed="true">Desktop</button><button class="docs-viewsw__button" type="button" data-width="phone" aria-pressed="false">Phone, 390 px</button></div>
  <iframe class="docs-frame docs-frame--h${desktop}${phone ? ` docs-frame--p${phone}` : ''}" src="${depthPrefix}examples/${dir}/${e.file}" title="Example: ${esc(e.title)}" loading="lazy"></iframe>
  <p class="docs-example__actions"><a href="${depthPrefix}examples/${dir}/${e.file}">${withIcon('external', 'Open this example on its own page')}</a></p>
  <details class="ggds-disclosure docs-example__code">
    <summary class="ggds-disclosure__summary">${withIcon('code', `HTML code for “${esc(e.title)}”`)}</summary>
    <div class="ggds-disclosure__content"><pre class="docs-code" tabindex="0" aria-label="HTML for ${esc(e.title)}"><code>${esc(shown)}</code></pre></div>
  </details>
</section>`;
  }).join('');
}

// level: the cards' heading level, one below the heading they sit under (2 straight under the page's h1).
const cards = (list, href, level = 3, cls = '') => `<ul class="ggds-card-grid${cls ? ` ${cls}` : ''}">${list.map((r) => `
    <li class="ggds-card ggds-card--icon">${cardIcon(r.icon)}<h${level} class="ggds-card__title"><a class="ggds-card__link" href="${href(r)}">${esc(r.name)}</a></h${level}><p class="ggds-card__body">${esc(r.summary)}</p></li>`).join('')}
  </ul>`;

// Patterns: whole tasks, put together from components, with live examples.
const patternsDir = join(root, 'packages', 'html', 'patterns');
const patterns = readdirSync(patternsDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => {
  const dir = join(patternsDir, d.name);
  const g = meta(readFileSync(join(dir, 'guidance.html'), 'utf8'));
  const uses = (g.data.components ?? '').split(',').map((r) => r.trim()).filter(Boolean);
  for (const u of uses) if (!components.some((x) => x.slug === u)) throw new Error(`pattern ${d.name}: component "${u}" does not exist`);
  if (!g.data.icon) throw new Error(`pattern ${d.name}: add "icon: <name>" (from @ggds/icons) to its guidance.html meta`);
  return { slug: d.name, name: g.data.name ?? d.name, icon: g.data.icon, order: Number(g.data.order ?? 99), summary: g.data.summary ?? '', uses, guidance: g.body, examples: loadParts(dir) };
}).sort((a, b) => a.order - b.order);

for (const x of changelog) for (const slug of x.components) if (!components.some((c) => c.slug === slug)) throw new Error(`CHANGELOG.md tags an unknown component: "${slug}"`);
for (const c of components) {
  const examples = examplePages(c, c.slug, '../');
  const tests = accessibilityTests(c);
  const changes = changesFor(c.slug);
  const i = components.indexOf(c);
  const near = (x) => x && { label: x.name, href: `${x.slug}.html` };
  const related = c.related.map((r) => components.find((x) => x.slug === r));
  // The page (0.6.2, Direction A): the name, what it is for and its facts; then the first example and its code; then
  // Accessibility; then the rest of the guidance, the other examples, how to use it, its classes, its tests, the
  // patterns that use it, and its changes. No badges: the facts say the same in words.
  const intro = c.guidance.match(/^[\s\S]*?(?=<h2)/)?.[0] ?? '';
  const afterIntro = c.guidance.slice(intro.length);
  const access = afterIntro.match(/<h2>Accessibility<\/h2>[\s\S]*?(?=<h2|$)/)?.[0] ?? '';
  const guidance = afterIntro.replace(access, '');
  const [first = '', ...rest] = examples.split(/(?=\n<section class="docs-example")/).filter((x) => x.trim());
  const firstExample = first.replace('<details class="ggds-disclosure docs-example__code">', '<details class="ggds-disclosure docs-example__code" open>');
  // Where it's used: each pattern that names it, at the first step whose markup has its block class.
  const block = c.ref.classes?.[0]?.[0]?.replace(/^\./, '');
  // As a strip (0.6.2, as the prototype's button.html): each step a small screen with the component outlined, in one
  // bundle for the page (assets/previews/components/<slug>.json). Without JavaScript, a list of links.
  const usedIn = patterns.filter((p) => p.uses.includes(c.slug)).sort((x, y) => x.name.localeCompare(y.name)).map((p) => {
    const step = block && p.examples.find((e) => new RegExp(`class="(?:[^"]*\\s)?${block}(?=[\\s"])`).test(e.body));
    return { p, step };
  });
  if (usedIn.length) {
    mkdirSync(join(site, 'assets', 'previews', 'components'), { recursive: true });
    writeFileSync(join(site, 'assets', 'previews', 'components', `${c.slug}.json`), `${JSON.stringify(usedInPreviews(c.slug, block, usedIn.map(({ p, step }) => {
      const e = step ?? p.examples[0];
      return { key: p.slug, body: e.body, bare: e.layout === 'bare' };
    })))}\n`);
  }
  const body = `<div class="docs-layout">
${sidenav(c.slug)}
<div class="docs-content">
  <p class="docs-kicker">${esc(c.group)}</p>
  <h1 class="docs-title">${esc(c.name)}</h1>
  ${intro.trim()}
  <dl class="docs-compfacts" aria-label="About this component">
    <div><dt>Status</dt><dd><a href="index.html#status">${esc(c.status[0].toUpperCase() + c.status.slice(1))}<span class="ggds-visually-hidden">: what this means</span></a></dd></div>
    <div><dt>Group</dt><dd>${esc(c.group)}</dd></div>
    <div><dt>Automated tests</dt><dd><a href="#accessibility-tests">On every change</a></dd></div>
    <div><dt>Checks by people</dt><dd><a href="#accessibility-tests">${tests.done} of ${MANUAL.length} done</a></dd></div>
  </dl>
  ${withContents(`${firstExample}
  <div class="docs-guidance">${access}${guidance}</div>
  ${rest.join('')}
  ${useIt(c)}
  ${reference(c)}
  ${tests.html}
  ${usedIn.length ? `<h2 id="used-in">Where it’s used</h2>
  <p>${usedIn.length} of GGDS’s ${patterns.length} patterns use ${esc(c.name.toLowerCase())}. Each link goes to the step where it appears.</p>
  <div class="docs-journey">${journeyStrip({ label: `The ${usedIn.length === 1 ? 'pattern' : `${usedIn.length} patterns`} that use ${c.name.toLowerCase()}, side by side`, bundle: `../assets/previews/components/${c.slug}.json`, items: usedIn.map(({ p, step }) => ({ key: p.slug, title: p.name, note: step ? `Step: ${step.title}` : '', href: `../patterns/${p.slug}.html${step ? `#ex-${step.slug}` : ''}` })) })}</div>` : ''}
  <h2 id="changes">Changes</h2>
  ${changes.length ? `<div class="ggds-table-wrap" role="region" tabindex="0" aria-labelledby="changes-caption">
<table class="ggds-table ggds-table--stack">
<caption class="ggds-table__caption" id="changes-caption">Changes to ${esc(c.name.toLowerCase())}, newest first</caption>
<thead><tr><th scope="col">Version</th><th scope="col">Change</th></tr></thead>
<tbody>
${changes.map((x) => `<tr><td>${esc(x.version)}</td><td>${mdInline(x.text)}</td></tr>`).join('\n')}
<tr><td>${esc(firstVersion)}</td><td>Added.</td></tr>
</tbody>
</table>
</div>` : `<p>Added in version ${esc(firstVersion)}. No changes since.</p>`}
  <p><a href="../changelog.html">Every change, in What’s new</a></p>
  ${related.length ? `<h2>Related components</h2>\n  ${cards(related, (r) => `${r.slug}.html`, 3, 'docs-related')}` : ''}`)}
  ${pager(near(components[i - 1]), near(components[i + 1]))}
</div>
</div>`;
  mkdirSync(join(site, 'components'), { recursive: true });
  writeFileSync(join(site, 'components', `${c.slug}.html`), shell({ title: c.name, depth: 1, body, current: 'Components', crumbs: [{ label: 'Components', href: 'index.html' }], scripts: usedIn.length ? ['assets/previews.js'] : [],
    feedback: { title: `${c.name}: `, source: `packages/html/components/${c.slug}/guidance.html` } }));
}

// Components overview (0.6.2): every component in its GGDS group and order, each card with a small live preview of
// its first example (docs/previews.mjs, one JSON bundle; from 48rem only), a "Filter by name" box, and filter chips
// made from GGDS's own metadata only: the status in each guidance.html, and "No JavaScript needed" from each
// component.json, whose javascript field is null, or free text that starts "Optional" (works without it) or "Needed".
// A component needs JavaScript when its component.json says so: javascript is null, or free text that starts
// "Optional" (works without it) or "Needed" (does not). A pattern needs it when one of its components does.
const needsJs = (c) => c.ref.javascript != null && !/^Optional/.test(c.ref.javascript);
{
  const STATUS_NAMES = { stable: 'Stable', beta: 'Beta', alpha: 'Alpha' };
  const tags = (c) => [c.status, ...(needsJs(c) ? [] : ['no-javascript'])];
  const count = (f) => components.filter(f).length;
  // No Group row: the jump links above show the groups and their counts, and #forms is the Forms heading (the
  // prototype's UX review, S2). The chips are what the groups do not already show.
  const rows = [
    ['Status', Object.keys(STATUS).map((s) => [s, STATUS_NAMES[s], count((c) => c.status === s)])],
    ['JavaScript', [['no-javascript', 'No JavaScript needed', count((c) => !needsJs(c))]]],
  ];
  const names = rows.flatMap(([, chips]) => chips.map(([n]) => n));
  if (new Set(names).size !== names.length) throw new Error(`components index: two chips share a name (${names.join(', ')})`);
  for (const c of components) if (!STATUS_NAMES[c.status]) throw new Error(`${c.slug}: unknown status "${c.status}"`);
  mkdirSync(join(site, 'assets', 'previews'), { recursive: true });
  writeFileSync(join(site, 'assets', 'previews', 'components.json'), `${JSON.stringify(componentPreviews(componentsDir, components.map((c) => c.slug)))}\n`);
  const groups = GROUPS.map((g) => {
    const list = components.filter((c) => c.group === g);
    return `<section class="docs-catalogue__group" data-filter-section="${slugify(g)}">
<h2 class="docs-catalogue__h" id="${slugify(g)}">${g} <span class="docs-catalogue__n">${list.length}</span></h2>
<ul class="docs-cards docs-cards--shots">
${list.map((c) => catalogueCard({ name: c.name, href: `${c.slug}.html`, summary: c.summary, status: STATUS_NAMES[c.status], filters: tags(c), preview: c.slug })).join('\n')}
</ul>
</section>`;
  }).join('\n');
  writeFileSync(join(site, 'components', 'index.html'), shell({ title: 'Components', depth: 1, current: 'Components', scripts: ['assets/catalogue.js', 'assets/previews.js'], body: `
<h1>Components</h1>
<p class="ggds-lead ggds-measure">The ${components.length} parts you build pages from. Each page says when to use it, when not to, and how, with live examples, the HTML to copy, the Astro and Django versions, its classes, its accessibility tests and its changes.</p>
<ul class="docs-jump" aria-label="Groups">
${GROUPS.map((g) => `<li class="docs-jump__item"><a class="docs-jump__link" href="#${slugify(g)}">${g} <span class="docs-jump__n">${count((c) => c.group === g)}</span></a></li>`).join('\n')}
</ul>
${filterPanel({ id: 'cf', heading: 'Filter components', noun: ['component', 'components'], total: components.length, rows, byName: { example: 'buton', finds: 'Button' } })}
<div class="docs-catalogue" data-previews="../assets/previews/components.json">
${groups}
</div>
<h2 id="status">What the status means</h2>
<dl class="docs-facts">
${Object.entries(STATUS).map(([s, [cls, text]]) => `  <dt><strong class="ggds-tag ${cls}">${s}</strong></dt><dd>${esc(text)}</dd>`).join('\n')}
</dl>
<p>${count((c) => c.status === 'stable')} stable, ${count((c) => c.status === 'beta')} beta and ${count((c) => c.status === 'alpha')} alpha. Every component is tested automatically on every change. None has had its checks by people yet: they come with the external accessibility audit before version 1.0.</p>
${pager({ label: 'Themes', href: '../themes.html' }, { label: 'Patterns', href: '../patterns/index.html' })}` }));
}

mkdirSync(join(site, 'patterns'), { recursive: true });
for (const p of patterns) {
  const i = patterns.indexOf(p);
  const near = (x) => x && { label: x.name, href: `${x.slug}.html` };
  const examples = examplePages(p, `patterns/${p.slug}`, '../');
  const nav = `<nav class="docs-sidenav" aria-label="Patterns">
  <p class="docs-sidenav__all"><a href="index.html">All patterns</a></p>
  <ul class="docs-sidenav__list">
    ${patterns.map((x) => `<li><a class="docs-sidenav__link" href="${x.slug}.html"${x.slug === p.slug ? ' aria-current="page"' : ''}>${esc(x.name)}</a></li>`).join('\n    ')}
  </ul>
</nav>`;
  // The page (0.6.2, as the prototype's addresses.html): the name, what it is for and its facts; then "What people see",
  // every step as a small screen that links to its example; then the guidance, the examples and the components used.
  const intro = p.guidance.match(/^[\s\S]*?(?=<h2)/)?.[0] ?? '';
  const js = p.uses.map((u) => components.find((x) => x.slug === u)).filter(needsJs);
  mkdirSync(join(site, 'assets', 'previews', 'patterns'), { recursive: true });
  writeFileSync(join(site, 'assets', 'previews', 'patterns', `${p.slug}.json`), `${JSON.stringify(patternPreviews(patternsDir, p.slug))}\n`);
  const body = `<div class="docs-layout">
${nav}
<div class="docs-content">
<p class="docs-kicker">Pattern</p>
<h1 class="docs-title">${esc(p.name)}</h1>
${intro.trim()}
<dl class="docs-compfacts" aria-label="About this pattern">
  <div><dt>Components</dt><dd><a href="#components-used">${p.uses.length}<span class="ggds-visually-hidden"> components used</span></a></dd></div>
  <div><dt>Examples</dt><dd><a href="#ex-${p.examples[0].slug}">${p.examples.length}<span class="ggds-visually-hidden"> ${p.examples.length === 1 ? 'example' : 'examples'}, from the first</span></a></dd></div>
  <div><dt>JavaScript</dt><dd>${js.length ? `Needed for ${js.map((c) => `<a href="../components/${c.slug}.html">${esc(c.name.toLowerCase())}</a>`).join(' and ')}` : 'Not needed'}</dd></div>
</dl>
<section class="docs-journey" aria-labelledby="what-people-see">
<h2 class="docs-journey__h" id="what-people-see">What people see</h2>
${journeyStrip({ label: `The ${p.examples.length === 1 ? 'page' : `${p.examples.length} pages`} of “${p.name}”, side by side`, bundle: `../assets/previews/patterns/${p.slug}.json`, items: p.examples.map((e) => ({ key: e.slug, title: e.title, href: `#ex-${e.slug}` })) })}
</section>
${withContents(`<div class="docs-guidance">${p.guidance.slice(intro.length)}</div>
${examples}
<h2 id="components-used">Components used</h2>
${cards(p.uses.map((u) => components.find((x) => x.slug === u)), (r) => `../components/${r.slug}.html`)}`)}
${pager(near(patterns[i - 1]) ?? { label: 'All patterns', href: 'index.html' }, near(patterns[i + 1]) ?? (EXAMPLES ? { label: 'Example sites', href: '../agencies/index.html' } : { label: 'Showcase', href: '../showcase/index.html' }))}
</div>
</div>`;
  writeFileSync(join(site, 'patterns', `${p.slug}.html`), shell({ title: p.name, depth: 1, body, current: 'Patterns', scripts: ['assets/previews.js'], crumbs: [{ label: 'Patterns', href: 'index.html' }],
    feedback: { title: `Pattern, ${p.name}: `, source: `packages/html/patterns/${p.slug}/guidance.html` } }));
}
// Patterns overview (0.6.2): every pattern, with the components it uses, a "Filter by name" box and chips from the
// patterns' own metadata: "Uses", a chip for each component that two or more patterns list (by its name up to the
// first comma), and "No JavaScript needed", every pattern none of whose components needs it.
{
  const shortName = (c) => c.name.split(',')[0];
  const used = components.map((c) => [c, patterns.filter((p) => p.uses.includes(c.slug)).length]).filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1] || shortName(a[0]).localeCompare(shortName(b[0])));
  const patternJs = (p) => p.uses.some((u) => needsJs(components.find((x) => x.slug === u)));
  const rows = [
    ['Uses', used.map(([c, n]) => [slugify(shortName(c)), shortName(c), n])],
    ['JavaScript', [['no-javascript', 'No JavaScript needed', patterns.filter((p) => !patternJs(p)).length]]],
  ];
  const names = rows.flatMap(([, chips]) => chips.map(([n]) => n));
  if (new Set(names).size !== names.length) throw new Error(`patterns index: two chips share a name (${names.join(', ')})`);
  const tags = (p) => [...used.filter(([c]) => p.uses.includes(c.slug)).map(([c]) => slugify(shortName(c))), ...(patternJs(p) ? [] : ['no-javascript'])];
  const uses = (p) => `Uses: ${p.uses.map((u) => components.find((x) => x.slug === u)).map((c) => `<a href="../components/${c.slug}.html">${esc(c.name)}</a>`).join(', ')}.`;
  writeFileSync(join(site, 'patterns', 'index.html'), shell({ title: 'Patterns', depth: 1, current: 'Patterns', scripts: ['assets/catalogue.js'], body: `
<h1>Patterns</h1>
<p class="ggds-lead ggds-measure">${patterns.length} whole tasks people do on government websites, put together from GGDS components: what to do on each page, and why.</p>
${filterPanel({ id: 'pf', heading: 'Filter patterns', noun: ['pattern', 'patterns'], total: patterns.length, rows, byName: { example: 'complant', finds: 'Let people make a complaint' } })}
<section class="docs-catalogue__group" aria-labelledby="all-patterns">
<h2 class="docs-card__sr" id="all-patterns">All patterns</h2>
<ul class="docs-cards docs-cards--text">
${patterns.map((p) => catalogueCard({ name: p.name, href: `${p.slug}.html`, summary: p.summary, filters: tags(p), uses: uses(p) })).join('\n')}
</ul>
</section>
${ifExamples('<p class="ggds-measure">The <a href="../agencies/index.html">example sites</a> show these patterns in complete websites.</p>')}
${pager({ label: 'Components', href: '../components/index.html' }, EXAMPLES ? { label: 'Example sites', href: '../agencies/index.html' } : { label: 'Showcase', href: '../showcase/index.html' })}` }));
}

// Foundations: colours with measured contrast, type scale, spacing.
const tokens = resolveAll(flatten(loadTokens(join(root, 'packages', 'tokens', 'tokens.json'))));
const tokenFile = loadTokens(join(root, 'packages', 'tokens', 'tokens.json'));
const colours = [...tokens.values()].filter((t) => t.type === 'color');
const swatchCss = colours.map((t) => `.docs-swatch--${t.path.slice(1).join('-')} { background: var(${cssName(t.path)}); }`);
const colourRows = colours.map((t) => `<tr><td><span class="docs-swatch docs-swatch--${t.path.slice(1).join('-')}"></span></td><th scope="row"><code>${cssName(t.path)}</code></th><td><code>${esc(t.resolved)}</code></td><td>${esc(t.description ?? '')}</td></tr>`).join('\n');
// Colour pairs, grouped by where they appear, each with a live sample. Borders and focus are drawn as lines, not text.
// The pairs measured in light mode; dark mode's are checked by the unit tests (tests/unit/tokens.test.mjs).
const pairs = tokenFile.$extensions.ggds.contrastPairs.filter((p) => !p.modes || p.modes.includes('light')).map((p, i) => ({ ...p, i, ratio: contrast(tokens.get(p.fg).resolved, tokens.get(p.bg).resolved), line: /^color\.(border|focus)\./.test(p.fg) }));
const tok = (path) => cssName(path.split('.'));
const pairCss = pairs.map((p) => p.line
  ? `.docs-pair--${p.i} { background: var(${tok(p.bg)}); } .docs-pair--${p.i} .docs-pair__line { border-color: var(${tok(p.fg)}); }`
  : `.docs-pair--${p.i} { background: var(${tok(p.bg)}); color: var(${tok(p.fg)}); }`);
const need = (min) => (min >= 7 ? 'very easy to read' : min >= 4.5 ? 'easy to read' : 'easy to see');
const pairGroups = [...new Set(pairs.map((p) => p.group))].map((g) => `
<h3>${esc(g)}</h3>
<ul class="docs-pairs">${pairs.filter((p) => p.group === g).map((p) => `
  <li class="docs-pairs__item">
    <span class="docs-pair docs-pair--${p.i}" aria-hidden="true">${p.line ? '<span class="docs-pair__line"></span>' : 'Aa'}</span>
    <span class="docs-pairs__text">
      <span class="docs-pairs__label">${esc(p.label)}</span>
      <span class="docs-pairs__result ${p.ratio >= p.min ? 'docs-pass' : 'docs-fail'}">${p.ratio >= p.min ? `${need(p.min)[0].toUpperCase()}${need(p.min).slice(1)}` : 'Too faint'}: ${p.ratio.toFixed(1)} to 1 <span class="docs-pairs__min">(needs ${p.min} to 1)</span></span>
      <span class="docs-pairs__tokens"><code>${tok(p.fg)}</code> on <code>${tok(p.bg)}</code></span>
    </span>
  </li>`).join('')}
</ul>`).join('');
// Token tables for the other foundations, straight from tokens.json, with a visual sample where one helps.
const byPrefix = (prefix) => [...tokens.values()].filter((t) => `${t.path.join('.')}.`.startsWith(`${prefix}.`));
const tokClass = (t) => `docs-tok--${t.path.join('-')}`;
const SAMPLE_CSS = { space: 'inline-size', radius: 'border-radius', shadow: 'box-shadow' };
const tokenCss = Object.entries(SAMPLE_CSS).flatMap(([prefix, prop]) => byPrefix(prefix).map((t) => `.${tokClass(t)} { ${prop}: var(${cssName(t.path)}); }`));
const tokenTable = (id, caption, prefixes, sample) => `<div class="ggds-table-wrap" role="region" aria-labelledby="${id}" tabindex="0"><table class="ggds-table ggds-table--stack">
<caption class="ggds-table__caption" id="${id}">${caption}</caption>
<thead><tr>${sample ? '<th scope="col">Sample</th>' : ''}<th scope="col">Token</th><th scope="col">Value</th><th scope="col">Use</th></tr></thead>
<tbody>${prefixes.flatMap(byPrefix).map((t) => `<tr>${sample ? `<td><span class="docs-sample docs-sample--${sample} ${tokClass(t)}" aria-hidden="true"></span></td>` : ''}<th scope="row"><code>${cssName(t.path)}</code></th><td><code>${esc(String(t.resolved))}</code></td><td>${esc(t.description ?? '')}</td></tr>`).join('\n')}</tbody></table></div>`;
const iconCount = Object.keys(ICONS).length;
const typeRows = ['3xl', '2xl', 'xl', 'lg', 'base', 'sm', 'xs'].map((s) => `<p class="docs-type-sample docs-type--${s}">Font size ${s}: Apply for a licence</p>`).join('\n');
const typeCss = ['3xl', '2xl', 'xl', 'lg', 'base', 'sm', 'xs'].map((s) => `.docs-type--${s} { font-size: var(--ggds-font-size-${s}); }`);
// Colour and Typography (0.6.2): the colour and text sections of Foundations, each a page of its own. Foundations keeps
// a section for each, with the same ids, that says what it is and links to it.
const fontStack = (tokens.get('font.family.sans')?.resolved ?? []).map((f) => (/\s/.test(f) ? `"${f}"` : f)).join(', ');
// The letters of Ghana's languages that are not in English, small and capital, with their Unicode names.
const LETTERS = [['ɛ', 'Ɛ', 'open e'], ['ɔ', 'Ɔ', 'open o'], ['ŋ', 'Ŋ', 'eng'], ['ɖ', 'Ɖ', 'd with tail (African d)'], ['ƒ', 'Ƒ', 'f with hook'], ['ɣ', 'Ɣ', 'gamma'], ['ʋ', 'Ʋ', 'v with hook'], ['ʒ', 'Ʒ', 'ezh'], ['ɓ', 'Ɓ', 'b with hook'], ['ɗ', 'Ɗ', 'd with hook'], ['ƙ', 'Ƙ', 'k with hook'], ['ƴ', 'Ƴ', 'y with hook']];
const codePoint = (ch) => `U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`;
const letterLine = `${LETTERS.map(([s]) => s).join(' ')} ${LETTERS.slice(0, 8).map(([, c]) => c).join(' ')} ã GH₵ 1,250.50`;
const letterRows = ['3xl', 'xl', 'base', 'xs'].map((s) => `<p class="docs-type-sample docs-type--${s}"><span class="docs-type-sample__size">${s}</span> ${letterLine}</p>`).join('\n');
writeFileSync(join(site, 'colour.html'), shell({ title: 'Colour', depth: 0, page: 'colour.html', current: 'Foundations', toc: true, feedback: { title: 'Colour: ' }, body: `
<h1>Colour</h1>
<p class="ggds-lead ggds-measure">One government blue for links, buttons and focus, your institution’s colour on a few parts, and every colour pair measured for contrast.</p>
<h2 id="how-ggds-uses-colour">How GGDS uses colour</h2>
<div class="ggds-prose">
<p>GGDS uses one government blue for links, buttons and focus on every website. Each institution adds its own colour only on its <a href="themes.html">theme</a> parts: the line under the header, its name, the homepage hero, the footer and its card in a list.</p>
<p>The red, gold and green are the flag colours. They appear only as thin lines and bands, and as gold text on dark backgrounds. Their exact values will be updated when an official specification is published.</p>
<p><strong>Dark mode</strong> is there for websites that choose it: add <code>data-ggds-mode="auto"</code> to <code>&lt;html&gt;</code> to follow the setting on each person’s device, or <code>data-ggds-mode="dark"</code> for dark always. Without the attribute a website stays light, so its own colours never meet a dark page it did not ask for. In dark mode your institution’s colour is lightened just enough to read, and every colour pair below is checked again, to the same minimums.</p>
</div>
<h2 id="contrast">Can people read it?</h2>
<p class="ggds-measure"><strong>Contrast</strong> is how much a colour stands out from what is behind it, written as a ratio: 1 to 1 is invisible, 21 to 1 is black on white. People with low vision, old screens or bright sunlight need enough of it.</p>
<ul class="ggds-measure">
<li>Text needs at least <strong>4.5 to 1</strong> (WCAG 2.2 level AA).</li>
<li>Borders of form fields and the focus outline need at least <strong>3 to 1</strong>, so people can see where to type and where they are.</li>
<li>White text on the hero and footer needs <strong>7 to 1</strong>, because it carries your institution\u2019s colour on every page.</li>
</ul>
<h2 id="pairs">Every pair, measured</h2>
<p class="ggds-measure">These are all the colour combinations GGDS uses, measured when this page was built. If a change made any of them too faint, the build would stop.</p>
${pairGroups}
<h2 id="all-colours">All colour tokens</h2>
<div class="ggds-table-wrap" role="region" aria-labelledby="colours-caption" tabindex="0"><table class="ggds-table ggds-table--stack">
<caption class="ggds-table__caption" id="colours-caption">Colour tokens</caption>
<thead><tr><th scope="col">Swatch</th><th scope="col">Token</th><th scope="col">Value</th><th scope="col">Use</th></tr></thead>
<tbody>${colourRows}</tbody></table></div>
${pager({ label: 'Foundations', href: 'foundations.html' }, { label: 'Typography', href: 'typography.html' })}` }));
writeFileSync(join(site, 'typography.html'), shell({ title: 'Typography', depth: 0, page: 'typography.html', current: 'Foundations', toc: true, feedback: { title: 'Typography: ' }, body: `
<h1>Typography</h1>
<p class="ggds-lead ggds-measure">GGDS uses the fonts already on each phone and computer, so nothing extra downloads on slow or costly connections.</p>
<h2 id="fonts">The fonts</h2>
<p class="ggds-measure">Each device uses the first font in this list that it has: San Francisco on Apple devices, Segoe UI on Windows, Roboto or Noto Sans on Android.</p>
<p class="docs-fontstack"><code>${esc(fontStack)}</code></p>
<h2 id="sizes">Sizes</h2>
<p class="ggds-measure">Seven sizes, shown here in the fonts above, as a government website shows them.</p>
${typeRows}
<h2 id="how-to-use-them">How to use them</h2>
<ul class="ggds-measure">
<li>Body text is 17px (<code>--ggds-font-size-base</code>), larger than most websites, because many people read on small phones in bright light. Do not set body text smaller.</li>
<li>The two largest sizes grow with the screen, so headings fit a 320px phone without breaking words.</li>
<li>Use two weights only: regular for text, bold for headings and emphasis. Lines of text are at most 68 characters wide (<code>--ggds-measure</code>, the class <code>ggds-measure</code>).</li>
<li>Sizes are in <code>rem</code>, so they follow the text size people choose on their device.</li>
</ul>
<h2 id="ghanaian-letters">Ghanaian letters and the cedi</h2>
<p class="ggds-measure">People’s names, towns and languages use letters that some fonts do not have. Then a word switches font halfway through. Before you launch, check that your pages show every one of these in one font, at every size you use, on the phones and computers people use.</p>
${letterRows}
<div class="ggds-table-wrap" role="region" aria-labelledby="letters-caption" tabindex="0"><table class="ggds-table">
<caption class="ggds-table__caption" id="letters-caption">Letters to check, with their Unicode names</caption>
<thead><tr><th scope="col">Small</th><th scope="col">Capital</th><th scope="col">Code points</th><th scope="col">Unicode name</th></tr></thead>
<tbody>${LETTERS.map(([small, cap, name]) => `<tr><td class="docs-glyph">${small}</td><td class="docs-glyph">${cap}</td><td><code>${codePoint(small)}</code>, <code>${codePoint(cap)}</code></td><td>${name}</td></tr>`).join('')}</tbody></table></div>
<p class="ggds-measure">A linguist should confirm this set is complete. Tone marks and the tilde (as in ã) are combining marks, and need the same check.</p>
<h2 id="text-tokens">Text tokens</h2>
${tokenTable('type-caption', 'Text tokens', ['font', 'line-height', 'measure'])}
<h2 id="docs-type">This documentation’s own type</h2>
<p class="ggds-measure">The words of this documentation are set in Noto Sans, under the SIL Open Font License, served from this website. It is not part of GGDS: GGDS’s components on these pages, and every example, use the fonts above.</p>
${pager({ label: 'Colour', href: 'colour.html' }, { label: 'Themes', href: 'themes.html' })}` }));
writeFileSync(join(site, 'foundations.html'), shell({ title: 'Foundations', depth: 0, page: 'foundations.html', current: 'Foundations', toc: true, body: `
<h1>Foundations</h1>
<p class="ggds-lead ggds-measure">The colours, text, spacing, layout, sizes, motion and icons that every GGDS component uses. They are called design tokens: named values such as <code>--ggds-color-link</code>, so a website never has to repeat a colour code.</p>
<h2>Colour</h2>
<p class="ggds-measure">GGDS uses one government blue for links, buttons and focus on every website. Each institution adds its own colour only on its <a href="themes.html">theme</a> parts.</p>
<p class="ggds-measure" id="contrast">Every colour pair GGDS uses is measured for contrast when this website is built. <a href="colour.html">Colour: how GGDS uses it, every pair measured, and all colour tokens</a>.</p>
<h2>Text</h2>
<p class="ggds-measure">GGDS uses the fonts already on each phone and computer, so nothing extra downloads on slow or costly connections. <a href="typography.html">Typography: the fonts, sizes, Ghanaian letters and text tokens</a>.</p>
<h2>Spacing</h2>
<p class="ggds-measure">One spacing scale for padding, margins and gaps, in steps of 4px. Use the scale, not values in between, so pages line up and keep the same rhythm on every government website.</p>
<ul class="ggds-measure">
<li>Use small steps (1 to 3) inside a component, 4 and 6 between related things, and 8 and above between sections.</li>
<li>Leave more space above a heading than below it, so it belongs to what follows.</li>
</ul>
${tokenTable('space-caption', 'Spacing tokens', ['space'], 'space')}
<h2>Layout</h2>
<p class="ggds-measure">Pages are one column on phones, and gain columns only as the screen allows. Design for a 320px phone first.</p>
<ul class="ggds-measure">
<li><code>ggds-container</code> centres the page, up to 76rem wide, with a side margin (the gutter) that grows from 16px on phones to 32px on large screens, and keeps clear of a phone's notch.</li>
<li><code>ggds-main</code> gives the main content its space above and below. Put it on <code>&lt;main id="main" tabindex="-1"&gt;</code>, the skip link's target.</li>
<li>Use the three breakpoints only. Components change layout at them, and the tests reject any other width in GGDS's CSS.</li>
<li>To arrange your own content, use the <a href="components/layout.html">layout classes</a>: stacks, rows that wrap, grids and a side column, spaced with this scale. They need no CSS framework.</li>
</ul>
${tokenTable('layout-caption', 'Layout tokens', ['size.gutter', 'size.content-max', 'breakpoint'])}
<h2>Sizes and touch targets</h2>
<p class="ggds-measure">Everything people tap is at least 44px tall: buttons, links in menus, form fields, radios and checkboxes with their labels. That is more than WCAG 2.2 asks (24px), because many people use phones with one hand, on the move.</p>
${tokenTable('size-caption', 'Size tokens', ['size.target', 'size.icon'])}
<h2>Focus</h2>
<p class="ggds-measure">When people use a keyboard, the element they are on has a 3px gold ring with a dark band around it, so it shows on light and dark backgrounds alike. Never remove it. In Windows contrast themes it uses the system's highlight colour.</p>
<h2>Corners and shadows</h2>
<p class="ggds-measure">Small rounded corners, and light shadows only where something sits above the page. Shadows never carry meaning: anything that must be seen also has a border.</p>
${tokenTable('radius-caption', 'Corner tokens', ['radius'], 'radius')}
${tokenTable('shadow-caption', 'Shadow tokens', ['shadow'], 'shadow')}
<h2>Motion</h2>
<p class="ggds-measure">Movement is short and explains a change, such as a menu opening. Nothing flashes. The only thing that moves on its own is the optional hero drawing, only for people who have not asked for less motion, and it stops within 5 seconds.</p>
<ul class="ggds-measure">
<li>Animate only inside <code>@media (prefers-reduced-motion: no-preference)</code>, so people who ask their device for less motion get none.</li>
<li>Use the duration and easing tokens, so movement feels the same everywhere.</li>
<li>Never make people wait for an animation before they can act.</li>
<li>Anything that moves on its own must stop within 5 seconds, or have a pause button (WCAG 2.2.2). A finite <code>animation-iteration-count</code> does it without JavaScript; never use <code>infinite</code>.</li>
<li>Movement can also follow the scroll: parts that rise into view, layers with depth, lines that draw themselves and scenes that tell a story, with the <a href="components/motion.html">scroll effects</a>. They follow the person's own scrolling, never take it over, and leave the page still and finished for anyone who asks for less motion.</li>
<li>Keep scroll effects to homepages, campaign and information pages. Never inside a service's steps: questions, check your answers, errors, payment and confirmation stay still.</li>
</ul>
${tokenTable('motion-caption', 'Motion tokens', ['motion'])}
<h2>Layers</h2>
<p class="ggds-measure">Named layers for things that sit above the page, so a menu never ends up behind a sticky header. GGDS's CSS uses these names only, never raw numbers.</p>
${tokenTable('layer-caption', 'Layer tokens', ['layer'])}
<h2>Icons</h2>
<p class="ggds-measure">GGDS has its own set of ${iconCount} line icons for government services, <code>@ggds/icons</code>, drawn on a 24px grid in the colour of the text around them. <a href="icons.html">See all the icons</a>, and how to use them with the <a href="components/icon.html">icon component</a>.</p>
<ul class="ggds-measure">
<li>Always put words next to an icon. An icon on its own is guessed differently by different people.</li>
<li>Hide icons from screen readers (<code>aria-hidden="true"</code> and <code>focusable="false"</code>), because the words already say it.</li>
<li>Use the icon size tokens, and the text colour (<code>currentColor</code>), so icons keep their contrast in every theme.</li>
</ul>
${pager({ label: 'Get started as a service owner', href: 'get-started/service-owners.html' }, { label: 'Colour', href: 'colour.html' })}` }));

docsGenerated.component = () => [
  ...[...heights].sort((a, b) => a - b).map((h) => `.docs-frame--h${h} { height: ${h}px; }`),
  // A phone's height on a phone, and in the "Phone, 390 px" view on a computer.
  `@media (max-width: 47.99rem) {\n${[...phoneHeights].sort((a, b) => a - b).map((h) => `  .docs-frame--p${h} { height: ${h}px; }`).join('\n')}\n}`,
  ...[...phoneHeights].sort((a, b) => a - b).map((h) => `.docs-frame--phone.docs-frame--p${h} { height: ${h}px; }`),
].join('\n');
docsGenerated.foundations = () => [...swatchCss, ...typeCss, ...pairCss, ...tokenCss].join('\n');

// Themes: one default, and a ready-made theme per institution. Each preview is real markup inside an element
// carrying data-ggds-theme, so the page itself demonstrates the attribute method.
const themeCode = (label, text) => `<pre class="docs-code" tabindex="0" aria-label="${esc(label)}"><code>${esc(text)}</code></pre>`;
const customiseHref = (t) => `themes.html?${new URLSearchParams({ colour: t.accent.slice(1), name: t.name, slug: t.slug })}#make-a-theme`;
const themeRow = (t) => `<tr><th scope="row">${esc(t.shortName)}${t.slug === DEFAULT_THEME ? ' <strong class="ggds-tag ggds-tag--info">default</strong>' : ''}</th><td><code>${t.slug}</code></td><td><span class="docs-swatch docs-theme-swatch" data-ggds-theme="${t.slug}"></span> <code>${t.accent}</code></td><td><span class="docs-swatch docs-theme-swatch docs-theme-swatch--deep" data-ggds-theme="${t.slug}"></span> <code>${t.deep}</code></td><td class="ggds-table__numeric">${contrast(t.accent, '#ffffff').toFixed(2)}:1</td><td class="ggds-table__numeric">${contrast('#ffffff', t.deep).toFixed(2)}:1</td><td class="docs-theme-files"><a href="assets/themes/${t.slug}.css" download>CSS<span class="ggds-visually-hidden"> for ${esc(t.shortName)}</span></a> <a href="assets/themes/tokens/${t.slug}.tokens.json" download>Figma tokens<span class="ggds-visually-hidden"> for ${esc(t.shortName)}</span></a> <a href="${esc(customiseHref(t))}">Open in the builder<span class="ggds-visually-hidden">: ${esc(t.shortName)}</span></a></td></tr>`;
const themePreview = (t) => `
<li class="docs-theme" data-ggds-theme="${t.slug}">
  <div class="docs-theme__header"><span class="docs-theme__name">${esc(t.name)}</span></div>
  <div class="docs-theme__hero"><p class="docs-theme__purpose">${esc(t.shortName)}</p><p class="docs-theme__title">What do you need help with?</p></div>
  <div class="docs-theme__body"><a class="ggds-button docs-theme__button" href="#theme-${t.slug}-use">Start now</a> <a href="#theme-${t.slug}-use">A link</a></div>
  <div class="docs-theme__footer" id="theme-${t.slug}-use"><code>themes/${t.slug}.css</code></div>
</li>`;
// The theme builder (theme-builder.js): hidden until its script runs, and filled in for the default theme so the
// code blocks are never empty.
const builderStart = getTheme(DEFAULT_THEME);
const themeBuilder = `
<p class="ggds-notice" data-theme-builder-fallback>The theme builder needs JavaScript. Without it, make a theme on the command line with <code>npx @ggds/themes '#rrggbb'</code>: see <a href="#in-code">make a theme in code</a>.</p>
<div class="docs-builder" data-theme-builder hidden>
<form class="docs-builder__form" action="#" novalidate>
<div class="ggds-field docs-builder__field">
<label class="ggds-label" for="tb-colour">Your institution's colour</label>
<div class="ggds-hint" id="tb-colour-hint">A hex code from your brand guidelines, such as #006e35, or pick one</div>
<p class="ggds-error-message" id="tb-colour-error" hidden><span class="ggds-visually-hidden">Error:</span> <span data-message></span></p>
<div class="docs-builder__colour">
<input class="ggds-input ggds-input--width-short docs-builder__input" id="tb-colour" type="text" value="${builderStart.accent}" spellcheck="false" autocomplete="off" autocapitalize="off" aria-describedby="tb-colour-hint tb-colour-error">
<input class="docs-builder__picker" id="tb-picker" type="color" value="${builderStart.accent}" aria-label="Pick a colour">
</div>
</div>
<div class="ggds-field docs-builder__field">
<label class="ggds-label" for="tb-name">Institution name (optional)</label>
<div class="ggds-hint" id="tb-name-hint">Shown in the preview and named in the files</div>
<input class="ggds-input" id="tb-name" type="text" autocomplete="organization" aria-describedby="tb-name-hint">
</div>
<div class="ggds-field docs-builder__field">
<label class="ggds-label" for="tb-slug">Theme name (optional)</label>
<div class="ggds-hint" id="tb-slug-hint">Only for a page that shows several institutions, such as a list of agencies. Lower-case letters, digits and hyphens, such as my-agency. Leave it empty to theme your whole website.</div>
<p class="ggds-error-message" id="tb-slug-error" hidden><span class="ggds-visually-hidden">Error:</span> <span data-message></span></p>
<input class="ggds-input ggds-input--width-medium" id="tb-slug" type="text" spellcheck="false" autocomplete="off" autocapitalize="off" aria-describedby="tb-slug-hint tb-slug-error">
</div>
</form>
<div class="docs-builder__result">
<div class="ggds-notice" id="tb-status" role="status"></div>
<dl class="docs-builder__swatches">
<div><dt>Your colour</dt><dd><span class="docs-swatch docs-theme-swatch" id="tb-swatch-accent"></span> <code id="tb-value-accent">${builderStart.accent}</code></dd></div>
<div><dt>Deep shade</dt><dd><span class="docs-swatch docs-theme-swatch docs-theme-swatch--deep" id="tb-swatch-deep"></span> <code id="tb-value-deep">${builderStart.deep}</code></dd></div>
</dl>
<figure class="docs-builder__figure">
<figcaption class="docs-builder__caption" id="tb-preview-caption">Preview</figcaption>
<div class="docs-theme" id="tb-preview">
  <div class="docs-theme__header"><span class="docs-theme__name" id="tb-preview-name">Your institution</span></div>
  <div class="docs-theme__hero"><p class="docs-theme__purpose" id="tb-preview-purpose">Your purpose line</p><p class="docs-theme__title">What do you need help with?</p></div>
  <div class="docs-theme__body"><a class="ggds-button docs-theme__button" href="#make-a-theme">Start now</a> <a href="#make-a-theme">A link</a></div>
  <div class="docs-theme__footer">Footer</div>
</div>
</figure>
</div>
<div class="docs-builder__checks ggds-table-wrap" role="region" aria-labelledby="tb-checks-caption" tabindex="0"><table class="ggds-table ggds-table--stack">
<caption class="ggds-table__caption" id="tb-checks-caption">Contrast checks</caption>
<thead><tr><th scope="col">Where the colour is used</th><th scope="col" class="ggds-table__numeric">Contrast</th><th scope="col" class="ggds-table__numeric">Needs</th><th scope="col">Result</th></tr></thead>
<tbody id="tb-checks"></tbody></table></div>
<div class="docs-builder__files">
<h3>Your theme files</h3>
<p>For developers: the stylesheet, to load after <code>ggds.css</code>.</p>
${themeCode('theme.css', institutionCss(builderStart.accent)).replace('<pre class="docs-code" ', '<pre class="docs-code" id="tb-css" ')}
<p><a class="ggds-button ggds-button--secondary docs-builder__download" id="tb-download-css" href="#make-a-theme" download>Download <span data-file>theme.css</span></a></p>
<p>For designers: the same colours as design tokens, to <a href="#in-figma">import into Figma</a>.</p>
${themeCode('theme.tokens.json', JSON.stringify(institutionTokens(builderStart.accent), null, 2)).replace('<pre class="docs-code" ', '<pre class="docs-code" id="tb-tokens" ')}
<p><a class="ggds-button ggds-button--secondary docs-builder__download" id="tb-download-tokens" href="#make-a-theme" download>Download <span data-file>theme.tokens.json</span></a></p>
<p>Or make the same file on the command line. The address of this page also keeps your theme, so you can share it.</p>
${themeCode('Command', `npx @ggds/themes '${builderStart.accent}' --out theme.css`).replace('<pre class="docs-code" ', '<pre class="docs-code" id="tb-cli" ')}
</div>
</div>`;
// Icons: every icon in @ggds/icons by category, with a filter (icons.js), and the files to download.
{
  const iconsDist = join(root, 'packages', 'icons', 'dist');
  const { categories } = JSON.parse(readFileSync(join(iconsDist, 'catalogue.json'), 'utf8'));
  mkdirSync(join(site, 'assets', 'icons', 'svg'), { recursive: true });
  for (const f of ['sprite.svg', 'ggds-icons.svg']) copyFileSync(join(iconsDist, f), join(site, 'assets', 'icons', f));
  for (const f of readdirSync(join(iconsDist, 'svg'))) copyFileSync(join(iconsDist, 'svg', f), join(site, 'assets', 'icons', 'svg', f));
  const item = (name, tags) => `<li class="docs-icons__item" data-keywords="${esc([name.replaceAll('-', ' '), ...tags].join(', '))}">${icon(name, 'docs-icons__svg')}<code class="docs-icons__name">${name}</code><a class="docs-icons__file" href="assets/icons/svg/${name}.svg" download>SVG<span class="ggds-visually-hidden"> file of the ${name} icon</span></a></li>`;
  const sections = categories.map((c) => `<section class="docs-icons__group" aria-labelledby="icons-${slugify(c.name)}">
<h2 id="icons-${slugify(c.name)}">${esc(c.name)}</h2>
<ul class="docs-icons">${Object.entries(c.icons).map(([n, tags]) => item(n, tags)).join('')}</ul>
</section>`).join('\n');
  writeFileSync(join(site, 'icons.html'), shell({ title: 'Icons', depth: 0, page: 'icons.html', current: 'Foundations', scripts: ['assets/icons.js'], feedback: { title: 'Icons: ' }, body: `
<h1>Icons</h1>
<p class="ggds-lead ggds-measure">${iconCount} icons for Government of Ghana websites, drawn for GGDS so they look like one set: the same grid, the same line, the same corners. Free to use under the Apache-2.0 licence.</p>
<ul class="ggds-measure">
<li><a href="assets/icons/ggds-icons.svg" download>${icon('download')} Every icon on one sheet (SVG, ${Math.round(readFileSync(join(iconsDist, 'ggds-icons.svg')).length / 1024)} KB)</a>, with each icon named, to import into Figma or another design tool.</li>
<li><a href="assets/icons/sprite.svg" download>${icon('download')} Every icon in a sprite (SVG, ${Math.round(readFileSync(join(iconsDist, 'sprite.svg')).length / 1024)} KB)</a>, for websites: see the <a href="components/icon.html">icon component</a>.</li>
<li>Single icons: the SVG link under each one below. With npm: <code>npm install @ggds/icons</code>.</li>
</ul>
<form class="docs-icons__filter" role="search" action="#" hidden>
<div class="ggds-field">
<label class="ggds-label" for="icons-q">Find an icon</label>
<div class="ggds-hint" id="icons-q-hint">Search by name or meaning, for example: payment, Ghana Card, election</div>
<input class="ggds-input ggds-input--width-medium" id="icons-q" type="search" autocomplete="off" aria-describedby="icons-q-hint">
</div>
<p class="docs-icons__count" role="status"></p>
</form>
${sections}
<h2 id="drawing">Drawing a new icon</h2>
<p class="ggds-measure">Ask for an icon GGDS does not have by <a href="${repo}/issues/new?title=${encodeURIComponent('New icon: ')}">opening an issue</a>: say what it is for and where it will be used. To draw one, follow these rules, which every GGDS icon keeps. The build checks the ones a computer can check, and stops with the reason if an icon breaks them.</p>
<ul class="ggds-measure">
<li>A 24 by 24 frame. Keep the drawing between 2 and 22, leaving 2px clear on every side.</li>
<li>Lines only, 2px wide, with round ends and round corners. No fills, no colours, no shadows: the icon takes the colour of the text around it.</li>
<li>Put straight lines on whole pixels (4, not 4.3), so they stay sharp on screens. Use at most 2 decimal places anywhere.</li>
<li>Match the size of the icons around it: a circle is about 17px across, a square about 16px.</li>
<li>Draw what people already know: a phone for calling, a pin for a place. Leave out detail that disappears at 16px.</li>
<li>No logos, flags, coats of arms or people's faces.</li>
<li>Name it after what it shows, in lower case with hyphens (<code>id-card</code>), and add it to <code>packages/icons/catalogue.json</code> with words people might search for.</li>
</ul>
<p class="ggds-measure">Save the drawing as <code>packages/icons/src/&lt;name&gt;.svg</code>, starting with the same <code>&lt;svg&gt;</code> element as the other files there, and run <code>pnpm run build</code>. Then it is in every format: npm, the sprite, the design sheet, Django, WordPress and Astro.</p>
${pager({ label: 'Foundations', href: 'foundations.html' }, { label: 'Themes', href: 'themes.html' })}` }));
}

writeFileSync(join(site, 'themes.html'), shell({ title: 'Themes', depth: 0, page: 'themes.html', current: 'Foundations', toc: true, extraCss: ['assets/themes/themes.css', 'assets/home.css'], scripts: ['assets/theme-builder.js', 'assets/home.js'], feedback: { title: 'Themes: ' }, body: `
<h1>Themes</h1>
<p class="ggds-lead ggds-measure">A theme gives a website its institution's colour. Everything else stays the same on every government website.</p>
<div class="ggds-prose">
<h2>What a theme changes</h2>
<p>A theme is one colour. GGDS works out a deeper shade of it and uses the two in five places only: the line under the header, the institution's name, the homepage <a href="components/hero.html">hero</a>, the footer, and the institution's card in a list.</p>
<p>Links, buttons, form fields and messages never change colour. Someone who has used one government website can then use any other. In the previews below, the button and the link look the same in every theme.</p>
</div>
${themeSection(themes)}
<h2 id="make-a-theme">Make a theme</h2>
<p class="ggds-measure">Type or pick your institution's colour. The builder checks that it can be read, shows it on a page, and gives you the theme to copy or download: a stylesheet for developers and design tokens for designers. If the colour is too light, it suggests the nearest shade that passes.</p>
${themeBuilder}
<h2>Ready-made themes</h2>
<p class="ggds-measure">These use each institution's current website colour. Each institution still has to confirm its colour, so treat them as provisional. To change one, open it in the builder.</p>
<ul class="docs-themes">${themes.map(themePreview).join('')}
</ul>
<div class="ggds-table-wrap" role="region" aria-labelledby="themes-caption" tabindex="0"><table class="ggds-table ggds-table--stack">
<caption class="ggds-table__caption" id="themes-caption">Theme colours, contrast and files</caption>
<thead><tr><th scope="col">Institution</th><th scope="col">Theme name</th><th scope="col">Colour</th><th scope="col">Dark shade</th><th scope="col" class="ggds-table__numeric">Colour on white</th><th scope="col" class="ggds-table__numeric">White on dark shade</th><th scope="col">Files</th></tr></thead>
<tbody>${themes.map(themeRow).join('\n')}</tbody></table></div>
<p class="ggds-measure">See any theme on a whole page: open a template in the <a href="showcase/index.html">showcase</a> and choose the theme at the top.</p>
${ifExamples('<p class="ggds-measure">See whole homepages in each theme on the <a href="agencies/index.html">example sites</a>.</p>')}
<div class="ggds-prose">
<h2 id="on-your-website">Use a theme on your website</h2>
<p>The default theme, MoCDTI's, comes with <code>ggds.css</code>: you need nothing else. For any other theme, load its stylesheet after <code>ggds.css</code>. A ready-made theme has a name from the table above. A theme you made is the file you downloaded.</p>
<h3>Any website</h3>
${themeCode('HTML', '<link rel="stylesheet" href="ggds/ggds.min.css">\n<link rel="stylesheet" href="ggds/themes/<theme>.css">')}
<h3>React, Astro, Vite and other builds with npm</h3>
${themeCode('Shell', 'npm install @ggds/css @ggds/themes')}
${themeCode('app.js', "import '@ggds/css/ggds.css';\nimport '@ggds/themes/<theme>.css';   // or your own file: import './theme.css';")}
<h3>Django</h3>
<p>Name the theme in <code>{% ggds_assets %}</code>. For a theme you made, save the file as <code>static/ggds/themes/&lt;name&gt;.css</code> in your project and use that name.</p>
${themeCode('Django template', '{% load ggds %}\n{% ggds_assets theme="<theme>" %}')}
<h3>WordPress</h3>
<p>In <strong>Appearance &gt; Customise &gt; GGDS</strong>, choose your institution's theme.</p>
<h3>Several institutions on one page</h3>
<p>For a page that shows several institutions, such as a list of a ministry's agencies, load <code>themes.css</code> and mark each one with <code>data-ggds-theme</code>. For an institution without a ready-made theme, give it a theme name in the builder (or <code>--slug</code> on the command line): its file then themes only the parts marked with that name.</p>
${themeCode('HTML', '<link rel="stylesheet" href="ggds/themes/themes.css">\n\n<li class="ggds-card ggds-card--institution" data-ggds-theme="nca">…</li>\n<li class="ggds-card ggds-card--institution" data-ggds-theme="gmet">…</li>')}
<p>Themes are stylesheets, never inline styles, so they work on websites with a strict Content Security Policy. Never set the colours in a <code>style</code> attribute.</p>
<h2 id="in-code">Make a theme in code</h2>
<p>The command line makes the same files as the builder, with no code to write. It needs Node.js.</p>
${themeCode('Shell', `npx @ggds/themes check '#7fb3d5'                  # does it pass? If not, the nearest shade that does
npx @ggds/themes '#006e35' --out theme.css         # the stylesheet
npx @ggds/themes '#006e35' --format tokens --out theme.tokens.json   # design tokens
npx @ggds/themes '#006e35' --slug my-agency        # only for data-ggds-theme="my-agency"
npx @ggds/themes list                              # the ready-made themes`)}
<p>In a build script, use the functions the command line uses, from <code>@ggds/tokens/institution.mjs</code>. They work in the browser too.</p>
${themeCode('build.mjs', `import { checkInstitutionColour, institutionCss, institutionTokens } from '@ggds/tokens/institution.mjs';

checkInstitutionColour('#7fb3d5');   // { ok: false, suggestion: '#577b92', checks: [...], ... }
institutionCss('#006e35');           // the stylesheet for the whole site
institutionCss('#006e35', { slug: 'my-agency', name: 'My Agency' });
institutionTokens('#006e35');        // design tokens (W3C format)`)}
<h2 id="in-figma">Use a theme in Figma</h2>
<p>Each theme comes as design tokens in the W3C format, with the same names developers use: <code>color/institution/default</code> and <code>color/institution/deep</code>. So a design and the website it becomes use the same colours.</p>
<ol>
<li>Download the tokens: <strong>Figma tokens</strong> in the table of ready-made themes, or <strong>Download theme.tokens.json</strong> in the builder.</li>
<li>In Figma, open <strong>Local variables</strong> and choose <strong>Import</strong>. Choose the file. For several institutions, import each file as a mode of the same collection, then switch modes to see a design in each theme.</li>
<li>Use <code>color/institution/default</code> for the header line, the institution name and cards, and <code>color/institution/deep</code> for the hero and footer. Nowhere else.</li>
</ol>
<p>The files also work with Tokens Studio and Style Dictionary. The other GGDS colours, sizes and spacing are on <a href="foundations.html">Foundations</a>.</p>
<h2>The rules every theme keeps</h2>
<ul>
<li>The colour has at least 4.5:1 contrast on white, because the institution's name is written in it.</li>
<li>The deep shade has at least 7:1 contrast under white text and 4.5:1 under the gold purpose line. GGDS darkens your colour only as far as that needs, so it keeps its hue.</li>
<li>A theme cannot change links, buttons, focus, form fields or messages.</li>
</ul>
<p>The builder, the command line and the website build all use the same rule, so a theme that passes in one passes in all of them.</p>
</div>
${pager({ label: 'Foundations', href: 'foundations.html' }, { label: 'Components', href: 'components/index.html' })}` }));

// GGDS for WordPress (docs/wordpress.mjs): the theme for a new website, GGDS Switch for an existing one.
writeFileSync(join(site, 'wordpress.html'), shell({ title: 'GGDS for WordPress', depth: 0, page: 'wordpress.html', current: 'Make a website', toc: true, feedback: { source: 'docs/wordpress.mjs' },
  body: wordpressBody({ version, repo, icon, cardIcon, withIcon, code: (label, text) => `<pre class="docs-code" tabindex="0" aria-label="${esc(label)}"><code>${esc(text)}</code></pre>` }) }));

// GGDS parts on a website made with a page builder or another theme (docs/page-builders.mjs).
writeFileSync(join(site, 'page-builders.html'), shell({ title: 'GGDS with page builders', depth: 0, page: 'page-builders.html', current: 'Make a website', toc: true, feedback: { source: 'docs/page-builders.mjs' },
  body: pageBuildersBody({ since: '0.7.1', repo, code: (label, text) => `<pre class="docs-code" tabindex="0" aria-label="${esc(label)}"><code>${esc(text)}</code></pre>` }) }));

writeFileSync(join(site, 'register.html'), shell({ title: 'Register of government websites', depth: 0, page: 'register.html', current: 'Make a website', body: `
<h1>Register of official government websites</h1>
<div class="ggds-prose">
<p>The <a href="components/banner.html">government website banner</a> asks people to check a website's address against an official list of government websites.</p>
<p><strong>That list does not exist yet.</strong> Until it does, link the banner to the most official list your institution has, such as your ministry's list of its agencies.</p>
</div>` }));

// The pages of the Standards section (docs/pages/<slug>.html), which mark Standards in the menu.
const STANDARDS = ['framework', 'service-standard', 'digital-presence', 'maturity-model', 'buying', 'research-plan'];

// About pages: docs/pages/<slug>.html (a meta comment with title and lead, then the body) → site/<slug>.html.
// ${version} and ${repo} in the body are replaced.
for (const f of readdirSync(join(root, 'docs', 'pages')).filter((f) => f.endsWith('.html'))) {
  const slug = f.slice(0, -5);
  const g = meta(readFileSync(join(root, 'docs', 'pages', f), 'utf8'));
  // {{FRAMEWORK_TABLE}}: the clause tables of the Government Digital Presence Framework (docs/framework.mjs).
  const body = forExamples(g.body).replace('{{FRAMEWORK_TABLE}}', () => frameworkTables(esc)).replaceAll('${version}', version).replaceAll('${repo}', repo);
  writeFileSync(join(site, f), shell({ title: g.data.title, depth: 0, page: f, current: STANDARDS.includes(slug) ? 'Standards' : slug === 'contribute' ? 'Contribute' : '', feedback: { source: `docs/pages/${f}` }, body: `
<h1>${esc(g.data.title)}</h1>
${g.data.lead ? `<p class="ggds-lead ggds-measure">${esc(g.data.lead)}</p>\n` : ''}${withContents(`<div class="ggds-prose">\n${body}\n</div>`)}` }));
}

// "Prepare your first return" (docs/first-return/): a tool, like the website builder. The words here are what search and a
// browser without JavaScript see; app.js puts the first screen in their place.
{
  const dir = join(site, 'assets', 'first-return');
  mkdirSync(dir, { recursive: true });
  // Modules are published as .js: some web servers do not know .mjs, and browsers then refuse to run it.
  for (const f of ['first-return/app.js', 'first-return/questions.mjs', 'first-return/office.mjs', 'first-return/registers.mjs', 'zip.mjs']) {
    writeFileSync(join(dir, f.split('/').at(-1).replace('.mjs', '.js')), readFileSync(join(root, 'docs', f), 'utf8').replace(/(from '\.\/[\w-]+)\.mjs'/g, "$1.js'"));
  }
  copyFileSync(join(root, 'docs', 'first-return', 'app.css'), join(dir, 'app.css'));
  const titles = Object.fromEntries(RETURN_QUESTIONS.flatMap((q) => q.rules ?? []).map((id) => [id, RULES[id].title]));
  writeFileSync(join(dir, 'example-report.md'), exampleReport(titles, { today: new Date().toISOString().slice(0, 10), version }));
  // The documentation's own look (masthead, paper, typeface), as on the website builder.
  writeFileSync(join(site, 'first-return.html'), shell({ title: 'Prepare your first return', depth: 0, current: 'Standards', extraCss: ['assets/first-return/app.css'], scripts: ['assets/first-return/app.js'], feedback: { source: 'docs/first-return/questions.mjs' }, body: `
<div class="fr-bar" id="bar" hidden><span>Your answers stay on this computer.</span><button class="ggds-button ggds-button--secondary" type="button" id="save">Save my answers</button></div>
<div class="fr-main docs-guide" id="app" data-titles="${esc(JSON.stringify(titles))}" data-example-src="assets/first-return/example-report.md"><h1>Prepare your first return</h1>
<p class="docs-lead">Answer ${RETURN_QUESTIONS.length} questions. You get your institution’s first progress return, ready to review and sign, a plan for what to fix, and the registers you must keep.</p>
<p>The return is due by <strong>31 March 2027</strong>, under the Government Digital Presence Governance Framework.</p>
<noscript><p>This tool needs JavaScript. Without it, use the forms described on the <a href="framework.html">framework page</a>.</p></noscript></div>` }));
}

// The roadmap to 1.0 (docs/roadmap.mjs), with the counts as they are in this build.
writeFileSync(join(site, 'roadmap.html'), shell({ title: 'Roadmap to 1.0', depth: 0, page: 'roadmap.html', scripts: ['assets/roadmap.js'], feedback: { source: 'docs/roadmap.mjs' },
  body: roadmapBody({ esc, repo, facts: { components: components.length, patterns: patterns.length, clauses: FRAMEWORK.length } }) }));

// Conformance: what has been tested for every component, automatically and by people, from each component.json. It
// states only what the tests and the recorded manual checks show, so it cannot claim more than has been done.
{
  const rows = [...components].sort((a, b) => a.name.localeCompare(b.name)).map((c) => {
    const done = MANUAL.filter(([key]) => c.ref.manual?.[key]).length;
    const [tag] = STATUS[c.status] ?? [''];
    return `<tr><th scope="row"><a href="components/${c.slug}.html#accessibility-tests">${esc(c.name)}</a></th><td><strong class="ggds-tag ${tag}">${esc(c.status)}</strong></td><td class="ggds-table__numeric">${AUTOMATED.length + c.ref.tests.length}</td><td class="ggds-table__numeric">${done} of ${MANUAL.length}</td></tr>`;
  }).join('\n');
  const tested = components.filter((c) => MANUAL.every(([key]) => c.ref.manual?.[key])).length;
  writeFileSync(join(site, 'conformance.html'), shell({ title: 'Accessibility conformance', depth: 0, page: 'conformance.html', current: 'Standards', toc: true, body: `
<h1>Accessibility conformance</h1>
<p class="ggds-lead ggds-measure">What has been tested for every GGDS component: automatically on every change, and by people. GGDS aims for WCAG 2.2 level AA.</p>
<div class="ggds-notice ggds-notice--warning"><p class="ggds-notice__title"><span class="ggds-visually-hidden">Warning:</span> GGDS does not yet claim conformance</p>
<p>${tested} of ${components.length} components have had every check by people. Until the external audit with disabled people is done (see <a href="research-plan.html">Testing with people</a>), this page is a record of testing, not a conformance report. A website built with GGDS must still be tested itself: see the <a href="service-standard.html#accessible">Service Standard</a>.</p></div>
<h2 id="automated">Tested automatically, on every change</h2>
<ul class="ggds-measure">${AUTOMATED.map((a) => `<li>${esc(a)}</li>`).join('')}<li>Each component's own behaviour tests, listed on its page.</li></ul>
<h2 id="components">Every component</h2>
<div class="ggds-table-wrap" role="region" aria-labelledby="conformance-caption" tabindex="0"><table class="ggds-table ggds-table--stack">
<caption class="ggds-table__caption" id="conformance-caption">Testing for each component</caption>
<thead><tr><th scope="col">Component</th><th scope="col">Status</th><th scope="col" class="ggds-table__numeric">Automated checks</th><th scope="col" class="ggds-table__numeric">Checks by people</th></tr></thead>
<tbody>${rows}</tbody></table></div>
<h2 id="test-plan">The checks by people</h2>
<p class="ggds-measure">The external audit tests every component's examples with each of these, with disabled people who use them every day, and records the result, date and tester in the component's <code>component.json</code> (<code>manual</code>), which updates this page.</p>
<ol class="ggds-measure">${MANUAL.map(([, label]) => `<li>${esc(label)}</li>`).join('')}</ol>
<p class="ggds-measure">For each, the tester completes the component's tasks on its examples and notes anything that stops them, slows them down or confuses them, against the WCAG 2.2 success criteria at levels A and AA. Found a problem? <a href="contribute.html">Tell us</a>.</p>` }));
}

// Example sites: example homepages in each institution's theme, built with GGDS, from docs/example-sites.json
if (EXAMPLES) {
  const index = writeAgencyPages({ siteDir: site, agencies, platformDirectory: dir, shell });
  writeFileSync(join(site, 'agencies', 'index.html'), shell({ title: index.title, depth: 1, body: `${index.body}\n${pager({ label: 'Patterns', href: '../patterns/index.html' }, null)}`, extraCss: index.extraCss, current: 'Make a website', noindex: true }));
  console.log(`docs: ${components.length} components, ${components.reduce((n, c) => n + c.examples.length, 0)} examples, ${themes.length} themes, ${agencies.length} example sites → ${site}`);
} else {
  console.log(agencies.length
    ? 'docs: agency example sites not built: the showcase is "What you can build" (GGDS_AGENCY_SITES=1 builds them)'
    : 'docs: no docs/example-sites.json; example sites skipped (pnpm run sync:examples)');
}

// Get started: an overview by role, and a guide for each role. Developers' guide is above; the others are
// docs/guides/*.html (a meta comment, then the body; links are relative to get-started/).
const ROLE_ICONS = { developers: 'code', designers: 'edit', content: 'document', 'service-owners': 'briefcase' };
const ROLES = [
  ['developers', 'Developers', 'Add GGDS to any website: plain HTML, React, Next.js, Vue, Svelte, Angular, Astro, Django, WordPress or Laravel.'],
  ['designers', 'Designers', 'Design from GGDS foundations, components and patterns, and test with the people who will use it.'],
  ['content', 'Content designers', 'Write pages people understand the first time, in the style every GGDS website shares.'],
  ['service-owners', 'Service owners', 'What adopting GGDS involves: what every website needs, what to ask suppliers for, and checks before launch.'],
];
/** Where GGDS is published: npm, PyPI and GitHub. */
function whereToGetIt(level = 2) {
  const links = [
    ['npm', 'https://www.npmjs.com/org/ggds', 'download', '<code>@ggds/css</code>, <code>js</code>, <code>themes</code>, <code>icons</code>, <code>react</code>, <code>astro</code> and <code>tokens</code>, for projects with a build step.'],
    ['PyPI', 'https://pypi.org/project/ggds-django/', 'download', '<code>ggds-django</code>: template tags, forms and Django admin, for Django.'],
    ['GitHub releases', `${repo}/releases/latest`, 'archive', `The <code>ggds</code> folder as a zip, for any website, and the WordPress theme. Version ${version}.`],
    ['GitHub repository', repo, 'code', 'The source code, problems people have reported, and how to contribute.'],
  ];
  return `<section aria-labelledby="get-it-h">
<h${level} id="get-it-h">Where to get GGDS</h${level}>
<ul class="ggds-card-grid ggds-card-grid--4 docs-roles-grid">${links.map(([t, h, ic, b]) => `
  <li class="ggds-card ggds-card--icon">${cardIcon(ic)}<h${level + 1} class="ggds-card__title"><a class="ggds-card__link" href="${h}">${t}</a></h${level + 1}><p class="ggds-card__body">${b}</p></li>`).join('')}
</ul>
</section>`;
}
// Get started: how to use GGDS on a website, from a local build.
{
  // People save this page on its own, so the banner's link to the register goes to the published documentation.
  const page = (components.find((c) => c.slug === 'page')?.examples[0]?.body ?? '')
    .replaceAll('href="../../register.html"', 'href="https://ghana-gds.github.io/ggds/register.html"');
  // The same starter page for each way of adding GGDS: only the two lines that load it differ.
  const ways = setups(version);
  const starter = (head) => `<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Apply for a licence | Example Agency</title>
${head}
</head>
<body>
${page}
</body>
</html>`;
  const cdnBase = 'https://cdn.jsdelivr.net/npm';
  mkdirSync(join(site, 'get-started'), { recursive: true });
  mkdirSync(join(site, 'assets', 'stack-logos'), { recursive: true });
  for (const key of Object.keys(STACK_LOGOS)) writeFileSync(join(site, 'assets', 'stack-logos', `${key}.svg`), stackLogoFile(key, STACK_LOGOS));
  writeFileSync(join(site, 'get-started', 'developers.html'), shell({ title: 'Get started as a developer', depth: 1, page: 'get-started/developers.html', current: 'Get started', body: `
<h1>Get started as a developer</h1>
<p class="ggds-lead ggds-measure">GGDS is plain HTML and CSS, so it works with whatever you build with: plain HTML, React and Next.js, Vue, Svelte, Angular, Astro, Django, WordPress, Laravel, or anything else that makes web pages. Try it in one minute below, then find your setup. New to GGDS? <a href=\"tutorial.html\">Start with the tutorial</a>.</p>
${withContents(`<div class="ggds-prose">
<h2 id="quick-start">Try it in one minute</h2>
<p>Copy this page, save it as <code>index.html</code> and open it in your browser. It loads GGDS from the jsDelivr CDN, so there is nothing to download or install, and it has every part a GGDS page needs: skip link, banner, header, content, footer and phone tab bar.</p>
<div class="ggds-button-group"><a class="ggds-button ggds-button--secondary" href="../examples/page/1-default.html">${withIcon('external', 'See what this page looks like')}</a></div>
<pre class="docs-code" tabindex="0" aria-label="Quick start page HTML"><code>${esc(starter(ways.cdn.head))}</code></pre>
<p>Change the name, sections and content to your own, then add more parts from <a href="../components/index.html">Components</a>: each one has the HTML to copy. Before the website goes live, <a href="#download-the-files">serve the files yourself</a>.</p>
</div>
${whereToGetIt()}
<div class="ggds-prose">
<h2 id="choose">Step 1: Find your setup</h2>
<p>Choose what your website is built with. Plain HTML websites follow steps 2 to 4 below; every framework has its own short section, with the same steps in its own words.</p>
</div>
<ul class="ggds-card-grid docs-stack-grid">${STACKS.map(([id, name, logo, text]) => `
  <li class="ggds-card ggds-card--icon docs-stack-card">${stackLogo(logo, '../')}<h3 class="ggds-card__title"><a class="ggds-card__link docs-stack-card__link" href="#${id}">${name}</a></h3><p class="ggds-card__body">${text}</p></li>`).join('')}
</ul>
<p class="docs-logo-credit">Framework logos are trademarks of their owners, shown to say GGDS works with them; they are not part of GGDS. Shapes from <a href="https://simpleicons.org/">Simple Icons</a>. Angular logo: <a href="https://angular.dev/press-kit">Google</a>, CC BY 4.0. Vue logo: <a href="https://github.com/vuejs/art">Evan You</a>, CC BY-NC-SA 4.0.</p>
<div class="ggds-prose">
<p>Just trying GGDS out? Use the <a href="#try-it-from-a-cdn">CDN</a>, or the <a href="#quick-start">one-minute page</a> above.</p>

<h2 id="add-the-files">Step 2: Add the files</h2>
<h3 id="try-it-from-a-cdn">From a CDN (quickest)</h3>
<p>Put these two lines in the <code>&lt;head&gt;</code> of each page. Nothing else is needed.</p>
<pre class="docs-code" tabindex="0" aria-label="CDN links"><code>${esc(ways.cdn.head.replace(/^ {2}/gm, ''))}</code></pre>
<p>Keep the exact version (<code>@${version}</code>) so your pages do not change when GGDS does. The CDN is for trying GGDS out and for prototypes. For a live government website, use the download or npm: then the website does not depend on another company’s service, and a strict Content Security Policy works without allowing another address.</p>
<p>If you do keep the CDN on a live website, add <code>integrity</code> and <code>crossorigin="anonymous"</code> to both lines, so the browser refuses a file that has been changed. The values for version ${version} are in <a href="${repo}/releases/download/v${version}/integrity.json"><code>integrity.json</code></a>, in the same release as the download: use the entries for <code>ggds.min.css</code> and <code>auto.js</code>.</p>

<h3 id="download-the-files">From the download (recommended for live websites)</h3>
<p>Download <code>ggds-${version}.zip</code> from the <a href="${repo}/releases/latest">latest GitHub release</a>. You do not need Node, npm or any build tools. The zip holds one <code>ggds</code> folder: copy it into your website as it is, then put these two lines in the <code>&lt;head&gt;</code> of each page:</p>
<pre class="docs-code" tabindex="0" aria-label="Download links"><code>${esc(ways.download.head.replace(/^ {2}/gm, ''))}</code></pre>
<div class="ggds-table-wrap" role="region" aria-labelledby="files-caption" tabindex="0"><table class="ggds-table ggds-table--stack">
<caption class="ggds-table__caption" id="files-caption">The files in the ggds folder</caption>
<thead><tr><th scope="col">File</th><th scope="col">What it is</th><th scope="col">Needed?</th></tr></thead>
<tbody>
<tr><td><code>ggds.min.css</code></td><td>All the styles, with the default theme. <code>ggds.css</code> is the same, readable</td><td>Yes</td></tr>
<tr><td><code>themes/&lt;theme&gt;.css</code></td><td>Your institution's theme</td><td>Only for a theme other than the default</td></tr>
<tr><td><code>auto.js</code></td><td>The small script, in one file: the phone menu, error summary, character count, password Show button, dialogs, sheets, the install card and the timeout warning</td><td>No. Every part works without it, except a dialog, a sheet, the install card or the timeout warning</td></tr>
<tr><td><code>core.min.css</code> and <code>components/</code></td><td>The same styles in parts, to load only what you use</td><td>No</td></tr>
</tbody></table></div>
<p>The files come from your own website, so a strict Content Security Policy (<code>style-src 'self'; script-src 'self'</code>) works without changes. The zip's <code>SHA256SUMS</code> file lets you check the download.</p>
<h3 id="install-from-npm">From npm</h3>
<p>The packages are in the <a href="https://www.npmjs.com/org/ggds"><code>@ggds</code> organisation on npm</a>, at version <code>${version}</code>, with provenance.</p>
<pre class="docs-code" tabindex="0" aria-label="Install command"><code>npm install @ggds/css @ggds/js
npm install @ggds/themes   # for an institution theme</code></pre>
<div class="ggds-table-wrap" role="region" aria-labelledby="packages-caption" tabindex="0"><table class="ggds-table ggds-table--stack">
<caption class="ggds-table__caption" id="packages-caption">The GGDS packages</caption>
<thead><tr><th scope="col">Package</th><th scope="col">What it is</th></tr></thead>
<tbody>
<tr><th scope="row"><a href="https://www.npmjs.com/package/@ggds/css"><code>@ggds/css</code></a></th><td>All the styles: <code>ggds.css</code>, or <code>core.css</code> and one file per component</td></tr>
<tr><th scope="row"><a href="https://www.npmjs.com/package/@ggds/themes"><code>@ggds/themes</code></a></th><td>The institution themes, one small file each</td></tr>
<tr><th scope="row"><a href="https://www.npmjs.com/package/@ggds/js"><code>@ggds/js</code></a></th><td>The optional script: phone menu, error summary, character count, password Show button, dialogs and timeout warning</td></tr>
<tr><th scope="row"><a href="https://www.npmjs.com/package/@ggds/tokens"><code>@ggds/tokens</code></a></th><td>The design tokens as CSS custom properties and JSON, and the theme colour checker</td></tr>
<tr><th scope="row"><a href="https://www.npmjs.com/package/@ggds/react"><code>@ggds/react</code></a></th><td>Page parts and form fields as React components, for React and Next.js</td></tr>
<tr><th scope="row"><a href="https://www.npmjs.com/package/@ggds/astro"><code>@ggds/astro</code></a></th><td>The page parts as Astro components</td></tr>
<tr><th scope="row"><a href="https://www.npmjs.com/package/@ggds/icons"><code>@ggds/icons</code></a></th><td>${iconCount} icons as SVG files, a sprite, JavaScript and JSON</td></tr>
</tbody></table></div>
<p>Load everything, or only the components you use, which keeps pages lighter:</p>
<pre class="docs-code" tabindex="0" aria-label="Stylesheet imports"><code>@import "@ggds/css/ggds.css";              /* everything */

/* or only what you use: */
@import "@ggds/css/core.css";              /* tokens and base styles */
@import "@ggds/css/components/header.css"; /* then one file per component */
@import "@ggds/css/components/footer.css";</code></pre>
<p>Start the optional script once, in your own script file:</p>
<pre class="docs-code" tabindex="0" aria-label="Script import"><code>import { initAll } from '@ggds/js';
initAll();

// or, to start it on every page without writing code:
import '@ggds/js/auto';</code></pre>
<p>Without a bundler, copy the files you need from <code>node_modules/@ggds/css/dist/</code>, <code>node_modules/@ggds/themes/dist/</code> and <code>node_modules/@ggds/js/dist/</code> into your website\u2019s static files.</p>
<p>Until version 1.0, a new minor version can change components. Keep to one minor version (<code>"@ggds/css": "~${version}"</code>), and read <a href="../changelog.html">What\u2019s new</a> before you update.</p>
<p>Before the website goes live, follow <a href="../performance.html">Fast pages</a>: caching, compression and loading only the components the website uses. Then run <code>npx @ggds/check https://your-address.gov.gh</code> to see what it still needs: page parts, accessibility, security headers, email domain and speed.</p>
<h2 id="start-from-a-page">Step 3: Start from a complete page</h2>
<p>A page with every required part: skip link, banner, header, content, footer and phone tab bar. It is the page from <a href="#quick-start">Try it in one minute</a>, loading the files from the download’s <code>ggds</code> folder. Change the name, sections and content to your own.</p>
<pre class="docs-code" tabindex="0" aria-label="Starter page HTML"><code>${esc(starter(ways.download.head))}</code></pre>
<p>Using the CDN? Keep the two CDN lines in place of the two <code>ggds/</code> lines. Using npm? Load the files the way your build tool does, as in <a href="#install-from-npm">From npm</a>.</p>

<h2 id="add-your-theme">Step 4: Add your theme</h2>
<p>Keep the default, or add your institution’s theme straight after the GGDS stylesheet. Find its name on <a href="../themes.html">Themes</a>, or make one from your own colour. Use the line for the way you added GGDS:</p>
<pre class="docs-code" tabindex="0" aria-label="Theme stylesheet"><code>&lt;!-- CDN --&gt;
&lt;link rel="stylesheet" href="${cdnBase}/@ggds/themes@${version}/dist/&lt;theme&gt;.css"&gt;

&lt;!-- Download --&gt;
&lt;link rel="stylesheet" href="ggds/themes/&lt;theme&gt;.css"&gt;

/* npm: last in your stylesheet */
@import "@ggds/themes/&lt;theme&gt;.css";</code></pre>
<p>Replace <code>&lt;theme&gt;</code> with your theme’s name, for example <code>csa</code>.</p>

${stacksSection({ code: (label, text) => `<pre class="docs-code" tabindex="0" aria-label="${esc(label)}"><code>${esc(text)}</code></pre>`, version, repo })}
${languagesSection()}
<h2>Next steps</h2>
<ul>
<li>Pick the parts you need from <a href="../components/index.html">Components</a>. Each page says when to use it and has the HTML to copy.</li>
<li>See what you can build in the <a href="../showcase/index.html">showcase</a>: services, accounts, open data, warnings, staff tools and phone-first pages, in any theme.</li>
${ifExamples('<li>See whole websites built with GGDS on the <a href="../agencies/index.html">example sites</a>.</li>')}
<li>Check what changed in <a href="../changelog.html">What\u2019s new</a>.</li>
</ul>
</div>`)}
${pager({ label: 'Get started', href: '../get-started.html' }, { label: 'Get started as a designer', href: 'designers.html' })}` }));
}

{
  const guideDir = join(root, 'docs', 'guides');
  const order = ROLES.map(([slug]) => slug);
  for (const [slug] of ROLES.slice(1)) {
    const g = meta(readFileSync(join(guideDir, `${slug}.html`), 'utf8'));
    const i = order.indexOf(slug);
    const [prevSlug, nextSlug] = [order[i - 1], order[i + 1]];
    const label = (x) => ({ label: `Get started as ${x === 'service-owners' ? 'a service owner' : x === 'content' ? 'a content designer' : `a ${x.slice(0, -1)}`}`, href: `${x}.html` });
    writeFileSync(join(site, 'get-started', `${slug}.html`), shell({ title: g.data.title, depth: 1, page: `get-started/${slug}.html`, current: 'Get started',
      feedback: { source: `docs/guides/${slug}.html` },
      body: `<h1>${esc(g.data.title)}</h1>\n${forExamples(g.body).replaceAll('${version}', version).replace(/^\s*(<p class="ggds-lead[^"]*">[\s\S]*?<\/p>)?([\s\S]*)$/, (_, lead = '', rest) => `${lead}\n${withContents(`<div class="ggds-prose">\n${rest}\n</div>`)}`)}\n${pager(prevSlug ? label(prevSlug) : null, nextSlug ? label(nextSlug) : { label: 'Foundations', href: '../foundations.html' })}` }));
  }
  writeFileSync(join(site, 'get-started.html'), shell({ title: 'Get started', depth: 0, page: 'get-started.html', current: 'Get started', body: `
<h1>Get started</h1>
<p class="ggds-lead ggds-measure">GGDS is the shared way to build Government of Ghana websites: the styles, page parts and guidance that make every one look familiar, work on low-cost phones and slow networks, and be usable by everyone. Start with the guide for your role.</p>
<ul class="ggds-card-grid ggds-card-grid--4 docs-roles-grid">${ROLES.map(([slug, label, text]) => `
  <li class="ggds-card ggds-card--icon">${cardIcon(ROLE_ICONS[slug])}<h2 class="ggds-card__title"><a class="ggds-card__link" href="get-started/${slug}.html">${label}</a></h2><p class="ggds-card__body">${text}</p></li>`).join('')}
</ul>
<p class="ggds-measure">${withIcon('building', '<strong>Need a whole website?</strong>')} <a href="builder.html">Make your website</a>: give your institution's details and download a complete government website, ready to put online, in about five minutes.</p>
<p class="ggds-measure">${withIcon('globe', '<strong>On WordPress?</strong>')} <a href="wordpress.html">GGDS for WordPress</a>: the GGDS theme for a new website, and GGDS Switch to turn an existing one into a GGDS website, with undo.</p>
<p class="ggds-measure">${withIcon('lightbulb', '<strong>New to GGDS?</strong>')} <a href="get-started/tutorial.html">Follow the tutorial</a>: set GGDS up from a CDN, the download or npm, then build a page and a sign-in form, in about 20 minutes.</p>
${whereToGetIt()}
<h2>What GGDS gives you</h2>
<ul class="ggds-measure">
<li><a href="foundations.html">Foundations</a>: colours with measured contrast, type and spacing, as tokens.</li>
<li><a href="themes.html">Themes</a>: your institution's colour, in the same places on every website.</li>
<li><a href="components/index.html">Components</a>: ${components.length} page parts, each with guidance, live examples, code and accessibility tests.</li>
<li><a href="patterns/index.html">Patterns</a>: whole tasks, such as asking for information or showing search results.</li>
<li><a href="showcase/index.html">Showcase</a>: different things you can build with GGDS, in any institution\u2019s theme.</li>
${ifExamples('<li><a href="agencies/index.html">Example sites</a>: complete government websites built with GGDS.</li>')}
</ul>
<h2>Principles</h2>
<ol class="ggds-measure">
<li><strong>Start with what people need to do.</strong> Most visitors come to do one task. Make it easy to find and finish.</li>
<li><strong>Design for the phone in people’s hands.</strong> Low-cost Android phones, slow and costly data, bright sun.</li>
<li><strong>Everyone can use it.</strong> WCAG 2.2 AA is the minimum, and testing with disabled people is part of the work.</li>
<li><strong>Plain words.</strong> Write so people understand the first time, in English or their own language.</li>
<li><strong>Familiar and trustworthy.</strong> Every government website works the same way, so people know it is official.</li>
<li><strong>Works without extras.</strong> Every part works without JavaScript, on any website technology, under strict security settings.</li>
</ol>
${pager(null, { label: 'Get started as a developer', href: 'get-started/developers.html' })}` }));

  // The tutorial, and its pages as live demos (examples/tutorial/), from the same templates (docs/tutorial.mjs).
  writeFileSync(join(site, 'get-started', 'tutorial.html'), shell({ title: 'Tutorial: build a page and a sign-in form', depth: 1, page: 'get-started/tutorial.html', current: 'Get started', toc: true, extraCss: ['../assets/themes/themes.css'],
    feedback: { source: 'docs/tutorial.mjs' },
    body: `${tutorialBody({ esc, version, repo, themes, defaultName: themes.find((t) => t.slug === DEFAULT_THEME).name })}\n${pager({ label: 'Get started as a developer', href: 'developers.html' }, { label: 'Foundations', href: '../foundations.html' })}` }));
  const demoDir = join(site, 'examples', 'tutorial');
  mkdirSync(demoDir, { recursive: true });
  const demo = setups(version).demo;
  for (const [file, text] of Object.entries({ ...tutorialFiles(demo), ...demoPlaceholders(demo) })) writeFileSync(join(demoDir, file), text);
  // The first page again in a few ready-made themes, for step 6.
  // The live React example (packages/react/demo, built by pnpm run build:react).
  const reactDemo = join(root, 'packages', 'react', 'demo-dist');
  if (existsSync(reactDemo)) cpSync(reactDemo, join(site, 'examples', 'react'), { recursive: true });
  for (const slug of demoThemes) {
    const themed = { ...demo, head: `${demo.head}\n  <link rel="stylesheet" href="../../assets/themes/${slug}.css">` };
    writeFileSync(join(demoDir, `index-${slug}.html`), tutorialFiles(themed)['index.html']);
  }
}

// What's new: CHANGELOG.md, as a page. The newest two minor versions (and Unreleased) are on changelog.html; older
// ones are on changelog-earlier.html, so the page stays inside its weight budget as releases are added. The
// Versions list at the top of both names every version and links to wherever it is.
{
  const md = readFileSync(join(root, 'CHANGELOG.md'), 'utf8');
  const inline = mdInline;
  const versionId = (h) => (/^Version (\S+)/.test(h) ? `v${h.match(/^Version (\S+)/)[1].replace(/\./g, '-')}` : slugify(h));
  const minorOf = (h) => { const m = /^Version (\d+)\.(\d+)/.exec(h); return m ? Number(m[1]) * 1000 + Number(m[2]) : Infinity; };
  const sections = []; // { id, title, minor, html: [] }
  let list = false, cur = null, para = [];
  const push = (x) => cur?.html.push(x);
  // Lines next to each other make one paragraph, as in Markdown (CHANGELOG.md wraps its long paragraphs).
  const endPara = () => { if (para.length) { push(`<p>${inline(para.join(' '))}</p>`); para = []; } };
  for (const line of md.split('\n').slice(1)) {
    if (!/^\S/.test(line) || /^(- |#)/.test(line)) endPara();
    if (/^- /.test(line)) { if (!list) { push('<ul>'); list = true; } push(`<li>${inline(line.slice(2).replace(/\s*<!--[\s\S]*?-->\s*$/, ''))}</li>`); continue; }
    if (list) { push('</ul>'); list = false; }
    if (/^## /.test(line)) { const t = line.slice(3); cur = { id: versionId(t), title: t, minor: minorOf(t), html: [`<h2 id="${versionId(t)}">${inline(t)}</h2>`] }; sections.push(cur); }
    else if (/^### /.test(line)) push(`<h3>${inline(line.slice(4))}</h3>`);
    else if (line.trim()) para.push(line.trim());
  }
  endPara();
  if (list) push('</ul>');
  const minors = [...new Set(sections.map((x) => x.minor).filter(Number.isFinite))].sort((a, b) => b - a);
  const keepFrom = minors[1] ?? minors[0] ?? 0;
  const recent = sections.filter((x) => x.minor >= keepFrom), earlier = sections.filter((x) => x.minor < keepFrom);
  const where = (x) => (earlier.includes(x) ? 'changelog-earlier.html' : 'changelog.html');
  const versionsNav = (here) => `<nav class="docs-versions" aria-labelledby="docs-versions-h"><h2 class="docs-versions__h" id="docs-versions-h">Versions</h2>
<ul class="docs-versions__list">${sections.map((x) => `<li><a href="${where(x) === here ? '' : where(x)}#${x.id}">${esc(x.title)}</a></li>`).join('')}</ul></nav>`;
  const body = (list) => list.flatMap((x) => x.html).join('\n');
  writeFileSync(join(site, 'changelog.html'), shell({ title: 'What’s new', depth: 0, page: 'changelog.html', body: `<h1>What’s new</h1>
${versionsNav('changelog.html')}
${withContents(`<div class="ggds-prose">\n${body(recent)}\n${earlier.length ? `<p><a href="changelog-earlier.html">Earlier versions, ${esc(earlier.at(-1).title.replace(/ \(.*$/, ''))} to ${esc(earlier[0].title.replace(/ \(.*$/, ''))}</a></p>` : ''}\n</div>`)}` }));
  if (earlier.length) writeFileSync(join(site, 'changelog-earlier.html'), shell({ title: 'What’s new: earlier versions', depth: 0, page: 'changelog.html', body: `<h1>What’s new: earlier versions</h1>
<p class="docs-lead">The changes in each version before ${esc(recent.filter((x) => Number.isFinite(x.minor)).at(-1)?.title.replace(/ \(.*$/, '') ?? 'these')}. The newer ones are in <a href="changelog.html">What’s new</a>.</p>
${versionsNav('changelog-earlier.html')}
${withContents(`<div class="ggds-prose">\n${body(earlier)}\n</div>`)}` }));
}

// Homepage, written last so it can report what the build produced.
{
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(join(d, f.name)) : [join(d, f.name)]));
  const all = walk(site).filter((f) => f.endsWith('.html'));
  const exampleCount = components.reduce((n, c) => n + c.examples.length, 0);
  const sitePages = all.filter((f) => /[\\/]agencies[\\/]/.test(f)).length;
  const kb = (f) => Math.round(readFileSync(f).length / 1024);
  const jsKb = Math.round(readdirSync(join(site, 'assets', 'js')).filter((f) => f.endsWith('.js')).reduce((n, f) => n + readFileSync(join(site, 'assets', 'js', f)).length, 0) / 1024 * 10) / 10;
  writeFileSync(join(site, 'assets', 'home.css'), homeCss(themes));
  // What GGDS has built: the ministry's website and its agencies' (the example sites show each one).
  const hubSite = agencies.find((a) => a.profile.modules.hub);
  const hubName = hubSite ? `${hubSite.profile.identity.legalName} (${hubSite.profile.identity.shortName})` : '';
  // Screenshots of a few example sites (docs/screenshots/, made by pnpm run screenshots), each linked to its site.
  const shotDir = join(root, 'docs', 'screenshots');
  const shots = EXAMPLES && existsSync(shotDir)
    ? readdirSync(shotDir).filter((f) => f.endsWith('.jpg')).sort()
      .map((f) => ({ file: f, a: agencies.find((x) => x.slug === f.replace(/^\d+-/, '').replace(/\.jpg$/, '')) })).filter((s) => s.a)
    : [];
  // A screenshot as a <picture>: AVIF, else WebP, else the JPEG (scripts/images.mjs makes the copies), with its real
  // width and height so the page does not move as it loads. copyShot copies whichever of the three exist.
  const shotFormats = (file) => ['avif', 'webp'].filter((ext) => existsSync(join(shotDir, file.replace(/\.jpg$/, `.${ext}`))));
  const copyShot = (file) => {
    mkdirSync(join(site, 'assets', 'screenshots'), { recursive: true });
    for (const f of [file, ...shotFormats(file).map((ext) => file.replace(/\.jpg$/, `.${ext}`))]) copyFileSync(join(shotDir, f), join(site, 'assets', 'screenshots', f));
  };
  const shotPicture = (file, base, cls) => {
    const { width, height } = jpegSize(readFileSync(join(shotDir, file)));
    const src = `${base}assets/screenshots/${file}`;
    const sources = shotFormats(file).map((ext) => `<source srcset="${src.replace(/\.jpg$/, `.${ext}`)}" type="image/${ext}">`).join('');
    return `<picture>${sources}<img class="${cls}" src="${src}" alt="" width="${width}" height="${height}" loading="lazy" decoding="async"></picture>`;
  };
  for (const s of shots) copyShot(s.file);

  // The agency website starter (docs/starter.mjs): a whole website to download. Written to site/starter/ as the
  // live preview, with the GGDS files in ggds/, then zipped as one folder for the download.
  const starterZip = `ggds-agency-starter-${version}.zip`;
  {
    const write = (dir) => {
      for (const [path, text] of Object.entries(starterFiles({ version, theme: DEFAULT_THEME }))) {
        mkdirSync(dirname(join(dir, path)), { recursive: true });
        writeFileSync(join(dir, path), text);
      }
      mkdirSync(join(dir, 'ggds', 'themes'), { recursive: true });
      copyFileSync(join(root, 'packages', 'css', 'dist', 'ggds.min.css'), join(dir, 'ggds', 'ggds.min.css'));
      for (const f of readdirSync(join(root, 'packages', 'js', 'dist')).filter((f) => f.endsWith('.js'))) copyFileSync(join(root, 'packages', 'js', 'dist', f), join(dir, 'ggds', f));
      for (const f of readdirSync(join(root, 'packages', 'themes', 'dist')).filter((f) => f.endsWith('.css'))) copyFileSync(join(root, 'packages', 'themes', 'dist', f), join(dir, 'ggds', 'themes', f));
      for (const f of ['LICENSE', 'LICENSE.md']) copyFileSync(join(root, f), join(dir, f));
    };
    write(join(site, 'starter'));
    // The live preview only (not the download): a bar at the top and bottom of every page, the way back to the
    // documentation, as on the showcase. Its styles are the exit bar's own (docs/exit-bar.css, written as
    // starter-preview.css above), so the starter itself looks exactly as it does when downloaded.
    const bar = (where) => `<nav class="docs-exit docs-exit--${where}" aria-label="${where === 'top' ? 'Preview of the agency website starter' : 'Leave the preview'}">
  <div class="ggds-container docs-exit__inner">
    <p class="docs-exit__text"><strong>Preview</strong> of the agency website starter, built with GGDS. ${esc(STARTER.name)} is made up.</p>
    <ul class="docs-exit__links">
      <li><a href="../index.html">Back to GGDS documentation</a></li>
      <li><a href="../showcase/index.html">Showcase</a></li>
      <li><a href="../downloads/${starterZip}" download>Download this website</a></li>
    </ul>
  </div>
</nav>`;
    for (const f of readdirSync(join(site, 'starter')).filter((f) => f.endsWith('.html'))) {
      const file = join(site, 'starter', f);
      let html = readFileSync(file, 'utf8');
      html = replaceOnce(html, '<link rel="stylesheet" href="assets/site.css">', '<link rel="stylesheet" href="assets/site.css">\n  <link rel="stylesheet" href="../assets/starter-preview.css">', `starter/${f}`);
      html = replaceOnce(html, '<a class="ggds-skip-link" href="#main">Skip to main content</a>\n', `<a class="ggds-skip-link" href="#main">Skip to main content</a>\n${bar('top')}\n`, `starter/${f}`);
      html = replaceOnce(html, '</footer>\n', `</footer>\n${bar('bottom')}\n`, `starter/${f}`);
      writeFileSync(file, exitHost(html, `starter/${f}`));
    }
    // The download: the same files in one folder, "ggds-agency-starter", zipped with no machine-specific details.
    const stage = join(root, '.starter-build');
    rmSync(stage, { recursive: true, force: true });
    write(join(stage, 'ggds-agency-starter'));
    mkdirSync(join(site, 'downloads'), { recursive: true });
    const walkFiles = (d) => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walkFiles(join(d, f.name)) : [join(d, f.name)])).sort();
    // Written here, not with the zip command, which Windows does not have; deflated, as zip -9 would.
    writeFileSync(join(site, 'downloads', starterZip), makeZip(Object.fromEntries(walkFiles(join(stage, 'ggds-agency-starter'))
      .map((f) => [relative(stage, f).split('\\').join('/'), readFileSync(f)])), { deflate: (b) => deflateRawSync(b, { level: 9 }) }));
    rmSync(stage, { recursive: true, force: true });
  }
  // The website builder (docs/builder.mjs, docs/builder.js): the starter as an institution's own website, made in the
  // browser. Its code is the starter's own, copied into assets/builder/ (docs/starter-bundle.mjs); the GGDS files
  // it puts in the zip are the preview's, listed in assets/builder/files.json.
  {
    const dir = join(site, 'assets', 'builder');
    rmSync(dir, { recursive: true, force: true });
    for (const [file, text] of Object.entries(starterModules())) {
      mkdirSync(dirname(join(dir, file)), { recursive: true });
      writeFileSync(join(dir, file), text);
    }
    copyFileSync(join(root, 'docs', 'builder.js'), join(dir, 'builder.js'));
    writeFileSync(join(dir, 'builder.css'), BUILDER_CSS);
    const starterDir = join(site, 'starter');
    const walkFiles = (d) => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walkFiles(join(d, f.name)) : [join(d, f.name)])).sort();
    const ggdsFiles = [...walkFiles(join(starterDir, 'ggds')), join(starterDir, 'LICENSE'), join(starterDir, 'LICENSE.md')].map((f) => relative(starterDir, f).split('\\').join('/'));
    writeFileSync(join(dir, 'files.json'), `${JSON.stringify({ base: '../../starter/', files: ggdsFiles })}\n`);
    writeFileSync(join(site, 'ggds-site.schema.json'), `${JSON.stringify(SITE_SCHEMA, null, 2)}\n`);
    writeFileSync(join(site, 'builder.html'), shell({ title: 'Make your website', depth: 0, current: 'Make a website', extraCss: ['assets/builder/builder.css'], scripts: ['assets/builder/builder.js'], feedback: { source: 'docs/builder.mjs' },
      body: builderBody({ themes, defaultTheme: DEFAULT_THEME, starterZip, version }) }));
  }
  const starterKb = Math.round(readFileSync(join(site, 'downloads', starterZip)).length / 1024);
  const starterSection = (base) => `<section class="docs-starter" aria-labelledby="starter-h">
<div class="docs-starter__text">
<p class="docs-starter__kicker">${icon('download', 'ggds-icon ggds-icon--sm')} Make a whole website</p>
<h2 id="starter-h">Your institution's website, in five minutes</h2>
<p class="ggds-measure">Give your institution's name, address, contact details and colour, and choose what it needs. You get a complete website: a homepage, services, an application from start to confirmation, a complaint form, news, publications, jobs, about and contact pages, search, and the accessibility, privacy and disclaimer pages. It also has the pages the Government Digital Presence Framework asks for: leadership and structure, a Client Service Charter, Right to Information, procurement, laws and an archive. It comes with the server settings for security and speed, a guide to putting it online on any hosting, and the framework’s registers and forms, ready to fill in.</p>
<div class="ggds-button-group">
<a class="ggds-button ggds-with-icon" href="${base}builder.html"><span>Make your website</span>${icon('arrow-right')}</a>
<a class="ggds-button ggds-button--secondary ggds-with-icon" href="${base}starter/index.html"><span>See an example</span>${icon('arrow-right')}</a>
</div>
<p class="docs-starter__small">Plain HTML, GGDS ${version}, under a strict Content Security Policy. Or <a href="${base}downloads/${starterZip}" download>download the example, ${esc(STARTER.name)} (ZIP, ${starterKb} KB)</a>, or run <code>npx @ggds/create</code>.</p>
</div>
</section>`;

  // What you can build: the showcase first (six kinds of government product, docs/showcase.mjs), then the example
  // websites. A showcase's screenshot is docs/screenshots/showcase-<slug>.jpg (pnpm run screenshots).
  const scShot = (slug) => existsSync(join(shotDir, `showcase-${slug}.jpg`)) ? `showcase-${slug}.jpg` : '';
  // A showcase as a tile: its first page in a browser window (or a phone), which scrolls through the whole page when
  // pointed at or focused, with what it is built from sliding up. base: the path to the site's root.
  const compName = Object.fromEntries(components.map((c) => [c.slug, c.name]));
  const showcaseTile = (sc, base, href) => `
  <li class="docs-showcase__item">
    <a class="docs-showcase__link" href="${href}">
      <span class="docs-showcase__frame docs-showcase__frame--${sc.slug}${sc.phone ? ' docs-showcase__frame--phone' : ''}">
        <span class="docs-showcase__bar" aria-hidden="true"><span class="docs-showcase__dots"></span><span class="docs-showcase__address">${esc(sc.org)}</span></span>
        <span class="docs-showcase__screen">${scShot(sc.slug) ? shotPicture(scShot(sc.slug), base, 'docs-showcase__img') : `<span class="docs-showcase__placeholder">${icon(sc.icon, 'ggds-icon ggds-icon--xl')}</span>`}</span>
        <span class="docs-showcase__peek" aria-hidden="true"><span class="docs-showcase__peek-pages">${sc.pages.length} ${sc.pages.length === 1 ? 'page' : 'pages'}</span> ${sc.uses.slice(0, 4).map(([, label]) => `<span class="docs-showcase__chip">${esc(label)}</span>`).join('')}</span>
      </span>
      <span class="docs-showcase__kind">${icon(sc.icon, 'ggds-icon ggds-icon--sm')} ${esc(sc.name)}</span>
      <span class="docs-showcase__name">${esc(sc.title)}</span>
    </a>
    <p class="docs-showcase__summary">${esc(sc.summary)}</p>
  </li>`;
  const common = SHOWCASES.filter((sc) => sc.common);
  const more = SHOWCASES.filter((sc) => !sc.common);
  // Each showcase's colour, for its tile (the site allows no style attributes).
  writeFileSync(join(site, 'assets', 'showcase-tiles.css'), `${SHOWCASES.map((sc) => `.docs-showcase__frame--${sc.slug} { --docs-sc: ${sc.colour}; }`).join('\n')}\n`);
  const inUse = `
<section class="docs-home-section" aria-labelledby="built-h">
<div class="docs-section-head"><h2 id="built-h">What you can build</h2><a href="showcase/index.html">${withIcon('arrow-right', 'See the showcase', true)}</a></div>
<p class="ggds-lead ggds-measure">The things government institutions build again and again, made with GGDS: first their website, as the redesigned government websites are built, then online services, payments, tracking, bookings, accounts, staff tools, and jobs and tenders. Point at one to see the whole page.</p>
<p class="ggds-measure">Each template works in any institution’s theme, including MoCDTI’s and each of its agencies’: open one and choose the theme at the top.</p>
<h3 class="docs-showcase__group">Built most often</h3>
<ul class="docs-showcase ggds-scroll-row docs-scroll-row">${common.map((sc) => showcaseTile(sc, '', `showcase/${sc.pages[0].file}`)).join('')}
</ul>
<h3 class="docs-showcase__group">More examples</h3>
<ul class="docs-showcase docs-showcase--more ggds-scroll-row docs-scroll-row">${more.map((sc) => showcaseTile(sc, '', `showcase/${sc.pages[0].file}`)).join('')}
</ul>
<p class="docs-shots__note">Every organisation, person and figure in the showcase is made up.</p>
${EXAMPLES && hubSite ? `<div class="docs-section-head docs-section-head--sub"><h3>And websites for real institutions</h3><a href="agencies/index.html">${withIcon('arrow-right', `See all ${agencies.length} example sites`, true)}</a></div>
<p class="ggds-measure">${agencies.length} example sites: a website for the ${esc(hubName)} and for ${agencies.length - 1} of its agencies. Each has its own colour, sections and common tasks, and shares everything else. They are examples, not the institutions’ live websites.</p>
${shots.length ? `<ul class="docs-shots docs-shots--small">${shots.map(({ file, a }) => `
  <li class="docs-shots__item"><a class="docs-shots__link" href="agencies/${a.slug}.html">
    ${shotPicture(file, '', 'docs-shots__img')}
    <span class="docs-shots__name">${esc(a.profile.identity.legalName)}</span>
  </a></li>`).join('')}
</ul>` : ''}` : ''}
</section>`;
  for (const sc of SHOWCASES) if (scShot(sc.slug)) copyShot(scShot(sc.slug));
  // The showcase pages, each in its own colour, and the showcase's own page in the documentation.
  {
    const dir = join(site, 'showcase');
    mkdirSync(join(site, 'assets', 'showcase'), { recursive: true });
    for (const [slug, css] of Object.entries(showcaseThemes())) writeFileSync(join(site, 'assets', 'showcase', `${slug}.css`), css);
    for (const p of showcasePages(themes)) {
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, p.file), shell({ title: p.title, depth: 1, body: exitHost(p.body, `showcase/${p.file}`), bare: true, bareCss: ['assets/starter-preview.css'], noindex: true, bodyClass: p.app ? 'ggds-app' : '', extraCss: [...(p.app ? ['../assets/ggds-app.css'] : []), '../assets/showcase/showcase.css', `../assets/showcase/${p.sc.slug}.css`], scripts: ['assets/showcase/showcase.js'] }));
    }
    writeFileSync(join(site, 'assets', 'showcase', 'showcase.css'), showcaseCss());
    copyFileSync(join(root, 'docs', 'showcase.js'), join(site, 'assets', 'showcase', 'showcase.js'));
    for (const [file, text] of Object.entries(showcaseFiles())) writeFileSync(join(dir, file), text);
    const byName = Object.fromEntries(components.map((c) => [c.slug, c]));
    // Each example's code on its own page, so the showcase page stays light.
    for (const sc of SHOWCASES) {
      writeFileSync(join(dir, `code-${sc.slug}.html`), shell({ title: `The HTML of ${sc.name.toLowerCase()}`, depth: 1, current: 'Make a website', noindex: false,
        crumbs: [{ label: 'Showcase', href: 'index.html' }], body: `
<h1>The HTML of “${esc(sc.title)}”</h1>
<p class="ggds-lead ggds-measure">What goes inside <code>&lt;main&gt;</code> on each page of ${esc(sc.name.toLowerCase())}. The skip link, banner, header and footer around it are on the <a href="../components/page.html">page template</a>. Switch any block to JSX for React.</p>
<p><a class="ggds-with-icon" href="${sc.pages[0].file}"><span>Open the example</span>${icon('arrow-right')}</a></p>
${sc.pages.map((pg) => `<h2 id="${pg.file.replace('.html', '')}">${esc(pg.title)} <span class="sc-muted">(${pg.file})</span></h2>
<pre class="docs-code" tabindex="0" aria-label="HTML of ${esc(pg.title)}"><code>${esc(`${pg.band ?? ''}${pg.body}`.trim())}</code></pre>`).join('\n')}
${pager({ label: 'All showcases', href: 'index.html' }, null)}` }));
    }
    writeFileSync(join(dir, 'index.html'), shell({ title: 'Showcase: what you can build', depth: 1, current: 'Make a website', crumbs: [], extraCss: ['../assets/showcase-tiles.css'], body: `
<h1>What you can build with GGDS</h1>
<p class="ggds-lead ggds-measure">${SHOWCASES.length} kinds of government product, starting with the ${common.length} that institutions build most often, each made from GGDS components and tokens. Open one, resize the window, use it with a keyboard or a screen reader: it is a real page.</p>
<p class="ggds-measure">Each has its own colour, and works in every institution’s theme: choose MoCDTI or any of its agencies at the top of the page. The same template, in the same place, in your institution’s colour. See all the colours on <a href="../themes.html">Themes</a>.</p>
<p class="ggds-measure">Every organisation, person, number and figure here is made up. The pages add only a little layout of their own, written with GGDS tokens: you can read it in <a href="../assets/showcase/showcase.css">showcase.css</a>.</p>
${starterSection('../')}
${[['Built most often', common], ['More examples', more]].map(([group, list]) => `
<h2 id="${slugify(group)}">${group}</h2>
${list.map((sc) => `<section class="docs-scx" aria-labelledby="sc-${sc.slug}">
<h3 class="docs-scx__title" id="sc-${sc.slug}">${esc(sc.name)}: ${esc(sc.title)}</h3>
<div class="docs-scx__grid">
<ul class="docs-showcase docs-showcase--single">${showcaseTile(sc, '../', sc.pages[0].file)}</ul>
<div class="docs-scx__info">
<h4>Built from</h4>
<p>${sc.uses.filter(([slug]) => byName[slug]).map(([slug, label]) => `<a href="../components/${slug}.html">${esc(label)}</a>`).join(', ')}${sc.patterns?.length ? `; patterns: ${sc.patterns.map(([slug, label]) => `<a href="../patterns/${slug}.html">${esc(label)}</a>`).join(', ')}` : ''}.</p>
<h4>Behind it, your team still builds</h4>
<ul>${sc.behind.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
<h4>Pages</h4>
<ol>${sc.pages.map((pg) => `<li><a href="${pg.file}">${esc(pg.title)}</a></li>`).join('')}</ol>
<p><a class="ggds-with-icon" href="code-${sc.slug}.html">${icon('code')}<span>The HTML of ${sc.pages.length === 1 ? 'its page' : `its ${sc.pages.length} pages`}, to copy</span></a></p>
</div>
</div>
</section>`).join('\n')}`).join('\n')}
</ul>` }));
  }
  // The two section pages the menu added: Standards (the framework first) and Make a website. Cards, as on the
  // homepage, each with what it is for in a sentence.
  const hubCards = (list) => `<ul class="ggds-card-grid">${list.map(([t, h, ic, b]) => `
  <li class="ggds-card ggds-card--icon">${cardIcon(ic)}<h2 class="ggds-card__title"><a class="ggds-card__link" href="${h}">${t}</a></h2><p class="ggds-card__body">${b}</p></li>`).join('')}
</ul>`;
  writeFileSync(join(site, 'standards.html'), shell({ title: 'Standards', depth: 0, page: 'standards.html', current: 'Standards', body: `
<h1>Standards</h1>
<p class="ggds-lead ggds-measure">What a government website and service must do, and how GGDS helps you do it: the Office of the President’s framework, the Service Standard, and how to buy, run and test what you build.</p>
${frameworkHome(icon).replace('docs-home-section docs-starter', 'docs-starter docs-standards__lead').replace('<h2 id="framework-h">Ready for the framework’s first progress return</h2>', '<h2 id="framework-h"><a href="framework.html">Government Digital Presence Framework</a></h2>').replace(/(<p class="docs-starter__kicker">.*?<\/svg>) The Government Digital Presence Framework/, '$1 Start here')}
${hubCards([
    ['Prepare your first return', 'first-return.html', 'document-check', 'Answer questions and get the progress return due by 31 March 2027, a plan and your registers, in Word and Excel.'],
    ['Service Standard', 'service-standard.html', 'success', 'What every GGDS service must meet before it goes online, and how to show it does.'],
    ['Social media and digital presence', 'digital-presence.html', 'megaphone', 'Official accounts: who runs them, verification, two-step sign-in, a crisis and the personal-account disclaimer.'],
    ['Maturity model', 'maturity-model.html', 'trending-up', 'The framework’s five levels, from Foundational to Optimised, and what GGDS gives at each.'],
    ['Buying a website or service', 'buying.html', 'briefcase', 'What to ask a supplier for, so what you buy meets the framework and you own it.'],
    ['Accessibility conformance', 'conformance.html', 'accessibility', 'What has been tested for every component, automatically and by people.'],
    ['Testing with people', 'research-plan.html', 'users', 'How GGDS is tested with disabled people, and how to test your own service.'],
  ])}` }));
  writeFileSync(join(site, 'make-a-website.html'), shell({ title: 'Make a website', depth: 0, page: 'make-a-website.html', current: 'Make a website', extraCss: ['assets/showcase-tiles.css', 'assets/home.css'], scripts: ['assets/home.js'], body: `
<h1>Make a website</h1>
<p class="ggds-lead ggds-measure">Make a new government website in minutes, switch the WordPress website you have, start from one of the examples, or build your own with the code.</p>
${starterSection('')}
${hubCards([
    ['Switch your WordPress website', 'wordpress.html', 'refresh', 'GGDS Switch turns the WordPress website you have into a GGDS website, with a security check, and undo.'],
    ['Use GGDS with a page builder', 'page-builders.html', 'plus', 'Add the official banner, header, footer and other GGDS parts to a website you cannot move to GGDS.'],
    [EXAMPLES ? 'Example sites' : 'See what you can build', EXAMPLES ? 'agencies/index.html' : 'showcase/index.html', 'monitor', 'Services, payments, tracking, bookings, registers, accounts and staff tools, made with GGDS, in every institution’s theme.'],
    ['Build it with code', 'get-started/developers.html', 'code', 'HTML, React, Next.js, Astro, Django and more: install GGDS and use its components in your own website.'],
  ])}
${inUse}
${seeItWork({ src: 'showcase/apply-start.html', title: 'Apply for a fishing licence: an example GGDS service page' })}` }));
  // The homepage (0.7.0): the statement and two buttons beside a phone in the app frame, so the page shows what
  // 0.7.0 makes; the four routes under it; what is new in 0.7.0, each with a drawing; who GGDS is for, beside the
  // trotro-stop scene; then the three sections 0.6.2 had (Try it, What is GGDS?, the framework). The map of the 16
  // regions keeps its own page, regions.html, linked from the hero and the footer (D16). The phone is a picture made
  // of plain elements: decorative (aria-hidden), nothing in it can be focused, and it is hidden on small phones,
  // where the words and the routes come first. The drawings show only while they are switched on (docs/spots.mjs).
  const days = Math.ceil((Date.parse('2027-03-31T23:59:59Z') - Date.now()) / 86400000);
  const R = loadRegions(join(root, 'docs', 'map'), { details: REGION_DETAILS });
  const drawingCount = (() => {
    const f = join(root, 'packages', 'illustrations', 'dist', 'illustrations.json');
    if (!existsSync(f)) return 0;
    const d = JSON.parse(readFileSync(f, 'utf8'));
    return Array.isArray(d) ? d.length : Object.keys(d.illustrations ?? d).length;
  })();
  const art = (name, ground = 'paper') => (drawingsOn ? spot(root, name, { ground }) : '');
  const scene = (name, alt) => {
    if (!drawingsOn) return '';
    const svg = readFileSync(join(root, 'docs', 'illustrations', 'scenes', `${name}.svg`), 'utf8').trim()
      .replace(' xmlns="http://www.w3.org/2000/svg"', '')
      .replace('<svg ', `<svg role="img" aria-label="${esc(alt)}" focusable="false" `);
    return `<figure class="docs-spot docs-spot--scene docs-for__scene">${svg}</figure>`;
  };
  const phoneRow = (drawing, title, hint) => `<span class="docs-phone__row">${art(drawing, 'white')}<span class="docs-phone__rowtext"><span class="docs-phone__rowtitle">${title}</span><span class="docs-phone__rowhint">${hint}</span></span>${icon('chevron-right', 'docs-phone__icon')}</span>`;
  const phone = `<div class="docs-hero__phone" aria-hidden="true">
<div class="docs-phone">
<div class="docs-phone__screen">
<span class="docs-phone__banner">An official website of the Government of Ghana</span>
<span class="docs-phone__bar"><span class="docs-phone__logo"></span><span class="docs-phone__name">Example Agency</span><span class="docs-phone__lang">${icon('globe', 'docs-phone__icon')}EN</span></span>
<span class="docs-phone__body">
<span class="docs-phone__ask">What do you need today?</span>
<span class="docs-phone__search">${icon('search', 'docs-phone__icon')}<span>Search, for example ‘licence’</span></span>
${phoneRow('01-mobile-money', 'Pay a fee', 'Mobile money or card')}
${phoneRow('02-id-card', 'Renew a licence', 'With your Ghana Card')}
${phoneRow('09-feedback', 'Make a complaint', 'Get a number to follow it up')}
</span>
<span class="docs-phone__tabs">${[['home', 'Home', true], ['search', 'Search'], ['payment', 'Pay'], ['phone', 'Call us'], ['menu', 'More']].map(([ic, t, on]) => `<span class="docs-phone__tab${on ? ' docs-phone__tab--on' : ''}">${icon(ic, 'docs-phone__icon')}<span>${t}</span></span>`).join('')}</span>
</div>
</div>
</div>`;
  const NEW = [
    ['12-mobile-network', 'Works like an app on a phone', 'An app bar at the top, the same five tabs at the bottom, and sheets that rise for Call us and Language. From tablets, the header shows as before.', 'components/app-bar.html', 'The app frame'],
    ['08-signpost', drawingCount ? `${drawingCount} drawings, free to use` : 'Drawings, free to use', 'Moments in a service, the 16 regions and the first scenes, drawn for Ghana, in their own package: @ggds/illustrations.', 'components/illustration.html', 'The drawings'],
    ['21-government-it', 'Faster pages', 'The stylesheet is smaller than in 0.6.2 (11.7 KB with gzip, from 12.1 KB) though it holds more, and the script is one 3.6 KB file.', 'performance.html', 'Fast pages'],
    ['03-form', 'New parts for whole tasks', `Steps as a list, search with suggestions, chips, stories, list filters and rows: ${components.length} components in all.`, 'components/index.html', 'Every component'],
  ];
  const FOR = [
    ['users', 'People using government services', 'The same steps on every government website, so what you learn on one works on all of them, on any phone and any connection.'],
    ['government', 'Ministries, departments and agencies', 'Ready-made pages for what the framework asks of a website, and a complete website in about five minutes.'],
    ['code', 'Developers and suppliers', 'Plain HTML and CSS, with React, Astro, Django and WordPress versions that give exactly the same markup, checked on every change.'],
  ];
  writeFileSync(join(site, 'index.html'), shell({ title: 'Home', depth: 0, scripts: ['assets/home.js'], lead: `<section class="docs-hero docs-hero--070" aria-labelledby="home-h1">
<div class="ggds-container docs-hero__grid docs-hero__grid--phone">
<div class="docs-hero__text">
<p class="docs-hero__purpose">The design system for Government of Ghana websites</p>
<h1 class="docs-display" id="home-h1">Build government websites people can trust</h1>
<p class="docs-lead">Tested page parts, their code, and guidance on using them, for ministries, departments, agencies and their suppliers. Free, and made for any phone and any connection.</p>
<p class="docs-hero__new"><a href="changelog.html"><span class="docs-hero__newtag">New</span> 0.7.0: government websites that work like an app<span class="docs-arrow" aria-hidden="true"> →</span></a></p>
<div class="docs-hero__actions">
<a class="ggds-button ggds-button--large" href="make-a-website.html">Make a website</a>
<a class="ggds-button ggds-button--secondary ggds-button--large" href="get-started/developers.html">Build with code</a>
</div>
<p class="docs-hero__regions"><a href="regions.html">Government websites serve people in all 16 regions<span class="docs-arrow" aria-hidden="true"> →</span></a></p>
</div>
${phone}
</div>
</section>
<nav class="docs-band docs-band--routes" aria-labelledby="home-routes">
<div class="ggds-container">
<h2 class="docs-label" id="home-routes">Start here</h2>
<ul class="docs-routes docs-routes--row">${[
    ['Build with code', 'get-started/developers.html', 'From a CDN link, the download or npm.'],
    ['Make a website', 'make-a-website.html', 'A complete website in about five minutes.'],
    ['Find a component', 'components/index.html', `${components.length}, each with an example, code and tests.`],
    ['Follow a pattern', 'patterns/index.html', `${patterns.length} tasks, such as asking for an address.`],
  ].map(([t, h, d]) => `<li><a class="docs-routes__link" href="${h}">${t}<span class="docs-arrow" aria-hidden="true">→</span></a><p>${d}</p></li>`).join('')}</ul>
</div>
</nav>
<section class="docs-band docs-band--new" aria-labelledby="home-new">
<div class="ggds-container">
<div class="docs-new__head">
<p class="docs-hero__purpose">GGDS ${version}</p>
<h2 class="docs-h2" id="home-new">New in ${version}</h2>
<p class="docs-lead">Government websites that work like an app on your phone, with drawings made for Ghana and less to download.</p>
</div>
<ul class="docs-new">${NEW.map(([d, t, b, h, l]) => `
<li class="docs-new__item">${art(d)}<h3 class="docs-new__title">${t}</h3><p>${b}</p><p class="docs-new__link"><a href="${h}">${l}<span class="docs-arrow" aria-hidden="true"> →</span></a></p></li>`).join('')}
</ul>
<ul class="docs-next"><li><a href="changelog.html">Everything new in ${version}, and what to do</a></li></ul>
</div>
</section>
<section class="docs-band docs-band--for" aria-labelledby="home-for">
<div class="ggds-container docs-for">
<div class="docs-for__head">
<h2 class="docs-h2" id="home-for">One way of doing things, on every government website</h2>
<p class="docs-lead">Someone checking a service at a trotro stop should find it works the way the last government website did.</p>
${scene('05-bus-stop', 'A school student and a man in a wheelchair wait at a trotro stop, each using a phone. A minibus is parked beside the shelter.')}
</div>
<ul class="docs-for__list">${FOR.map(([ic, t, b]) => `
<li><span class="docs-for__icon">${icon(ic, 'docs-for__svg')}</span><h3 class="docs-new__title">${t}</h3><p>${b}</p></li>`).join('')}
</ul>
</div>
</section>
<section class="docs-band" aria-labelledby="home-dev">
<div class="ggds-container docs-split">
<div class="docs-split__head">
<h2 class="docs-h2" id="home-dev" tabindex="-1">Try it in two lines</h2>
<p>GGDS is plain HTML and CSS, so it works with whatever you build with. Put these two lines in the <code>&lt;head&gt;</code> of a page, then copy any component’s HTML.</p>
</div>
<div class="docs-split__body">
<pre class="docs-code" tabindex="0" aria-label="Add GGDS from a CDN"><code>${esc(`<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@ggds/css@${version}/dist/ggds.min.css">\n<script type="module" src="https://cdn.jsdelivr.net/npm/@ggds/js@${version}/dist/auto.js"></script>`)}</code></pre>
<p class="docs-measure">Then copy a <a href="components/button.html">button</a> or a <a href="components/field.html">text input</a>. For a live government website, use the download or npm instead.</p>
<ul class="docs-next"><li><a href="get-started/developers.html">All the ways to add GGDS</a></li></ul>
</div>
</div>
</section>
<section class="docs-band" aria-labelledby="home-what">
<div class="ggds-container">
<div class="docs-split docs-split--what">
<div class="docs-split__head">
<h2 class="docs-h2" id="home-what">What is GGDS?</h2>
<p>A free, shared set of building blocks, so someone who has used one government website can use them all.</p>
</div>
<div class="docs-split__body">
<dl class="docs-figures"><div><dt>Components, ready-made parts</dt><dd class="docs-figures__value">${components.length}</dd></div><div><dt>Patterns, whole tasks</dt><dd class="docs-figures__value">${patterns.length}</dd></div><div><dt>Icons</dt><dd class="docs-figures__value">${iconCount}</dd><dd class="docs-figures__sub">on a 24 px grid</dd></div><div><dt>Framework clauses</dt><dd class="docs-figures__value">${FRAMEWORK.length}</dd><dd class="docs-figures__sub">what GGDS gives for each</dd></div></dl>
</div>
</div>
<dl class="docs-qa docs-qa--cols">
<div><dt>Do I have to use it?</dt><dd>Not yet: GGDS is a draft. NITA plans to make it official guidance at version 1.0, after independent testing with disabled people. Websites for ${themes.length} institutions, MoCDTI and its agencies, are being built with it.</dd></div>
<div id="licence"><dt>What does it cost?</dt><dd>Nothing. GGDS code is free to use, change and share under the Apache-2.0 licence. The national flag, the coat of arms and institutions’ logos are not part of the licence: use them only as their owners allow.</dd></div>
<div><dt>Who maintains it, and how can I help?</dt><dd>The National Information Technology Agency (NITA). Anyone can contribute: report a problem, share evidence or propose a component.</dd></div>
</dl>
<ul class="docs-next"><li><a href="get-started.html">Get started with GGDS</a></li><li><a href="contribute.html">Contribute to GGDS</a></li></ul>
</div>
</section>
<section class="docs-band docs-band--deadline" aria-labelledby="home-framework">
<div class="ggds-container docs-split">
<div class="docs-split__head">
<h2 class="docs-h2" id="home-framework">Ready for the framework’s first progress return</h2>
${days > 0 ? `<div data-days-until="2027-03-31"><p class="docs-count"><span class="docs-count__n" data-days>${days}</span><span class="docs-count__unit"> ${days === 1 ? 'day' : 'days'}</span></p>
<p class="docs-count__note">until each institution’s first progress return is due, on <strong>31 March 2027</strong> (H2.2 E).</p></div>` : ''}
</div>
<div class="docs-split__body">
<p class="docs-measure">The Office of the President’s Government Digital Presence Framework sets what every government website and official account must do. From January 2027 each institution assesses itself against it. GGDS gives you the pages, evidence and forms it asks of a website.</p>
<p class="docs-small docs-measure">GGDS cannot make an institution compliant on its own: naming officers, training and reporting are its own work.</p>
<ul class="docs-next"><li><a href="framework.html">The framework, and what GGDS gives for each of its ${FRAMEWORK.length} clauses</a></li></ul>
</div>
</div>
</section>`, body: '' }));
  // The regions: the map of the 16 regions and the list of them, on a page of their own (the homepage's type, for the
  // map's styles), then the sources of what it says: only what is published.
  writeFileSync(join(site, 'regions.html'), shell({ title: 'The 16 regions', depth: 0, home: true, scripts: ['assets/regions.js'], feedback: { source: 'docs/regions.mjs' }, lead: regionsHero(R), body: '' }));
  docsGenerated.home = () => mapCss(R);
  writeFileSync(join(site, 'region-sources.html'), shell({ title: 'Sources for the regions', depth: 0, page: 'region-sources.html', crumbs: [], body: regionSourcesBody(R) }));
  if (R.details) {
    mkdirSync(join(site, 'regions'), { recursive: true });
    for (const r of R.regions) if (r.drawing) copyFileSync(join(root, 'docs', 'map', 'drawings', r.drawing), join(site, 'regions', r.drawing));
  }
}

// Search (0.6.2): the index in two levels, read from the built pages (docs/search-index.mjs), a page that searches it
// with docs/search.js, and an A to Z of every page for browsers without JavaScript. The example sites' own pages and
// the showcase's made-up service screens are left out.
{
  const { titles, body, list } = searchIndex(site, indexedPages(site), JSON.parse(readFileSync(join(root, 'docs', 'search-synonyms.json'), 'utf8')));
  writeFileSync(join(site, 'assets', 'search-titles.json'), titles);
  writeFileSync(join(site, 'assets', 'search-index.json'), body);
  const az = list.sort((a, b) => a.title.localeCompare(b.title)).map((d) => `<li><a href="${d.url}">${esc(d.title)}</a> <span class="docs-search__section">${d.c}</span></li>`).join('\n');
  writeFileSync(join(site, 'search.html'), shell({ title: 'Search', depth: 0, scripts: ['assets/search.js'], body: `
<h1>Search</h1>
<form class="docs-search" action="search.html" method="get" role="search">
  <label class="docs-search__label" for="search-q">Search the GGDS documentation</label>
  <p class="docs-search__hint" id="search-q-hint">Ghanaian letters work with or without their marks: ɔ, ɛ and ŋ, or o, e and n.</p>
  <div class="docs-search__row">
    <input class="docs-sitesearch__input" id="search-q" name="q" type="search" enterkeyhint="search" autocomplete="off" spellcheck="false" aria-describedby="search-q-hint">
    <button class="docs-sitesearch__button" type="submit">Search</button>
  </div>
</form>
<div class="docs-search__found">
<h2 id="results" hidden>Results</h2>
<p class="docs-search__status" id="search-status" role="status"></p>
<ol class="docs-results docs-results--page" id="search-results" hidden></ol>
</div>
<div class="docs-search__browse" id="search-all">
<h2 id="every-page">Every page, A to Z</h2>
<ul class="docs-search__az">
${az}
</ul>
</div>` }));
}

for (const f of ['docs.js', 'search.js', 'icons.js', 'theme-builder.js', 'home.js', 'theme-pref.js', 'regions.js', 'catalogue.js', 'previews.js', 'roadmap.js']) copyFileSync(join(root, 'docs', f), join(site, 'assets', f));

// The documentation's stylesheets (see DOCS_CSS), and each documentation page pointed at its type's file.
{
  for (const [type, file] of Object.entries(DOCS_CSS)) {
    const css = stripCss(DOCS_PARTS[type].map((part) => docsSource(`css/${part}.css`)).join('\n'));
    writeFileSync(join(site, 'assets', file), `${css}${docsGenerated[type] ? `${docsGenerated[type]()}\n` : ''}`);
  }
  // The index pages loaded docs-base.css (base.css alone) until they had their own part (0.6.2): kept, so the old
  // address still works.
  writeFileSync(join(site, 'assets', 'docs-base.css'), stripCss(docsSource('css/base.css')));
  const walkHtml = (d) => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walkHtml(join(d, f.name)) : f.name.endsWith('.html') ? [join(d, f.name)] : []));
  for (const file of walkHtml(site)) {
    const html = readFileSync(file, 'utf8');
    const links = html.match(/<link rel="stylesheet" href="(?:\.\.\/)*assets\/docs\.css">/g) ?? [];
    if (!links.length) continue;
    if (links.length > 1) throw new Error(`docs: ${file} links docs.css ${links.length} times`);
    const url = relative(site, file).split('\\').join('/');
    const type = docsType(url);
    if (type !== 'page') writeFileSync(file, html.replace(links[0], links[0].replace('assets/docs.css', `assets/${DOCS_CSS[type]}`)));
  }
}

// Page not found: GitHub Pages serves site/404.html for any address it does not have. Written after the search index,
// so it is not a search result. Then the spot drawings, which go into finished pages, only when they are switched on
// (docs/illustrations/sign-off.json, or ILLUSTRATIONS=1 for one build): docs/spots.mjs.
writeFileSync(join(site, '404.html'), shell({ title: 'Page not found', depth: 0, noindex: true, body: notFoundBody() }));
placeSpots({ root, site, on: drawingsOn });
// 404.html is served at any missing address, at any depth, so its links start from the site's root (/ggds/).
writeFileSync(join(site, '404.html'), rootRelative(readFileSync(join(site, '404.html'), 'utf8')));
