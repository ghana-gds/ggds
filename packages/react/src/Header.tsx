'use client';
import {
  useEffect, useRef, useState,
  type AnchorHTMLAttributes, type HTMLAttributes, type ReactNode,
} from 'react';
import { Icon } from './Icon.js';
import { STRINGS } from './strings.js';
import { cx, t, type StringsProp } from './util.js';

const NARROW_QUERY = '(max-width: 79.99rem)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const WIDE_REM = 80;
const CLOSE_MS = 300;
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export interface MegaMenuLink {
  /** The link label. */
  text: string;
  href: string;
  /** Optional muted line below the link label. */
  hint?: string;
}

export interface MegaMenuColumn {
  heading: string;
  links: MegaMenuLink[];
}

export interface MegaMenuPanel {
  columns: MegaMenuColumn[];
  /** Optional action link at the foot of the panel, such as { text: "All services", href: "/services/" }. */
  allLink?: { text: string; href: string };
}

export interface NavItem {
  label?: string;
  /** Alias of label so items can use either label or text. */
  text?: string;
  href?: string;
  current?: boolean;
  /** Optional mega-menu panel (disclosure button on desktop, second-level drill-down in the phone tray). */
  panel?: MegaMenuPanel;
  attrs?: AnchorHTMLAttributes<HTMLAnchorElement>;
}

export interface HeaderSearchOptions {
  /** Search page / form action URL. */
  href?: string;
  action?: string;
  /** Query parameter name. Default: "q". */
  param?: string;
  placeholder?: string;
  label?: string;
}

export interface HeaderLanguageOption {
  code: string;
  name: string;
  href: string;
  current?: boolean;
}

export interface HeaderAccountOptions {
  name: string;
  initials?: string;
  meta?: string;
  links?: { text: string; href: string }[];
  signOut?: { text?: string; href: string };
}

export interface HeaderProgressOptions {
  current: number;
  total: number;
  label?: string;
  id?: string;
}

export interface HeaderProps extends HTMLAttributes<HTMLElement> {
  /** The institution's or service's name. */
  name: string;
  /** The main sections (flat links or mega-menu disclosure items). */
  nav?: NavItem[];
  /** Alias of nav. */
  navigation?: NavItem[];
  /** The href of the current section, marked aria-current="page". */
  current?: string;
  /** @deprecated The coat-of-arms mark now shows by default when no logo is given. */
  initials?: string;
  /** The approved logo, such as <img className="ggds-header__logo" …>. Replaces the default coat-of-arms mark. */
  logo?: ReactNode;
  /** @deprecated Header no longer renders a subtitle. Accepted for backwards compatibility and rendered nowhere visible. */
  country?: string;
  /** Where the name links to. Default: "/". */
  home?: string;
  /** Header search panel options, or false for none. Default: { href: "/search/" } (false when service is true). */
  search?: HeaderSearchOptions | false;
  /** The navigation's id. Default: "ggds-header-nav". */
  navId?: string;
  /** Header variant: default white, dark institution island, or transactional service header. */
  variant?: 'default' | 'institution' | 'service';
  /** Shorthand for variant="institution" (sets data-ggds-scheme="dark" on color.institution.deep). */
  institution?: boolean;
  /** Shorthand for variant="service". */
  service?: boolean;
  /** Optional language disclosure menu in header chrome. */
  languages?: { current: string; items: HeaderLanguageOption[] };
  /** Optional signed-in account disclosure menu in header chrome. */
  account?: HeaderAccountOptions;
  /** Optional standalone "Sign out" link in header chrome (such as inside a service). */
  signOut?: { href: string; label?: string };
  /** Optional progress hairline inside a service header (Lane F's .ggds-progress component). */
  progress?: HeaderProgressOptions | ReactNode;
  /** Optional small Back link inside a service header. */
  back?: { href: string; label?: string };
  /** Optional step counter beside the Back link inside a service header, such as "Step 1 of 4". */
  stepText?: string;
  /** GGDS's own text in another language: stringsFor('tw'). */
  strings?: StringsProp;
}

function extraText(strings: StringsProp | undefined, key: string, fallback: string): string {
  const custom = (strings as Record<string, string | undefined> | undefined)?.[key];
  const base = (STRINGS as Record<string, string | undefined>)[key];
  return custom ?? base ?? fallback;
}

function isProgressOptions(p: unknown): p is HeaderProgressOptions {
  return Boolean(p) && typeof p === 'object' && 'current' in (p as Record<string, unknown>) && 'total' in (p as Record<string, unknown>);
}

function isVisible(el: HTMLElement): boolean {
  if (el.hidden || el.closest('[hidden]')) return false;
  const style = window.getComputedStyle(el);
  return style.display !== 'none' && style.visibility !== 'hidden';
}

/**
 * GGDS header: 1 px tricolour hairline, brand (logo or coat-of-arms mark + name), primary navigation / mega menu,
 * search panel, optional language/account/sign-out chrome, and phone top-edge drill-down tray.
 */
export function Header({
  name,
  nav,
  navigation,
  current,
  initials: _initials,
  logo,
  country: _country,
  home = '/',
  search,
  navId = 'ggds-header-nav',
  variant,
  institution = false,
  service = false,
  languages,
  account,
  signOut,
  progress,
  back,
  stepText,
  strings,
  className,
  ...rest
}: HeaderProps) {
  // Accepted from older calls and not rendered: kept out of ...rest so they never become attributes on <header>.
  void _country;
  void _initials;

  const isInstitution = variant === 'institution' || institution;
  const isService = variant === 'service' || service;
  const items = navigation ?? nav ?? [];
  const hasNav = items.length > 0 && !isService;
  const resolvedSearch = search === undefined ? (isService ? false : { href: '/search/' }) : search;

  const headerRef = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const langButtonRef = useRef<HTMLButtonElement>(null);
  const accountButtonRef = useRef<HTMLButtonElement>(null);
  const triggerRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const panelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const closingTimerRef = useRef<number>(0);
  const returningTimerRef = useRef<number>(0);

  const [enhanced, setEnhanced] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [trayOpen, setTrayOpen] = useState(false);
  const [returning, setReturning] = useState(false);
  const [activePanel, setActivePanel] = useState<number | null>(null);
  const [closingPanel, setClosingPanel] = useState<number | null>(null);
  const [switchingPanel, setSwitchingPanel] = useState<number | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [openChrome, setOpenChrome] = useState<'lang' | 'account' | null>(null);

  const prefersReduced = () =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(REDUCED_MOTION_QUERY).matches;

  const isNarrow = () => {
    const el = headerRef.current;
    if (el) {
      const width = el.getBoundingClientRect().width;
      if (width > 0) {
        const rootPx = parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16;
        return width < WIDE_REM * rootPx;
      }
    }
    return typeof window !== 'undefined' && window.matchMedia(NARROW_QUERY).matches;
  };

  const closeDesktopMega = (immediate = false) => {
    window.clearTimeout(closingTimerRef.current);
    setSwitchingPanel(null);
    setActivePanel((prev: number | null) => {
      if (prev === null) return null;
      if (immediate || isNarrow() || prefersReduced()) {
        setClosingPanel(null);
      } else {
        setClosingPanel(prev);
        closingTimerRef.current = window.setTimeout(() => {
          setClosingPanel(null);
        }, CLOSE_MS);
      }
      return null;
    });
  };

  const closeTray = () => {
    window.clearTimeout(returningTimerRef.current);
    setTrayOpen(false);
    setActivePanel(null);
    setClosingPanel(null);
    setSwitchingPanel(null);
    setReturning(false);
  };

  useEffect(() => {
    setEnhanced(true);
    let scrollRaf = false;
    const updateScroll = () => {
      scrollRaf = false;
      const el = headerRef.current;
      if (!el) return;
      setScrolled(window.scrollY > 0 && el.getBoundingClientRect().top <= 1);
    };
    const onScroll = () => {
      if (!scrollRaf) {
        scrollRaf = true;
        window.requestAnimationFrame(updateScroll);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    updateScroll();

    const narrowMedia = window.matchMedia(NARROW_QUERY);
    let lastNarrow = isNarrow();
    const onLayout = () => {
      const nowNarrow = isNarrow();
      if (nowNarrow !== lastNarrow) {
        lastNarrow = nowNarrow;
        closeTray();
        closeDesktopMega(true);
      }
    };
    narrowMedia.addEventListener('change', onLayout);
    const ro = typeof ResizeObserver !== 'undefined' && headerRef.current
      ? new ResizeObserver(onLayout)
      : null;
    if (ro && headerRef.current) ro.observe(headerRef.current);

    return () => {
      window.removeEventListener('scroll', onScroll);
      narrowMedia.removeEventListener('change', onLayout);
      ro?.disconnect();
      window.clearTimeout(closingTimerRef.current);
      window.clearTimeout(returningTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const navEl = navRef.current;
    if (!navEl || !enhanced) return;
    if ('inert' in navEl) {
      (navEl as HTMLElement & { inert: boolean }).inert = isNarrow() && !trayOpen;
    }
  }, [enhanced, trayOpen]);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  useEffect(() => {
    if (!enhanced) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (searchOpen) {
          event.preventDefault();
          setSearchOpen(false);
          searchButtonRef.current?.focus();
          return;
        }
        if (openChrome) {
          const which = openChrome;
          event.preventDefault();
          setOpenChrome(null);
          (which === 'lang' ? langButtonRef.current : accountButtonRef.current)?.focus();
          return;
        }
        if (isNarrow() && trayOpen) {
          event.preventDefault();
          closeTray();
          menuButtonRef.current?.focus();
          return;
        }
        if (!isNarrow() && activePanel !== null) {
          const idx = activePanel;
          event.preventDefault();
          closeDesktopMega(false);
          triggerRefs.current[idx]?.focus();
        }
        return;
      }

      const navEl: HTMLElement | null = navRef.current;
      const menuBtn: HTMLButtonElement | null = menuButtonRef.current;
      if (event.key === 'Tab' && isNarrow() && trayOpen && navEl && menuBtn) {
        const trayItems = Array.from(navEl.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(isVisible);
        const cycle: HTMLElement[] = [menuBtn, ...trayItems];
        const first = cycle[0];
        const last = cycle[cycle.length - 1];
        if (!first || !last) return;
        const active = document.activeElement as HTMLElement | null;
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
    };

    const onFocusIn = (event: FocusEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (!isNarrow() && activePanel !== null && navRef.current && !navRef.current.contains(target)) {
        closeDesktopMega(false);
      }
      if (openChrome) {
        const btn = openChrome === 'lang' ? langButtonRef.current : accountButtonRef.current;
        const dropdown = btn?.closest('.ggds-header__dropdown');
        if (dropdown && !dropdown.contains(target)) setOpenChrome(null);
      }
    };

    const onClick = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (searchOpen) {
        const panel = document.getElementById(`${navId}-search`);
        if (panel && !panel.contains(target) && !searchButtonRef.current?.contains(target)) {
          setSearchOpen(false);
        }
      }
      if (openChrome) {
        const btn = openChrome === 'lang' ? langButtonRef.current : accountButtonRef.current;
        const dropdown = btn?.closest('.ggds-header__dropdown');
        if (dropdown && !dropdown.contains(target)) setOpenChrome(null);
      }
      if (!isNarrow() && activePanel !== null) {
        const item = triggerRefs.current[activePanel]?.closest('.ggds-header__item');
        if (item && !item.contains(target)) closeDesktopMega(false);
      }
      if (isNarrow() && trayOpen && headerRef.current && !headerRef.current.contains(target)) {
        closeTray();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('click', onClick);
    };
  }, [enhanced, searchOpen, openChrome, trayOpen, activePanel, navId]);

  const handleTriggerClick = (idx: number) => {
    if (isNarrow()) {
      window.clearTimeout(returningTimerRef.current);
      setReturning(false);
      setClosingPanel(null);
      setSwitchingPanel(null);
      setActivePanel(idx);
      window.requestAnimationFrame(() => {
        panelRefs.current[idx]?.querySelector<HTMLButtonElement>('.ggds-header__back')?.focus();
      });
      return;
    }

    setSearchOpen(false);
    setOpenChrome(null);
    window.clearTimeout(closingTimerRef.current);
    setClosingPanel(null);

    if (activePanel === idx) {
      closeDesktopMega(false);
      return;
    }

    const wasOpen = activePanel !== null;
    setSwitchingPanel(wasOpen && !prefersReduced() ? idx : null);
    setActivePanel(idx);
  };

  const handleBackClick = (idx: number) => {
    setActivePanel(null);
    if (!prefersReduced()) {
      setReturning(true);
      window.clearTimeout(returningTimerRef.current);
      returningTimerRef.current = window.setTimeout(() => setReturning(false), CLOSE_MS);
    }
    window.requestAnimationFrame(() => {
      triggerRefs.current[idx]?.focus();
    });
  };

  const searchPanelId = `${navId}-search`;
  const searchInputId = `${navId}-search-input`;
  const langPopoverId = `${navId}-lang`;
  const accountPopoverId = `${navId}-account`;
  const closeText = extraText(strings, 'header.close', 'Close');
  const signOutText = extraText(strings, 'header.signOut', t(strings, 'timeoutWarning.signOut'));

  const drilled = enhanced && trayOpen && activePanel !== null;

  return (
    <header
      ref={headerRef}
      className={cx(
        'ggds-header',
        isInstitution && 'ggds-header--institution',
        isService && 'ggds-header--service',
        scrolled && 'ggds-header--scrolled',
        className,
      )}
      data-ggds-scheme={isInstitution ? 'dark' : undefined}
      data-ggds-ready={enhanced ? 'true' : undefined}
      {...rest}
    >
      <div className="ggds-container ggds-header__inner">
        <a className="ggds-header__identity" href={home}>
          {logo ?? <span className="ggds-header__mark" aria-hidden="true" />}
          <span className="ggds-header__text">
            <span className={cx('ggds-header__name', name.length > 45 && 'ggds-header__name--long')}>{name}</span>
            <span className="ggds-visually-hidden">{t(strings, 'header.home')}</span>
          </span>
        </a>

        {hasNav && (
          <nav
            ref={navRef}
            className={cx(
              'ggds-header__nav',
              enhanced && 'ggds-header__nav--collapsible',
              enhanced && trayOpen && 'is-open',
              drilled && 'ggds-header__nav--drilled',
              returning && 'ggds-header__nav--returning',
            )}
            id={navId}
            aria-label={t(strings, 'header.navLabel')}
          >
            <ul className="ggds-header__list">
              {items.map((item, idx) => {
                const label = item.label ?? item.text ?? '';
                const isCurrent = item.current ?? (Boolean(item.href) && item.href === current);
                if (!item.panel) {
                  return (
                    <li key={item.href ?? `${label}-${idx}`} className="ggds-header__item">
                      <a
                        className="ggds-header__link"
                        href={item.href ?? '#'}
                        aria-current={isCurrent ? 'page' : undefined}
                        {...item.attrs}
                      >
                        {label}
                      </a>
                    </li>
                  );
                }

                const panelId = `${navId}-panel-${idx}`;
                const isOpen = activePanel === idx;
                const isClosing = closingPanel === idx;
                const isSwitching = switchingPanel === idx;

                return (
                  <li key={item.href ?? `${label}-${idx}`} className="ggds-header__item">
                    <button
                      ref={(el: HTMLButtonElement | null) => { triggerRefs.current[idx] = el; }}
                      type="button"
                      className="ggds-header__link ggds-header__trigger"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      aria-current={isCurrent ? 'page' : undefined}
                      onClick={() => handleTriggerClick(idx)}
                    >
                      {label}
                    </button>
                    <div
                      ref={(el: HTMLDivElement | null) => { panelRefs.current[idx] = el; }}
                      className={cx(
                        'ggds-header__panel',
                        isClosing && 'is-closing',
                        isSwitching && 'ggds-header__panel--switching',
                      )}
                      id={panelId}
                      hidden={!isOpen && !isClosing}
                    >
                      <div className="ggds-header__drill-header">
                        <button
                          type="button"
                          className="ggds-button ggds-button--quiet ggds-header__back"
                          onClick={() => handleBackClick(idx)}
                        >
                          {t(strings, 'backLink.label')}
                        </button>
                        <p className="ggds-header__drill-title">{label}</p>
                      </div>
                      <div className="ggds-container ggds-header__panel-inner">
                        <div className="ggds-header__columns">
                          {item.panel.columns.map((col, colIdx) => {
                            const headingId = `${navId}-col-${idx}-${colIdx}`;
                            return (
                              <div key={headingId} className="ggds-header__column">
                                <p className="ggds-header__column-heading" id={headingId}>{col.heading}</p>
                                <ul className="ggds-header__column-list" aria-labelledby={headingId}>
                                  {col.links.map((link) => (
                                    <li key={link.href}>
                                      <a className="ggds-header__panel-link" href={link.href}>
                                        <span className="ggds-header__panel-link-text">{link.text}</span>
                                        {link.hint && <span className="ggds-header__panel-hint">{link.hint}</span>}
                                      </a>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            );
                          })}
                        </div>
                        {item.panel.allLink && (
                          <a className="ggds-header__all-link" href={item.panel.allLink.href}>
                            {item.panel.allLink.text}
                          </a>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}

        {(resolvedSearch || languages || account || signOut || hasNav) && (
          <div className="ggds-header__actions">
            {resolvedSearch && (
              <button
                ref={searchButtonRef}
                type="button"
                className="ggds-button ggds-button--icon ggds-header__search"
                aria-label={t(strings, 'header.search')}
                aria-expanded={searchOpen}
                aria-controls={searchPanelId}
                onClick={() => {
                  const next = !searchOpen;
                  if (next) {
                    closeTray();
                    closeDesktopMega(true);
                    setOpenChrome(null);
                  }
                  setSearchOpen(next);
                }}
              />
            )}

            {languages && (
              <div className="ggds-header__dropdown">
                <button
                  ref={langButtonRef}
                  type="button"
                  className="ggds-button ggds-button--quiet ggds-button--small ggds-header__action ggds-header__menu-trigger"
                  aria-expanded={openChrome === 'lang'}
                  aria-controls={langPopoverId}
                  onClick={() => {
                    const next = openChrome === 'lang' ? null : 'lang';
                    if (next) {
                      closeTray();
                      closeDesktopMega(true);
                      setSearchOpen(false);
                    }
                    setOpenChrome(next);
                  }}
                >
                  {languages.current}
                </button>
                <div className="ggds-header__popover" id={langPopoverId} hidden={openChrome !== 'lang'}>
                  <ul className="ggds-header__popover-list" aria-label={t(strings, 'languageSwitcher.label')}>
                    {languages.items.map((lang) => (
                      <li key={lang.code}>
                        <a
                          className="ggds-header__popover-link"
                          href={lang.href}
                          lang={lang.code}
                          hrefLang={lang.code}
                          aria-current={lang.current ? 'true' : undefined}
                        >
                          {lang.name}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {account && (
              <div className="ggds-header__dropdown">
                <button
                  ref={accountButtonRef}
                  type="button"
                  className="ggds-button ggds-button--quiet ggds-button--small ggds-header__action ggds-header__menu-trigger"
                  aria-expanded={openChrome === 'account'}
                  aria-controls={accountPopoverId}
                  onClick={() => {
                    const next = openChrome === 'account' ? null : 'account';
                    if (next) {
                      closeTray();
                      closeDesktopMega(true);
                      setSearchOpen(false);
                    }
                    setOpenChrome(next);
                  }}
                >
                  {account.initials && <span className="ggds-header__avatar" aria-hidden="true">{account.initials}</span>}
                  <span className="ggds-header__account-name">{account.name}</span>
                </button>
                <div className="ggds-header__popover" id={accountPopoverId} hidden={openChrome !== 'account'}>
                  <div className="ggds-header__popover-header">
                    <p className="ggds-header__popover-name">{account.name}</p>
                    {account.meta && <p className="ggds-header__popover-meta">{account.meta}</p>}
                  </div>
                  {account.links && account.links.length > 0 && (
                    <>
                      <div className="ggds-header__popover-divider" />
                      <ul className="ggds-header__popover-list">
                        {account.links.map((l) => (
                          <li key={l.href}>
                            <a className="ggds-header__popover-link" href={l.href}>{l.text}</a>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                  {account.signOut && (
                    <>
                      <div className="ggds-header__popover-divider" />
                      <ul className="ggds-header__popover-list">
                        <li>
                          <a className="ggds-header__popover-link" href={account.signOut.href}>
                            {account.signOut.text ?? signOutText}
                          </a>
                        </li>
                      </ul>
                    </>
                  )}
                </div>
              </div>
            )}

            {signOut && (
              <a
                className="ggds-button ggds-button--quiet ggds-button--small ggds-header__action ggds-header__sign-out"
                href={signOut.href}
              >
                {signOut.label ?? signOutText}
              </a>
            )}

            {hasNav && (
              <button
                ref={menuButtonRef}
                type="button"
                className="ggds-button ggds-button--quiet ggds-button--small ggds-header__menu-button"
                aria-controls={navId}
                aria-expanded={enhanced && trayOpen}
                hidden={!enhanced}
                onClick={() => {
                  if (trayOpen) {
                    closeTray();
                  } else {
                    setSearchOpen(false);
                    setOpenChrome(null);
                    setTrayOpen(true);
                  }
                }}
              >
                <span className="ggds-header__menu-glyphs" aria-hidden="true">
                  <span className="ggds-header__icon ggds-header__icon--menu" />
                  <span className="ggds-header__icon ggds-header__icon--close" />
                </span>
                <span className="ggds-header__menu-labels">
                  <span className="ggds-header__menu-label ggds-header__menu-label--open">{t(strings, 'header.menu')}</span>
                  <span className="ggds-header__menu-label ggds-header__menu-label--close">{closeText}</span>
                </span>
              </button>
            )}
          </div>
        )}
      </div>

      {resolvedSearch && (
        <div className="ggds-header__search-panel" id={searchPanelId} hidden={!searchOpen}>
          <div className="ggds-container ggds-header__search-inner">
            <form
              className="ggds-search"
              action={resolvedSearch.action ?? resolvedSearch.href ?? '/search/'}
              method="get"
              role="search"
            >
              <label className="ggds-visually-hidden" htmlFor={searchInputId}>
                {resolvedSearch.label ?? t(strings, 'hero.searchLabel')}
              </label>
              <Icon name="search" className="ggds-search__icon" />
              <input
                ref={searchInputRef}
                className="ggds-search__input"
                id={searchInputId}
                name={resolvedSearch.param ?? 'q'}
                type="search"
                placeholder={resolvedSearch.placeholder}
              />
              <button className="ggds-button ggds-search__button" type="submit">
                {t(strings, 'header.search')}
              </button>
            </form>
          </div>
        </div>
      )}

      {progress && (
        <div className="ggds-header__progress">
          {isProgressOptions(progress) ? (
            <div className="ggds-progress ggds-progress--hairline">
              <label
                className="ggds-progress__label ggds-visually-hidden"
                htmlFor={progress.id ?? `${navId}-progress`}
              >
                {progress.label ?? t(strings, 'progress.label', { current: progress.current, total: progress.total })}
              </label>
              <progress
                className="ggds-progress__bar"
                id={progress.id ?? `${navId}-progress`}
                value={progress.current}
                max={progress.total}
              >
                {progress.label ?? t(strings, 'progress.label', { current: progress.current, total: progress.total })}
              </progress>
            </div>
          ) : progress}
        </div>
      )}

      {(back || stepText) && (
        <div className="ggds-container ggds-header__service-bar">
          {back && (
            <a className="ggds-back-link ggds-back-link--small ggds-header__back-link" href={back.href}>
              {back.label ?? t(strings, 'backLink.label')}
            </a>
          )}
          {stepText && <span className="ggds-header__step">{stepText}</span>}
        </div>
      )}
    </header>
  );
}
