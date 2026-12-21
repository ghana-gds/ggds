/**
 * Step by step. In a guide (`ggds-steps--guide`) every step is a <details>, so it opens and closes without any
 * script; initSteps adds the "Show all steps" button (see show-all.ts, which the accordion shares).
 *
 * Markup: `<div data-ggds-steps>` around `<ol class="ggds-steps ggds-steps--guide">` (of
 * `<details class="ggds-steps__details">`) and
 * `<button type="button" data-ggds-steps-toggle data-show-label="Show all steps" data-hide-label="Hide all steps">`.
 */
export { initShowAll as initSteps } from './show-all.js';
