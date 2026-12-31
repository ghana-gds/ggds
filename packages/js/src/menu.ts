/**
 * Header menu. Markup: a `.ggds-header__menu-button` (rendered with `hidden`) whose `aria-controls` names the `<nav>`.
 * Without this script the button stays hidden and the navigation stays visible (one row from 80rem, a list under the
 * name below that).
 *
 * With it, the header measures itself: the sections stay on one row whenever they fit beside the name and Search, at
 * any width, and go behind the menu button only when they do not. A short menu stays on one row on a tablet; a long
 * one collapses on a small laptop instead of running off the page. The header sets `data-ggds-nav="inline"` or
 * `"menu"`, and the CSS follows it.
 *
 * The menu opens in place and pushes the page down; it never covers the page, so focus cannot move onto hidden
 * content behind it (a full-screen drawer that covers the page fails WCAG 2.4.11 Focus Not Obscured). Because the
 * header is sticky, an open menu would cover the page once it scrolls, so the menu closes when focus leaves it and
 * when the page is scrolled away from it.
 */
export function initMenu(button: HTMLButtonElement): void {
  const navId = button.getAttribute('aria-controls');
  const nav = navId ? document.getElementById(navId) : null;
  if (!nav || button.dataset['ggdsReady']) return;
  button.dataset['ggdsReady'] = 'true';

  const header = button.closest<HTMLElement>('.ggds-header');
  const row = nav.parentElement;
  const list = nav.querySelector<HTMLElement>('.ggds-header__list') ?? nav;
  const name = header?.querySelector<HTMLElement>('.ggds-header__name') ?? null;
  const country = header?.querySelector<HTMLElement>('.ggds-header__country') ?? null;

  const isOpen = (): boolean => button.getAttribute('aria-expanded') === 'true';
  const isMenu = (): boolean => header?.dataset['ggdsNav'] !== 'inline';
  let openedAt = 0;

  const setOpen = (open: boolean): void => {
    button.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    openedAt = window.scrollY;
  };

  const close = (returnFocus: boolean): void => {
    if (!isOpen()) return;
    setOpen(false);
    if (returnFocus) button.focus();
  };

  nav.classList.add('ggds-header__nav--collapsible');
  button.hidden = false;
  setOpen(false);

  // On one row the name gives way to the sections, but only so far: two lines, or three for a long name (a ministry's),
  // and the line under it ("Republic of Ghana") on one.
  const lines = (el: HTMLElement | null): number => {
    if (!el || !el.offsetHeight) return 0;
    const line = parseFloat(getComputedStyle(el).lineHeight) || el.offsetHeight;
    return Math.round(el.getBoundingClientRect().height / line);
  };
  const nameFits = (): boolean =>
    lines(name) <= (name?.classList.contains('ggds-header__name--long') ? 3 : 2) && lines(country) <= 1;

  // One row if it fits, the menu if not. Measured with the one-row layout applied: reading the layout straight after
  // setting the attribute happens before the page is drawn, so nobody sees the trial.
  let width = -1;
  const layout = (): void => {
    if (!header || !row) return;
    const now = header.getBoundingClientRect().width;
    if (now === width) return;
    width = now;
    header.dataset['ggdsNav'] = 'inline';
    const fits = row.scrollWidth <= row.clientWidth + 1 && list.scrollWidth <= nav.clientWidth + 1 && nameFits();
    header.dataset['ggdsNav'] = fits ? 'inline' : 'menu';
    if (fits) setOpen(false); // a menu left open is closed again if the header narrows later
  };
  layout();
  if (header && 'ResizeObserver' in window) {
    // The change waits for the next frame, so a change of height cannot loop back into the observer.
    let frame = 0;
    new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(layout);
    }).observe(header);
  }
  document.fonts?.ready.then(() => { width = -1; layout(); }).catch(() => {});

  button.addEventListener('click', () => setOpen(!isOpen()));

  // Escape closes the menu from the button or from anywhere inside it, and returns focus to the button.
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !isOpen() || !isMenu()) return;
    const active = document.activeElement;
    close(active === button || nav.contains(active) || active === document.body);
  });

  // Focus moving on past the menu (Tab from its last link) closes it, so the sticky menu cannot cover what has focus.
  const leaving = (event: FocusEvent): void => {
    const next = event.relatedTarget;
    if (next instanceof Node && next !== button && !nav.contains(next) && isMenu()) close(false);
  };
  nav.addEventListener('focusout', leaving);
  button.addEventListener('focusout', leaving);

  // Choosing a link closes the menu (it matters for links within the page and for single-page apps).
  nav.addEventListener('click', (event) => {
    if (isMenu() && event.target instanceof Element && event.target.closest('a')) close(false);
  });

  // Scrolling the page by more than the menu's own height closes it, unless someone is moving through its links.
  window.addEventListener('scroll', () => {
    if (!isOpen() || !isMenu() || nav.contains(document.activeElement)) return;
    if (Math.abs(window.scrollY - openedAt) > nav.offsetHeight) close(false);
  }, { passive: true });
}
