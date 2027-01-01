import type { AnchorHTMLAttributes } from 'react';
import { Icon } from './Icon.js';
import { cx, t, type StringsProp } from './util.js';

export interface SearchProps {
  /** The results page: the form sends q there with GET, so it works without JavaScript and results can be shared. */
  action: string;
  /** The input's label, visually hidden. Default: "Search this website". */
  label?: string;
  /** What was searched for, on a results page. */
  value?: string;
  /** A short example: "e.g. renew a licence". */
  placeholder?: string;
  /** Default: "search-q". */
  id?: string;
  /** On a coloured band (a hero): larger, with a gold button. */
  inverse?: boolean;
  strings?: StringsProp;
}

/** One search box and its button, as a single control. */
export function Search({ action, label, value, placeholder, id = 'search-q', inverse = false, strings }: SearchProps) {
  return (
    <form className={cx('ggds-search', inverse && 'ggds-search--inverse')} action={action} method="get" role="search">
      <label className="ggds-visually-hidden" htmlFor={id}>{label ?? t(strings, 'search.label')}</label>
      <input className="ggds-search__input" id={id} name="q" type="search" defaultValue={value} required minLength={2} enterKeyHint="search" autoComplete="off" placeholder={placeholder} />
      <button className="ggds-search__button" type="submit"><Icon name="search" className="ggds-search__icon" /><span className="ggds-search__label">{t(strings, 'search.button')}</span></button>
    </form>
  );
}

export interface Chip { label: string; href: string; tag?: string; attrs?: AnchorHTMLAttributes<HTMLAnchorElement> }

export interface ChipsProps {
  /** The words before the links: "People also ask:". */
  label: string;
  /** The label's id, which names the list. */
  id: string;
  /** Up to six task links, the most used first. */
  items: Chip[];
  /** On a coloured band (a hero). */
  inverse?: boolean;
}

/** A few links to the tasks people come for: one row people swipe on phones, wrapping from 48rem. */
export function Chips({ label, id, items, inverse = false }: ChipsProps) {
  return <>
    <p className={cx('ggds-chips__label', inverse && 'ggds-chips__label--inverse')} id={id}>{label}</p>
    <ul className={cx('ggds-chips', inverse && 'ggds-chips--inverse')} aria-labelledby={id}>
      {items.map((c) => <li key={c.href}><a className="ggds-chip" href={c.href} {...c.attrs}>{c.label}{c.tag && <> <span className="ggds-chip__tag">{c.tag}</span></>}</a></li>)}
    </ul>
  </>;
}
