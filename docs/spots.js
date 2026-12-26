// Spot drawings (docs/spots.mjs): each one draws on once, as it comes into view. Loaded only by a page with a
// drawing. Does nothing without IntersectionObserver, with reduced motion or with forced colours, and for a drawing
// marked data-illus-static: the drawing is then simply shown finished, as it is without JavaScript.
try {
  const m = window.matchMedia;
  const still = m && (m('(prefers-reduced-motion: reduce)').matches || m('(forced-colors: active)').matches);
  if ('IntersectionObserver' in window && !still) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.replace('illus--pending', 'illus--play');
        io.unobserve(e.target);
      }
    }, { threshold: 0.35 });
    for (const s of document.querySelectorAll('.docs-spot svg.illus:not([data-illus-static])')) {
      s.classList.add('illus--pending');
      io.observe(s);
    }
  }
} catch (e) { /* the drawings stay as they are: finished */ (self.reportError ?? ((x) => setTimeout(() => { throw x; })))(e); }
