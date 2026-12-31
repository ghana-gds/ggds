// The app frame's parts (ggds-app.css): a phone site that works like an app. They render plain HTML; @ggds/js opens
// the sheets and shows the install card, so none of them runs React in the browser.
import type { HTMLAttributes, ReactNode } from 'react';
import { Icon } from './Icon.js';
import { cx, t, type StringsProp } from './util.js';

export interface AppBarProps {
  /** On the home page: the institution's mark, its short name and its full name, linking to href. */
  home?: { href: string; name: string; full: string; logo?: ReactNode };
  /** On every other page: Back to the page above (page: its name, for "Back to {page}"), and this page's title. */
  back?: { href: string; page: string; title: string };
  /** The language button: a link to the language page; sheet: the Language sheet's id, which @ggds/js opens. */
  language?: { href: string; label: string; sheet?: string };
  strings?: StringsProp;
}

/** The bar at the top of a phone screen in the app frame, in place of the header. Hidden from 48rem. */
export function AppBar({ home, back, language, strings }: AppBarProps) {
  return (
    <header className={cx('ggds-app-bar', back && 'ggds-app-bar--back')}>
      {back ? <>
        <a className="ggds-app-bar__icon-button" href={back.href} aria-label={t(strings, 'appBar.back', { page: back.page })}><Icon name="arrow-left" /></a>
        <span className="ggds-app-bar__title">{back.title}</span>
      </> : home && (
        <a className="ggds-app-bar__identity" href={home.href}>
          {home.logo}
          <span className="ggds-app-bar__text"><span className="ggds-app-bar__name">{home.name}</span><span className="ggds-app-bar__full">{home.full}</span><span className="ggds-visually-hidden">{t(strings, 'header.home')}</span></span>
        </a>
      )}
      {language && (
        <a className="ggds-app-bar__language" href={language.href} data-ggds-dialog={language.sheet}>
          <Icon name="globe" className="ggds-icon ggds-icon--sm" /><span className="ggds-visually-hidden">{t(strings, 'appBar.language')}</span>{language.label}
        </a>
      )}
    </header>
  );
}

export interface SheetProps {
  /** The id its opener names: <a href="/contact/" data-ggds-dialog="call-us">. */
  id: string;
  title: ReactNode;
  /** A sentence under the title. */
  intro?: ReactNode;
  children: ReactNode;
  strings?: StringsProp;
}

/**
 * A panel that rises from the bottom of a phone screen: Call us, Language, More, filters. Open it from a link to a
 * page with the same content and data-ggds-dialog={id}; @ggds/js opens and closes it.
 */
export function Sheet({ id, title, intro, children, strings }: SheetProps) {
  return (
    <dialog className="ggds-sheet" id={id} aria-labelledby={`${id}-title`}>
      <div className="ggds-sheet__body">
        <div className="ggds-sheet__head">
          <h2 className="ggds-sheet__title" id={`${id}-title`}>{title}</h2>
          <button className="ggds-sheet__close" type="button" data-ggds-dialog-close="" aria-label={t(strings, 'sheet.close')}><Icon name="close" /></button>
        </div>
        {intro && <p className="ggds-sheet__intro">{intro}</p>}
        {children}
      </div>
    </dialog>
  );
}

/** A list of rows: three or more Row in a <ul>. */
export function Rows({ children }: { children: ReactNode }) {
  return <ul className="ggds-rows" role="list">{children}</ul>;
}

export interface RowProps {
  href: string;
  title: ReactNode;
  /** One line under the title: when, where or how much. */
  hint?: ReactNode;
  /** A spot drawing or an icon at the start, decorative (aria-hidden), with the class ggds-row__art. */
  art?: ReactNode;
  /** A shorter row with only a title (the More sheet). */
  compact?: boolean;
  /** Wrap it in an <li>, for <Rows>. Default: true. */
  item?: boolean;
}

/** One line of a list on a phone; the whole line is the link. */
export function Row({ href, title, hint, art, compact = false, item = true }: RowProps) {
  const row = (
    <a className={cx('ggds-row', compact && 'ggds-row--compact')} href={href}>
      {art}
      <span className="ggds-row__text"><span className="ggds-row__title">{title}</span>{hint && <span className="ggds-row__hint">{hint}</span>}</span>
      <Icon name="chevron-right" className="ggds-row__chevron" />
    </a>
  );
  return item ? <li>{row}</li> : row;
}

/** A task page's one main action, kept in reach above the tab bar on a phone. Put one Button inside. */
export function ActionBar({ children, className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('ggds-action-bar', className)} {...rest}>{children}</div>;
}

export interface InstallCardProps {
  /** The site's short name: "Add {name} to your home screen". */
  name: string;
  /** Default: "install". */
  id?: string;
  /** Start hidden, for @ggds/js to show when the browser offers to install. Default: true. */
  hidden?: boolean;
  strings?: StringsProp;
}

/** "Add to your home screen", on a phone home page, for a site that works offline. @ggds/js shows and runs it. */
export function InstallCard({ name, id = 'install', hidden = true, strings }: InstallCardProps) {
  return (
    <section className="ggds-install" aria-labelledby={`${id}-title`} data-ggds-module="install" hidden={hidden}>
      <h2 className="ggds-install__title" id={`${id}-title`}>{t(strings, 'install.title', { name })}</h2>
      <p className="ggds-install__text">{t(strings, 'install.text')}</p>
      <div className="ggds-install__actions">
        <button className="ggds-button" type="button" data-ggds-install="add">{t(strings, 'install.add')}</button>
        <button className="ggds-button ggds-button--secondary" type="button" data-ggds-install="dismiss">{t(strings, 'install.notNow')}</button>
      </div>
    </section>
  );
}
