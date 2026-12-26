/** A search suggestion. With href, choosing it goes to that page; without it, the text is filled in and submitted. */
export interface SearchSuggestion {
  text: string;
  href?: string;
}

/** A suggestion's link, resolved against this page, if it is http(s): never javascript: or data:, which a
 * suggestion service that echoes what people type could otherwise turn into script on this page. */
function safeHref(href: string): string | null {
  try {
    const url = new URL(href, window.location.href);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

export interface SearchOptions {
  suggest: (query: string) => Promise<SearchSuggestion[]>;
  /** Keep up to five recent searches on this device. Default: false. */
  recent?: boolean;
}

const TEXT = {
  suggestions: '{count} suggestions',
  suggestionsLabel: 'Suggestions',
  recentLabel: 'Recent searches',
  clearRecent: 'Clear',
};

const DEBOUNCE_MS = 150;
const RECENT_KEY = 'ggds-search-recent';
const RECENT_LIMIT = 5;

/**
 * Enhance a `.ggds-search` form as an ARIA 1.2 combobox. Without this script it remains a plain GET form.
 * Translations come from data-ggds-suggestions, -suggestions-label, -recent-label and -clear-recent.
 * Returns a cleanup function, so framework components can remove every listener and enhancement on unmount.
 */
export function initSearch(form: HTMLFormElement, options: SearchOptions): () => void {
  if (form.dataset['ggdsReady']) return () => {};
  const input = form.querySelector<HTMLInputElement>('.ggds-search__input');
  if (!input || !input.id) return () => {};
  form.dataset['ggdsReady'] = 'true';

  const words = {
    suggestions: form.dataset['ggdsSuggestions'] ?? TEXT.suggestions,
    suggestionsLabel: form.dataset['ggdsSuggestionsLabel'] ?? TEXT.suggestionsLabel,
    recentLabel: form.dataset['ggdsRecentLabel'] ?? TEXT.recentLabel,
    clearRecent: form.dataset['ggdsClearRecent'] ?? TEXT.clearRecent,
  };
  const ariaAttributes = ['role', 'aria-autocomplete', 'aria-expanded', 'aria-controls', 'aria-activedescendant'];
  const originalAria = new Map(ariaAttributes.map((name) => [name, input.getAttribute(name)]));

  const panel = document.createElement('div');
  panel.className = 'ggds-search__panel';
  panel.hidden = true;

  const header = document.createElement('div');
  header.className = 'ggds-search__header';
  const heading = document.createElement('span');
  heading.className = 'ggds-search__heading';
  heading.id = `${input.id}-suggestions-heading`;
  const clear = document.createElement('button');
  clear.className = 'ggds-button ggds-button--quiet ggds-button--small ggds-search__clear';
  clear.type = 'button';
  clear.textContent = words.clearRecent;
  clear.hidden = true;
  header.append(heading);

  const list = document.createElement('div');
  list.className = 'ggds-search__suggestions';
  list.id = `${input.id}-suggestions`;
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-labelledby', heading.id);
  panel.append(header, list);

  const live = document.createElement('span');
  live.className = 'ggds-visually-hidden';
  live.setAttribute('aria-live', 'polite');
  live.setAttribute('aria-atomic', 'true');
  // Clear is visually in the panel header but sits outside it in the DOM. That keeps a keyboard path to it
  // after Tab closes the popup, and keeps a button out of the listbox's accessibility tree.
  form.append(panel, clear, live);

  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-expanded', 'false');
  input.setAttribute('aria-controls', list.id);

  let timer: ReturnType<typeof setTimeout> | undefined;
  let requestVersion = 0;
  let suggestions: SearchSuggestion[] = [];
  let items: SearchSuggestion[] = [];
  let active = -1;

  const readRecent = (): string[] => {
    if (!options.recent) return [];
    try {
      const saved: unknown = JSON.parse(window.localStorage.getItem(RECENT_KEY) ?? '[]');
      if (!Array.isArray(saved)) return [];
      return [...new Set(saved.filter((item): item is string => typeof item === 'string' && item.trim().length > 0).map((item) => item.trim()))].slice(0, RECENT_LIMIT);
    } catch {
      return [];
    }
  };
  let recent = readRecent();

  const writeRecent = () => {
    if (!options.recent) return;
    try {
      window.localStorage.setItem(RECENT_KEY, JSON.stringify(recent.slice(0, RECENT_LIMIT)));
    } catch {
      // Recent searches are optional: blocked storage must never stop the form working.
    }
  };

  const remember = (value: string) => {
    const query = value.trim();
    if (!options.recent || !query) return;
    recent = [query, ...recent.filter((item) => item.toLocaleLowerCase() !== query.toLocaleLowerCase())].slice(0, RECENT_LIMIT);
    writeRecent();
  };

  const setActive = (next: number) => {
    active = next;
    const rows = list.querySelectorAll<HTMLElement>('[role="option"]');
    rows.forEach((row, index) => row.setAttribute('aria-selected', String(index === active)));
    const selected = active >= 0 ? rows[active] : undefined;
    if (selected) {
      input.setAttribute('aria-activedescendant', selected.id);
      selected.scrollIntoView?.({ block: 'nearest' });
    } else {
      input.removeAttribute('aria-activedescendant');
    }
  };

  const close = () => {
    panel.hidden = true;
    clear.hidden = true;
    clear.classList.remove('is-outside-panel');
    input.setAttribute('aria-expanded', 'false');
    setActive(-1);
  };

  const appendMarkedText = (row: HTMLElement, text: string, query: string) => {
    const needle = query.trim().toLocaleLowerCase();
    if (!needle) {
      row.append(document.createTextNode(text));
      return;
    }
    const haystack = text.toLocaleLowerCase();
    let from = 0;
    let found = haystack.indexOf(needle, from);
    while (found !== -1) {
      row.append(document.createTextNode(text.slice(from, found)));
      const mark = document.createElement('mark');
      mark.textContent = text.slice(found, found + needle.length);
      row.append(mark);
      from = found + needle.length;
      found = haystack.indexOf(needle, from);
    }
    row.append(document.createTextNode(text.slice(from)));
  };

  const render = () => {
    const query = input.value.trim();
    const showingRecent = !query && options.recent;
    items = showingRecent ? recent.map((text) => ({ text })) : suggestions;
    heading.textContent = showingRecent ? words.recentLabel : words.suggestionsLabel;
    clear.hidden = !showingRecent || recent.length === 0;
    clear.classList.remove('is-outside-panel');
    list.replaceChildren();

    items.forEach((item, index) => {
      const row = document.createElement('div');
      row.className = 'ggds-search__option';
      row.id = `${list.id}-option-${index}`;
      row.setAttribute('role', 'option');
      row.setAttribute('aria-selected', 'false');
      row.dataset['index'] = String(index);
      if (showingRecent) {
        const clock = document.createElement('span');
        clock.className = 'ggds-search__recent-icon';
        clock.setAttribute('aria-hidden', 'true');
        row.append(clock);
      }
      const text = document.createElement('span');
      appendMarkedText(text, item.text, query);
      row.append(text);
      list.append(row);
    });

    setActive(-1);
    panel.hidden = items.length === 0;
    input.setAttribute('aria-expanded', String(items.length > 0));
  };

  const showRecent = () => {
    suggestions = [];
    render();
  };

  const dismiss = () => {
    clearTimeout(timer);
    requestVersion += 1;
    close();
  };

  const requestSuggestions = (query: string) => {
    clearTimeout(timer);
    const version = ++requestVersion;
    live.textContent = '';
    if (!query) {
      showRecent();
      return;
    }
    timer = setTimeout(() => {
      void Promise.resolve()
        .then(() => options.suggest(query))
        .then((result) => {
          if (version !== requestVersion || input.value.trim() !== query) return;
          suggestions = result.filter((item) => item && typeof item.text === 'string' && item.text.length > 0);
          render();
          live.textContent = words.suggestions.replace('{count}', String(suggestions.length));
        })
        .catch(() => {
          if (version !== requestVersion) return;
          suggestions = [];
          render();
        });
    }, DEBOUNCE_MS);
  };

  const pick = (item: SearchSuggestion) => {
    remember(item.text);
    close();
    const href = item.href ? safeHref(item.href) : null;
    if (href) {
      window.location.assign(href);
      return;
    }
    input.value = item.text;
    form.requestSubmit();
  };

  const onInput = () => {
    active = -1;
    suggestions = [];
    render();
    requestSuggestions(input.value.trim());
  };
  const onFocus = () => requestSuggestions(input.value.trim());
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (panel.hidden) {
        if (items.length) {
          render();
        } else {
          requestSuggestions(input.value.trim());
          return;
        }
      }
      if (!items.length) return;
      setActive(event.key === 'ArrowDown' ? (active + 1) % items.length : (active <= 0 ? items.length - 1 : active - 1));
    } else if (event.key === 'Enter' && !panel.hidden && active >= 0) {
      event.preventDefault();
      const item = items[active];
      if (item) pick(item);
    } else if (event.key === 'Escape') {
      if (!panel.hidden) {
        event.preventDefault();
        dismiss();
      } else if (input.value) {
        event.preventDefault();
        input.value = '';
        clearTimeout(timer);
        requestVersion += 1;
        suggestions = [];
        items = [];
        live.textContent = '';
        close();
      }
    } else if (event.key === 'Tab') {
      const moveToClear = !event.shiftKey && !panel.hidden && !clear.hidden;
      dismiss();
      if (moveToClear) {
        // Tab still closes the popup. Clear remains as a standalone quiet button for this one stop, then hides again.
        clear.hidden = false;
        clear.classList.add('is-outside-panel');
        clear.focus();
      }
    }
  };
  const onSubmit = () => {
    remember(input.value);
    dismiss();
  };
  const onListPointerDown = (event: PointerEvent) => {
    if (event.target instanceof Element && event.target.closest('[role="option"]')) event.preventDefault();
  };
  const onListPointerMove = (event: PointerEvent) => {
    if (!(event.target instanceof Element)) return;
    const row = event.target.closest<HTMLElement>('[role="option"]');
    if (row && list.contains(row)) setActive(Number(row.dataset['index']));
  };
  const onListClick = (event: MouseEvent) => {
    if (!(event.target instanceof Element)) return;
    const row = event.target.closest<HTMLElement>('[role="option"]');
    if (!row || !list.contains(row)) return;
    const item = items[Number(row.dataset['index'])];
    if (item) pick(item);
  };
  const onClear = () => {
    recent = [];
    writeRecent();
    showRecent();
    input.focus();
  };
  const onClearKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Tab') {
      event.preventDefault();
      dismiss();
      form.querySelector<HTMLButtonElement>('.ggds-search__button')?.focus();
    }
  };
  const onClearBlur = () => {
    if (panel.hidden) {
      clear.hidden = true;
      clear.classList.remove('is-outside-panel');
    }
  };
  const onPanelKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      dismiss();
      input.focus();
    }
  };
  const onDocumentPointerDown = (event: PointerEvent) => {
    if (event.target instanceof Node && !form.contains(event.target)) dismiss();
  };

  input.addEventListener('input', onInput);
  input.addEventListener('focus', onFocus);
  input.addEventListener('keydown', onKeyDown);
  form.addEventListener('submit', onSubmit);
  list.addEventListener('pointerdown', onListPointerDown);
  list.addEventListener('pointermove', onListPointerMove);
  list.addEventListener('click', onListClick);
  clear.addEventListener('click', onClear);
  clear.addEventListener('keydown', onClearKeyDown);
  clear.addEventListener('blur', onClearBlur);
  panel.addEventListener('keydown', onPanelKeyDown);
  document.addEventListener('pointerdown', onDocumentPointerDown);

  return () => {
    clearTimeout(timer);
    requestVersion += 1;
    input.removeEventListener('input', onInput);
    input.removeEventListener('focus', onFocus);
    input.removeEventListener('keydown', onKeyDown);
    form.removeEventListener('submit', onSubmit);
    list.removeEventListener('pointerdown', onListPointerDown);
    list.removeEventListener('pointermove', onListPointerMove);
    list.removeEventListener('click', onListClick);
    clear.removeEventListener('click', onClear);
    clear.removeEventListener('keydown', onClearKeyDown);
    clear.removeEventListener('blur', onClearBlur);
    panel.removeEventListener('keydown', onPanelKeyDown);
    document.removeEventListener('pointerdown', onDocumentPointerDown);
    panel.remove();
    clear.remove();
    live.remove();
    originalAria.forEach((value, name) => {
      if (value === null) input.removeAttribute(name);
      else input.setAttribute(name, value);
    });
    delete form.dataset['ggdsReady'];
  };
}
