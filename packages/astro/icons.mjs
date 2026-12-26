// GGDS icons for the Astro components and the documentation site. The drawings live in @ggds/icons
// (packages/icons/src): edit them there. Kept here so `@ggds/astro/icons.mjs` goes on working.
export { ICONS, NAMES } from '@ggds/icons/all';
import { ICONS as BODIES } from '@ggds/icons/all';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

/** An icon by name, as SVG markup hidden from screen readers. cls: its class. An unknown name throws. */
export const icon = (name, cls) => {
  const body = BODIES[name];
  if (body === undefined) throw new Error(`@ggds/icons: there is no icon called "${String(name)}"`);
  return `<svg class="${esc(cls)}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
};
