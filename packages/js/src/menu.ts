/**
 * The header without a framework. Before this runs, Search and the sections are links to their own pages, the
 * language and account menus are <details>, and the navigation is a list. This adds:
 * - a shadow once the page has scrolled (.ggds-header--scrolled);
 * - the search panel: it opens under the header and takes focus. Escape or a click outside closes it;
 * - from 80rem, a panel under the header for each section that has one, one open at a time. Moving to another section
 *   changes the content in 280 ms and the panel stays open. Escape or a click outside closes it;
 * - below 80rem, the Menu button and the menu that drops from the top edge (460/300 ms), with a second level and
 *   Back. Focus stays inside while it is open; Escape closes it and returns focus;
 * - language and account menus that close with Escape, with a click or focus outside, and when another part opens.
 */
const NARROW_QUERY = '(max-width: 79.99rem)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const WIDE_REM = 80;
const CLOSE_MS = 300;
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function isElementVisible(el: HTMLElement): boolean {
  if (el.hidden || el.closest('[hidden]')) return false;
  const style = window.getComputedStyle(el);
  return style.display !== 'none' && style.visibility !== 'hidden';
}

function setInert(el: HTMLElement, value: boolean): void {
  if ('inert' in el) {
    (el as HTMLElement & { inert: boolean }).inert = value;
  }
}

/** Turn a link to a page into the button that opens a panel here instead. A <button> only gets its closed state. */
function asButton(opener: HTMLElement): void {
  opener.setAttribute('aria-expanded', 'false');
  if (opener.tagName !== 'A') return;
  opener.setAttribute('role', 'button');
  opener.addEventListener('click', (event) => event.preventDefault());
  opener.addEventListener('keydown', (event) => {
    if (event.key !== ' ') return;
    event.preventDefault();
    opener.click();
  });
}

/** Enhance a whole `.ggds-header` element (scrolled shadow, search panel, sections, menus and the phone menu). */
export function initHeader(header: HTMLElement): void {
  if (header.dataset['ggdsReady']) return;
  header.dataset['ggdsReady'] = 'true';

  const doc = header.ownerDocument;
  const narrowMedia = window.matchMedia(NARROW_QUERY);
  const menuButton = header.querySelector<HTMLButtonElement>('.ggds-header__menu-button[aria-controls]');
  const navId = menuButton?.getAttribute('aria-controls');
  const nav = (navId ? doc.getElementById(navId) : null) ?? header.querySelector<HTMLElement>('.ggds-header__nav');

  const searchButton = header.querySelector<HTMLElement>('.ggds-header__search[aria-controls]');
  const searchPanelId = searchButton?.getAttribute('aria-controls');
  const searchPanel = searchPanelId ? doc.getElementById(searchPanelId) : null;

  // Mega-menu / phone drill-down triggers inside primary nav
  const triggers = nav ? Array.from(nav.querySelectorAll<HTMLElement>('.ggds-header__trigger[aria-controls]')) : [];
  const panelMap = new Map<HTMLElement, HTMLElement>();
  const closeTimers = new WeakMap<HTMLElement, number>();
  for (const trigger of triggers) {
    const id = trigger.getAttribute('aria-controls');
    const panel = id ? doc.getElementById(id) : null;
    if (panel) panelMap.set(trigger, panel);
  }

  // Language and account menus
  const menus = Array.from(header.querySelectorAll<HTMLDetailsElement>('details.ggds-header__dropdown'));

  const isNarrow = (): boolean => {
    const width = header.getBoundingClientRect().width;
    if (width > 0) {
      const rootPx = parseFloat(window.getComputedStyle(doc.documentElement).fontSize) || 16;
      return width < WIDE_REM * rootPx;
    }
    return narrowMedia.matches;
  };

  let trayOpen = false;
  let activeTrigger: HTMLElement | null = null;
  let searchOpen = false;
  let returningTimer = 0;

  // --- Sticky scrolled state (passive listener + requestAnimationFrame) ---
  let scrollRaf = false;
  const updateScroll = (): void => {
    scrollRaf = false;
    const scrolled = window.scrollY > 0 && header.getBoundingClientRect().top <= 1;
    header.classList.toggle('ggds-header--scrolled', scrolled);
  };
  window.addEventListener('scroll', () => {
    if (!scrollRaf) {
      scrollRaf = true;
      window.requestAnimationFrame(updateScroll);
    }
  }, { passive: true });
  updateScroll();

  // --- Helpers to close each surface cleanly ---
  const hidePanelImmediate = (trigger: HTMLElement, panel: HTMLElement): void => {
    const pending = closeTimers.get(panel);
    if (pending !== undefined) {
      window.clearTimeout(pending);
      closeTimers.delete(panel);
    }
    trigger.setAttribute('aria-expanded', 'false');
    panel.classList.remove('is-closing', 'ggds-header__panel--switching');
    panel.hidden = true;
  };

  const closeMegaPanel = (immediate = false): void => {
    if (!activeTrigger) return;
    const trigger = activeTrigger;
    const panel = panelMap.get(trigger);
    activeTrigger = null;
    trigger.setAttribute('aria-expanded', 'false');
    if (nav) nav.classList.remove('ggds-header__nav--drilled');
    if (!panel) return;

    if (immediate || isNarrow() || prefersReducedMotion()) {
      hidePanelImmediate(trigger, panel);
      return;
    }

    panel.classList.remove('ggds-header__panel--switching');
    panel.classList.add('is-closing');
    const timer = window.setTimeout(() => {
      closeTimers.delete(panel);
      panel.classList.remove('is-closing');
      panel.hidden = true;
    }, CLOSE_MS);
    closeTimers.set(panel, timer);
  };

  const closeMenus = (except?: HTMLDetailsElement): void => {
    for (const menu of menus) if (menu !== except) menu.open = false;
  };

  const closeSearch = (): void => {
    if (!searchOpen) return;
    searchOpen = false;
    searchButton?.setAttribute('aria-expanded', 'false');
    if (searchPanel) searchPanel.hidden = true;
  };

  const syncNavInert = (): void => {
    if (!nav || !menuButton) return;
    setInert(nav, isNarrow() && !trayOpen);
  };

  const setTrayOpen = (open: boolean): void => {
    if (!nav || !menuButton) return;
    if (open) {
      closeSearch();
      closeMenus();
    } else {
      window.clearTimeout(returningTimer);
      nav.classList.remove('ggds-header__nav--drilled', 'ggds-header__nav--returning');
      if (activeTrigger) {
        const panel = panelMap.get(activeTrigger);
        if (panel) hidePanelImmediate(activeTrigger, panel);
        activeTrigger = null;
      }
    }
    trayOpen = open;
    menuButton.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    syncNavInert();
  };

  // --- Initial narrow-screen enhancement ---
  if (nav && menuButton) {
    nav.classList.add('ggds-header__nav--collapsible');
    menuButton.hidden = false;
    menuButton.dataset['ggdsReady'] = 'true';
    setTrayOpen(false);

    menuButton.addEventListener('click', () => {
      setTrayOpen(!trayOpen);
    });
  }

  // --- Search panel ---
  if (searchButton && searchPanel) {
    asButton(searchButton);
    searchButton.addEventListener('click', () => {
      const next = !searchOpen;
      if (next) {
        if (trayOpen) setTrayOpen(false);
        closeMegaPanel(true);
        closeMenus();
        searchOpen = true;
        searchButton.setAttribute('aria-expanded', 'true');
        searchPanel.hidden = false;
        const input = searchPanel.querySelector<HTMLInputElement>('.ggds-search__input, input[type="search"], input');
        input?.focus();
      } else {
        closeSearch();
      }
    });
  }

  // --- Sections: a panel under the header on wide screens, the second level of the menu on phones ---
  for (const [trigger, panel] of panelMap.entries()) {
    asButton(trigger);
    trigger.addEventListener('click', () => {
      if (isNarrow()) {
        // Phone second-level drill-down
        if (activeTrigger && activeTrigger !== trigger) {
          const prevPanel = panelMap.get(activeTrigger);
          if (prevPanel) hidePanelImmediate(activeTrigger, prevPanel);
        }
        window.clearTimeout(returningTimer);
        nav?.classList.remove('ggds-header__nav--returning');
        nav?.classList.add('ggds-header__nav--drilled');
        activeTrigger = trigger;
        trigger.setAttribute('aria-expanded', 'true');
        panel.hidden = false;
        const backBtn = panel.querySelector<HTMLButtonElement>('.ggds-header__back');
        backBtn?.focus();
        return;
      }

      // Wide desktop mega menu
      closeSearch();
      closeMenus();

      if (activeTrigger === trigger) {
        closeMegaPanel(false);
        return;
      }

      const wasOpen = activeTrigger !== null;
      if (activeTrigger) {
        const prevPanel = panelMap.get(activeTrigger);
        if (prevPanel) hidePanelImmediate(activeTrigger, prevPanel);
      }

      const pending = closeTimers.get(panel);
      if (pending !== undefined) {
        window.clearTimeout(pending);
        closeTimers.delete(panel);
      }

      panel.classList.remove('is-closing');
      panel.classList.toggle('ggds-header__panel--switching', wasOpen && !prefersReducedMotion());
      panel.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      activeTrigger = trigger;
    });

    const backBtn = panel.querySelector<HTMLButtonElement>('.ggds-header__back');
    backBtn?.addEventListener('click', () => {
      hidePanelImmediate(trigger, panel);
      activeTrigger = null;
      if (nav) {
        nav.classList.remove('ggds-header__nav--drilled');
        if (!prefersReducedMotion()) {
          nav.classList.add('ggds-header__nav--returning');
          window.clearTimeout(returningTimer);
          returningTimer = window.setTimeout(() => {
            nav.classList.remove('ggds-header__nav--returning');
          }, CLOSE_MS);
        }
      }
      trigger.focus();
    });
  }

  // --- Language and account menus: <details> opens and closes them; opening one closes the rest of the header ---
  for (const menu of menus) {
    menu.addEventListener('toggle', () => {
      if (!menu.open) return;
      if (trayOpen) setTrayOpen(false);
      closeMegaPanel(true);
      closeSearch();
      closeMenus(menu);
    });
  }

  // --- Keyboard handling: Escape closes active surface & returns focus; Tab trapped in open phone tray ---
  doc.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (searchOpen) {
        event.preventDefault();
        closeSearch();
        searchButton?.focus();
        return;
      }
      const openMenu = menus.find((menu) => menu.open);
      if (openMenu) {
        event.preventDefault();
        openMenu.open = false;
        openMenu.querySelector('summary')?.focus();
        return;
      }
      if (isNarrow() && trayOpen) {
        event.preventDefault();
        setTrayOpen(false);
        menuButton?.focus();
        return;
      }
      if (!isNarrow() && activeTrigger) {
        const trigger = activeTrigger;
        event.preventDefault();
        closeMegaPanel(false);
        trigger.focus();
      }
      return;
    }

    if (event.key === 'Tab' && isNarrow() && trayOpen && nav && menuButton) {
      const trayItems = Array.from(nav.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(isElementVisible);
      const cycle = [menuButton, ...trayItems];
      const first = cycle[0];
      const last = cycle[cycle.length - 1];
      if (!first || !last) return;

      const active = doc.activeElement as HTMLElement | null;
      if (!active || !cycle.includes(active)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });

  // --- Focus leaving an open section or menu closes it (WCAG 2.4.11 Focus Not Obscured) ---
  doc.addEventListener('focusin', (event) => {
    const target = event.target as Node | null;
    if (!target) return;

    if (!isNarrow() && activeTrigger && nav && !nav.contains(target)) {
      closeMegaPanel(false);
    }
    closeMenus(menus.find((menu) => menu.contains(target)));
  });

  // --- Click outside closes an open section, search panel, menu or the phone menu ---
  doc.addEventListener('click', (event) => {
    const target = event.target as Node | null;
    if (!target) return;

    if (searchOpen && searchPanel && searchButton && !searchPanel.contains(target) && !searchButton.contains(target)) {
      closeSearch();
    }

    closeMenus(menus.find((menu) => menu.contains(target)));

    if (!isNarrow() && activeTrigger) {
      const item = activeTrigger.closest('.ggds-header__item');
      if (item && !item.contains(target)) {
        closeMegaPanel(false);
      }
    }

    if (isNarrow() && trayOpen && !header.contains(target)) {
      setTrayOpen(false);
    }
  });

  // --- Crossing 80rem resets narrow/wide state cleanly ---
  let lastNarrow = isNarrow();
  const handleLayoutChange = (): void => {
    const nowNarrow = isNarrow();
    if (nowNarrow === lastNarrow) return;
    lastNarrow = nowNarrow;
    if (trayOpen) setTrayOpen(false);
    if (activeTrigger) closeMegaPanel(true);
    syncNavInert();
  };
  narrowMedia.addEventListener('change', handleLayoutChange);
  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(handleLayoutChange);
    ro.observe(header);
  }
}

/**
 * Enhance a header menu button (or `.ggds-header`). Kept as `initMenu` so `@ggds/js`'s `initAll` and existing sites
 * keep working with no import changes.
 */
export function initMenu(button: HTMLElement): void {
  const header = button.closest<HTMLElement>('.ggds-header');
  if (header) {
    initHeader(header);
    return;
  }

  // Fallback for a bare menu button + nav fixture mounted outside a `.ggds-header`.
  const navId = button.getAttribute('aria-controls');
  const nav = navId ? button.ownerDocument.getElementById(navId) : null;
  if (!nav || button.dataset['ggdsReady']) return;
  button.dataset['ggdsReady'] = 'true';

  const narrow = window.matchMedia(NARROW_QUERY);
  const setOpen = (open: boolean): void => {
    button.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
    setInert(nav, narrow.matches && !open);
  };

  nav.classList.add('ggds-header__nav--collapsible');
  button.hidden = false;
  setOpen(false);

  button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && narrow.matches && nav.classList.contains('is-open')) {
      setOpen(false);
      button.focus();
    }
  });
  narrow.addEventListener('change', () => setOpen(false));
}
