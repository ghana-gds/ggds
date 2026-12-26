// GGDS icons for the Astro components and the documentation site. The drawings live in @ggds/icons
// (packages/icons/src): edit them there. Kept here so `@ggds/astro/icons.mjs` goes on working.
export { ICONS, NAMES } from '@ggds/icons/all';
import { ICONS as BODIES } from '@ggds/icons/all';

/** The stroke width for a rendered size: 1.5 up to 32px, 48/size above, so from 32px the stroke renders as 2px. */
const strokeWidth = (size) => {
  const s = Number(size) || 20;
  if (s <= 32) return '1.5';
  return String(Math.round((48 / s) * 100) / 100);
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** An icon by name, as SVG markup hidden from screen readers. cls: its class. size: its rendered pixel size. An unknown name throws. */
export const icon = (name, cls = 'ggds-icon', size = 20) => {
  const body = BODIES[name];
  if (body === undefined) throw new Error(`@ggds/icons: there is no icon called "${String(name)}"`);
  return `<svg class="${esc(cls)}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth(size)}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
};
