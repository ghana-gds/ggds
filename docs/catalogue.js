// Documentation index pages only (components, and patterns from stage 6): filter chips, and a small live preview on
// each card. The markup comes with the page (docs/catalogue.mjs); without JavaScript every item is listed as text and
// the chips are not shown. Loaded as a module file, so it runs under the strict Content Security Policy.

const hashName = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ''; } };

// Filter chips: toggle buttons. Any chip in a row matches, and every row must match. A status line says how many
// items are shown; groups left empty hide, with their jump links. With exactly one chip on, its plain name is the
// address (#forms), so the filtered list can be linked to; with none or several, the address has no hash.
try {
  for (const box of document.querySelectorAll('.docs-filters')) {
    const foot = document.getElementById(`${box.id}-foot`);
    const count = foot.querySelector('.docs-filters__count');
    const clear = foot.querySelector('.docs-filters__clear');
    const toggle = box.querySelector('.docs-filters__toggle');
    const on = box.querySelector('.docs-filters__on');
    const [one, many] = box.dataset.noun.split('|');
    const rows = [...box.querySelectorAll('.docs-filters__row')].map((r) => [...r.querySelectorAll('.docs-chip')]);
    const chips = rows.flat();
    const names = chips.map((c) => c.dataset.filter);
    const items = [...document.querySelectorAll('[data-filters]')];
    const sections = [...document.querySelectorAll('[data-filter-section]')];
    const pressed = (c) => c.getAttribute('aria-pressed') === 'true';

    // Phones: the rows fold behind "Show filters", so the list comes first. The CSS hides them below 48rem until the
    // panel is open, and hides the button on wider screens, where the rows always show.
    const setOpen = (open) => {
      box.classList.toggle('docs-is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.firstChild.textContent = open ? 'Hide filters' : 'Show filters';
    };

    const apply = (fromHash) => {
      const sets = rows.map((r) => r.filter(pressed).map((c) => c.dataset.filter)).filter((s) => s.length);
      let shown = 0;
      for (const it of items) {
        const words = it.dataset.filters.split(' ');
        it.hidden = !sets.every((s) => s.some((n) => words.includes(n)));
        if (!it.hidden) shown += 1;
      }
      for (const sec of sections) {
        sec.hidden = !sec.querySelector('[data-filters]:not([hidden])');
        const jump = document.querySelector(`.docs-jump a[href="#${sec.dataset.filterSection}"]`);
        if (jump) jump.parentElement.hidden = sec.hidden;
      }
      const active = chips.filter(pressed);
      count.textContent = `${shown} ${shown === 1 ? one : many} shown${shown ? '' : '. Try fewer filters.'}`;
      clear.hidden = !active.length;
      on.textContent = active.length ? `, ${active.length} on` : '';
      if (!fromHash) {
        const here = location.pathname + location.search;
        if (active.length === 1) history.replaceState(null, '', `${here}#${active[0].dataset.filter}`);
        else if (names.includes(hashName())) history.replaceState(null, '', here);
      }
    };
    // A link to one filter (#forms, #alpha) turns it on. A group's name is also its heading's id: groups above it have
    // just been hidden, so the browser's jump to the heading is out of date.
    const fromHash = () => {
      const h = hashName();
      if (!names.includes(h)) return;
      for (const c of chips) c.setAttribute('aria-pressed', String(c.dataset.filter === h));
      apply(true);
      document.getElementById(h)?.scrollIntoView();
    };

    box.addEventListener('click', (ev) => {
      const c = ev.target.closest('.docs-chip');
      if (!c) return;
      c.setAttribute('aria-pressed', String(!pressed(c)));
      apply(false);
    });
    clear.addEventListener('click', () => {
      for (const c of chips) c.setAttribute('aria-pressed', 'false');
      apply(false);
      setOpen(true);
      chips[0].focus();
    });
    toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
    addEventListener('hashchange', fromHash);
    fromHash();
    box.removeAttribute('data-pending');
    foot.removeAttribute('data-pending');
  }
} catch { /* the list stays complete, without filters */ }

// Live previews: one JSON bundle of small, safe copies of GGDS markup (docs/previews.mjs), fetched when the first card
// comes within 600 px of the screen; each card's preview is put in when that card does. The boxes have a fixed
// height, so nothing moves. If the bundle cannot load, each box keeps the component's name.
try {
  for (const list of document.querySelectorAll('[data-previews]')) {
    let bundle;
    const load = () => (bundle ??= fetch(list.dataset.previews).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }));
    const fill = (box) => {
      const page = box.querySelector('[data-preview]');
      if (!page) return;
      const key = page.dataset.preview;
      page.removeAttribute('data-preview');
      load().then((all) => {
        if (typeof all[key] !== 'string') throw new Error(key);
        page.innerHTML = all[key];
        box.classList.add('docs-has-preview');
      }).catch(() => box.classList.add('docs-is-failed'));
    };
    const boxes = [...list.querySelectorAll('.docs-card__shot')];
    if (!('IntersectionObserver' in window)) { boxes.forEach(fill); continue; }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { io.unobserve(e.target); fill(e.target); }
    }, { rootMargin: '600px 0px' });
    for (const b of boxes) io.observe(b);
  }
} catch { /* the cards keep their names */ }
