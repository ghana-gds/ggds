// The documentation homepage's interactive sections: GGDS shows what it promises instead of saying it.
//
//   themeSection   Choose an institution in a native select and a real institution header beside it takes its
//                  name and colours. The choice themes only the preview: home.js sets data-ggds-theme on the
//                  preview element, which assets/themes/themes.css themes per institution. Without JavaScript
//                  the select shows and the preview shows the default theme.
//   tryForm        A real GGDS form: leave it empty or type something wrong to see the error summary and the
//                  field's error, then a confirmation panel. Needs home.js; without it, a link to the components.
//   screensSection A real example page in a frame that you resize from a 320px phone to a wide screen. With home.js
//                  a slider and presets; without it, the page at the width of the screen.
//
// Strict CSP: no inline styles or scripts. home.js sets sizes through the CSSOM only.
import { esc } from './parts.mjs';

/** The theme picker and its live preview. themes: [{ slug, name }], default first. icon: the docs' icon helper. */
export function themeSection(themes, icon) {
  const [first] = themes;
  const options = themes.map((t) => `<option value="${t.slug}"${t === first ? ' selected' : ''}>${esc(t.name)}</option>`).join('');
  return `
<section class="docs-home-section home-theme" aria-labelledby="home-theme-h">
<div class="home-theme__grid">
<div class="home-theme__text">
<h2 id="home-theme-h">Every institution's colours</h2>
<p class="ggds-measure">Choose an institution to see its header. Everything else stays the same, so people know how to use every government website.</p>
<div class="ggds-field">
<label class="ggds-label" for="home-theme-select">Institution</label>
<select class="ggds-select" id="home-theme-select" data-home-theme-select>
${options}
</select>
</div>
<p class="home-theme__note" data-home-theme-note>Choose an institution to see its header.</p>
<p><a class="docs-arrow" href="themes.html#make-a-theme"><span>Make a theme from your own colour</span>${icon('arrow-right')}</a></p>
</div>
<div class="home-theme__preview" data-home-theme-preview data-ggds-theme="${first.slug}">
<header class="ggds-header ggds-header--institution" data-ggds-scheme="dark">
<div class="ggds-container ggds-header__inner">
<span class="ggds-header__identity"><span class="ggds-header__mark" aria-hidden="true"></span><span class="ggds-header__text"><span class="ggds-header__name" data-home-theme-name>${esc(first.name)}</span></span></span>
</div>
</header>
</div>
</div>
</section>`;
}

/** A Ghana Card number form that really checks its answer. */
export function tryForm() {
  return `
<div class="home-try__fallback" data-home-fallback><p>Try the <a href="components/error-summary.html">error summary</a> and <a href="components/field.html">form fields</a> on their pages.</p></div>
<div class="home-try__card" data-home-try hidden>
<div class="home-try__screen" id="home-try-form-screen">
<div class="ggds-error-summary" id="home-try-summary" role="alert" aria-labelledby="home-try-summary-title" tabindex="-1" hidden>
  <h3 class="ggds-error-summary__title" id="home-try-summary-title">There is a problem</h3>
  <ul class="ggds-error-summary__list"><li><a href="#home-try-card" id="home-try-summary-link"></a></li></ul>
</div>
<form id="home-try-form" action="#home-try" novalidate>
<div class="ggds-field" id="home-try-field">
<label class="ggds-label" for="home-try-card">What is your Ghana Card number?</label>
<p class="ggds-hint" id="home-try-hint">It is on the front of your card, for example GHA-123456789-0</p>
<p class="ggds-error-message" id="home-try-error" hidden><span class="ggds-visually-hidden">Error:</span> <span data-message></span></p>
<input class="ggds-input ggds-input--width-medium" id="home-try-card" name="card" type="text" spellcheck="false" autocomplete="off" autocapitalize="characters" aria-describedby="home-try-hint">
</div>
<button class="ggds-button" type="submit">Continue</button>
</form>
</div>
<div class="home-try__screen" id="home-try-done" hidden>
<div class="ggds-panel" tabindex="-1" id="home-try-panel">
  <h3 class="ggds-panel__title">Card number checked</h3>
  <p class="ggds-panel__body">Your Ghana Card number <strong class="ggds-panel__reference" id="home-try-reference"></strong></p>
</div>
<button class="ggds-button ggds-button--secondary" type="button" id="home-try-again">Try again</button>
</div>
</div>`;
}

/** The responsive frame. src: an example page; title: what it is. */
export function screensSection({ src, title }) {
  const presets = [[320, 'Small phone'], [390, 'Phone'], [768, 'Tablet'], [1280, 'Laptop']];
  return `
<div class="home-screens" data-home-screens>
<div class="home-screens__controls" data-home-screens-controls hidden>
<div class="home-screens__slider">
<label class="ggds-label" for="home-width">Screen width</label>
<input class="home-screens__range" id="home-width" type="range" min="320" max="1280" step="10" value="390" aria-describedby="home-width-out">
<output class="home-screens__out" id="home-width-out" for="home-width">390px: a phone</output>
</div>
<div class="home-screens__presets" role="group" aria-label="Screen sizes">${presets.map(([w, l]) => `<button type="button" class="home-screens__preset" data-width="${w}" aria-pressed="${w === 390}">${l}<span class="home-screens__px">${w}px</span></button>`).join('')}</div>
</div>
<div class="home-screens__stage" data-home-screens-stage>
<div class="home-screens__device" data-home-screens-device>
<div class="home-screens__bar" aria-hidden="true"><span></span><span></span><span></span><code data-home-screens-label></code></div>
<iframe class="home-screens__frame" src="${esc(src)}" title="${esc(title)}" loading="lazy"></iframe>
</div>
</div>
</div>`;
}

/** The two hands-on sections side by side: a form to try, and a page to resize. */
export function seeItWork({ src, title }) {
  return `
<section class="docs-home-section home-work" aria-labelledby="home-work-h">
<h2 id="home-work-h">See it work</h2>
<p class="ggds-measure">These are real GGDS parts, not pictures of them.</p>
<div class="home-work__grid">
<div class="home-work__item home-try" id="home-try">
<h3>Try a form</h3>
<p>Leave it empty, or type something wrong, then press Continue. See how GGDS tells people what went wrong and how to put it right.</p>
${tryForm()}
</div>
<div class="home-work__item home-work__item--wide">
<h3>Same page, any screen</h3>
<p>Resize a real example page from a small 320px phone to a laptop. Nothing scrolls sideways, nothing is hidden, and the text stays easy to read.</p>
${screensSection({ src, title })}
</div>
</div>
</section>`;
}

/** The homepage's own stylesheet (assets/home.css): the theme preview, the facts list and the demos. */
export function homeCss() {
  return `/* Generated by docs/home.mjs: the documentation homepage's interactive sections. */

/* Every institution's colours: the picker on the left, a real institution header on the right. */
.home-theme__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--ggds-space-8);
  align-items: start;
}

@media (min-width: 64rem) {
  .home-theme__grid { grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); }
}

.home-theme__text h2 { margin-block-start: 0; }

.home-theme__text .ggds-field { margin-block: var(--ggds-space-6) 0; }

.home-theme__note {
  margin-block: var(--ggds-space-4) 0;
  color: var(--ggds-color-text-muted);
  font-size: var(--ggds-font-size-sm);
}

.home-theme__note[hidden] { display: none; }

/* The preview is a real header at the column's width: never sticky, with a hairline around it. */
.home-theme__preview {
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--ggds-color-border-subtle);
  border-radius: var(--ggds-radius-surface);
}

.home-theme__preview .ggds-header {
  position: static;
  border-block-end: 0;
}

/* What is GGDS: the introduction beside the questions on wide screens, stacked above them below that. */
.home-what__intro h2 { margin-block-start: 0; }

.home-what__intro .ggds-lead { margin-block-end: 0; }

@media (min-width: 64rem) {
  .home-what {
    display: grid;
    grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
    gap: var(--ggds-space-16);
    align-items: start;
  }
}

@media (max-width: 47.99rem) {
  .home-what__more { display: none; }
}

/* See it work: two flat columns with a hairline between them, stacked on phones. */
.home-work__grid { display: grid; gap: var(--ggds-space-8); }

@media (min-width: 64rem) {
  .home-work__grid { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: start; }

  .home-work__item + .home-work__item {
    padding-inline-start: var(--ggds-space-8);
    border-inline-start: 1px solid var(--ggds-color-border-subtle);
  }
}

.home-work__item {
  min-width: 0;
}

.home-work__item > h3 {
  margin-block: 0 var(--ggds-space-2);
  font-size: var(--ggds-font-size-lg);
  font-weight: var(--ggds-font-weight-bold);
}

.home-try__card {
  padding: var(--ggds-space-4);
  border-block-start: 1px solid var(--ggds-color-border-subtle);
}

.home-try__card .ggds-input { max-width: 100%; }
.home-try__card .ggds-button { margin-block-end: 0; }
.home-try__screen > :last-child { margin-block-end: 0; }

/* Only a switch animates: on load the form is simply there, at full contrast from the first frame. */
@media (prefers-reduced-motion: no-preference) {
  .home-try__card[data-switched] .home-try__screen:not([hidden]) { animation: home-in var(--ggds-motion-duration-base) var(--ggds-motion-easing-enter); }
  @keyframes home-in { from { opacity: 0; } }
}

/* Same page, any screen */
.home-screens__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: var(--ggds-space-4);
  margin-block-end: var(--ggds-space-4);
}

.home-screens__controls[hidden] { display: none; }

.home-screens__slider { flex: 1 1 14rem; }
.home-screens__slider .ggds-label { margin-block-end: var(--ggds-space-1); }
.home-screens__range { width: 100%; min-height: 44px; accent-color: var(--ggds-color-link); }
.home-screens__out { display: block; font-variant-numeric: tabular-nums; color: var(--ggds-color-text-muted); }

.home-screens__presets { display: flex; flex-wrap: wrap; gap: var(--ggds-space-2); }

.home-screens__preset {
  display: inline-flex;
  flex-direction: column;
  align-items: flex-start;
  min-height: 44px;
  padding: var(--ggds-space-1) var(--ggds-space-3);
  border: 2px solid var(--ggds-color-border-strong);
  border-radius: var(--ggds-radius-md);
  background: var(--ggds-color-surface);
  color: var(--ggds-color-text);
  font: inherit;
  font-weight: var(--ggds-font-weight-bold);
  line-height: 1.2;
  cursor: pointer;
}

.home-screens__preset[aria-pressed="true"] { border-color: var(--ggds-color-text); background: var(--ggds-color-text); color: var(--ggds-color-text-inverse); }
.home-screens__px { font-size: var(--ggds-font-size-xs); font-weight: 400; }

.home-screens__stage { overflow: hidden; }

.home-screens__device {
  width: 100%;
  margin-inline: auto;
  overflow: hidden;
  border: 1px solid var(--ggds-color-border-strong);
  border-radius: var(--ggds-radius-lg);
  background: var(--ggds-color-surface);
  transform-origin: top left;
}

@media (prefers-reduced-motion: no-preference) {
  .home-screens__device { transition: width var(--ggds-motion-duration-base) var(--ggds-motion-easing-enter), transform var(--ggds-motion-duration-base) var(--ggds-motion-easing-enter); }
}

.home-screens__bar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: var(--ggds-space-2) var(--ggds-space-3);
  border-block-end: 1px solid var(--ggds-color-border-subtle);
  background: var(--ggds-color-surface-sunken);
}

.home-screens__bar span { width: 10px; height: 10px; border-radius: 50%; background: var(--ggds-color-border-strong); }
.home-screens__bar code { margin-inline-start: auto; font-size: var(--ggds-font-size-xs); }

.home-screens__frame { display: block; width: 100%; height: 640px; border: 0; }
`;
}
