// Showcase pages (docs/showcase.mjs): see the template in any institution's theme. The choice loads that theme's
// stylesheet (assets/themes/<slug>.css) after the page's own colour, is kept in the address (?theme=<slug>) so it can
// be shared, and follows links to the showcase's other pages. A chosen theme is also saved for the whole documentation
// site (docs/theme-pref.js). Without JavaScript the picker stays hidden.
const bar = document.querySelector('[data-sc-theme]');
const select = bar?.querySelector('select');
if (bar && select) {
  const valid = new Set([...select.options].map((o) => o.value));
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  document.head.append(link);

  const apply = (slug) => {
    if (slug) link.href = `../../assets/themes/${slug}.css`;
    else link.removeAttribute('href');
    // Keep the theme on links to the showcase's own pages.
    const at = location.pathname.match(/\/showcase\/([a-z0-9-]+)\/$/)?.[1];
    for (const a of document.querySelectorAll('a[href]')) {
      const href = a.getAttribute('href');
      if (!/^(?:\.\.\/|\.\/)[a-z0-9-]+\/(?:[?#].*)?$/.test(href ?? '')) continue;
      const url = new URL(href, location.href);
      const target = url.pathname.match(/\/showcase\/([a-z0-9-]+)\/$/)?.[1];
      if (!target) continue;
      if (slug) url.searchParams.set('theme', slug);
      else url.searchParams.delete('theme');
      a.setAttribute('href', `${target === at ? './' : `../${target}/`}${url.search}${url.hash}`);
    }
  };

  // A theme in the address wins; otherwise the one chosen on the documentation homepage (docs/theme-pref.js).
  const PREF = 'ggds-docs-theme';
  let saved = '';
  try { saved = localStorage.getItem(PREF) ?? ''; } catch { /* storage blocked */ }
  const start = new URLSearchParams(location.search).get('theme') ?? saved;
  select.value = valid.has(start) ? start : '';
  apply(select.value);
  bar.hidden = false;

  select.addEventListener('change', () => {
    apply(select.value);
    if (select.value) try { localStorage.setItem(PREF, select.value); } catch { /* storage blocked */ }
    if (select.value) try { sessionStorage.setItem('ggds-docs-theme-chosen', '1'); } catch { /* storage blocked */ }
    const url = new URL(location.href);
    if (select.value) url.searchParams.set('theme', select.value);
    else url.searchParams.delete('theme');
    history.replaceState(null, '', url);
  });
}
