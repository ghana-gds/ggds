// The page-not-found page (site/404.html), which GitHub Pages serves for any address it does not have: what
// happened, a search form that goes to the search page (so it works without JavaScript), and the main sections.
// Its drawing, the signpost, is added only when the drawings are switched on (docs/spots.mjs).
import { docsSections } from './chrome.mjs';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The body of 404.html, written at the top of site/ (depth 0). */
export const notFoundBody = () => `
<h1>Page not found</h1>
<p class="ggds-lead ggds-measure">If you typed the address, check it is right. If you followed a link, the page may have moved: search for it, or start from one of the main sections.</p>
<form class="docs-notfound__search" role="search" aria-label="Search the documentation" action="search.html" method="get">
<label class="docs-notfound__label" for="docs-nf-q">Search the GGDS documentation</label>
<div class="docs-notfound__row">
<input class="docs-sitesearch__input" id="docs-nf-q" name="q" type="search" autocomplete="off" spellcheck="false">
<button class="docs-sitesearch__button" type="submit">Search</button>
</div>
</form>
<div class="ggds-prose">
<h2 id="sections">The main sections</h2>
<ul>
${[...docsSections(''), { label: 'The homepage', href: 'index.html' }].map((s) => `<li><a href="${s.href}">${esc(s.label)}</a></li>`).join('\n')}
</ul>
</div>`;
