'use client';
import { useEffect, useRef } from 'react';
import { initSearch, type SearchSuggestion } from '@ggds/js';
import { cx, t, type StringsProp } from './util.js';

export type { SearchSuggestion } from '@ggds/js';

export interface SearchProps {
  id: string;
  /** The search results page. Default: /search. */
  action?: string;
  /** The query parameter. Default: q. */
  name?: string;
  /** Visually hidden label. Default: GGDS's "Search" string. */
  label?: string;
  placeholder?: string;
  /** The initial query. The field stays uncontrolled so it works as a normal form. */
  value?: string;
  /** Hero limits the form to 640px; default uses the available width. */
  size?: 'default' | 'hero';
  /** Supplying this adds suggestions after hydration. */
  onSuggest?: (query: string) => Promise<SearchSuggestion[]>;
  /** Also keep up to five recent searches on this device. Off by default: leave it off where people search for
   * personal matters on shared computers. Needs onSuggest. */
  recent?: boolean;
  /** GGDS's own text in another language: stringsFor('fr'). */
  strings?: StringsProp;
}

/** A plain GET search form, progressively enhanced as an ARIA 1.2 combobox when onSuggest is supplied. */
export function Search({ id, action = '/search', name = 'q', label, placeholder, value, size = 'default', onSuggest, recent = false, strings }: SearchProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const suggestions = t(strings, 'search.suggestions');
  const suggestionsLabel = t(strings, 'search.suggestionsLabel');
  const recentLabel = t(strings, 'search.recentLabel');
  const clearRecent = t(strings, 'search.clearRecent');

  // The latest onSuggest, so a new function on each render does not rebuild the suggestions panel.
  const suggestRef = useRef(onSuggest);
  suggestRef.current = onSuggest;
  const enhanced = onSuggest !== undefined;

  useEffect(() => {
    if (!enhanced || !formRef.current) return undefined;
    return initSearch(formRef.current, { suggest: (query) => suggestRef.current?.(query) ?? Promise.resolve([]), recent });
  }, [id, enhanced, recent, suggestions, suggestionsLabel, recentLabel, clearRecent]);

  return (
    <form
      ref={formRef}
      className={cx('ggds-search', size === 'hero' && 'ggds-search--hero')}
      role="search"
      action={action}
      method="get"
      data-ggds-suggestions={suggestions}
      data-ggds-suggestions-label={suggestionsLabel}
      data-ggds-recent-label={recentLabel}
      data-ggds-clear-recent={clearRecent}
    >
      <label className="ggds-visually-hidden" htmlFor={id}>{label ?? t(strings, 'search.label')}</label>
      <span className="ggds-search__icon" aria-hidden="true" />
      <input className="ggds-search__input" id={id} name={name} type="search" autoComplete="off" placeholder={placeholder ?? t(strings, 'search.placeholder')} defaultValue={value} />
      <button className="ggds-button ggds-search__button" type="submit">{t(strings, 'search.button')}</button>
    </form>
  );
}
