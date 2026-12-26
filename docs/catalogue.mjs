// The documentation's index pages (0.6.2): filter chips and cards with a small live preview. The markup is here; the
// behaviour is docs/catalogue.js, loaded only on the pages that use it. Written for the components index (stage 5) and
// the patterns index (stage 6) alike: every chip, count and card comes from GGDS's own metadata, passed in.
import { esc } from './parts.mjs';

/**
 * The filter chips: toggle buttons in rows. Any chip in a row matches, and every row must match. id: a short prefix
 * for the panel's ids. noun: [one, many] ("component", "components"). rows: [[label, [[name, text, count], …]], …],
 * where name is the plain word an item lists in data-filters, and the address (#name) when it is the only filter on.
 * The panel and its count are in the HTML from the start, invisible until the script is ready, so nothing moves when
 * it arrives; without JavaScript they are not shown (docs/css/index.css). On phones the rows fold behind a button.
 * byName: { example, finds }, a "Filter by name" box above the chips, where close spellings count (the example
 * misspelling and what it finds are shown as its hint). Each item's name is its data-name.
 */
export const filterPanel = ({ id, heading, noun, total, rows, byName = null }) => `<div class="docs-filters" id="${id}" data-noun="${noun.join('|')}" data-pending>
<div class="docs-filters__head">
<h2 class="docs-filters__h" id="${id}-h">${esc(heading)}</h2>
<button class="docs-filters__toggle" type="button" aria-expanded="false" aria-controls="${id}-rows">Show filters<span class="docs-filters__on"></span></button>
</div>
${byName ? `<div class="docs-filters__name">
<label class="docs-filters__namelabel" for="${id}-name">Filter by name</label>
<p class="docs-filters__hint" id="${id}-namehint">Close spellings count: \u201c${esc(byName.example)}\u201d finds ${esc(byName.finds)}.</p>
<input class="docs-filters__input" id="${id}-name" type="text" autocomplete="off" spellcheck="false" aria-describedby="${id}-namehint">
</div>
` : ''}<div class="docs-filters__rows" id="${id}-rows">
${rows.map(([label, chips], i) => `<div class="docs-filters__row" role="group" aria-labelledby="${id}-r${i}"><p class="docs-filters__label" id="${id}-r${i}">${esc(label)}</p><div class="docs-filters__chips">${chips.map(([name, text, n]) => `<button class="docs-chip" type="button" aria-pressed="false" data-filter="${name}">${esc(text)} <span class="docs-chip__n">${n}</span></button>`).join('')}</div></div>`).join('\n')}
</div>
</div>
<div class="docs-filters__foot" id="${id}-foot" data-pending>
<p class="docs-filters__count" role="status">${total} ${total === 1 ? noun[0] : noun[1]} shown</p>
<button class="docs-filters__clear" type="button" hidden>Clear filters</button>
</div>`;

/**
 * One card. With a preview, the box is drawn only from 48rem when scripts run (docs/css/index.css), at a fixed
 * height, and shows the name until docs/previews.js puts the preview in it; it is inert and hidden from assistive
 * technology, and the card's link, stretched over the whole card, carries the name. Phones get a compact list with no
 * preview box, and no preview is fetched there. Without a preview (patterns), the card is text, and uses: the
 * components it uses, as links (HTML), which is why only cards with a preview stretch their link.
 * filters: the words the chips match.
 */
export const catalogueCard = ({ name, href, summary, status, filters, preview = null, uses = '' }) => `<li class="docs-card${preview ? ' docs-card--shot' : ''}" data-filters="${filters.join(' ')}" data-name="${esc(name)}">
<h3 class="docs-card__title"><a class="docs-card__link" href="${href}">${esc(name)}</a></h3>
<p class="docs-card__summary">${esc(summary)}</p>
${status ? `<p class="docs-card__status"><span class="docs-card__sr">Status: </span>${esc(status)}</p>\n` : ''}${uses ? `<p class="docs-card__uses">${uses}</p>\n` : ''}${preview ? `<div class="docs-card__shot" aria-hidden="true" inert><span class="docs-card__name">${esc(name)}</span><div class="docs-card__page" data-preview="${preview}"></div></div>\n` : ''}</li>`;

/**
 * A strip of small screens, side by side (the journey strip on each pattern page): a list of links, each to the
 * example lower on the page, above it a picture of that page, inert and hidden from assistive technology, filled in by
 * docs/previews.js from the page's bundle when the strip comes near the screen. The strip scrolls sideways with
 * scroll-snap; Previous and Next (in the page from the start, invisible until the script is ready, not shown without
 * it) and the arrow keys move one screen. label: the scroll region's name, which must differ from the section's
 * heading. items: [{ key, title, href }].
 */
export const journeyStrip = ({ label, bundle, items }) => `<div class="docs-journey__scroller" role="region" aria-label="${esc(label)}" tabindex="0" data-previews="${bundle}" data-preview-group>
<ul class="docs-journey__list">
${items.map((it) => `<li class="docs-journey__item">
<div class="docs-journey__screen" aria-hidden="true" inert><span class="docs-journey__name">${esc(it.title)}</span><div class="docs-journey__page" data-preview="${it.key}"></div></div>
<a class="docs-journey__link" href="${it.href}">${esc(it.title)}</a>${it.note ? `<span class="docs-journey__note">${esc(it.note)}</span>` : ''}
</li>`).join('\n')}
</ul>
</div>
<div class="docs-journey__nav" data-pending><button class="docs-journey__button" type="button" data-dir="-1">Previous<span class="docs-journey__sr"> screen</span></button><button class="docs-journey__button" type="button" data-dir="1">Next<span class="docs-journey__sr"> screen</span></button></div>`;
