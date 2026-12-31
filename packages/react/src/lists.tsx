// Long lists: the list filter above a list, and the stories in it (news, notices, publications). Plain HTML: the
// filter is a GET form, so neither runs React in the browser.
import type { ReactNode } from 'react';
import { cx } from './util.js';

export interface ListFilterOption { value: string; label: string; selected?: boolean }
export type ListFilterField =
  | { kind: 'select'; name: string; label: string; options: ListFilterOption[]; wide?: boolean }
  | { kind: 'search'; name: string; label: string; value?: string; placeholder?: string; wide?: boolean };

export interface ListFilterProps {
  action: string;
  /** What the form filters, for screen readers: "Filter the news". */
  label: string;
  /** Starts each field's id: `${id}-${name}`. */
  id: string;
  fields: ListFilterField[];
  /** The button's words: "Show results". */
  submit: string;
  /** What the page already has (the tab, the words searched for), kept in hidden inputs. Empty values are left out. */
  keep?: Record<string, string | null | undefined>;
  /** A link that clears the filters, shown once one is set. */
  clear?: { href: string; label: string } | null;
  /** A primary button, where the filter is the page's main control. Default: secondary. */
  primary?: boolean;
  /** role="search", for a filter with a search box. */
  search?: boolean;
  className?: string;
}

/** The filters above a list on one line: labels above, every field and the button 48px high, bottoms in line. */
export function ListFilter({ action, label, id, fields, submit, keep = {}, clear, primary = false, search = false, className }: ListFilterProps) {
  return (
    <form className={cx('ggds-list-filter', className)} method="get" action={action} aria-label={label} role={search ? 'search' : undefined}>
      {Object.entries(keep).map(([name, value]) => value ? <input key={name} type="hidden" name={name} value={value} /> : null)}
      {fields.map((f) => (
        <div key={f.name} className={cx('ggds-list-filter__field', f.wide && 'ggds-list-filter__field--wide')}>
          <label className="ggds-label" htmlFor={`${id}-${f.name}`}>{f.label}</label>
          {f.kind === 'select'
            ? <select className="ggds-select" id={`${id}-${f.name}`} name={f.name} defaultValue={f.options.find((o) => o.selected)?.value}>
                {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            : <input className="ggds-input" id={`${id}-${f.name}`} name={f.name} type="search" defaultValue={f.value ?? ''} placeholder={f.placeholder} />}
        </div>
      ))}
      <div className="ggds-list-filter__actions">
        <button className={cx('ggds-button', !primary && 'ggds-button--secondary')} type="submit">{submit}</button>
        {clear && <a className="ggds-button ggds-button--quiet" href={clear.href}>{clear.label}</a>}
      </div>
    </form>
  );
}

/** A list of stories: put Story in it. */
export function Stories({ children }: { children: ReactNode }) {
  return <ul className="ggds-stories" role="list">{children}</ul>;
}

export interface StoryProps {
  href: string;
  title: ReactNode;
  /** What it is: "News", "Official notice". */
  tag: ReactNode;
  /** A tag colour, such as ggds-tag--warning. */
  tagClass?: string;
  /** When: the machine date (2026-10-30) and the words people read (30 October 2026). */
  date?: { iso: string; label: string } | null;
  /** One or two sentences, cut to two lines on screen. */
  summary?: ReactNode;
  /** An <img className="ggds-story__picture" alt="">, or a <picture> around one. Without it the words take the width. */
  picture?: ReactNode;
}

/** One item in a long list of news, notices or publications. */
export function Story({ href, title, tag, tagClass, date, summary, picture }: StoryProps) {
  return (
    <li className="ggds-story">
      <div className="ggds-story__text">
        <p className="ggds-story__meta"><span className={cx('ggds-tag', tagClass)}>{tag}</span>{date && <time dateTime={date.iso}>{date.label}</time>}</p>
        <a className="ggds-story__title" href={href}>{title}</a>
        {summary && <p className="ggds-story__summary">{summary}</p>}
      </div>
      {picture}
    </li>
  );
}
