// The map of the 16 regions on regions.html (docs/regions.mjs). Without this script every region is a link to its row
// in the list below the map, so everything still works. With it, from 64rem:
//   - hovering or focusing a region shows its name and capital beside it (it stays while the pointer is on it, and
//     Escape hides it: WCAG 1.4.13);
//   - the map is one tab stop, and the arrow keys move between regions in alphabetical order;
//   - when the region details are published, choosing a region opens a card of its facts beside it (Escape or Close
//     shuts it and focus goes back to the region); when they are not, choosing a region follows its link to the row.
// The list and the map stay in step: the open row's region (or the row the address points to) is marked on the map
// and on the phone picture. Below 64rem the map is a picture: a tap on a region goes to its row.
// Loaded as a module file, so it runs under the strict Content Security Policy; positions are set through the CSSOM.
const doc = document;
const mapEl = doc.querySelector('.docs-map');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
if (mapEl) {
  try {
    // The line drawing plays once: when the labels have faded in, the drawing class goes, so it never replays.
    const labelsEl = mapEl.querySelector('.docs-map__labels');
    const done = () => mapEl.classList.remove('docs-map--draw');
    if (labelsEl && getComputedStyle(labelsEl).animationName !== 'none') labelsEl.addEventListener('animationend', done, { once: true });
    else done();
  } catch (e) { /* the drawing simply stays */ (self.reportError ?? ((x) => setTimeout(() => { throw x; })))(e); }
  try { setUp(); } catch (e) { /* the links still work; the error is reported, not hidden */ (self.reportError ?? ((x) => setTimeout(() => { throw x; })))(e); }
}

function setUp() {
  const panel = doc.getElementById('docs-regionpanel');
  const wide = matchMedia('(min-width: 64rem)');
  const hostEl = mapEl.closest('.docs-hero__map');
  const svgEl = mapEl.querySelector('.docs-map__svg');
  const tip = doc.getElementById('docs-map-tip');
  const heading = doc.getElementById('docs-regionpanel-h');
  const body = panel?.querySelector('.docs-regionpanel__body');
  const links = [...mapEl.querySelectorAll('.docs-map__region')];
  const nameOf = (l) => l.getAttribute('aria-label').split(',')[0];
  const order = [...links].sort((x, y) => nameOf(x).localeCompare(nameOf(y), 'en'));
  const keys = mapEl.querySelector('.docs-map__keys');
  if (keys) keys.textContent = panel ? ' On the map, use the arrow keys to move from region to region, and Enter to show the facts.' : ' On the map, use the arrow keys to move from region to region, and Enter to go to the region in the list.';
  if (panel) panel.hidden = false;
  let current = null;
  const rove = (link) => { for (const l of links) l.setAttribute('tabindex', l === link ? '0' : '-1'); };
  rove(order[0]);
  // The gold outline is drawn again on top of the map, because regions drawn later would cover half of it.
  const selRing = mapEl.querySelector('.docs-map__ring--sel');
  const hotRing = mapEl.querySelector('.docs-map__ring--hot');
  const ring = (use, id, focus) => {
    if (!use) return;
    if (id) use.setAttribute('href', `#shape-${id}`); else use.removeAttribute('href');
    use.classList.toggle('is-focus', !!focus);
  };
  const idOf = (link) => link.getAttribute('href').slice(1);
  const entryOf = (link) => doc.getElementById(idOf(link));
  const overlap = (a, b) => {
    const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    return w > 0 && h > 0 ? w * h : 0;
  };
  // Place a box beside a region, or beside the map: never over the chosen region or the headline, inside the
  // window, and covering as little of the map as it can.
  const place = (box, link, w, h, gap) => {
    const r = link.getBoundingClientRect(), host = hostEl.getBoundingClientRect(), map = svgEl.getBoundingClientRect();
    const vw = doc.documentElement.clientWidth, vh = innerHeight, m = 8;
    const no = doc.querySelector('.docs-hero h1')?.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const tries = [[r.right + gap, cy - h / 2], [r.left - gap - w, cy - h / 2], [cx - w / 2, r.bottom + gap], [cx - w / 2, r.top - gap - h], [map.right + gap, cy - h / 2], [map.left - gap - w, cy - h / 2]];
    let best = null;
    tries.forEach(([tx, ty], i) => {
      const x = Math.min(Math.max(tx, m), vw - w - m), y = Math.min(Math.max(ty, m), Math.max(m, vh - h - m));
      const bx = { left: x, top: y, right: x + w, bottom: y + h };
      const score = overlap(bx, r) * 1e6 + (no ? overlap(bx, no) * 1000 : 0) + overlap(bx, map) * 0.01 + i;
      if (!best || score < best.score) best = { score, x, y };
    });
    box.style.left = `${Math.round(best.x - host.left)}px`;
    box.style.top = `${Math.round(best.y - host.top)}px`;
  };
  let tipFor = null, tipTimer = 0;
  const hideTip = () => { clearTimeout(tipTimer); tipFor = null; if (tip) tip.hidden = true; };
  const showTip = (link) => {
    const entry = entryOf(link);
    if (!tip || !entry || !wide.matches || link === current) { hideTip(); return; }
    clearTimeout(tipTimer);
    tipFor = link;
    tip.replaceChildren(doc.createElement('strong'), ', capital ', doc.createElement('span'));
    tip.querySelector('strong').textContent = entry.querySelector('.docs-regionlist__name').textContent;
    tip.querySelector('span').textContent = entry.querySelector('.docs-regionlist__capital').textContent;
    tip.hidden = false;
    place(tip, link, tip.offsetWidth, tip.offsetHeight, 6);
  };
  const hideTipSoon = () => { clearTimeout(tipTimer); tipTimer = setTimeout(hideTip, 300); };
  if (tip) {
    tip.addEventListener('mouseenter', () => clearTimeout(tipTimer));
    tip.addEventListener('mouseleave', () => { if (tipFor && doc.activeElement !== tipFor) ring(hotRing, null); hideTipSoon(); });
  }
  doc.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && tip && !tip.hidden) hideTip(); });

  // The list and the map stay in step.
  const rows = [...doc.querySelectorAll('.docs-regionlist__more')];
  const pics = [...mapEl.querySelectorAll('.docs-map__pic, .docs-map__picture .docs-map__label')];
  const listedId = () => {
    if (panel) return rows.find((d) => d.open)?.parentNode.id ?? null;
    const t = location.hash ? doc.getElementById(decodeHash()) : null;
    return t?.classList.contains('docs-regionlist__item') ? t.id : null;
  };
  const deactivate = () => {
    if (!current) return null;
    const was = current;
    panel.classList.remove('is-active');
    was.removeAttribute('aria-current');
    current = null;
    return was;
  };
  const showListed = () => {
    const id = listedId();
    // A row opened in the list takes over the selection from a card left open for another region.
    if (current && id && id !== idOf(current)) deactivate();
    for (const el of pics) el.classList.toggle('is-on', el.getAttribute('data-region') === id);
    for (const l of links) l.classList.toggle('is-listed', idOf(l) === id);
    if (current) return;
    ring(selRing, id);
    for (const t of mapEl.querySelectorAll('.docs-map__svg .docs-map__label')) t.classList.toggle('is-selected', !!id && t.getAttribute('data-region') === id);
  };

  const close = (refocus) => {
    const was = deactivate();
    if (!was) return;
    const row = rows.find((d) => d.parentNode.id === idOf(was));
    if (row?.open) row.open = false;
    showListed();
    if (refocus) was.focus();
  };
  const choose = (link) => {
    if (current === link) { close(true); return; }
    const id = idOf(link), entry = entryOf(link);
    if (!entry) return;
    hideTip();
    for (const l of links) l.removeAttribute('aria-current');
    for (const t of mapEl.querySelectorAll('.docs-map__label')) t.classList.toggle('is-selected', t.getAttribute('data-region') === id);
    link.setAttribute('aria-current', 'true');
    ring(selRing, id);
    current = link;
    rove(link);
    heading.textContent = entry.querySelector('.docs-regionlist__name').textContent;
    body.replaceChildren(...['.docs-regionlist__facts', '.docs-regionlist__sources'].map((s) => entry.querySelector(s)?.cloneNode(true)).filter(Boolean));
    panel.classList.add('is-active');
    place(panel, link, panel.offsetWidth, panel.offsetHeight, 12);
    heading.focus({ preventScroll: true });
    const more = entry.querySelector('details');
    if (more && !more.open) more.open = true;
  };

  for (const link of links) {
    // Without the published details the link does what a link does: it goes to the region's row.
    link.addEventListener('click', (ev) => { if (!panel || !wide.matches) return; ev.preventDefault(); choose(link); });
    link.addEventListener('keydown', (ev) => {
      const i = order.indexOf(link);
      let to = null;
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') to = order[(i + 1) % order.length];
      else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') to = order[(i - 1 + order.length) % order.length];
      else if (ev.key === 'Home') to = order[0];
      else if (ev.key === 'End') to = order.at(-1);
      else if (panel && ev.key === ' ') { ev.preventDefault(); choose(link); }
      else if (panel && ev.key === 'Escape' && current) { ev.preventDefault(); close(false); }
      else if (panel && ev.key === 'Tab' && !ev.shiftKey && link === current) { ev.preventDefault(); heading.focus({ preventScroll: true }); }
      if (to) { ev.preventDefault(); rove(to); to.focus(); }
    });
    const rid = idOf(link);
    link.addEventListener('mouseenter', () => { if (doc.activeElement !== link) ring(hotRing, rid, false); showTip(link); });
    link.addEventListener('mouseleave', () => { if (doc.activeElement !== link) ring(hotRing, null); hideTipSoon(); });
    link.addEventListener('focus', () => { rove(link); if (link.matches(':focus-visible')) { ring(hotRing, rid, true); showTip(link); } });
    link.addEventListener('blur', () => { ring(hotRing, null); hideTip(); });
  }

  if (panel) {
    // The card closes when focus goes anywhere but the card and its region, so it never covers what has focus. Tab
    // from the end of the card goes on to the next region; Shift+Tab from its start goes back to the region.
    let tabbing = false;
    const leaving = (ev) => {
      const to = ev.relatedTarget, forward = tabbing;
      tabbing = false;
      if (!current || !to || panel.contains(to) || to === current) return;
      const i = order.indexOf(current);
      if (forward && panel.contains(ev.target) && i < order.length - 1 && (panel.compareDocumentPosition(to) & Node.DOCUMENT_POSITION_FOLLOWING)) {
        const next = order[i + 1];
        close(false); rove(next); next.focus();
        return;
      }
      close(false);
    };
    panel.addEventListener('focusout', leaving);
    mapEl.addEventListener('focusout', (ev) => { if (ev.target === current) leaving(ev); });
    panel.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') { ev.preventDefault(); close(true); return; }
      if (ev.key !== 'Tab' || !current) return;
      tabbing = !ev.shiftKey;
      const stops = [heading, ...panel.querySelectorAll('a[href], button')];
      const i = order.indexOf(current);
      if (ev.shiftKey && (ev.target === heading || ev.target === stops[1])) { ev.preventDefault(); current.focus(); }
      else if (!ev.shiftKey && ev.target === stops.at(-1) && i < order.length - 1) {
        ev.preventDefault();
        const next = order[i + 1];
        close(false); rove(next); next.focus();
      }
    });
    panel.querySelector('.docs-regionpanel__close').addEventListener('click', () => close(true));
    doc.addEventListener('click', (ev) => { if (current && !panel.contains(ev.target) && !ev.target.closest?.('.docs-map__region')) close(false); });
    for (const d of rows) d.addEventListener('toggle', showListed);
  }
  addEventListener('resize', () => { if (current) { if (wide.matches) place(panel, current, panel.offsetWidth, panel.offsetHeight, 12); else close(false); } hideTip(); });

  // A region link followed to the list (no script, or a shared link) opens that region's row.
  const openEntry = () => {
    const li = location.hash ? doc.getElementById(decodeHash()) : null;
    const more = li?.classList.contains('docs-regionlist__item') && li.querySelector('details');
    if (more) more.open = true;
    showListed();
  };
  addEventListener('hashchange', openEntry);
  openEntry();

  doc.querySelectorAll('.docs-regionlist__back-narrow').forEach((link) => {
    link.addEventListener('click', () => {
      if (!wide.matches) mapEl.focus({ preventScroll: true });
    });
  });

  // On phones the map is a picture: a tap on a region goes to its row. No tab stops: the list is the control.
  mapEl.querySelector('.docs-map__picture')?.addEventListener('click', (ev) => {
    const shape = ev.target.closest?.('[data-region]');
    const li = shape && doc.getElementById(shape.getAttribute('data-region'));
    if (!li || wide.matches) return;
    const more = li.querySelector('details');
    if (!more) { location.hash = li.id; return; } // the row is marked as the address's target, and the map follows
    more.open = true;
    showListed();
    more.querySelector('summary').focus({ preventScroll: true });
    li.scrollIntoView({ block: 'start', behavior: reduce.matches ? 'auto' : 'smooth' });
  });
}

// A malformed address (a stray % in the hash) must never stop the page.
function decodeHash() {
  try { return decodeURIComponent(location.hash.slice(1)); } catch { return ''; }
}
