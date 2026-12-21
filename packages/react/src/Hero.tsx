import type { AnchorHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
import { Icon } from './Icon.js';
import { cx, t, type StringsProp } from './util.js';

export interface HeroLink { label: string; href: string; attrs?: AnchorHTMLAttributes<HTMLAnchorElement> }

/** @deprecated Use HeroLink. `tag` renders after the label. */
export interface Task { label: string; href: string; tag?: string; attrs?: AnchorHTMLAttributes<HTMLAnchorElement> }

export interface HeroSearch {
  action: string;
  label?: string;
  placeholder?: string;
  /** The search input's name. Default: "q". */
  name?: string;
}

export interface HeroStart { label: string; href: string; attrs?: AnchorHTMLAttributes<HTMLAnchorElement> }

export interface HeroPhoto {
  /** The photo's URL. */
  src: string;
  /** Empty (decorative) unless the photo itself carries meaning. */
  alt?: string;
  /** The credit line on the image, such as "Photo: Goldenwabbit, CC BY-SA 4.0". */
  credit?: string;
}

export interface HeroDeadline {
  /** The closing date, such as "31 March 2027". */
  date: string;
  /** Under the date, such as "101 days left". */
  note?: string;
  /** Above the date, such as "Closing date". Default: "Closing date". */
  dateLabel?: string;
}

export interface HeroPageHeading {
  eyebrow?: string;
  title: string;
  lede?: string;
  danger?: boolean;
}

export interface HeroProps extends HTMLAttributes<HTMLElement> {
  /** The page's <h1>. Display size on the home hero, H1 size elsewhere. */
  title: string;
  /** @deprecated Accepted but renders nothing. */
  purpose?: string;
  /** One short paragraph under the title. */
  lede?: string;
  /** A search form; it works without JavaScript. */
  search?: HeroSearch;
  /** Action links under the search. */
  links?: HeroLink[];
  /** @deprecated Use `links`: tasks render as action links. */
  tasks?: Task[];
  /** @deprecated Accepted but renders nothing. */
  tasksLabel?: string;
  /** @deprecated The same layout as the default hero. */
  hub?: boolean;
  /** The home hero: a display-size title. */
  home?: boolean;
  /** The Ghana seal's URL. Decorative; shown at 64rem and wider. Default: none. */
  seal?: string;
  /** Service start: the main action, a large button with an arrow. */
  start?: HeroStart;
  /** "Before you start": links to what the visitor needs first. */
  beforeYouStart?: HeroLink[];
  /** Default: "Before you start". */
  beforeYouStartLabel?: string;
  /** A photo background with a scrim; the text sits in a dark island. */
  photo?: HeroPhoto;
  /** A pill above the title, such as "Closes soon" or "Service paused". */
  pill?: string;
  /** The closing date beside the call to action. */
  deadline?: HeroDeadline;
  /** An urgent band: status-danger subtle, never red text on white. */
  urgent?: boolean;
  /** Renders lane F's page heading instead of the hero body. */
  pageHeading?: HeroPageHeading;
  /** @deprecated A drawing beside the text, on wide screens. */
  art?: ReactNode;
  /** Set to false if the drawing has links. Default: true. */
  artDecorative?: boolean;
  /** Anything after the links. */
  after?: ReactNode;
  /** GGDS's own text in another language: stringsFor('tw'). */
  strings?: StringsProp;
}

const ARROW = <Icon name="arrow-right" />;

/** The top of a homepage: what people can do here, a search and action links. */
export function Hero({ title, purpose, lede, search, links = [], tasks = [], tasksLabel, strings, home = false, hub = false, seal, start, beforeYouStart = [], beforeYouStartLabel, photo, pill, deadline, urgent = false, pageHeading, art, artDecorative = true, after, className, ...rest }: HeroProps) {
  const body = (
    <div className="ggds-hero__body" data-ggds-scheme={photo ? 'dark' : undefined}>
      {pill && <p className="ggds-hero__pill">{pill}</p>}
      <h1 className="ggds-hero__title" id="hero-title">{title}</h1>
      {lede && <p className={urgent ? 'ggds-hero__text' : 'ggds-hero__lede'}>{lede}</p>}
      {search && (
        <form className="ggds-search" action={search.action} method="get" role="search">
          <label className="ggds-visually-hidden" htmlFor="hero-q">{search.label ?? t(strings, 'hero.searchLabel')}</label>
          <Icon name="search" className="ggds-search__icon" />
          <input className="ggds-search__input" id="hero-q" name={search.name ?? 'q'} type="search" required minLength={2} enterKeyHint="search" autoComplete="off" placeholder={search.placeholder} />
          <button className="ggds-button ggds-search__button" type="submit">{t(strings, 'hero.search')}</button>
        </form>
      )}
      {start && (
        <p className="ggds-hero__start">
          <a className="ggds-button ggds-button--large" href={start.href} {...start.attrs}>{start.label} {ARROW}</a>
        </p>
      )}
      {links.length > 0 && (
        <ul className="ggds-hero__links">
          {links.map((l) => <li key={l.href}><a className="ggds-hero__link" href={l.href} {...l.attrs}>{l.label}</a></li>)}
        </ul>
      )}
      {tasks.length > 0 && (
        <>
          <p className="ggds-hero__tasks-label" id="hero-tasks">{tasksLabel ?? t(strings, 'hero.tasks')}</p>
          <ul className="ggds-hero__tasks" aria-labelledby="hero-tasks">
            {tasks.map((l) => <li key={l.href}><a className="ggds-hero__task" href={l.href} {...l.attrs}>{l.label}{l.tag ? <> <span className="ggds-hero__task-tag">{l.tag}</span></> : null}</a></li>)}
          </ul>
        </>
      )}
      {beforeYouStart.length > 0 && (
        <div className="ggds-hero__before">
          <h2 className="ggds-hero__before-title">{beforeYouStartLabel ?? t(strings, 'hero.beforeYouStart')}</h2>
          <ul className="ggds-hero__before-list">
            {beforeYouStart.map((l) => <li key={l.href}><a href={l.href} {...l.attrs}>{l.label}</a></li>)}
          </ul>
        </div>
      )}
      {after}
    </div>
  );
  if (pageHeading) {
    const h = pageHeading;
    return (
      <section className={cx('ggds-hero ggds-hero--heading', home && 'ggds-hero--home', hub && 'ggds-hero--hub', className)} aria-labelledby="hero-title" {...rest}>
        <div className={cx('ggds-page-heading', h.danger && 'ggds-page-heading--danger')}>
          <div className="ggds-container">
            {h.eyebrow && <p className="ggds-page-heading__eyebrow">{h.eyebrow}</p>}
            <h1 className="ggds-page-heading__title" id="hero-title">{h.title}</h1>
            {h.lede && <p className="ggds-page-heading__lede">{h.lede}</p>}
          </div>
        </div>
      </section>
    );
  }
  return (
    <section className={cx('ggds-hero', home && 'ggds-hero--home', hub && 'ggds-hero--hub', photo && 'ggds-hero--photo', urgent && 'ggds-hero--urgent', art != null && 'ggds-hero--art', className)} aria-labelledby="hero-title" {...rest}>
      {photo && (
        <>
          <img className="ggds-hero__photo" src={photo.src} alt={photo.alt ?? ''} />
          <div className="ggds-hero__scrim" aria-hidden="true" />
        </>
      )}
      {seal && !photo && <img className="ggds-hero__seal" src={seal} alt="" width={480} height={400} />}
      <div className="ggds-hero__inner">
        {deadline ? (
          <div className="ggds-hero__deadline">
            {body}
            <p className="ggds-hero__date">
              <span className="ggds-hero__date-label">{deadline.dateLabel ?? t(strings, 'hero.closingDate')}</span>
              <span className="ggds-hero__date-value">{deadline.date}</span>
              {deadline.note && <span className="ggds-hero__date-note">{deadline.note}</span>}
            </p>
          </div>
        ) : body}
        {art != null && <div className="ggds-hero__art" aria-hidden={artDecorative ? true : undefined}>{art}</div>}
      </div>
      {photo?.credit && <span className="ggds-hero__credit">{photo.credit}</span>}
    </section>
  );
}
