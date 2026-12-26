// The website builder page (builder.html), in Direction A (0.6.2): a guided form, in six steps, that makes an
// institution's own website: who it is, what people come to do (its services, each with the words of its own page),
// its other pages, its contact details and look, a check of every answer, and how it will go online (a zip for its IT
// team or host, step by step hosting for someone on their own, a WordPress import, or a framework project for a
// developer). docs/builder.js does the work, with the same code the build uses (docs/starter-bundle.mjs), and keeps
// what people type on their own device as they go, until they remove it. Without JavaScript the page says so and
// offers the example download and `npx @ggds/create` instead. Every field, id and check is the 0.6.1 builder's, so the
// website it makes is the same, byte for byte, for the same answers (tests/browser/builder-zip.spec.ts).
import { esc } from './parts.mjs';
import { KINDS } from './starter-kinds.mjs';
import { PARTS } from './starter-site.mjs';
import { STACKS } from './starter-stacks.mjs';

/** The builder's own styles (Direction A, 0.6.2): layout and the docs' look around GGDS components. Docs classes
 * only; GGDS tokens through var(). Written to assets/builder/builder.css, loaded by builder.html alone. The builder's
 * area takes GGDS's font, so its fields, the lists the script adds and the preview never take the docs font; its own
 * headings and disclosures keep the docs font. */
export const BUILDER_CSS = `/* The website builder (builder.html), Direction A. */
.docs-wb [hidden] { display: none; }
.docs-wb { display: grid; gap: 2rem var(--docs-gap); align-items: start; margin-top: 1.5rem; font-family: var(--ggds-font-family-sans); }
.docs-wb > * { min-width: 0; }
.docs-wb__main { max-width: 46rem; }
@media (min-width: 64rem) {
  .docs-wb { grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); }
  .docs-wb__aside { position: sticky; top: 1rem; }
}
/* The form is in the page from the start, so nothing moves when the script runs. Without JavaScript (theme-pref.js
   marks <html> with docs-js), the notice shows in its place. */
html:not(.docs-js) .docs-wb { display: none; }
.docs-js .docs-wb__nojs { display: none; }
.docs-wb__about, .docs-wb__switch { margin: 0 0 0.75rem; }

/* Made a website here before? and the phone's preview: disclosures in the docs' own look. */
.docs-wb__carry { margin: 0 0 1.25rem; border-block: 1px solid var(--docs-rule); }
.docs-wb__summary { display: flex; align-items: center; gap: 0.75rem; min-height: 3rem; padding: 0.375rem 0; color: var(--docs-ink); font-family: var(--docs-font-text); font-size: 1.125rem; font-weight: var(--docs-weight-strong); list-style: none; cursor: pointer; }
.docs-wb__summary::-webkit-details-marker { display: none; }
.docs-wb__summary:focus-visible { outline: 3px solid var(--ggds-color-focus-ring); outline-offset: 2px; }
.docs-wb__sign { flex: none; order: 2; width: 1.5rem; margin-left: auto; color: var(--docs-blue); font-size: 1.375rem; font-weight: 400; line-height: 1; text-align: center; }
.docs-wb__sign::after { content: "+"; }
[open] > summary .docs-wb__sign::after { content: "\\2212"; }
.docs-wb__carry-body { padding: 0.25rem 0 1rem; }
.docs-wb__file { max-inline-size: 100%; }

/* Progress: every step by number and name, the current one marked. On phones, numbers only (the names stay for
   screen readers, after the number people see, so the name starts with what is shown); the step's heading says where you are. */
.docs-wb__progress { margin: 0 0 1.5rem; }
.docs-wb__steps { display: flex; flex-wrap: wrap; gap: 0.375rem; margin: 0; padding: 0; list-style: none; }
.docs-wb__steplink, .docs-wb__steplink:visited { display: inline-flex; align-items: center; gap: 0.5rem; min-height: 2.5rem; padding: 0 0.75rem 0 0.25rem; border: 1px solid var(--docs-frame); border-radius: 999px; color: var(--docs-ink); font-size: var(--docs-size-small); text-decoration: none; font-weight: var(--ggds-font-weight-regular); }
.docs-wb__steplink:hover { border-color: var(--docs-ink); }
.docs-wb__steplink:focus-visible { outline: 3px solid var(--ggds-color-focus-ring); outline-offset: 2px; }
.docs-wb__num { display: inline-grid; flex: none; place-items: center; width: 1.875rem; height: 1.875rem; border: 1px solid transparent; border-radius: 50%; background: var(--docs-paper-2); font-weight: var(--docs-weight-strong); }
.docs-wb__steplink[aria-current="step"] { border: 2px solid var(--docs-deep); font-weight: var(--docs-weight-strong); }
.docs-wb__steplink[aria-current="step"] .docs-wb__num { background: var(--docs-deep); color: var(--ggds-color-text-inverse); }
@media (max-width: 47.99rem) {
  .docs-wb__steplink, .docs-wb__steplink:visited { padding: 0.125rem; }
  .docs-wb__num { width: 2.125rem; height: 2.125rem; }
  .docs-wb__name { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
}

/* A step: its heading names the step and where it is ("Step 2 of 6", then the name on a line of its own). */
.docs-wb__h { margin: 0 0 1.25rem; font-family: var(--docs-font-display); font-size: clamp(1.75rem, 1.4rem + 1vw, 2.25rem); font-weight: var(--docs-weight-heading); line-height: var(--docs-leading-heading); letter-spacing: var(--docs-tracking-heading); }
.docs-wb__h:focus { outline: none; }
.docs-wb__h:focus-visible { outline: 3px solid var(--ggds-color-focus-ring); outline-offset: 2px; }
.docs-wb__of { display: block; margin-bottom: 0.25rem; color: var(--docs-muted); font-size: var(--docs-size-small); font-weight: var(--docs-weight-strong); letter-spacing: 0; line-height: 1.4; }
.docs-wb__colon { font-size: 0; }
.docs-wb__h3 { margin: 2rem 0 0.75rem; font-family: var(--docs-font-display); font-size: var(--docs-size-h3); font-weight: var(--docs-weight-sub); line-height: 1.25; letter-spacing: var(--docs-tracking-sub); }
.docs-wb__fieldset { margin-bottom: 2rem; }
.docs-wb__fold { margin-top: 1rem; }
.docs-wb__item { margin: 0 0 1.5rem; padding: 1rem 1rem 0.5rem; border: 1px solid var(--docs-rule); border-left: 4px solid var(--docs-blue); border-radius: 8px; background: var(--ggds-color-surface); }
.docs-wb__item-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 0.5rem; margin-bottom: 0.5rem; }
.docs-wb__item-head h3, .docs-wb__item-head h4 { margin: 0; font-size: 1.125rem; }
.docs-wb__row { display: grid; gap: 0.5rem; grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr)); align-items: end; margin-bottom: 1rem; }
.docs-wb__row .docs-wb__field { margin-bottom: 0; }
.docs-wb__link-button { min-height: 1.5rem; padding: 0; border: 0; background: none; color: var(--ggds-color-link); font: inherit; text-decoration: underline; cursor: pointer; }
.docs-wb__link-button:focus-visible { outline: 3px solid var(--ggds-color-focus-ring); outline-offset: 2px; }
.docs-wb__nav { display: flex; flex-wrap: wrap; gap: 1rem; align-items: center; margin-top: 2rem; }
.docs-wb__zipnote { margin-top: 1rem; }
.docs-wb__colour { display: flex; gap: 0.5rem; align-items: center; }
.docs-wb__picker { inline-size: 3rem; block-size: 2.75rem; padding: 0; border: 1px solid var(--docs-frame); border-radius: 6px; background: none; }

/* Check your answers */
.docs-wb__check-h { margin: 2rem 0 0.5rem; }
.docs-wb__check > .docs-wb__check-h:first-child { margin-top: 0; }
.docs-wb__answers { margin-bottom: 0.5rem; }
.docs-wb__value { overflow-wrap: anywhere; }
.docs-wb__unanswered { color: var(--docs-muted); }

/* After the download */
.docs-wb__done { margin-bottom: 1.5rem; }
.docs-wb__forget { padding: 1.25rem 0 0.25rem; border-top: 1px solid var(--docs-rule); }
.docs-wb__forget .docs-wb__h3 { margin: 0 0 0.5rem; }
.docs-wb__forgotten { margin-bottom: 1.5rem; }

/* The preview: beside the form on wide screens, a disclosure below it on phones */
.docs-wb__pv[open] > .docs-wb__summary { margin-bottom: 1rem; }
.docs-wb__pv > .docs-wb__summary { border-block: 1px solid var(--docs-rule); }
@media (min-width: 64rem) { .docs-wb__pv > .docs-wb__summary { display: none; } }
.docs-wb__toolbar { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: end; margin-bottom: 0.5rem; }
.docs-wb__toolbar .docs-wb__field { flex: 1 1 12rem; min-width: 0; margin-bottom: 0; }
.docs-wb__page { max-inline-size: 100%; }
.docs-wb__preview { block-size: min(75vh, 48rem); overflow: auto; border: 1px solid var(--docs-frame); border-radius: 8px; background: var(--ggds-color-surface); }
.docs-wb__preview:focus-visible { outline: 3px solid var(--ggds-color-focus-ring); outline-offset: 2px; }
/* A whole desktop page at 40%: zoom, not a transform, so the box scrolls to the page's end and no further. */
.docs-wb__preview-inner { zoom: 0.4; }
.docs-wb__preview--phone { max-inline-size: 24.375rem; margin-inline: auto; }
.docs-wb__preview--phone .docs-wb__preview-inner { width: 100%; zoom: 1; }
/* Full screen: the preview over the whole page, the toolbar at the top. Not the Fullscreen API, which iPhones do not
   have for elements. While it is open, everything behind it is inert and the page does not scroll. */
html.docs-wb-full { overflow: hidden; }
.docs-wb__aside.docs-wb__aside--full { position: fixed; inset: 0; z-index: var(--ggds-layer-modal); overflow-y: auto; block-size: 100dvh; padding: 0 1rem 1rem; background: var(--docs-paper); }
.docs-wb__aside--full .docs-wb__pv > .docs-wb__summary { display: none; }
.docs-wb__aside--full .docs-wb__toolbar { position: sticky; top: 0; z-index: 1; margin: 0 -1rem 0.5rem; padding: 1rem 1rem 0.5rem; background: var(--docs-paper); }
.docs-wb__aside--full .docs-wb__preview { block-size: auto; }
.docs-wb__aside--full .docs-wb__preview-inner { width: 100%; zoom: 1; }
@media (prefers-reduced-motion: no-preference) {
  .docs-wb__aside--full { animation: docs-wb-full-in var(--ggds-motion-duration-base) var(--ggds-motion-easing-enter) both; }
}
@keyframes docs-wb-full-in { from { opacity: 0; transform: scale(0.98); } }
/* The preview's page title is a paragraph (this page has its own h1). It looks like an h1, in GGDS's base layer as an
   h1's style is, so the hero's and panel's own styles still win over it. */
@layer ggds.base {
  .docs-wb__preview-inner .docs-wb__h1 { margin: 0 0 var(--ggds-space-4); font-size: var(--ggds-font-size-3xl); font-weight: var(--ggds-font-weight-bold); line-height: var(--ggds-line-height-tight); color: var(--ggds-color-text); text-wrap: balance; }
}
@media (forced-colors: active) {
  .docs-wb__steplink[aria-current="step"] { border-color: Highlight; }
  .docs-wb__steplink[aria-current="step"] .docs-wb__num { border-color: CanvasText; forced-color-adjust: none; background: Highlight; color: HighlightText; }
  .docs-wb__item { border-left-color: CanvasText; }
}
`;

const hint = (id, text) => (text ? `\n<p class="ggds-hint" id="wb-${id}-hint">${text}</p>` : '');
const errorLine = (id) => `<p class="ggds-error-message" id="wb-${id}-error" hidden><span class="ggds-visually-hidden">Error:</span> <span data-message></span></p>`;

/** A text field bound to a setting (data-path). lines: a textarea whose lines are a list. cya: its name in "Check
 * your answers", where the label alone could be read two ways. */
const text = (id, label, o = {}) => `<div class="ggds-field docs-wb__field" data-field="${o.field ?? id}">
<label class="ggds-label" for="wb-${id}">${label}</label>${hint(id, o.hint)}
${errorLine(id)}
${o.textarea || o.lines
    ? `<textarea class="ggds-textarea" id="wb-${id}" name="${id}" rows="${o.rows ?? 3}" data-path="${o.path ?? id}"${o.lines ? ' data-lines' : ''}${o.cya ? ` data-cya="${o.cya}"` : ''}${o.hint ? ` aria-describedby="wb-${id}-hint"` : ''}></textarea>`
    : `<input class="ggds-input${o.width ? ` ggds-input--width-${o.width}` : ''}" id="wb-${id}" name="${id}" type="${o.type ?? 'text'}" data-path="${o.path ?? id}"${o.cya ? ` data-cya="${o.cya}"` : ''}${o.autocomplete ? ` autocomplete="${o.autocomplete}"` : ''}${o.inputmode ? ` inputmode="${o.inputmode}"` : ''}${o.spellcheck === false ? ' spellcheck="false" autocapitalize="off"' : ''}${o.hint ? ` aria-describedby="wb-${id}-hint"` : ''}>`}
</div>`;

const check = (id, label, hintText, path) => `<div class="ggds-choice">
<input class="ggds-choice__input" id="wb-${id}" name="${id}" type="checkbox" value="yes" data-path="${path}"${hintText ? ` aria-describedby="wb-${id}-hint"` : ''}>
<label class="ggds-choice__label" for="wb-${id}">${label}${hintText ? ` <span class="ggds-choice__hint" id="wb-${id}-hint">${hintText}</span>` : ''}</label>
</div>`;

const radio = (name, value, label, hintText, checked = false) => `<div class="ggds-choice">
<input class="ggds-choice__input" id="wb-${name}-${value}" name="${name}" type="radio" value="${value}"${checked ? ' checked' : ''}${hintText ? ` aria-describedby="wb-${name}-${value}-hint"` : ''}>
<label class="ggds-choice__label" for="wb-${name}-${value}">${label}${hintText ? ` <span class="ggds-choice__hint" id="wb-${name}-${value}-hint">${hintText}</span>` : ''}</label>
</div>`;

/** An optional part of a step: folded on phones, open on wider screens (docs/builder.js opens it there). */
const fold = (title, body) => `<details class="ggds-disclosure docs-wb__fold" data-wb-fold>
<summary class="ggds-disclosure__summary">${title}</summary>
<div class="ggds-disclosure__content">
${body}
</div>
</details>`;
const add = (list, label) => `<p><button class="ggds-button ggds-button--secondary" type="button" data-add="${list}">${label}</button></p>`;
const h3 = (words) => `<h3 class="docs-wb__h3">${words}</h3>`;

export const STEPS = [
  ['who', 'Who you are'],
  ['do', 'What people come to do'],
  ['pages', 'Your other pages'],
  ['look', 'Contact details and look'],
  ['check', 'Check your answers'],
  ['get', 'Get your website'],
];
const N = STEPS.length;

const nav = (i) => `<div class="docs-wb__nav">
${i < N - 1 ? '<button class="ggds-button" type="button" data-next>Continue</button>' : '<button class="ggds-button" type="submit">Download my website</button>'}
${i > 0 ? '<button class="ggds-button ggds-button--secondary" type="button" data-back>Back</button>' : ''}
</div>`;

/** A step: one a screen, its heading "Step 2 of 6: What people come to do". */
const step = (i, preview, body) => `<section class="docs-wb__step" id="wb-step-${STEPS[i][0]}" data-step="${i}" aria-labelledby="wb-step-${STEPS[i][0]}-h" data-preview="${preview}"${i ? ' hidden' : ''}>
<h2 class="docs-wb__h" id="wb-step-${STEPS[i][0]}-h"><span class="docs-wb__of">Step ${i + 1} of ${N}<span class="docs-wb__colon">:</span></span> ${STEPS[i][1]}</h2>
${body}
${nav(i)}
</section>`;

/** The page body. The first step is marked current in the HTML, so nothing moves when the script starts.
 * themes: [{ slug, name, shortName, accent, deep }]; starterZip: the example download's file name. */
export function builderBody({ themes, defaultTheme, starterZip, version }) {
  return `<h1>Make your website</h1>
<p class="ggds-lead ggds-measure">Answer a few questions about your institution and write the words of your pages. You get a complete government website, built with GGDS ${esc(version)}, ready to put online, with a guide for whoever does it.</p>
<p class="ggds-measure docs-wb__about">Nothing you type leaves your browser. Your answers stay on this device, so you can stop and come back. Most people take 20 to 40 minutes.</p>
<p class="ggds-measure docs-wb__switch">Have a WordPress website? You may not need to start again: <a href="wordpress.html">GGDS Switch</a> turns it into a GGDS one, and keeps your pages.</p>

<div class="ggds-notice docs-wb__nojs" data-wb-fallback>
<p class="ggds-notice__title">The website builder needs JavaScript</p>
<p>Without it, <a href="downloads/${esc(starterZip)}" download>download the example website</a> and change its name and details by hand, or, with Node.js, run <code>npx @ggds/create</code>, which asks the same questions.</p>
</div>

<div class="docs-wb" data-wb data-version="${esc(version)}" data-files="assets/builder/files.json">
<div class="docs-wb__main">
<details class="docs-wb__carry" id="carry-on">
<summary class="docs-wb__summary"><span class="docs-wb__sign" aria-hidden="true"></span><span>Made a website here before?</span></summary>
<div class="ggds-field docs-wb__field docs-wb__carry-body" data-field="settings">
<label class="ggds-label" for="wb-settings">Open its <code>ggds-site.json</code> to carry on</label>
<p class="ggds-hint" id="wb-settings-hint">It is in the zip you downloaded. It fills in every answer you gave.</p>
${errorLine('settings')}
<input class="ggds-file-upload docs-wb__file" id="wb-settings" type="file" accept=".json,application/json" aria-describedby="wb-settings-hint">
</div>
</details>

<div class="ggds-notice" id="wb-restored" hidden>
<p class="ggds-notice__title"><span class="ggds-visually-hidden">Information:</span> We kept what you typed last time</p>
<p>It is only on this device. <button class="docs-wb__link-button" type="button" id="wb-reset">Start again with an empty form</button></p>
</div>

<div class="ggds-notice ggds-notice--success docs-wb__forgotten" id="wb-forgotten" tabindex="-1" hidden>
<p class="ggds-notice__title"><span class="ggds-visually-hidden">Success:</span> Your answers have been removed from this device</p>
<p>The form is empty again. To change your website later, open the <code>ggds-site.json</code> from your zip under “Made a website here before?”.</p>
</div>

<div class="ggds-error-summary" id="wb-errors" aria-labelledby="wb-errors-title" tabindex="-1" hidden>
<h2 class="ggds-error-summary__title" id="wb-errors-title">There is a problem</h2>
<ul class="ggds-error-summary__list"></ul>
</div>

<div class="ggds-panel docs-wb__done" id="wb-done" tabindex="-1" hidden>
<h2 class="ggds-panel__title">Your website is ready</h2>
<p class="ggds-panel__body">Your browser has saved <strong id="wb-done-file">website.zip</strong></p>
</div>
<div class="docs-wb__done ggds-measure" id="wb-next" hidden></div>
<section class="docs-wb__done docs-wb__forget" id="wb-forget" aria-labelledby="wb-forget-h" hidden>
<h2 class="docs-wb__h3" id="wb-forget-h">Remove your answers from this device</h2>
<p class="ggds-measure">Your answers are kept only in this browser, on this device, until you remove them. On a shared or public computer, such as in an office or a café, remove them now: anyone who uses this browser after you could open this page and see or change them. Your zip keeps a copy, in <code>ggds-site.json</code>.</p>
<p><button class="ggds-button ggds-button--secondary" type="button" id="wb-forget-button">Remove my answers from this device</button></p>
</section>

<nav class="docs-wb__progress" aria-label="Steps">
<ol class="docs-wb__steps">
${STEPS.map(([id, label], i) => `<li><a class="docs-wb__steplink" href="#wb-step-${id}" data-goto="${i}"${i ? '' : ' aria-current="step"'}><span class="docs-wb__num">${i + 1}</span> <span class="docs-wb__name">${label}</span></a></li>`).join('\n')}
</ol>
</nav>

<form class="docs-wb__form" id="wb-form" action="#" novalidate>

${step(0, 'index.html', `<div class="ggds-field docs-wb__field" data-field="known">
<label class="ggds-label" for="wb-known">Your institution, if GGDS already knows it</label>
<p class="ggds-hint" id="wb-known-hint">Fills in your name, initials and colour. Not in the list? Leave it, and type them below.</p>
<select class="ggds-select" id="wb-known" aria-describedby="wb-known-hint">
<option value="">Not in the list</option>
${themes.map((t) => `<option value="${esc(t.slug)}" data-name="${esc(t.name)}" data-short="${esc(t.shortName ?? '')}">${esc(t.name)}</option>`).join('\n')}
</select>
</div>
<div class="ggds-field docs-wb__field" data-field="kind">
<fieldset class="ggds-fieldset docs-wb__fieldset" aria-describedby="wb-kind-hint">
<legend class="ggds-fieldset__legend">What kind of institution are you?</legend>
<p class="ggds-hint" id="wb-kind-hint">Your website starts with the services and pages this kind of institution needs, in example words you then make your own. Something else? Choose the nearest: you can change every word.</p>
<div class="ggds-choices">
${KINDS.map((k, i) => radio('kind', k.id, esc(k.label), esc(k.hint), i === 0)).join('\n')}
</div>
</fieldset>
</div>
${text('name', 'Full name', { hint: 'As people know it, such as National Communications Authority', autocomplete: 'organization' })}
${text('short', 'Initials', { hint: 'Shown in a round badge until your logo is approved, and in reference numbers. Such as NCA', width: 'short', spellcheck: false })}
${text('purpose', 'What you do, in one sentence', { hint: 'At the top of the homepage and in search results. Start with "We", such as "We license communications services and protect the people who use them."', textarea: true, rows: 2 })}
${text('host', 'Your website\'s address', { hint: 'Such as www.nca.gov.gh. The government banner on every page says this is your official address.', width: 'long', inputmode: 'url', spellcheck: false })}`)}

${step(1, 'index.html', `<p class="ggds-measure">Most people come to a government website to do one thing. Put those things first. Each service gets its own page; write what people need to know, in plain words.</p>
<fieldset class="ggds-fieldset docs-wb__fieldset">
<legend class="ggds-fieldset__legend">The top of your homepage</legend>
${text('question', 'The question people see first', { hint: 'Such as "What do you need to do?"', width: 'long', path: 'question' })}
${text('lede', 'The line under it', { hint: 'The three or four things most people come to do, in one sentence.', textarea: true, rows: 2, path: 'lede' })}
</fieldset>
${h3('Your services')}
<p class="ggds-hint">Open each one to write its page. The ones marked "on the homepage" are the common tasks under the search box.</p>
<div id="wb-services" data-list="services"></div>
${add('services', 'Add a service')}`)}

${step(2, 'about.html', `<p class="ggds-measure">Every website has a homepage, a page for each service, about us, leadership and structure, a Client Service Charter, Right to Information, procurement, laws and regulations, an archive, contact us, search, and the accessibility, privacy and disclaimer pages: what Volume I of the Government Digital Presence Governance Framework asks every government website for. Choose the rest, and write their words.</p>
<div class="ggds-field docs-wb__field" data-field="parts">
<fieldset class="ggds-fieldset docs-wb__fieldset">
<legend class="ggds-fieldset__legend">What else your website needs</legend>
<div class="ggds-choices">
${PARTS.filter((p) => p.id !== 'apply').map((p) => check(`part-${p.id}`, p.label, p.hint, `parts.${p.id}`)).join('\n')}
</div>
</fieldset>
</div>
<details class="ggds-disclosure" data-preview="about.html" open>
<summary class="ggds-disclosure__summary">About us</summary>
<div class="ggds-disclosure__content">
${text('about-what', 'What you do', { hint: 'One thing a line.', lines: true, rows: 4, path: 'about.what' })}
${text('about-who', 'Who runs you', { hint: 'Your board, your head, and who runs you day to day.', textarea: true, rows: 3, path: 'about.who' })}
${text('about-funded', 'How you are funded', { textarea: true, rows: 2, path: 'about.funded' })}
</div>
</details>
<details class="ggds-disclosure" data-preview="leadership.html">
<summary class="ggds-disclosure__summary">Leadership and structure</summary>
<div class="ggds-disclosure__content">
<p class="ggds-hint">Every government website shows who leads it and how it is organised. Add your leaders' names.</p>
${h3('Who leads you')}
<div id="wb-leaders" data-list="leaders"></div>
${add('leaders', 'Add a leader')}
${fold('Your organisational chart', `<div id="wb-structure" data-list="structure"></div>
${add('structure', 'Add a part')}`)}
</div>
</details>
<details class="ggds-disclosure" data-preview="service-charter.html">
<summary class="ggds-disclosure__summary">Client Service Charter</summary>
<div class="ggds-disclosure__content">
${text('charter-promises', 'What you promise', { hint: 'One promise a line. The time each service takes comes from its page.', lines: true, rows: 5, path: 'charter.promises' })}
${text('charter-redress', 'If you break a promise', { hint: 'Who people tell, how quickly you reply, and who they can go to after you.', textarea: true, rows: 3, path: 'charter.redress' })}
</div>
</details>
<details class="ggds-disclosure" data-preview="rti.html">
<summary class="ggds-disclosure__summary">Right to Information</summary>
<div class="ggds-disclosure__content">
${text('rti-officer', 'Who handles requests', { hint: 'Such as Right to Information officer', width: 'long', path: 'rti.officer', cya: 'Who handles Right to Information requests' })}
${text('rti-email', 'Their email address', { hint: 'Left empty: rti@ at your email address\'s domain.', width: 'long', type: 'email', spellcheck: false, path: 'rti.email', cya: 'Right to Information email address' })}
${text('rti-phone', 'Their phone number (optional)', { width: 'medium', type: 'tel', path: 'rti.phone', cya: 'Right to Information phone number' })}
${fold('Disclosure log', `<p class="ggds-hint">The requests you received each quarter, and what you did. Add a quarter at the end of each one.</p>
<div id="wb-rtilog" data-list="rtilog"></div>
${add('rtilog', 'Add a quarter')}`)}
</div>
</details>
<details class="ggds-disclosure" data-preview="procurement.html">
<summary class="ggds-disclosure__summary">Procurement</summary>
<div class="ggds-disclosure__content">
${text('procurement-plan', 'Your procurement plan', { hint: 'Such as Procurement plan 2027. Add tenders and awards as they happen, in ggds-site.json or on the page.', width: 'long', path: 'procurement.plan' })}
</div>
</details>
<details class="ggds-disclosure" data-part="fees" data-preview="fees.html">
<summary class="ggds-disclosure__summary">Fees and charges</summary>
<div class="ggds-disclosure__content">
${text('fees-lead', 'What people should know first', { hint: 'Such as when the fees apply from, and how to pay.', textarea: true, rows: 2, path: 'fees.lead', cya: 'Fees: what people should know first' })}
<div id="wb-fees" data-list="fees"></div>
${add('fees', 'Add a fee')}
</div>
</details>
<details class="ggds-disclosure" data-part="news" data-preview="news-article.html">
<summary class="ggds-disclosure__summary">News and notices</summary>
<div class="ggds-disclosure__content">
<p class="ggds-hint">Your first news. Add more later, as the website grows. The first one with a full article is the article page.</p>
<div id="wb-news" data-list="news"></div>
${add('news', 'Add news')}
</div>
</details>
<details class="ggds-disclosure" data-part="publications" data-preview="publications.html">
<summary class="ggds-disclosure__summary">Documents to download</summary>
<div class="ggds-disclosure__content">
<p class="ggds-hint">Each one gets a place in the website. Put the real file there before you go live: the guide says how.</p>
<div id="wb-publications" data-list="publications"></div>
${add('publications', 'Add a document')}
</div>
</details>
<details class="ggds-disclosure" data-part="jobs" data-preview="jobs.html">
<summary class="ggds-disclosure__summary">Jobs</summary>
<div class="ggds-disclosure__content">
<div id="wb-jobs" data-list="jobs"></div>
${add('jobs', 'Add a job')}
</div>
</details>`)}

${step(3, 'contact.html', `<fieldset class="ggds-fieldset docs-wb__fieldset">
<legend class="ggds-fieldset__legend">How people contact you</legend>
${text('phone', 'Phone number', { width: 'medium', type: 'tel', inputmode: 'tel', autocomplete: 'tel' })}
${text('hours', 'Opening hours', { hint: 'Such as Monday to Friday, 8am to 5pm', width: 'long' })}
${text('email', 'Email address', { hint: 'For enquiries. The pages also name accessibility@, privacy@ and consultations@ at the same domain: make sure they reach someone.', width: 'long', type: 'email', autocomplete: 'email', spellcheck: false })}
${text('office1-name', 'Main office', { width: 'medium', field: 'offices', path: 'offices.0.name' })}
${text('office1-lines', 'Its address', { hint: 'One line for each part, with the digital address last', lines: true, rows: 3, field: 'offices', path: 'offices.0.lines', cya: 'Main office address' })}
${fold('Another office (optional)', `${text('office2-name', 'Another office (optional)', { width: 'medium', field: 'offices', path: 'offices.1.name', cya: 'Another office' })}
${text('office2-lines', 'Its address', { lines: true, rows: 3, field: 'offices', path: 'offices.1.lines', cya: 'Another office’s address' })}`)}
</fieldset>
<details class="ggds-disclosure" data-preview="index.html">
<summary class="ggds-disclosure__summary">Social media, languages and privacy</summary>
<div class="ggds-disclosure__content">
${fold('Your official social media accounts', `<p class="ggds-hint">Only accounts your institution has verified and recorded in its Digital Platform &amp; Social Media Register. Never a personal account. They are listed in the footer.</p>
<div id="wb-social" data-list="social"></div>
${add('social', 'Add an account')}`)}
${fold('Your website in other languages', `<p class="ggds-hint">If you publish the website in French or a Ghanaian language too, each page links to it.</p>
<div id="wb-languages" data-list="languages"></div>
${add('languages', 'Add a language')}`)}
${text('privacy-registration', 'Data Protection Commission registration number (optional)', { width: 'medium', path: 'privacy.registration' })}
</div>
</details>
<details class="ggds-disclosure" data-preview="index.html">
<summary class="ggds-disclosure__summary">Emergency notice</summary>
<div class="ggds-disclosure__content">
<p class="ggds-hint">Only while an emergency affects the people you serve: it is at the top of every page. Leave it empty the rest of the time.</p>
${text('emergency-title', 'What is happening', { width: 'long', path: 'emergency.title', cya: 'Emergency notice' })}
${text('emergency-text', 'What people should do (optional)', { textarea: true, rows: 2, path: 'emergency.text', cya: 'Emergency notice: what people should do' })}
${text('emergency-url', 'A page that says more (optional)', { width: 'long', path: 'emergency.url', cya: 'Emergency notice: a page that says more' })}
</div>
</details>
<fieldset class="ggds-fieldset docs-wb__fieldset">
<legend class="ggds-fieldset__legend">Your look</legend>
<div class="ggds-field docs-wb__field" data-field="logo">
<label class="ggds-label" for="wb-logo">Your logo (optional)</label>
<p class="ggds-hint" id="wb-logo-hint">Only an approved logo. A square SVG, PNG, JPEG or WebP image, under 200 KB.</p>
${errorLine('logo')}
<input class="ggds-file-upload docs-wb__file" id="wb-logo" type="file" accept=".svg,.png,.jpg,.jpeg,.webp,image/svg+xml,image/png,image/jpeg,image/webp" aria-describedby="wb-logo-hint">
</div>
<div class="ggds-field docs-wb__field" data-field="theme">
<label class="ggds-label" for="wb-theme">Your colour</label>
<p class="ggds-hint" id="wb-theme-hint">In the header, the homepage and the footer. Links, buttons and forms stay the same on every government website.</p>
${errorLine('theme')}
<select class="ggds-select" id="wb-theme" name="theme" aria-describedby="wb-theme-hint">
${themes.map((t) => `<option value="${esc(t.slug)}" data-accent="${esc(t.accent)}" data-deep="${esc(t.deep)}"${t.slug === defaultTheme ? ' selected' : ''}>${esc(t.name)}</option>`).join('\n')}
<option value="custom">My own colour</option>
</select>
</div>
<div class="ggds-field docs-wb__field" data-field="colour" id="wb-colour-field" hidden>
<label class="ggds-label" for="wb-colour">Your own colour</label>
<p class="ggds-hint" id="wb-colour-hint">A hex code from your brand guidelines, such as #006e35. If it is too light to read on white, the website uses the nearest darker shade.</p>
${errorLine('colour')}
<div class="docs-wb__colour">
<input class="ggds-input ggds-input--width-short" id="wb-colour" name="colour" type="text" spellcheck="false" autocapitalize="off" autocomplete="off" aria-describedby="wb-colour-hint" value="#006e35">
<input class="docs-wb__picker" id="wb-picker" type="color" value="#006e35" aria-label="Pick a colour">
</div>
<p class="ggds-hint" id="wb-colour-status" role="status"></p>
</div>
</fieldset>`)}

${step(4, 'index.html', `<p class="ggds-measure">Check what you have written. To change an answer, choose <strong>Change</strong>: you come back here when you continue. Fields left empty are not listed, but for the ones every website needs.</p>
<div class="docs-wb__check" id="wb-check"></div>`)}

${step(5, 'index.html', `<div class="ggds-notice ggds-notice--warning" id="wb-examples" hidden>
<p class="ggds-notice__title"><span class="ggds-visually-hidden">Warning:</span> Some words are still the example's</p>
<p>You can download your website now and change them later, but rewrite them before it goes live:</p>
<ul id="wb-examples-list"></ul>
</div>
<div class="ggds-field docs-wb__field" data-field="output">
<fieldset class="ggds-fieldset docs-wb__fieldset" aria-describedby="wb-output-hint">
<legend class="ggds-fieldset__legend">How will your website go online?</legend>
<p class="ggds-hint" id="wb-output-hint">You get the same website each way, with a guide written for that way.</p>
<div class="ggds-choices">
${radio('output', 'team', 'Our IT team or web host puts it online', 'You get the website as a zip, with a one-page guide to give them.', true)}
${radio('output', 'self', 'I will put it online myself', 'Step by step, on hosting with a control panel (cPanel) or a free host. No coding.')}
${radio('output', 'wordpress', 'On WordPress', 'Your pages, news and menus as a WordPress import, for the GGDS theme.')}
${radio('output', 'developer', 'Our developer builds it with a framework', 'Next.js, Astro or Django, with GGDS set up.')}
</div>
</fieldset>
</div>
<div class="ggds-field docs-wb__field" data-field="stack" id="wb-stacks" hidden>
<fieldset class="ggds-fieldset docs-wb__fieldset">
<legend class="ggds-fieldset__legend">Which framework?</legend>
<div class="ggds-choices">
${STACKS.filter((s) => s.id !== 'html').map((s, i) => radio('stack', s.id, esc(s.label), esc(s.hint), i === 0)).join('\n')}
</div>
</fieldset>
</div>
<details class="ggds-disclosure">
<summary class="ggds-disclosure__summary">For your developer: forms and search engines</summary>
<div class="ggds-disclosure__content">
${text('forms', 'Where your forms send their answers', { hint: 'The address of your server that receives applications, complaints and messages, starting https://. Leave it empty for now: the forms then show the next page of the example without sending anything.', width: 'long', type: 'url', inputmode: 'url', spellcheck: false })}
<div class="ggds-field docs-wb__field" data-field="live">
${errorLine('live')}
<div class="ggds-choices">
${check('live', 'Ready to go live', 'Lets search engines find the website. Leave it until you have rewritten the example words.', 'live')}
</div>
</div>
</div>
</details>
<p class="ggds-hint docs-wb__zipnote">You get a zip. Keep the <code>ggds-site.json</code> inside it: open it here to change your website, or to make it again with a newer GGDS.</p>`)}
</form>
</div>

<aside class="docs-wb__aside" aria-labelledby="wb-preview-h">
<details class="docs-wb__pv" id="wb-pv" open>
<summary class="docs-wb__summary"><span class="docs-wb__sign" aria-hidden="true"></span><span id="wb-preview-h">Preview your website</span></summary>
<div class="docs-wb__toolbar">
<div class="ggds-field docs-wb__field">
<label class="ggds-label" for="wb-preview-page">Preview a page</label>
<select class="ggds-select docs-wb__page" id="wb-preview-page"></select>
</div>
<div class="ggds-button-group">
<button class="ggds-button ggds-button--secondary" type="button" id="wb-preview-size" aria-pressed="false">Phone size</button>
<button class="ggds-button ggds-button--secondary" type="button" id="wb-preview-full" aria-pressed="false">Full screen</button>
</div>
</div>
<div class="docs-wb__preview" id="wb-preview" role="region" tabindex="0" aria-label="Preview of the page, as it will look"><div class="docs-wb__preview-inner" id="wb-preview-inner" inert></div></div>
</details>
</aside>
</div>`;
}
