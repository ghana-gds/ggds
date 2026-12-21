// Every documentation page: the colour scheme (light, dark or following the device), applied before first
// paint. A classic script in <head>, before the stylesheets, so the page is drawn in the chosen scheme from the
// start: data-ggds-scheme on <html> ("light", "dark" or "auto", following the device). Without JavaScript, or with
// storage blocked, the attribute is "auto" and the page follows the device. Docs pages no longer follow the
// homepage's institution choice; one stored by an earlier visit is cleared, below.
try {
  const scheme = localStorage.getItem('ggds-docs-scheme');
  document.documentElement.setAttribute('data-ggds-scheme', scheme === 'light' || scheme === 'dark' ? scheme : 'auto');
} catch { document.documentElement.setAttribute('data-ggds-scheme', 'auto'); }
try { localStorage.removeItem('ggds-docs-theme'); } catch { /* storage blocked */ }
