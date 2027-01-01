/**
 * Entry point that enhances the page as soon as it loads: `<script type="module" src="ggds-auto.js">`.
 *
 * Content added later (a filter, "load more", a pop-up) is enhanced when the page says so, with a `ggds:init` event
 * that bubbles, sent from the new content:
 *
 *     element.dispatchEvent(new CustomEvent('ggds:init', { bubbles: true }));
 *
 * or from `document`, for the whole page. Nothing already enhanced is enhanced twice.
 */
import { initAll } from './index.js';

initAll();
document.addEventListener('ggds:init', (event) => {
  // From the parent, so a part that is itself the new content is found too.
  const from = event.target;
  initAll((from instanceof Element ? from.parentElement : null) ?? document);
});
