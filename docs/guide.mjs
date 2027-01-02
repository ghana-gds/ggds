// The guide page (0.6.2, as the prototype's guides): every documentation page that is mostly text. A side menu of
// its section where the section has one, the section's name above the title, the title and lead, "On this page",
// the prose, and the previous and next pages of the section. The overview pages of a section (Get started, Make a
// website, Standards, Contribute) have no side menu: they are the section's own front page.
// Docs classes only: the side menu is the component pages' docs-sidenav, so the two look and behave the same.

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Each section's pages, in menu order: [path from site/, label in the menu]. The first is the section's front page. */
export const GUIDE_SECTIONS = [
  { name: 'Get started', tabs: true, pages: [['get-started.html', 'Overview'], ['get-started/developers.html', 'For developers'], ['get-started/designers.html', 'For designers'], ['get-started/content.html', 'For content designers'], ['get-started/service-owners.html', 'For service owners'], ['get-started/tutorial.html', 'Tutorial']] },
  { name: 'Make a website', pages: [['make-a-website.html', 'Overview'], ['builder.html', 'Make your website'], ['wordpress.html', 'WordPress'], ['page-builders.html', 'Page builders'], ['showcase/index.html', 'Showcase: what you can build'], ['register.html', 'Register of government websites']] },
  { name: 'Foundations', pages: [['foundations.html', 'Overview'], ['colour.html', 'Colour'], ['typography.html', 'Typography'], ['themes.html', 'Themes'], ['icons.html', 'Icons']] },
  { name: 'Standards', pages: [['standards.html', 'Overview'], ['framework.html', 'Government Digital Presence Framework'], ['first-return.html', 'Prepare your first return'], ['service-standard.html', 'Service Standard'], ['digital-presence.html', 'Social media and digital presence'], ['maturity-model.html', 'Maturity model'], ['buying.html', 'Buying a website or service'], ['conformance.html', 'Accessibility conformance'], ['research-plan.html', 'Testing with people']] },
  // About GGDS has no front page: its menu has a plain heading.
  { name: 'About GGDS', front: false, pages: [['changelog.html', 'What’s new'], ['roadmap.html', 'Roadmap to 1.0'], ['versions.html', 'Versions and support'], ['performance.html', 'Fast pages'], ['accessibility.html', 'Accessibility statement'], ['contribute.html', 'Contribute'], ['search.html', 'Search']] },
];

/** Front pages, and pages that are not in a section: the guide layout without a side menu. */
const NO_MENU = new Set(['get-started.html', 'make-a-website.html', 'standards.html', 'contribute.html', 'region-sources.html']);

const sectionOf = (url) => GUIDE_SECTIONS.find((s) => s.pages.some(([p]) => p === url));

/**
 * The guide layout for the page at url (path from site/), or null when the page is not a guide.
 * Returns the breadcrumbs above it (the section's front page) and wrap(body), where body starts with the page's h1
 * and lead and already has its "On this page". pager(prev, next) is build.mjs's, so every pager is the same.
 */
export function guideLayout({ url, base, pager }) {
  const section = sectionOf(url);
  if (!section && !NO_MENU.has(url)) return null;
  const front = section && section.front !== false ? section.pages[0] : null;
  const menu = section && !NO_MENU.has(url);
  const side = menu ? `<nav class="docs-sidenav docs-sidenav--guide${section.tabs ? ' docs-sidenav--tabs' : ''}" aria-label="Pages in ${esc(section.name)}">
  <p class="docs-sidenav__all">${front ? `<a href="${base}${front[0]}">${esc(section.name)}</a>` : esc(section.name)}</p>
  <ul class="docs-sidenav__list">
    ${section.pages.map(([p, label]) => `<li><a class="docs-sidenav__link" href="${base}${p}"${p === url ? ' aria-current="page"' : ''}>${esc(label)}</a></li>`).join('\n    ')}
  </ul>
</nav>` : '';
  // Previous and next: the pages beside this one in its section's menu (the front page by the section's name).
  const at = section ? section.pages.findIndex(([p]) => p === url) : -1;
  const near = (i) => {
    const p = section?.pages[i];
    return p && { label: i === 0 && front ? section.name : p[1], href: `${base}${p[0]}` };
  };
  return {
    crumbs: front && front[0] !== url ? [{ label: section.name, href: `${base}${front[0]}` }] : [],
    wrap(body) {
      // The section's name above the title, as on component pages (Get started's row of links already names it).
      const kicker = menu && !section.tabs && front?.[0] !== url ? `<p class="docs-kicker">${esc(section.name)}</p>\n` : '';
      const content = body.replace(/^\s*(?=<h1)/, kicker);
      const end = menu && !/class="docs-pager"/.test(body) ? `\n${pager(near(at - 1), near(at + 1))}` : '';
      return menu
        ? `<div class="docs-layout docs-layout--guide">\n${side}\n<div class="docs-content docs-guide">\n${content}${end}\n</div>\n</div>`
        : `<div class="docs-guide docs-guide--front">\n${content}\n</div>`;
    },
  };
}
