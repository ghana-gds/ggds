import type { HTMLAttributes } from 'react';
import { cx, fill, t, type StringsProp } from './util.js';

export interface BannerProps extends HTMLAttributes<HTMLElement> {
  /** The institution's short name. */
  shortName: string;
  /** The official address, such as "example.gov.gh"; "" if none is confirmed yet. */
  host: string;
  /** This page is served from the official address. If false, the banner says this copy is not the official website. */
  official?: boolean;
  /** Text after the address, when the page is not official. */
  addressNote?: string;
  /** A link to the list of official government websites. */
  register?: { href: string; label?: string } | null;
  /** GGDS's own text in another language: stringsFor('tw'). */
  strings?: StringsProp;
}

/** "An official website of the Government of Ghana", and how to tell. At the top of every page. */
export function Banner({ shortName, host, official = false, addressNote = '', register = null, strings, className, ...rest }: BannerProps) {
  const s = strings;
  const strong = <strong>{host}</strong>;
  const address = !host ? t(s, 'banner.noAddress', { shortName })
    : official ? fill(s, 'banner.officialAddress', { host: strong })
      : fill(s, 'banner.otherAddress', { shortName, host: strong, note: addressNote });
  return (
    <section className={cx('ggds-banner', !official && 'ggds-banner--unofficial', className)} aria-label={t(s, 'banner.label')} {...rest}>
      <details className="ggds-banner__details ggds-container">
        <summary className="ggds-banner__summary">
          <span className="ggds-banner__mark" aria-hidden="true" />
          {official && <span className="ggds-banner__short" aria-hidden="true">{t(s, 'banner.label')}</span>}
          <span className="ggds-banner__text">{official ? t(s, 'banner.official') : t(s, 'banner.unofficial', { shortName })}</span>
          {' '}<span className="ggds-banner__toggle">{t(s, 'banner.howToTell')}</span>
        </summary>
        <div className="ggds-banner__content">
          <div className="ggds-banner__item">
            <p className="ggds-banner__heading">{t(s, 'banner.checkAddress')}</p>
            <p>
              {address}{' '}{fill(s, 'banner.domain', { domain: <strong>.gov.gh</strong> })}
              {register && <>{' '}{fill(s, 'banner.register', { register: <a href={register.href}>{register.label ?? t(s, 'banner.registerLabel')}</a> })}</>}
            </p>
          </div>
          <div className="ggds-banner__item">
            <p className="ggds-banner__heading">{t(s, 'banner.padlockHeading')}</p>
            <p>{fill(s, 'banner.padlock', { https: <strong>https://</strong> })}</p>
          </div>
          <div className="ggds-banner__item">
            <p className="ggds-banner__heading">{t(s, 'banner.pinHeading')}</p>
            <p>{t(s, 'banner.pin')}</p>
          </div>
        </div>
      </details>
    </section>
  );
}
