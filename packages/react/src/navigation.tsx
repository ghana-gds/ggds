import type { ReactNode } from 'react';
import { Icon } from './Icon.js';
import { LANGUAGES } from './strings.js';
import { cx, fill, t, type StringsProp } from './util.js';

export interface BackLinkProps {
  href: string;
  /** Only if "Back" would be unclear, such as "Back to your applications". */
  label?: string;
  /** Smaller, for header chrome: 15px with a 16px arrow. */
  small?: boolean;
  strings?: StringsProp;
}

/** A link to the previous page of a task, above the content. The arrow comes from the CSS. */
export function BackLink({ href, label, small, strings }: BackLinkProps) {
  return <a className={cx('ggds-back-link', small && 'ggds-back-link--small')} href={href}>{label ?? t(strings, 'backLink.label')}</a>;
}

export interface PaginationProps {
  /** The current page, from 1. */
  page: number;
  /** How many pages there are. */
  total: number;
  /** The address of a page number. */
  href: (page: number) => string;
  /** Default: "Pages". Name what is being paged, such as "Pages of results". */
  label?: string;
  strings?: StringsProp;
}

/** Links to move between pages of a long list. On phones the numbers hide and "Page 2 of 9" shows instead. */
export function Pagination({ page, total, href, label, strings }: PaginationProps) {
  if (total < 2) return null;
  const shown = [...new Set([1, page - 2, page - 1, page, page + 1, page + 2, total])].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const hidden = t(strings, 'pagination.hiddenPage');
  const items: ReactNode[] = [];
  shown.forEach((n, i) => {
    const prev = shown[i - 1];
    if (prev !== undefined && n - prev > 1) items.push(<li key={`gap-${n}`} className="ggds-pagination__ellipsis" aria-hidden="true">…</li>);
    items.push(<li key={n}><a className="ggds-pagination__link" href={href(n)} aria-label={t(strings, 'pagination.page', { number: n })} aria-current={n === page ? 'page' : undefined}>{n}</a></li>);
  });
  return (
    <nav className="ggds-pagination" aria-label={label ?? t(strings, 'pagination.label')}>
      <ul className="ggds-pagination__list">
        {page > 1 && <li><a className="ggds-pagination__link ggds-pagination__link--prev" href={href(page - 1)} rel="prev">{t(strings, 'pagination.previous')}<span className="ggds-visually-hidden">{hidden}</span></a></li>}
        {items}
        <li className="ggds-pagination__summary" hidden>{t(strings, 'pagination.summary', { page, total })}</li>
        {page < total && <li><a className="ggds-pagination__link ggds-pagination__link--next" href={href(page + 1)} rel="next">{t(strings, 'pagination.next')}<span className="ggds-visually-hidden">{hidden}</span></a></li>}
      </ul>
    </nav>
  );
}

export interface TabLinksProps {
  /** Each tab: its label and its own address. */
  items: { label: string; href: string }[];
  /** The current tab's address. */
  current?: string;
  /** Names the navigation, such as "Kinds of news". */
  label?: string;
}

/** Links that look like tabs, for moving between views of the same section. */
export function TabLinks({ items, current, label }: TabLinksProps) {
  return (
    <nav className="ggds-tab-links" aria-label={label}>
      <ul className="ggds-tab-links__list">
        {items.map((i) => <li key={i.href}><a className="ggds-tab-links__link" href={i.href} aria-current={i.href === current ? 'page' : undefined}>{i.label}</a></li>)}
      </ul>
    </nav>
  );
}

export interface PhaseBannerProps {
  /** "alpha" or "beta" (default). */
  phase?: 'alpha' | 'beta';
  /** Where people tell you what went wrong. */
  feedbackHref?: string;
  strings?: StringsProp;
}

/** Under the header: the service is new, and feedback helps improve it. */
export function PhaseBanner({ phase = 'beta', feedbackHref, strings }: PhaseBannerProps) {
  const word = t(strings, 'phaseBanner.feedback');
  return (
    <div className="ggds-phase-banner">
      <p className="ggds-container ggds-phase-banner__content">
        <strong className="ggds-phase-banner__tag">{t(strings, `phaseBanner.${phase}`)}</strong>
        {' '}<span className="ggds-phase-banner__text">{fill(strings, 'phaseBanner.text', { feedback: feedbackHref ? <a href={feedbackHref}>{word}</a> : word })}</span>
      </p>
    </div>
  );
}

export interface SideNavItem { label: string; href: string; links?: { label: string; href: string }[] }

export interface SideNavProps {
  items: SideNavItem[];
  /** The current page's path. Its pages are shown under it. */
  current?: string;
  /** Default: "In this section". */
  label?: string;
  strings?: StringsProp;
}

/** The pages of one section, beside its content. */
export function SideNav({ items, current, label, strings }: SideNavProps) {
  return (
    <nav className="ggds-side-nav" aria-label={label ?? t(strings, 'sideNav.label')}>
      <ul className="ggds-side-nav__list">
        {items.map((i) => {
          const open = i.href === current || (i.links ?? []).some((l) => l.href === current);
          return (
            <li key={i.href}>
              <a className="ggds-side-nav__link" href={i.href} aria-current={i.href === current ? 'page' : undefined}>{i.label}</a>
              {open && i.links && i.links.length > 0 && (
                <ul className="ggds-side-nav__list ggds-side-nav__list--sub">
                  {i.links.map((l) => <li key={l.href}><a className="ggds-side-nav__link" href={l.href} aria-current={l.href === current ? 'page' : undefined}>{l.label}</a></li>)}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export interface ContentsProps {
  /** The page's sections: their headings' words, and "#id". */
  items: { label: string; href: string }[];
  /** The section on screen: its "#id". */
  current?: string;
  /** Default: "On this page". */
  title?: string;
  /** The title's id. Default: "contents-title". */
  id?: string;
  strings?: StringsProp;
}

/** "On this page": links to the page's own sections. */
export function Contents({ items, current, title, id = 'contents-title', strings }: ContentsProps) {
  return (
    <nav className="ggds-contents" aria-labelledby={id}>
      <h2 className="ggds-contents__title" id={id}>{title ?? t(strings, 'contents.title')}</h2>
      <ol className="ggds-contents__list">
        {items.map((i) => <li key={i.href}><a className="ggds-contents__link" href={i.href} aria-current={i.href === current ? 'location' : undefined}>{i.label}</a></li>)}
      </ol>
    </nav>
  );
}

export interface LanguageSwitcherProps {
  /** Each language this page is in: its code and the page's address in it. own: its name in itself, if GGDS does not list it. */
  languages: { code: string; href: string; own?: string }[];
  /** The page's language code. */
  current: string;
  /** Default: "Choose a language". */
  label?: string;
  /** The list's id. Default: "ggds-language-list". Give each switcher its own when a page has two. */
  id?: string;
  strings?: StringsProp;
}

/** The same page in other languages, each named in its own language. Renders nothing for one language. Without
 * JavaScript the list shows; @ggds/js turns it into a disclosure under a button with the current language. */
export function LanguageSwitcher({ languages, current, label, id = 'ggds-language-list', strings }: LanguageSwitcherProps) {
  if (languages.length < 2) return null;
  const own = (code: string) => LANGUAGES.find((l) => l.code === code)?.own ?? code;
  const here = languages.find((l) => l.code === current) ?? languages[0];
  if (!here) return null;
  return (
    <nav className="ggds-language-switcher" aria-label={label ?? t(strings, 'languageSwitcher.label')}>
      <button className="ggds-language-switcher__button" type="button" aria-expanded="false" aria-controls={id} hidden>
        <Icon name="globe" className="ggds-language-switcher__icon" />
        <span>{here.own ?? own(here.code)}</span>
        <Icon name="chevron-down" className="ggds-language-switcher__icon" />
      </button>
      <ul className="ggds-language-switcher__list" id={id}>
        {languages.map((l) => (
          <li key={l.code}><a className="ggds-language-switcher__link" href={l.href} lang={l.code} hrefLang={l.code} aria-current={l.code === current ? 'true' : undefined}>{l.own ?? own(l.code)}</a></li>
        ))}
      </ul>
    </nav>
  );
}

export interface CookieBannerProps {
  /** The website's or service's name: "Cookies on {service}". */
  service: string;
  /** "" or absent: ask. "accept" or "reject": the choice just made, to confirm. "hidden": render nothing. */
  choice?: '' | 'accept' | 'reject' | 'hidden';
  /** Where the form posts (name "cookies": accept, reject or hide). Default: "/cookies/". */
  action?: string;
  /** The cookies page. Default: "/cookies/". */
  viewHref?: string;
  /** Anything else the form must send, such as a hidden CSRF input. */
  children?: ReactNode;
  strings?: StringsProp;
}

/** Asks before setting cookies the website does not need, such as analytics. Works without JavaScript. */
export function CookieBanner({ service, choice = '', action = '/cookies/', viewHref = '/cookies/', children, strings }: CookieBannerProps) {
  if (choice === 'hidden') return null;
  const s = strings;
  return (
    <div className="ggds-cookie-banner" role="region" aria-label={t(s, 'cookieBanner.label', { service })}>
      <div className="ggds-container ggds-cookie-banner__inner">
        {!choice ? <>
          <h2 className="ggds-cookie-banner__title">{t(s, 'cookieBanner.title', { service })}</h2>
          <div className="ggds-cookie-banner__body">
            <p>{t(s, 'cookieBanner.essential')}</p>
            <p>{t(s, 'cookieBanner.analytics')}</p>
          </div>
          <form className="ggds-cookie-banner__actions" method="post" action={action}>
            {children}
            <button className="ggds-button ggds-button--secondary" type="submit" name="cookies" value="accept">{t(s, 'cookieBanner.accept')}</button>
            <button className="ggds-button ggds-button--secondary" type="submit" name="cookies" value="reject">{t(s, 'cookieBanner.reject')}</button>
            <a href={viewHref}>{t(s, 'cookieBanner.view')}</a>
          </form>
        </> : <>
          <div className="ggds-cookie-banner__body">
            <p>{t(s, choice === 'accept' ? 'cookieBanner.accepted' : 'cookieBanner.rejected')} {fill(s, 'cookieBanner.change', { change: <a href={viewHref}>{t(s, 'cookieBanner.changeLink')}</a> })}</p>
          </div>
          <form className="ggds-cookie-banner__actions" method="post" action={action}>
            {children}
            <button className="ggds-button ggds-button--secondary" type="submit" name="cookies" value="hide">{t(s, 'cookieBanner.hide')}</button>
          </form>
        </>}
      </div>
    </div>
  );
}
