import { ICONS, type IconName } from '@ggds/icons/all';

export type { IconName };

export interface IconProps {
  /** The name of any @ggds/icons icon, such as "download". */
  name: IconName;
  /** Default: "ggds-icon" (sized by @ggds/css). */
  className?: string;
  /** Only for an icon with no words beside it: what it means, read out by screen readers. */
  label?: string;
  /** Rendered size in px, for the stroke weight: 1.5 up to 32px, 48/size above. Default: 20. */
  size?: number;
}

/** A GGDS icon. Hidden from screen readers unless it has a label: put words beside every icon. */
export function Icon({ name, className = 'ggds-icon', label, size = 20 }: IconProps) {
  const body = ICONS[name];
  if (body === undefined) throw new Error(`@ggds/react: there is no icon called "${String(name)}"`);
  const s = Number.isFinite(size) ? size : 20;
  const strokeWidth = s <= 32 ? 1.5 : Math.round((48 / s) * 100) / 100;
  const a11y = label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true as const, focusable: 'false' as const };
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" {...a11y}
      dangerouslySetInnerHTML={{ __html: body }} />
  );
}
