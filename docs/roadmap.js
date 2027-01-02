// The roadmap page only (docs/roadmap.mjs): open one version at a time from the path, and filter the work by who does
// it. Without this script every version is on the page and the path is a list of links to them.
// A link to a version (#v0-8) opens that version. Loaded as a module file, for the strict Content Security Policy.
const road = document.querySelector('.docs-road');
if (road) {
  const links = [...road.querySelectorAll('.docs-road__link')];
  const stages = [...road.querySelectorAll('.docs-stage')];
  const chips = [...road.querySelectorAll('.docs-chip')];
  const all = road.querySelector('.docs-road__all');
  const status = road.querySelector('[role="status"]');
  const slugOf = (stage) => stage.getAttribute('aria-labelledby');
  const known = (slug) => stages.some((s) => slugOf(s) === slug);
  let version = road.dataset.start; // '' shows every version
  let who = '';

  const show = (say) => {
    let n = 0;
    const label = chips.find((c) => c.dataset.who === who).textContent;
    for (const stage of stages) {
      stage.hidden = version !== '' && slugOf(stage) !== version;
      let here = 0;
      for (const li of stage.querySelectorAll('.docs-work')) {
        li.hidden = who !== '' && !li.dataset.who.split(' ').includes(who);
        if (!li.hidden) here += 1;
      }
      const none = stage.querySelector('.docs-stage__none');
      none.hidden = here > 0;
      none.textContent = here ? '' : `Nothing in this version for: ${label}.`;
      // With every version on show, one with no work for the chosen group is left out.
      if (version === '' && !here) stage.hidden = true;
      if (!stage.hidden) n += here;
    }
    for (const a of links) {
      if (a.hash.slice(1) === version) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    }
    for (const c of chips) c.setAttribute('aria-pressed', String(c.dataset.who === who));
    road.classList.toggle('docs-road--one', version !== '');
    all.setAttribute('aria-pressed', String(version === ''));
    if (say) status.textContent = `${n} ${n === 1 ? 'piece' : 'pieces'} of work shown${who ? ` for: ${label}` : ''}, ${version ? `in version ${version.slice(1).replaceAll('-', '.')}` : 'in every version'}.`;
  };

  const open = (slug) => { version = slug; show(false); };
  for (const a of links) {
    a.addEventListener('click', (ev) => {
      if (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return;
      ev.preventDefault();
      open(a.hash.slice(1));
      history.replaceState(null, '', a.hash);
      const h = document.getElementById(version);
      h.focus({ preventScroll: true });
      h.scrollIntoView({ block: 'nearest' });
    });
  }
  // Who: the work of one group is spread over the versions, so choosing a group shows them all.
  for (const c of chips) {
    c.addEventListener('click', () => {
      who = c.dataset.who;
      if (who) version = '';
      show(true);
    });
  }
  all.addEventListener('click', () => { version = version === '' ? road.dataset.start : ''; show(true); });
  const fromHash = () => {
    const slug = location.hash.slice(1);
    if (!known(slug)) return false;
    who = '';
    open(slug);
    document.getElementById(slug).scrollIntoView();
    return true;
  };
  addEventListener('hashchange', fromHash);
  if (!fromHash()) show(false);
  road.querySelector('[data-pending]').removeAttribute('data-pending');
}
