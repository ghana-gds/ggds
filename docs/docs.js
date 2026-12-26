// Documentation site only: "Wrap lines" and "Copy code" buttons above every code block. Without JavaScript the code
// is still there to select and copy, and scrolls sideways. Loaded as a module file, so it runs under the strict
// Content Security Policy.

// Wrap lines (0.6.2): long lines wrap instead of scrolling sideways, which helps most on a phone. One choice for every
// code block on the page, remembered on the next page.
const WRAP = 'ggds-docs-wrap';
const remembered = () => { try { return localStorage.getItem(WRAP) === '1'; } catch { return false; } };
const wrapButtons = [];
const setWrap = (on) => {
  document.documentElement.classList.toggle('docs-wrap', on);
  for (const b of wrapButtons) b.setAttribute('aria-pressed', String(on));
};

for (const pre of document.querySelectorAll('pre.docs-code')) {
  // The bar naming the language comes with the page (docs/highlight.mjs); the button goes in it.
  let bar = pre.previousElementSibling;
  if (!bar?.classList.contains('docs-codeblock__bar')) {
    bar = document.createElement('div');
    bar.className = 'docs-codeblock__bar';
    pre.before(bar);
  }
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'docs-copy';
  button.textContent = 'Copy code';
  const status = document.createElement('span');
  status.className = 'ggds-visually-hidden';
  status.setAttribute('role', 'status');
  let timer;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(pre.textContent ?? '');
      button.textContent = 'Copied';
      status.textContent = 'Code copied';
    } catch {
      button.textContent = 'Could not copy: select the code instead';
    }
    clearTimeout(timer);
    timer = setTimeout(() => { button.textContent = 'Copy code'; status.textContent = ''; }, 2500);
  });
  const wrap = document.createElement('button');
  wrap.type = 'button';
  wrap.className = 'docs-copy docs-wrapbtn';
  wrap.setAttribute('aria-pressed', 'false');
  wrap.innerHTML = 'Wrap lines<span class="ggds-visually-hidden"> in all code examples</span>';
  wrap.addEventListener('click', () => {
    const on = wrap.getAttribute('aria-pressed') !== 'true';
    setWrap(on);
    try { localStorage.setItem(WRAP, on ? '1' : '0'); } catch { /* private browsing: the choice lasts this page */ }
  });
  wrapButtons.push(wrap);
  bar.append(wrap, button, status);
}
setWrap(remembered());

// "On this page" is a disclosure, closed on phones so the page's content comes first. On wide screens it sits
// beside the content, so open it there. Without JavaScript it stays closed and opens with a tap or click.
const wide = matchMedia('(min-width: 80rem)');
const openContents = () => { for (const d of document.querySelectorAll('.docs-contents__details')) d.open = wide.matches; };
openContents();
wide.addEventListener('change', openContents);

// HTML / JSX: blocks that have both (docs/highlight.mjs) get a switch, and the reader's choice applies to every
// block and is remembered on the next page. Without JavaScript both versions are shown, one after the other.
const PREF = 'ggds-docs-code';
const switches = [...document.querySelectorAll('.docs-codeblock--switch')];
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
  focusIn?.querySelector(`.docs-codeblock__bar[data-lang="${lang}"] .docs-switch__button[data-lang="${lang}"]`)?.focus();
};
for (const block of switches) {
  for (const bar of block.querySelectorAll('.docs-codeblock__bar')) {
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
    bar.querySelector('.docs-codeblock__lang')?.replaceWith(group);
  }
}
if (switches.length) show(readPref());

// A side menu taller than the screen scrolls inside itself (docs/css/base.css): open it at the page's own link.
{
  const nav = document.querySelector('.docs-layout > .docs-sidenav');
  const here = nav?.querySelector('[aria-current="page"]');
  if (here && nav.scrollHeight > nav.clientHeight) {
    const top = here.getBoundingClientRect().top - nav.getBoundingClientRect().top;
    if (top > nav.clientHeight - here.offsetHeight) nav.scrollTop = top - nav.clientHeight / 3;
  }
}

// Each example frame shows the whole example. The build gives every frame the example's measured height on a phone
// and on a computer (docs/measure-frames.mjs), so nothing moves as it loads. At another width an example can be
// taller: then the frame grows to fit it, and never shrinks on its own, so the page does not jump. The examples are
// pages of this site (same origin), and the example pages themselves are not changed.
const fit = (frame) => {
  try {
    const doc = frame.contentDocument;
    const html = doc?.documentElement;
    if (!html || doc.URL === 'about:blank') return;
    const over = html.scrollHeight - html.clientHeight;
    if (over > 0) frame.style.height = `${frame.offsetHeight + over}px`;
  } catch { /* not readable: the frame keeps its height and the example scrolls inside it */ }
};
const watch = (frame) => {
  try {
    // An example's own scripts start just after it loads (they add ggds-js-enabled), and can change its height: until
    // then a header's menu is open.
    const html = frame.contentDocument.documentElement;
    if (!html.classList.contains('ggds-js-enabled')) {
      new MutationObserver((_, seen) => {
        if (!html.classList.contains('ggds-js-enabled')) return;
        seen.disconnect();
        watch(frame);
      }).observe(html, { attributeFilter: ['class'] });
      return;
    }
    fit(frame);
    const win = frame.contentWindow;
    if (win?.ResizeObserver && frame.contentDocument?.body) new win.ResizeObserver(() => fit(frame)).observe(frame.contentDocument.body);
  } catch { /* as above */ }
};
for (const frame of document.querySelectorAll('iframe.docs-frame')) {
  frame.addEventListener('load', () => watch(frame));
  if (frame.contentDocument?.readyState === 'complete' && frame.contentDocument.URL !== 'about:blank') watch(frame);
}

// Phone or desktop: each example's width. The switch is in the page from the start, in a row whose height is
// already kept (the row waits, invisible, until this script is ready), so nothing moves when it arrives. "Phone"
// shows the example 390 px wide, at its measured phone height; the frame then fits the example again.
for (const group of document.querySelectorAll('.docs-viewsw')) {
  const frame = group.parentElement?.querySelector('.docs-frame');
  if (!frame) continue;
  for (const button of group.querySelectorAll('button')) {
    button.addEventListener('click', () => {
      for (const b of group.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b === button));
      frame.classList.toggle('docs-frame--phone', button.dataset.width === 'phone');
      frame.style.height = '';
      requestAnimationFrame(() => fit(frame));
    });
  }
  group.removeAttribute('data-pending');
}

// Long sections fold on phones (docs/build.mjs, phoneFold): each is open in the HTML, so without JavaScript and on
// wider screens everything shows. Below 48rem they close, so the page is shorter; a link to the section, or to
// something inside it (the contents list, "0 of 8 done"), opens it again.
const phone = matchMedia('(max-width: 47.99rem)');
const folds = [...document.querySelectorAll('.docs-fold[data-phone-fold]')];
const foldFor = (target) => target && (target.closest('.docs-fold') ?? (target.nextElementSibling?.matches('.docs-fold') ? target.nextElementSibling : null));
const target = () => { try { return location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { return null; } };
const setFolds = () => {
  const t = target();
  const keep = foldFor(t);
  const changed = folds.some((f) => f.open !== (!phone.matches || f === keep));
  for (const f of folds) f.open = !phone.matches || f === keep;
  // Folds above the section the address points to have just closed, so the browser's jump to it is out of date.
  if (changed && t) t.scrollIntoView();
};
if (folds.length) {
  setFolds();
  phone.addEventListener('change', setFolds);
  addEventListener('hashchange', () => { const f = foldFor(target()); if (f) f.open = true; });
}

// Search (docs/search.js): its script and the first, small part of the index load the first time someone puts the
// cursor in the masthead's field, so pages that are only read never download them. Without JavaScript, or until it
// loads, the field opens the search page. A load that fails is tried again at the next focus.
const searchField = document.getElementById('docs-q');
let searchTries = 0, searchLoad = null;
const startSearch = () => {
  searchLoad ??= import(`./search.js${searchTries++ ? `?retry=${searchTries}` : ''}`).catch(() => { searchLoad = null; });
};
if (searchField) {
  searchField.addEventListener('focus', startSearch);
  searchField.addEventListener('input', startSearch);
  if (document.activeElement === searchField) startSearch();
}

// The masthead's phone menu is a <details>, so it opens and closes without JavaScript. Escape closes it too, and
// puts focus back on the Menu button, as people expect of a menu. It also closes when focus moves on past it (Tab
// from its last link), so focus never lands on something its panel covers, and on a tap or click outside it.
const menu = document.querySelector('.docs-menu');
if (menu) {
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !menu.open) return;
    menu.open = false;
    menu.querySelector('summary')?.focus();
  });
  menu.addEventListener('focusout', (e) => { if (menu.open && e.relatedTarget && !menu.contains(e.relatedTarget)) menu.open = false; });
  document.addEventListener('pointerdown', (e) => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
}

// The days left to the framework's first return (written when the page is built, on the homepage and the standards
// and framework pages): kept right between builds, and taken away once the day has passed.
for (const due of document.querySelectorAll('[data-days-until]')) {
  const days = Math.ceil((Date.parse(`${due.dataset.daysUntil}T23:59:59Z`) - Date.now()) / 86400000);
  const count = due.querySelector('[data-days]');
  if (days <= 0) due.remove();
  else if (count?.nextSibling) {
    count.textContent = String(days);
    count.nextSibling.textContent = days === 1 ? ' day' : ' days';
  }
}
