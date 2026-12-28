// The documentation site's own frame (0.6.2, Direction A): the masthead and the footer. Docs classes only, so
// nothing here is mistaken for a GGDS component: a government website builds its header and footer from
// docs/parts.mjs (ggds-header, ggds-footer), which this file never touches. The masthead's phone menu is a
// <details>, so it works without JavaScript; GGDS's header gains a search slot and a no-JavaScript menu in 0.7.0.

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The six sections and Contribute, each with its own page. Every page marks its section: "page" on the section's own page. */
export const docsSections = (base) => [
  { label: 'Get started', href: `${base}get-started.html` },
  { label: 'Make a website', href: `${base}make-a-website.html` },
  { label: 'Components', href: `${base}components/index.html` },
  { label: 'Patterns', href: `${base}patterns/index.html` },
  { label: 'Foundations', href: `${base}foundations.html` },
  { label: 'Standards', href: `${base}standards.html` },
  { label: 'Contribute', href: `${base}contribute.html` },
];

const navList = (sections, current, title) => `<ul class="docs-nav__list">${sections.map((s) => `<li><a class="docs-nav__link" href="${s.href}"${s.label === current ? ` aria-current="${s.label === title ? 'page' : 'true'}"` : ''}>${esc(s.label)}</a></li>`).join('')}</ul>`;

/**
 * The masthead: the flag's colours as one thin line, the name, the draft status, the search field and the menu.
 * search: false on the search page itself, which has its own field (the Search component's page keeps this one).
 */
export function docsMasthead({ base, version, current = '', title = '', search = true }) {
  const sections = docsSections(base);
  return `<header class="docs-masthead">
<div class="ggds-container docs-masthead__row">
<div class="docs-id">
<a class="docs-brand" href="${base}index.html"><span class="docs-brand__mark" aria-hidden="true">GGDS</span><span class="docs-brand__name">Ghana Government Design System</span><span class="ggds-visually-hidden">, home</span></a>
<a class="docs-draft" href="${base}versions.html">Draft ${esc(version)}<span class="ggds-visually-hidden">: what this means</span></a>
</div>
${search ? `<form class="docs-sitesearch" role="search" aria-label="Site search" action="${base}search.html" method="get">
<label class="ggds-visually-hidden" for="docs-q">Search GGDS</label>
<input class="docs-sitesearch__input" id="docs-q" name="q" type="search" placeholder="Search, for example ‘button’" autocomplete="off" spellcheck="false">
<button class="docs-sitesearch__button" type="submit">Search</button>
</form>
` : ''}<details class="docs-menu">
<summary class="docs-menu__button">Menu</summary>
<nav class="docs-nav docs-nav--phone" aria-label="Main">${navList(sections, current, title)}</nav>
</details>
</div>
<nav class="docs-nav docs-nav--wide" aria-label="Main"><div class="ggds-container">${navList(sections, current, title)}</div></nav>
</header>`;
}

/** The 16 regions, in alphabetical order, none emphasised. */
export const REGIONS = ['Ahafo', 'Ashanti', 'Bono', 'Bono East', 'Central', 'Eastern', 'Greater Accra', 'North East', 'Northern', 'Oti', 'Savannah', 'Upper East', 'Upper West', 'Volta', 'Western', 'Western North'];

/**
 * The footer: what GGDS is, the regions and languages it serves equally, then every group of links the site has
 * had (groups: [{ label, href, links: [{ label, href }] }]), and the licence.
 */
export function docsFooter({ base, version, groups }) {
  const regions = `${REGIONS.slice(0, -1).join(', ')} and ${REGIONS.at(-1)}`;
  return `<footer class="docs-footer">
<div class="ggds-container docs-footer__main">
<div class="docs-footer__about">
<p class="docs-footer__name"><span class="docs-brand__mark" aria-hidden="true">GGDS</span> Ghana Government Design System</p>
<p>Ready-made styles and page parts for Government of Ghana websites, maintained by the National Information Technology Agency (NITA).</p>
<p class="docs-footer__place">Government of Ghana websites serve people in <a href="${base}regions.html">all 16 regions</a>: ${regions}.</p>
<p class="docs-footer__langs">English is the official language. GGDS’s own words are ready to be translated into Dagbani, Ewe, Ga, Hausa and Twi by people who speak them, and more of Ghana’s languages can be added. <a href="${base}get-started/developers.html#languages">Languages in GGDS</a></p>
</div>
<nav class="docs-footer__nav" aria-label="Footer">
${groups.map((g, i) => `<div class="docs-footer__col"><h2 class="docs-footer__heading" id="docs-f${i}"><a href="${g.href}">${esc(g.label)}</a></h2><ul aria-labelledby="docs-f${i}">${g.links.map((l) => `<li><a href="${l.href}">${esc(l.label)}</a></li>`).join('')}</ul></div>`).join('\n')}
</nav>
</div>
<div class="ggds-container docs-footer__bar">
<p>© 2026 Ghana Government Design System. <a href="${base}index.html#licence">Code licence: Apache-2.0</a>.</p>
<p>GGDS ${esc(version)}, a draft.</p>
</div>
</footer>`;
}
