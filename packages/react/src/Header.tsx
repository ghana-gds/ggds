'use client';
import { useEffect, useLayoutEffect, useRef, useState, type HTMLAttributes, type ReactNode, type AnchorHTMLAttributes } from 'react';
import { Icon } from './Icon.js';
import { cx, t, type StringsProp } from './util.js';

// useLayoutEffect on the client (the header is measured before it is drawn), useEffect on the server, where it is silent.
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Whether the sections fit on one row beside the name and Search, as @ggds/js's initMenu measures it. */
function fitsOnOneRow(header: HTMLElement): boolean {
  const row = header.querySelector<HTMLElement>('.ggds-header__inner');
  const nav = header.querySelector<HTMLElement>('.ggds-header__nav');
  if (!row || !nav) return true;
  const list = nav.querySelector<HTMLElement>('.ggds-header__list') ?? nav;
  const lines = (el: HTMLElement | null): number => {
    if (!el || !el.offsetHeight) return 0;
    const line = parseFloat(getComputedStyle(el).lineHeight) || el.offsetHeight;
    return Math.round(el.getBoundingClientRect().height / line);
  };
  const name = header.querySelector<HTMLElement>('.ggds-header__name');
  const previous = header.dataset['ggdsNav'];
  header.dataset['ggdsNav'] = 'inline';
  const fits = row.scrollWidth <= row.clientWidth + 1 && list.scrollWidth <= nav.clientWidth + 1
    && lines(name) <= (name?.classList.contains('ggds-header__name--long') ? 3 : 2)
    && lines(header.querySelector<HTMLElement>('.ggds-header__country')) <= 1;
  if (previous === undefined) delete header.dataset['ggdsNav']; else header.dataset['ggdsNav'] = previous;
  return fits;
}

export interface NavItem { label: string; href: string; attrs?: AnchorHTMLAttributes<HTMLAnchorElement> }

export interface HeaderProps extends HTMLAttributes<HTMLElement> {
  /** The institution's name. */
  name: string;
  /** The main sections. */
  nav: NavItem[];
  /** The href of the current section, marked aria-current="page". */
  current?: string;
  /** Initials for the round badge, used until a logo is approved. */
  initials?: string;
  /** The approved logo, such as <img className="ggds-header__logo" …>. Replaces the initials. */
  logo?: ReactNode;
  /** The line under the name. Default: "Republic of Ghana". */
  country?: string;
  /** Where the name links to. Default: "/". */
  home?: string;
  /** The search page, or false for none. Default: { href: "/search/" }. current: true on the search page. */
  search?: { href: string; current?: boolean } | false;
  /** The navigation's id. Default: "ggds-header-nav". */
  navId?: string;
  /** GGDS's own text in another language: stringsFor('tw'). */
  strings?: StringsProp;
}

/**
 * The header: the institution's name and the main sections. The sections stay on one row whenever they fit beside the
 * name and Search, at any width; when they do not, they go behind a menu button that opens in place; until the page's JavaScript runs (and without it) they are a list under the name, as in the HTML.
 */
export function Header({ name, nav, current, initials, logo, country, home = '/', search = { href: '/search/' }, navId = 'ggds-header-nav', strings, className, ...rest }: HeaderProps) {
  const [enhanced, setEnhanced] = useState(false);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'inline' | 'menu' | undefined>(undefined);
  const button = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const openedAt = useRef(0);
  const menu = mode !== 'inline';

  // One row whenever the sections fit, the menu when they do not; measured again whenever the header's width changes.
  useIsoLayoutEffect(() => {
    setEnhanced(true);
    const header = headerRef.current;
    if (!header) return;
    let width = -1;
    let frame = 0;
    const layout = () => {
      const now = header.getBoundingClientRect().width;
      if (now === width) return;
      width = now;
      const fits = fitsOnOneRow(header);
      setMode(fits ? 'inline' : 'menu');
      if (fits) setOpen(false); // a menu left open is closed again if the header narrows later
    };
    layout();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(layout);
    });
    observer?.observe(header);
    return () => { observer?.disconnect(); cancelAnimationFrame(frame); };
  }, []);

  // While the menu is open: Escape closes it from anywhere (focus returns to the button if it was on the menu), and
  // scrolling the page by more than the menu's height closes it, so the sticky menu never covers the page.
  useEffect(() => {
    if (!open || !menu) return;
    openedAt.current = window.scrollY;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const active = document.activeElement;
      const returnFocus = active === button.current || !!navRef.current?.contains(active) || active === document.body;
      setOpen(false);
      if (returnFocus) button.current?.focus();
    };
    const onScroll = () => {
      const nav = navRef.current;
      if (!nav || nav.contains(document.activeElement)) return;
      if (Math.abs(window.scrollY - openedAt.current) > nav.offsetHeight) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { document.removeEventListener('keydown', onKey); window.removeEventListener('scroll', onScroll); };
  }, [open, menu]);

  // Focus moving on past the menu closes it.
  const onBlur = (event: React.FocusEvent) => {
    const next = event.relatedTarget;
    if (menu && next instanceof Node && next !== button.current && !navRef.current?.contains(next)) setOpen(false);
  };

  // Choosing a link closes the menu (links within the page, client-side routing).
  const onNavClick = (event: React.MouseEvent) => {
    if (menu && event.target instanceof Element && event.target.closest('a')) setOpen(false);
  };

  return (
    <header ref={headerRef} className={cx('ggds-header', className)} data-ggds-nav={mode} {...rest}>
      <div className="ggds-container ggds-header__inner">
        <a className="ggds-header__identity" href={home}>
          {logo ?? (initials && <span className="ggds-header__monogram" aria-hidden="true">{initials}</span>)}
          <span className="ggds-header__text">
            <span className={cx('ggds-header__name', name.length > 45 && 'ggds-header__name--long')}>{name}</span>
            {(country ?? t(strings, 'header.country')) && <span className="ggds-header__country">{country ?? t(strings, 'header.country')}</span>}
            <span className="ggds-visually-hidden">{t(strings, 'header.home')}</span>
          </span>
        </a>
        <nav className={cx('ggds-header__nav', enhanced && 'ggds-header__nav--collapsible', enhanced && open && 'is-open')} id={navId} aria-label={t(strings, 'header.navLabel')} ref={navRef} onBlur={onBlur} onClick={onNavClick}>
          <ul className="ggds-header__list">
            {nav.map((n) => <li key={n.href}><a className="ggds-header__link" href={n.href} aria-current={n.href === current ? 'page' : undefined} {...n.attrs}>{n.label}</a></li>)}
          </ul>
        </nav>
        {search && <a className="ggds-header__search" href={search.href} aria-current={search.current ? 'page' : undefined}><Icon name="search" className="ggds-header__icon" /><span className="ggds-header__search-label">{t(strings, 'header.search')}</span></a>}
        <button ref={button} type="button" className="ggds-header__menu-button" aria-controls={navId} aria-expanded={enhanced && open} hidden={!enhanced} onClick={() => setOpen(!open)} onBlur={onBlur}>
          <Icon name="menu" className="ggds-header__icon ggds-header__icon--menu" /><Icon name="close" className="ggds-header__icon ggds-header__icon--close" /><span className="ggds-visually-hidden">{t(strings, 'header.menu')}</span>
        </button>
      </div>
    </header>
  );
}
