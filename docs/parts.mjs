// GGDS page parts as HTML strings: the canonical markup of the banner, header, hero, footer and tab bar, used by
// the documentation site and the agency evidence pages. The component examples in packages/html show the same
// markup.

export const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Icons come from @ggds/icons through @ggds/astro, so the documentation and the Astro components draw the same ones.
import { icon } from '../packages/astro/icons.mjs';
export { icon };

export function banner({ unofficial, shortName, host, addressNote = '', registerHref }) {
  const text = unofficial ? `This copy is not the official ${esc(shortName)} website` : 'An official website of the Government of Ghana';
  const address = !host
    ? `The ${esc(shortName)} has not confirmed its official address yet.`
    : unofficial
      ? `The official ${esc(shortName)} website is <strong>${esc(host)}</strong>${esc(addressNote)}.`
      : `The official address of this website is <strong>${esc(host)}</strong>.`;
  return `<section class="ggds-banner${unofficial ? ' ggds-banner--unofficial' : ''}" aria-label="Official government website">
  <details class="ggds-banner__details ggds-container">
    <summary class="ggds-banner__summary"><span class="ggds-banner__mark" aria-hidden="true"></span>${unofficial ? '' : '<span class="ggds-banner__short" aria-hidden="true">Official government website</span>'}<span class="ggds-banner__text">${text}</span> <span class="ggds-banner__toggle">How to tell</span></summary>
    <div class="ggds-banner__content">
      <div class="ggds-banner__item"><p class="ggds-banner__heading">Check the address</p><p>${address} Most government websites end in <strong>.gov.gh</strong>, but some official websites do not.${registerHref ? ` You can check it in the <a href="${esc(registerHref)}">register of official government websites</a>.` : ''}</p></div>
      <div class="ggds-banner__item"><p class="ggds-banner__heading">A padlock is not proof</p><p>A padlock or <strong>https://</strong> before the address means your connection to the website is private. It does not show who runs the website.</p></div>
      <div class="ggds-banner__item"><p class="ggds-banner__heading">We will never ask for your PIN</p><p>Government officials will never ask for your PIN, password or mobile money code, by phone, by SMS or on a website.</p></div>
    </div>
  </details>
</section>`;
}

/** The skip link, first on every page: matches packages/html/components/skip-link/examples/1-default.html. */
export function skipLink() {
  return '<a class="ggds-skip-link" href="#main">Skip to main content</a>';
}

/** The phase banner: matches packages/html/components/phase-banner/examples/1-beta.html. text is an HTML string. */
export function phaseBanner({ tag = 'Beta', text }) {
  return `<div class="ggds-phase-banner">
  <p class="ggds-container ggds-phase-banner__content">
    <strong class="ggds-phase-banner__tag">${esc(tag)}</strong>
    <span class="ggds-phase-banner__text">${text}</span>
  </p>
</div>`;
}

/** The institution's mark: its approved logo, the coat-of-arms mark in the header, or its initials in a round badge elsewhere. */
export function mark({ logo, alt = '', initials, size = 44, cls = 'ggds-header__logo' }) {
  if (logo) return `<img class="${cls}" src="${esc(logo)}" alt="${esc(alt)}" width="${size}" height="${size}">`;
  if (cls === 'ggds-header__logo') return `<span class="ggds-header__mark" aria-hidden="true"></span>`;
  return `<span class="ggds-header__monogram" aria-hidden="true">${esc(initials)}</span>`;
}

export function header({ name, country, logo = '', nav, current, navId = 'ggds-header-nav', home = '/', search, badge = '', mark = true, actions = '', shortName = '' }) {
  const items = nav.map((n) => `<li class="ggds-header__item">
        <a class="ggds-header__link" href="${esc(n.href)}"${n.href === current ? ' aria-current="page"' : ''}>${esc(n.label)}</a>
      </li>`).join('\n      ');
  const searchId = `${navId}-search`;
  const searchInputId = `${navId}-search-input`;
  const searchPanel = search ? `
  <div class="ggds-header__search-panel" id="${searchId}" hidden>
    <div class="ggds-container ggds-header__search-inner">
      <form class="ggds-search" role="search" action="${esc(search)}" method="get">
        <label class="ggds-visually-hidden" for="${searchInputId}">Search this website</label>
        ${icon('search', 'ggds-search__icon')}
        <input class="ggds-search__input" id="${searchInputId}" type="search" name="q">
        <button class="ggds-button ggds-search__button" type="submit">Search</button>
      </form>
    </div>
  </div>` : '';
  return `<header class="ggds-header">
  <div class="ggds-container ggds-header__inner">
    <a class="ggds-header__identity" href="${esc(home)}">
      ${logo || (mark ? '<span class="ggds-header__mark" aria-hidden="true"></span>' : '')}
      <span class="ggds-header__text">
        <span class="ggds-header__name${name.length > 45 ? ' ggds-header__name--long' : ''}">${shortName ? `<span class="docs-name-full">${esc(name)}</span><span class="docs-name-short" aria-hidden="true">${esc(shortName)}</span>` : esc(name)}</span>
        <span class="ggds-visually-hidden"> – home</span>
      </span>
    </a>${badge ? `
    <span class="docs-header-badge">${badge}</span>` : ''}
    <nav class="ggds-header__nav" id="${navId}" aria-label="Main">
      <ul class="ggds-header__list">
        ${items}
      </ul>
    </nav>
    <div class="ggds-header__actions">
      ${search ? `<button type="button" class="ggds-button ggds-button--icon ggds-header__search" aria-label="Search" aria-expanded="false" aria-controls="${searchId}"></button>` : ''}${actions}
      <button type="button" class="ggds-button ggds-button--quiet ggds-button--small ggds-header__menu-button" aria-controls="${navId}" aria-expanded="false" hidden>
        <span class="ggds-header__menu-glyphs" aria-hidden="true">
          <span class="ggds-header__icon ggds-header__icon--menu"></span>
          <span class="ggds-header__icon ggds-header__icon--close"></span>
        </span>
        <span class="ggds-header__menu-labels">
          <span class="ggds-header__menu-label ggds-header__menu-label--open">Menu</span>
          <span class="ggds-header__menu-label ggds-header__menu-label--close">Close</span>
        </span>
      </button>
    </div>
  </div>${searchPanel}
</header>`;
}

/**
 * The hero: one headline, at most one lead line, the search and action links; the seal of Ghana beside the text on a
 * homepage (seal: its URL; decorative). purpose is no longer shown. tasks (a labelled list) and art (a drawing beside
 * the text) are deprecated and still render for 0.6 pages: use links and seal.
 */
export function hero({ home = false, hub = false, title, lede, search, links = [], tasksLabel = 'Common tasks:', tasks = [], seal = '', art = '', artDecorative = true }) {
  const searchForm = search ? `
      <form class="ggds-search" action="${esc(search.action)}" method="get" role="search">
        <label class="ggds-visually-hidden" for="hero-q">${esc(search.label)}</label>
        ${icon('search', 'ggds-search__icon')}
        <input class="ggds-search__input" id="hero-q" name="q" type="search" required minlength="2" enterkeyhint="search" autocomplete="off"${search.placeholder ? ` placeholder="${esc(search.placeholder)}"` : ''}>
        <button class="ggds-button ggds-search__button" type="submit">Search</button>
      </form>` : '';
  const linkList = links.length ? `
      <ul class="ggds-hero__links">
        ${links.map((l) => `<li><a class="ggds-hero__link" href="${esc(l.href)}">${esc(l.label)}</a></li>`).join('\n        ')}
      </ul>` : '';
  const taskList = tasks.length ? `
      <p class="ggds-hero__tasks-label" id="hero-tasks">${esc(tasksLabel)}</p>
      <ul class="ggds-hero__tasks" aria-labelledby="hero-tasks">
        ${tasks.map((t) => `<li><a class="ggds-hero__task" href="${esc(t.href)}">${esc(t.label)}${t.tag ? ` <span class="ggds-hero__task-tag">${esc(t.tag)}</span>` : ''}</a></li>`).join('\n        ')}
      </ul>` : '';
  return `<section class="ggds-hero${home ? ' ggds-hero--home' : ''}${hub ? ' ggds-hero--hub' : ''}${art ? ' ggds-hero--art' : ''}" aria-labelledby="hero-title">${seal ? `
  <img class="ggds-hero__seal" src="${esc(seal)}" alt="" width="480" height="400">` : ''}
  <div class="ggds-hero__inner">
    <div class="ggds-hero__body">
      <h1 class="ggds-hero__title" id="hero-title">${esc(title)}</h1>
      ${lede ? `<p class="ggds-hero__lede">${esc(lede)}</p>` : ''}${searchForm}${linkList}${taskList}
    </div>${art ? `\n    <div class="ggds-hero__art"${artDecorative ? ' aria-hidden="true"' : ''}>\n${art}\n    </div>` : ''}
  </div>
</section>`;
}

/**
 * contact: { address, email, phone, moreHref }; sections: [{ label, href, links: [{ label, href }] }];
 * bar: [[label, href]] after the copyright line. social: [{ label, href }], the institution's verified official
 * accounts (Volume III D1.4), as a "Follow us" section after the others.
 */
export function footer({ name, logo = '', purpose, contact, sections = [], bar = [], social = [], socialLabel = 'Follow us', year = 2026, maintained = '', bottomExtra = '', copyright = true, identity = true }) {
  const contactHtml = contact ? `
      <address class="ggds-footer__contact">
        ${contact.address ? `<span>${esc(contact.address)}</span>` : ''}
        ${contact.email ? `<a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a>` : ''}
        ${contact.phone ? `<span>General enquiries: ${esc(contact.phone)}</span>` : ''}
      </address>
      ${contact.moreHref ? `<p class="ggds-footer__more"><a href="${esc(contact.moreHref)}">All contact details and offices</a></p>` : ''}` : '';
  const sectionHtml = sections.map((s) => `
      <nav class="ggds-footer__section" aria-label="${esc(s.label)}">
        ${s.href ? `<p class="ggds-footer__heading"><a href="${esc(s.href)}">${esc(s.label)}</a></p>` : `<p class="ggds-footer__heading">${esc(s.label)}</p>`}
        <ul class="ggds-footer__list">
          ${s.links.slice(0, 5).map((l) => `<li><a href="${esc(l.href)}">${esc(l.label)}</a></li>`).join('\n          ')}
        </ul>
      </nav>`).join('') + (social.length ? `
      <nav class="ggds-footer__section ggds-footer__social" aria-label="${esc(socialLabel)}">
        <p class="ggds-footer__heading">${esc(socialLabel)}</p>
        <ul class="ggds-footer__list">
          ${social.map((l) => `<li><a href="${esc(l.href)}" rel="me">${esc(l.label)}</a></li>`).join('\n          ')}
        </ul>
      </nav>` : '');
  const identityHtml = `<div>
      <p class="ggds-footer__identity">${logo}<span>${esc(name)}</span></p>
      ${purpose ? `<p class="ggds-footer__purpose">${esc(purpose)}</p>` : ''}${contactHtml}
    </div>`;
  return `<footer class="ggds-footer">
  <div class="ggds-container ggds-footer__main">
    ${identity ? `${identityHtml}
    ` : ''}<div class="ggds-footer__sections">${sectionHtml}
    </div>
  </div>
  <div class="ggds-footer__bottom">
    <ul class="ggds-container ggds-footer__bar">
      ${copyright ? `<li>© ${year} ${esc(name)}</li>
      ` : ''}${maintained ? `<li>${esc(maintained)}</li>` : ''}
      ${bar.map(([l, h]) => `<li><a href="${esc(h)}">${esc(l)}</a></li>`).join('\n      ')}
    </ul>${bottomExtra ? `
    ${bottomExtra}` : ''}
  </div>
</footer>`;
}

/** tabs: [{ label, href, icon, current }]; Home first and Search last, as on the platform. */
export function tabBar(tabs) {
  return `<nav class="ggds-tab-bar" aria-label="Quick links">
  <ul class="ggds-tab-bar__list">
    ${tabs.map((t) => `<li><a class="ggds-tab-bar__link" href="${esc(t.href)}"${t.current ? ' aria-current="page"' : ''}>${icon(t.icon, 'ggds-tab-bar__icon')}<span>${esc(t.label)}</span></a></li>`).join('\n    ')}
  </ul>
</nav>`;
}

/** The shared animated hero drawing (ggds-hero-art in @ggds/css). Decorative; put it in hero({ art }). */
export const HERO_ART = `<svg class="ggds-hero-art" viewBox="0 0 560 480" focusable="false" role="presentation">
  <ellipse class="ggds-hero-art__shadow" cx="280" cy="405" rx="190" ry="28"/>
  <path class="ggds-hero-art__orbit" d="M86 278C104 142 227 66 356 89s153 127 91 232"/>
  <path class="ggds-hero-art__orbit ggds-hero-art__orbit--reverse" d="M100 337C173 407 323 421 444 326"/>
  <g class="ggds-hero-art__plane">
    <path class="ggds-hero-art__surface" d="M126 156 316 80l121 61-190 78z"/>
    <path class="ggds-hero-art__side" d="m247 219 190-78v42l-190 78z"/>
  </g>
  <g class="ggds-hero-art__plane ggds-hero-art__plane--front">
    <path class="ggds-hero-art__surface" d="M112 190 302 114l146 73-190 78z"/>
    <path class="ggds-hero-art__side" d="m258 265 190-78v95l-190 78z"/>
    <path class="ggds-hero-art__side" d="m112 190 146 75v95l-146-74z"/>
    <path class="ggds-hero-art__edge" d="m258 265 190-78"/>
  </g>
  <path class="ggds-hero-art__links" d="m172 205 72-30 82 40 58-24m-212 14 86 60 68-50"/>
  <circle class="ggds-hero-art__node" cx="172" cy="205" r="9"/><circle class="ggds-hero-art__node" cx="244" cy="175" r="9"/>
  <circle class="ggds-hero-art__node" cx="326" cy="215" r="9"/><circle class="ggds-hero-art__node" cx="384" cy="191" r="9"/>
  <g><circle class="ggds-hero-art__pulse" cx="326" cy="215" r="24"/><circle class="ggds-hero-art__pulse" cx="326" cy="215" r="43"/><circle class="ggds-hero-art__pulse" cx="326" cy="215" r="63"/></g>
</svg>`;
