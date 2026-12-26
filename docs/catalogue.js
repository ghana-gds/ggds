// Documentation index pages only (components, and patterns from stage 6): a "Filter by name" box, filter chips, and a
// small live preview on each card (from 48rem). The markup comes with the page (docs/catalogue.mjs); without JavaScript every item is listed as text and
// the chips are not shown. Loaded as a module file, so it runs under the strict Content Security Policy.

const hashName = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ''; } };
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

// Close spellings, for the name box: lower case, marks and Ghanaian letters folded to plain letters, split into words.
const FOLD = { 'ɛ': 'e', 'ɔ': 'o', 'ŋ': 'n', 'ɖ': 'd', 'ƒ': 'f', 'ɣ': 'g', 'ʋ': 'v', 'ʒ': 'z', 'ɓ': 'b', 'ɗ': 'd', 'ƙ': 'k', 'ƴ': 'y' };
const words = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[ɛɔŋɖƒɣʋʒɓɗƙƴ]/g, (c) => FOLD[c]).split(/[^0-9a-z]+/).filter(Boolean);
// Edit distance (insert, delete, change, or swap two letters), given up once it is over k.
const distance = (a, b, k) => {
  if (Math.abs(a.length - b.length) > k) return k + 1;
  let prev2 = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], prev2[j - 2] + 1);
    }
    if (Math.min(...cur) > k) return k + 1;
    [prev2, prev] = [prev, cur];
  }
  return prev[b.length];
};
// A typed word matches a word of the name that starts with it, or one close to it: one letter off for words of 4 to
// 7 letters, two for 8 or more (shorter words must be exact), also against the start of a longer word ("buton"
// finds Button, "naviga" Navigation).
const close = (t, w) => {
  if (w.startsWith(t)) return true;
  const k = t.length >= 8 ? 2 : t.length >= 4 ? 1 : 0;
  return k > 0 && (distance(t, w, k) <= k || (w.length > t.length && distance(t, w.slice(0, t.length), k) <= k));
};

// Filters: the name box, where every typed word must match a word of the item's name (data-name), and toggle chips.
// Any chip in a row matches, and every row must match. A status line right above the results says how many items are
// shown, and is brought into view if it is off the screen; groups left empty hide, with their jump links. With exactly
// one chip on, its plain name is the address (#alpha), so the filtered list can be linked to; otherwise it has no hash.
try {
  for (const box of document.querySelectorAll('.docs-filters')) {
    const foot = document.getElementById(`${box.id}-foot`);
    const count = foot.querySelector('.docs-filters__count');
    const clear = foot.querySelector('.docs-filters__clear');
    const toggle = box.querySelector('.docs-filters__toggle');
    const nameBox = box.querySelector('.docs-filters__input');
    const on = box.querySelector('.docs-filters__on');
    const [one, many] = box.dataset.noun.split('|');
    const rows = [...box.querySelectorAll('.docs-filters__row')].map((r) => [...r.querySelectorAll('.docs-chip')]);
    const chips = rows.flat();
    const names = chips.map((c) => c.dataset.filter);
    const items = [...document.querySelectorAll('[data-filters]')];
    const sections = [...document.querySelectorAll('[data-filter-section]')];
    const pressed = (c) => c.getAttribute('aria-pressed') === 'true';
    const itemWords = new Map(items.map((it) => [it, words(it.dataset.name ?? '')]));
    let timer = 0;
    const bringIntoView = () => {
      const r = foot.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight) foot.scrollIntoView({ block: 'nearest', behavior: reduce.matches ? 'auto' : 'smooth' });
    };

    // Phones: the rows fold behind "Show filters", so the list comes first. The CSS hides them below 48rem until the
    // panel is open, and hides the button on wider screens, where the rows always show.
    const setOpen = (open) => {
      box.classList.toggle('docs-is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.firstChild.textContent = open ? 'Hide filters' : 'Show filters';
    };

    // how: 'hash' (from the address), 'chip', 'typing' or 'clear'.
    const apply = (how) => {
      const sets = rows.map((r) => r.filter(pressed).map((c) => c.dataset.filter)).filter((s) => s.length);
      const terms = nameBox ? words(nameBox.value) : [];
      let shown = 0;
      for (const it of items) {
        const tags = it.dataset.filters.split(' ');
        const name = itemWords.get(it);
        it.hidden = !sets.every((s) => s.some((n) => tags.includes(n))) || !terms.every((t) => name.some((w) => close(t, w)));
        if (!it.hidden) shown += 1;
      }
      for (const sec of sections) {
        sec.hidden = !sec.querySelector('[data-filters]:not([hidden])');
        const jump = document.querySelector(`.docs-jump a[href="#${sec.dataset.filterSection}"]`);
        if (jump) jump.parentElement.hidden = sec.hidden;
      }
      const active = chips.filter(pressed);
      const text = `${shown} ${shown === 1 ? one : many} shown${shown ? '' : '. Try fewer filters or another spelling.'}`;
      // While typing, the count changes once typing pauses, so it is read out once.
      clearTimeout(timer);
      if (how === 'typing') timer = setTimeout(() => { count.textContent = text; }, 400);
      else count.textContent = text;
      clear.hidden = !active.length && !terms.length;
      on.textContent = active.length ? `, ${active.length} on` : '';
      if (how === 'chip' || how === 'typing') bringIntoView();
      if (how !== 'hash') {
        const here = location.pathname + location.search;
        if (active.length === 1) history.replaceState(null, '', `${here}#${active[0].dataset.filter}`);
        else if (names.includes(hashName())) history.replaceState(null, '', here);
      }
    };
    // A link to one filter (#alpha) turns it on. Other addresses (#forms, a group's heading) are left to the browser.
    const fromHash = () => {
      const h = hashName();
      if (!names.includes(h)) return;
      for (const c of chips) c.setAttribute('aria-pressed', String(c.dataset.filter === h));
      apply('hash');
    };

    box.addEventListener('click', (ev) => {
      const c = ev.target.closest('.docs-chip');
      if (!c) return;
      c.setAttribute('aria-pressed', String(!pressed(c)));
      apply('chip');
    });
    nameBox?.addEventListener('input', () => apply('typing'));
    // Clear filters: everything back, and focus to the start of the filters (the name box, or the first chip, with the
    // panel opened on phones).
    clear.addEventListener('click', () => {
      for (const c of chips) c.setAttribute('aria-pressed', 'false');
      if (nameBox) nameBox.value = '';
      apply('clear');
      if (nameBox) nameBox.focus();
      else { setOpen(true); chips[0].focus(); }
    });
    toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
    addEventListener('hashchange', fromHash);
    fromHash();
    box.removeAttribute('data-pending');
    foot.removeAttribute('data-pending');
  }
} catch { /* the list stays complete, without filters */ }

// Live previews, from 48rem: one JSON bundle of small, safe copies of GGDS markup (docs/previews.mjs), fetched when the
// first card comes within 600 px of the screen; each card's preview is put in when that card does. On phones the boxes
// are not drawn (docs/css/index.css), never come near the screen, and nothing is fetched. The boxes have a fixed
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
    if (!('IntersectionObserver' in window)) { boxes.filter((b) => b.offsetWidth).forEach(fill); continue; }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting && e.target.offsetWidth) { io.unobserve(e.target); fill(e.target); }
    }, { rootMargin: '600px 0px' });
    for (const b of boxes) io.observe(b);
  }
} catch { /* the cards keep their names */ }
