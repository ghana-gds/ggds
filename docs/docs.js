// Documentation site only: a Copy button in every code toolbar. Without JavaScript the code is still there to
// select and copy, and no button appears. Loaded as a module file, so it runs under the strict Content Security Policy.
for (const pre of document.querySelectorAll('pre.docs-code')) {
  const card = pre.closest('.docs-example__card');
  // An example card has one Copy button, which copies whichever version (HTML or JSX) is showing.
  if (card && pre !== card.querySelector('pre.docs-code')) continue;
  const shownPre = () => (card ? card.querySelector('pre.docs-code:not([hidden])') ?? pre : pre);
  const exampleLabel = card ? pre.getAttribute('aria-label') : '';
  // Example cards come with their own bar. Other language bars come from docs/highlight.mjs.
  let bar = card?.querySelector('.docs-example__bar');
  if (!card) {
    bar = pre.previousElementSibling;
    if (!bar?.classList.contains('docs-codeblock__bar')) {
      bar = document.createElement('div');
      bar.className = 'docs-codeblock__bar';
      pre.before(bar);
    }
  }
  if (!bar) continue;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'docs-copy';
  const label = document.createElement('span');
  label.textContent = card ? 'Copy' : 'Copy code';
  button.append(label);
  if (card) {
    const context = document.createElement('span');
    context.className = 'ggds-visually-hidden';
    context.textContent = ` ${exampleLabel}`;
    button.append(context);
  }
  const status = document.createElement('span');
  status.className = 'ggds-visually-hidden';
  status.setAttribute('role', 'status');
  let timer;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(shownPre().textContent ?? '');
      label.textContent = 'Copied';
      status.textContent = card ? `${shownPre().getAttribute('aria-label')} copied` : 'Code copied';
    } catch {
      label.textContent = 'Could not copy';
      status.textContent = 'Could not copy. Select the code instead.';
    }
    clearTimeout(timer);
    timer = setTimeout(() => { label.textContent = card ? 'Copy' : 'Copy code'; status.textContent = ''; }, 2000);
  });
  bar.append(button, status);
}

// The contents list marks the section in the reading column. Only aria-current changes: no scrolling or focus movement.
const contentsLinks = [...document.querySelectorAll('.docs-contents__list a[href^="#"]')];
const contentsHeadings = contentsLinks.map((link) => document.getElementById(link.getAttribute('href').slice(1))).filter(Boolean);
const markContents = (heading) => {
  for (const link of contentsLinks) {
    if (link.getAttribute('href') === `#${heading.id}`) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
};
if (contentsHeadings.length) {
  markContents(contentsHeadings[0]);
  if ('IntersectionObserver' in window) {
    const visible = new Set();
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      let current;
      for (const heading of contentsHeadings) if (visible.has(heading)) current = heading;
      if (current) markContents(current);
    }, { rootMargin: '0px 0px -65% 0px' });
    for (const heading of contentsHeadings) observer.observe(heading);
  }
}

// Scheme switch (the button in the header, after the search): one button for light and dark. aria-pressed="true"
// means the page is dark now. A click flips the scheme the page shows; when the new scheme matches the device the
// stored choice is removed and the page follows the device again. Without JavaScript the button stays hidden and
// the page follows the device.
const SCHEME_PREF = 'ggds-docs-scheme';
const schemeButton = document.querySelector('.docs-scheme');
const shownScheme = () => document.documentElement.getAttribute('data-ggds-scheme') || 'auto';
const deviceDark = matchMedia('(prefers-color-scheme: dark)');
const pageIsDark = () => { const s = shownScheme(); return s === 'dark' || (s === 'auto' && deviceDark.matches); };
// Examples follow the page: each example frame (same origin) takes the page's scheme when it loads and when the
// switch changes it. An example page opened on its own has no attribute and is light.
const exampleFrames = document.querySelectorAll('main iframe');
const schemeFrame = (frame) => {
  try { frame.contentDocument?.documentElement.setAttribute('data-ggds-scheme', shownScheme()); } catch { /* another origin */ }
};
for (const frame of exampleFrames) {
  frame.addEventListener('load', () => schemeFrame(frame));
  schemeFrame(frame);
}
if (schemeButton) {
  schemeButton.hidden = false;
  schemeButton.setAttribute('aria-pressed', String(pageIsDark()));
  schemeButton.addEventListener('click', () => {
    const next = pageIsDark() ? 'light' : 'dark';
    const auto = (next === 'dark') === deviceDark.matches;
    try {
      if (auto) localStorage.removeItem(SCHEME_PREF);
      else localStorage.setItem(SCHEME_PREF, next);
    } catch { /* storage blocked: this page only */ }
    document.documentElement.setAttribute('data-ggds-scheme', auto ? 'auto' : next);
    exampleFrames.forEach(schemeFrame);
    schemeButton.setAttribute('aria-pressed', String(next === 'dark'));
  });
  deviceDark.addEventListener('change', () => {
    if (shownScheme() === 'auto') schemeButton.setAttribute('aria-pressed', String(deviceDark.matches));
  });
}

// Back to top: without JavaScript it is an ordinary link at the end of the page. With JavaScript it floats,
// appearing once the reader has scrolled more than 1.5 viewport heights.
const totop = document.querySelector('.docs-totop');
if (totop) {
  totop.classList.add('docs-totop--float');
  let ticking = false;
  const update = () => {
    ticking = false;
    totop.classList.toggle('docs-totop--shown', scrollY > 1.5 * innerHeight);
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
  totop.addEventListener('click', (event) => {
    const main = document.getElementById('main');
    if (!main) return;
    event.preventDefault();
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    main.focus({ preventScroll: true });
  });
}

// HTML / JSX: blocks that have both (docs/highlight.mjs) get a switch, and the reader's choice applies to every
// block and is remembered on the next page. Without JavaScript both versions are shown, one after the other.
const PREF = 'ggds-docs-code';
const switches = [...document.querySelectorAll('.docs-codeblock--switch')];
const switchCards = [...document.querySelectorAll('.docs-example__card')].filter((card) => card.querySelector('pre[data-lang="jsx"]'));
const readPref = () => { try { return localStorage.getItem(PREF) === 'jsx' ? 'jsx' : 'html'; } catch { return 'html'; } };
const show = (lang, focusIn) => {
  try { localStorage.setItem(PREF, lang); } catch { /* private browsing: the choice lasts for this page only */ }
  for (const block of switches) {
    for (const bar of block.querySelectorAll('.docs-codeblock__bar')) {
      const on = bar.dataset.lang === lang;
      bar.hidden = !on;
      bar.nextElementSibling.hidden = !on; // its <pre>
      for (const b of bar.querySelectorAll('.docs-switch__button')) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
    }
  }
  for (const card of switchCards) {
    for (const pre of card.querySelectorAll('pre[data-lang]')) pre.hidden = pre.dataset.lang !== lang;
    for (const b of card.querySelectorAll('.docs-switch__button')) b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
  }
  focusIn?.querySelector(`.docs-codeblock__bar[data-lang="${lang}"] .docs-switch__button[data-lang="${lang}"]`)?.focus();
  if (focusIn?.classList.contains('docs-example__card')) focusIn.querySelector(`.docs-switch__button[data-lang="${lang}"]`)?.focus();
};
// The switch: two toggle buttons, HTML and JSX (React), pressed for the version shown.
const switchGroup = (block) => {
  const group = document.createElement('div');
  group.className = 'docs-switch';
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', 'Show the code as');
  for (const [lang, label] of [['html', 'HTML'], ['jsx', 'JSX (React)']]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'docs-switch__button';
    b.dataset.lang = lang;
    b.textContent = label;
    b.addEventListener('click', () => show(lang, block));
    group.append(b);
  }
  return group;
};
for (const block of switches) {
  for (const bar of block.querySelectorAll('.docs-codeblock__bar')) bar.querySelector('.docs-codeblock__lang')?.replaceWith(switchGroup(block));
}
for (const card of switchCards) {
  card.querySelector('.docs-example__bar .docs-example__lang')?.replaceWith(switchGroup(card));
  card.querySelector('.docs-example__alt')?.remove();
}
if (switches.length || switchCards.length) show(readPref());
