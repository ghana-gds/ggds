/**
 * Entry point that enhances the page as soon as it loads: `<script type="module" src="auto.js">`. It loads only
 * the scripts the page's components need, so a page with a header and a form never downloads the search, file upload
 * or timeout warning code. initAll in index.js does the same with every script, for bundlers and for content added
 * after the page loads.
 */
interface Part { selector: string; load: () => Promise<() => void> }

/** One component: the elements it starts on, the module that holds it, and how to start one element. */
function part<M, E extends Element>(selector: string, load: () => Promise<M>, start: (m: M, el: E) => void): Part {
  return {
    selector,
    load: async () => {
      const m = await load();
      return () => document.querySelectorAll<E>(selector).forEach((el) => start(m, el));
    },
  };
}

// The same components, selectors and order as initAll.
const PARTS: Part[] = [
  part('.ggds-header__menu-button[aria-controls]', () => import('./menu.js'), (m, el: HTMLButtonElement) => m.initMenu(el)),
  // Every header, with a menu button or not (a service header has none): mega menu, search panel, scrolled edge.
  part('.ggds-header', () => import('./menu.js'), (m, el: HTMLElement) => m.initHeader(el)),
  part('.ggds-language-switcher__button[aria-controls]', () => import('./language-switcher.js'), (m, el: HTMLButtonElement) => m.initLanguageSwitcher(el)),
  part('[data-ggds-module="error-summary"]', () => import('./error-summary.js'), (m, el: HTMLElement) => m.initErrorSummary(el)),
  part('[data-ggds-module="character-count"]', () => import('./character-count.js'), (m, el: HTMLElement) => m.initCharacterCount(el)),
  part('[data-ggds-module="password-input"]', () => import('./password-input.js'), (m, el: HTMLElement) => m.initPasswordInput(el)),
  part('[data-ggds-module="file-upload"]', () => import('./file-upload.js'), (m, el: HTMLElement) => m.initFileUpload(el)),
  part('[data-ggds-dialog]', () => import('./dialog.js'), (m, el: HTMLElement) => m.initDialogOpener(el)),
  part('dialog.ggds-dialog', () => import('./dialog.js'), (m, el: HTMLDialogElement) => m.initDialog(el)),
  part('[data-ggds-module="timeout-warning"]', () => import('./timeout-warning.js'), (m, el: HTMLElement) => m.initTimeoutWarning(el)),
  part('table.ggds-table--stack', () => import('./table.js'), (m, el: HTMLTableElement) => m.initStackedTable(el)),
  part('[data-ggds-steps], [data-ggds-show-all], .ggds-accordion', () => import('./show-all.js'), (m, el: HTMLElement) => m.initShowAll(el)),
];

async function start(): Promise<void> {
  const used = PARTS.filter((p) => document.querySelector(p.selector) !== null);
  // Load in parallel, start in initAll's order. A module that fails to load leaves the others working: its
  // components stay as they are without JavaScript.
  const loaded = await Promise.allSettled(used.map((p) => p.load()));
  // As in initAll, the class arrives in the same task as the enhancements, so a site's CSS for it never shows a
  // component that is not working yet.
  document.documentElement.classList.add('ggds-js-enabled');
  for (const r of loaded) if (r.status === 'fulfilled') r.value();
}

void start();

// A module, not a script: its names stay out of the page's global scope and out of the types sites see.
export {};
