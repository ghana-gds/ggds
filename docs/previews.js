// Documentation pages with live previews: the components index (a small picture on each card, from 48rem) and the
// pattern pages (the journey strip: each step as a small screen). Pictures are small, safe copies of GGDS markup
// (docs/previews.mjs), one JSON bundle per page. Loaded as a module file, so it runs under the strict Content Security
// Policy. Without JavaScript the pictures are not drawn, and every card and step is still a link with its name.

const reduce = matchMedia('(prefers-reduced-motion: reduce)');

// Previews: the bundle is fetched when the first picture comes within 600 px of the screen, and each picture is put
// in when it does; a strip (data-preview-group) fills all its screens at once. A box that is not drawn (phones, on the
// components index) never comes near the screen, so nothing is fetched for it. The boxes have a fixed height, so
// nothing moves. If the bundle cannot load, each box keeps its name.
try {
  for (const list of document.querySelectorAll('[data-previews]')) {
    let bundle;
    // A bundle that fails to load is tried again the next time a box needs it.
    const load = () => (bundle ??= fetch(list.dataset.previews).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }).catch((e) => { bundle = undefined; throw e; }));
    const fill = (target) => {
      for (const page of target.querySelectorAll('[data-preview]')) {
        const box = page.parentElement;
        const key = page.dataset.preview;
        page.removeAttribute('data-preview');
        load().then((all) => {
          if (typeof all[key] !== 'string') throw new Error(key);
          page.innerHTML = all[key];
          box.classList.add('docs-has-preview');
        }).catch(() => box.classList.add('docs-is-failed'));
      }
    };
    const targets = list.hasAttribute('data-preview-group') ? [list] : [...list.querySelectorAll('[data-preview]')].map((p) => p.parentElement);
    if (!('IntersectionObserver' in window)) { targets.filter((t) => t.offsetWidth).forEach(fill); continue; }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting && e.target.offsetWidth) { io.unobserve(e.target); fill(e.target); }
    }, { rootMargin: '600px 0px' });
    for (const t of targets) io.observe(t);
  }
} catch (e) { /* the boxes keep their names */ (self.reportError ?? ((x) => setTimeout(() => { throw x; })))(e); }

// Journey strips: Previous and Next move one screen, and so do the arrow keys in the strip. The buttons are disabled
// at the ends (focus moves to the other one if it was on the one that stops) and hidden when every screen fits.
// Instant under reduced motion.
try {
  for (const scroller of document.querySelectorAll('.docs-journey__scroller')) {
    const nav = scroller.nextElementSibling;
    if (!nav?.classList.contains('docs-journey__nav')) continue;
    const [prev, next] = nav.querySelectorAll('button');
    const step = () => (scroller.querySelector('.docs-journey__item')?.getBoundingClientRect().width ?? 200) + 16;
    const go = (dir) => scroller.scrollBy({ left: dir * step(), behavior: reduce.matches ? 'auto' : 'smooth' });
    const update = () => {
      const max = scroller.scrollWidth - scroller.clientWidth;
      // Everything fits: the buttons go, but keep their row, so nothing below moves.
      nav.classList.toggle('docs-journey__nav--fits', max <= 1);
      const atStart = scroller.scrollLeft <= 1;
      const atEnd = scroller.scrollLeft >= max - 1;
      for (const [b, off, other] of [[prev, atStart, next], [next, atEnd, prev]]) {
        if (off && document.activeElement === b) (max <= 1 || (other === prev ? atStart : atEnd) ? scroller : other).focus();
        b.disabled = off;
      }
    };
    nav.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) go(Number(b.dataset.dir)); });
    scroller.addEventListener('keydown', (ev) => {
      if (ev.target !== scroller || !['ArrowLeft', 'ArrowRight'].includes(ev.key)) return;
      ev.preventDefault();
      go(ev.key === 'ArrowLeft' ? -1 : 1);
    });
    // A link reached with Tab comes wholly into view, not half cut off at the scroller's edge. The screens snap to
    // their start, so a cut-off one is brought to the start (a "nearest" scroll would snap straight back).
    scroller.addEventListener('focusin', (ev) => {
      const item = ev.target.closest('.docs-journey__item');
      if (!item) return;
      const r = item.getBoundingClientRect(), o = scroller.getBoundingClientRect();
      if (r.left < o.left || r.right > o.right) item.scrollIntoView({ inline: 'start', block: 'nearest', behavior: reduce.matches ? 'auto' : 'smooth' });
    });
    let frame = 0;
    scroller.addEventListener('scroll', () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(update); }, { passive: true });
    addEventListener('resize', update);
    update();
    nav.removeAttribute('data-pending');
  }
} catch (e) { /* the strip still scrolls, and every step is a link */ (self.reportError ?? ((x) => setTimeout(() => { throw x; })))(e); }
