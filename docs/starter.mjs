// The agency website starter: a complete website for an institution, built only with GGDS, to download, copy onto a
// web server and make your own. Every page is plain HTML at the top of one folder, so the links work from any address
// (even opened from the disk); the GGDS files are in ggds/, the site's own small script and styles in assets/.
//
// starterFiles() makes it from an institution's settings (docs/starter-site.mjs): its name, address, contact
// details, colour and the parts it needs. With no settings it makes the made-up "Example Agency": the live preview
// and the release download, built by docs/build.mjs. The website builder (docs/builder.js) runs the same code in
// the browser, so this file and the ones it imports must not import anything from Node.
import { banner, esc, footer, header, hero, icon, mark, tabBar } from './parts.mjs';
import { checkInstitutionColour, institutionCss } from '../packages/tokens/institution.mjs';
import { handover, hostingFiles, hostingGuide } from './starter-hosting.mjs';
import { DEFAULT_SITE, PARTS, SITE_FILE, exampleWords, hasOnline, isoDate, longDate, normaliseSite, pagesFor, servicePages, siteJson, slugify } from './starter-site.mjs';
import { governanceFiles } from './starter-governance.mjs';
import { kindOf } from './starter-kinds.mjs';
import { wordpressFiles } from './starter-wordpress.mjs';
import { stackFiles } from './starter-stacks.mjs';

/** The made-up institution of the published starter. */
export const STARTER = { name: DEFAULT_SITE.name, short: DEFAULT_SITE.short, purpose: DEFAULT_SITE.purpose, host: DEFAULT_SITE.host };

const ic = (name, cls = 'ggds-icon') => icon(name, cls);
const NAV = [
  { label: 'Services', href: 'services.html' },
  { label: 'News & notices', href: 'news.html' },
  { label: 'Publications', href: 'publications.html' },
  { label: 'About & contact', href: 'about.html' },
];
// Which main section each page belongs to, for the header's current link.
const SECTION = { services: 'services.html', news: 'news.html', publications: 'publications.html', about: 'about.html' };

const crumbs = (items, current) => `<nav class="ggds-breadcrumbs" aria-label="Breadcrumb">
  <ol class="ggds-breadcrumbs__list">
    <li class="ggds-breadcrumbs__item"><a class="ggds-breadcrumbs__link" href="index.html">Home</a></li>
    ${items.map(([l, h]) => `<li class="ggds-breadcrumbs__item"><a class="ggds-breadcrumbs__link" href="${h}">${l}</a></li>`).join('\n    ')}
    <li class="ggds-breadcrumbs__item" aria-current="page">${current}</li>
  </ol>
</nav>`;
const card = (iconName, href, title, text, level = 3) => `<li class="ggds-card ggds-card--icon"><span class="ggds-card__icon">${ic(iconName)}</span><h${level} class="ggds-card__title"><a class="ggds-card__link" href="${href}">${title}</a></h${level}><p class="ggds-card__body">${text}</p></li>`;
const summary = (rows, change) => `<dl class="ggds-summary-list">${rows.map(([k, v, href]) => `
  <div class="ggds-summary-list__row">
    <dt class="ggds-summary-list__key">${k}</dt>
    <dd class="ggds-summary-list__value">${v}</dd>${change ? `
    <dd class="ggds-summary-list__actions"><a href="${href ?? change}">Change<span class="ggds-visually-hidden"> ${k.toLowerCase()}</span></a></dd>` : ''}
  </div>`).join('')}
</dl>`;
const tag = (text, kind = '') => `<strong class="ggds-tag${kind ? ` ggds-tag--${kind}` : ''}">${text}</strong>`;
/** An empty error summary: assets/site.js fills it when a form has problems. */
const errorSummary = `<div class="ggds-error-summary" role="alert" aria-labelledby="error-summary-title" tabindex="-1" hidden>
  <h2 class="ggds-error-summary__title" id="error-summary-title">There is a problem</h2>
  <ul class="ggds-error-summary__list"></ul>
</div>`;
/** A text field that site.js checks: required says what to do when it is empty; pattern and patternMessage, when it is wrong. */
const field = (id, label, o = {}) => `<div class="ggds-field">
  <label class="ggds-label" for="${id}">${label}</label>${o.hint ? `
  <p class="ggds-hint" id="${id}-hint">${o.hint}</p>` : ''}
  ${o.textarea
    ? `<textarea class="ggds-textarea" id="${id}" name="${id}" rows="${o.rows ?? 5}"${o.hint ? ` aria-describedby="${id}-hint"` : ''}${o.required ? ` data-required="${o.required}"` : ''}></textarea>`
    : `<input class="ggds-input${o.width ? ` ggds-input--width-${o.width}` : ''}" id="${id}" name="${id}" type="${o.type ?? 'text'}"${o.autocomplete ? ` autocomplete="${o.autocomplete}"` : ''}${o.inputmode ? ` inputmode="${o.inputmode}"` : ''}${o.spellcheck === false ? ' spellcheck="false"' : ''}${o.hint ? ` aria-describedby="${id}-hint"` : ''}${o.required ? ` data-required="${o.required}"` : ''}${o.pattern ? ` data-pattern="${o.pattern}" data-pattern-message="${o.patternMessage}"` : ''}>`}
</div>`;
const radios = (name, legend, items, required, hint = '') => `<div class="ggds-field">
  <fieldset class="ggds-fieldset"${hint ? ` aria-describedby="${name}-hint"` : ''}${required ? ` data-required="${required}"` : ''}>
    <legend class="ggds-fieldset__legend">${legend}</legend>${hint ? `
    <p class="ggds-hint" id="${name}-hint">${hint}</p>` : ''}
    <div class="ggds-choices">
      ${items.map(([v, l, h]) => `<div class="ggds-choice">
        <input class="ggds-choice__input" id="${name}-${v}" name="${name}" type="radio" value="${v}"${h ? ` aria-describedby="${name}-${v}-hint"` : ''}>
        <label class="ggds-choice__label" for="${name}-${v}">${l}${h ? ` <span class="ggds-choice__hint" id="${name}-${v}-hint">${h}</span>` : ''}</label>
      </div>`).join('\n      ')}
    </div>
  </fieldset>
</div>`;
const timeline = (stages) => `<ol class="ggds-timeline">
  ${stages.map(([state, title, when]) => `<li class="ggds-timeline__item${state ? ` ggds-timeline__item--${state}` : ''}"><p class="ggds-timeline__title"><span class="ggds-visually-hidden">${state === 'done' ? 'Done' : state === 'current' ? 'Now' : 'Next'}: </span>${title}</p><p class="ggds-timeline__when">${when}</p></li>`).join('\n  ')}
</ol>`;
const progress = (label, current, total) => `<div class="ggds-progress">
  <label class="ggds-progress__label" for="progress">${label}</label>
  <progress class="ggds-progress__bar" id="progress" value="${current}" max="${total}">${label}</progress>
</div>`;
const back = (href) => `<p><a class="ggds-with-icon" href="${href}">${ic('arrow-left')}<span>Back</span></a></p>`;

/** A date people read, marked up so machines can read it too: <time datetime="2026-11-10">10 November 2026</time>. */
const when = (text) => { const iso = isoDate(text.replace(/&[a-z#0-9]+;/g, ' ')); return iso ? `<time datetime="${iso}">${text}</time>` : text; };
/** A news item as a card. */
const newsItem = (n) => `<li class="ggds-card"><p class="st-meta">${tag(n.type, TAG_KIND[n.type] ?? '')} ${when(n.date)}</p><h3 class="ggds-card__title"><a class="ggds-card__link" href="news-article.html">${n.title}</a></h3><p class="ggds-card__body">${n.summary}</p></li>`;
const TAG_KIND = { Notice: 'info', Consultation: 'warning' };

/** A list of cards, links or tasks with the ones whose page this website does not have left out. */
const only = (has, items, href = (x) => x[1]) => items.filter((x) => has(href(x)));
/** A link to a page this website has, or just its words. */
const linkIf = (has, href, text) => (has(href) ? `<a href="${href}">${text}</a>` : text);
/** Paragraphs, from text with blank lines between them (already escaped). */
const paras = (text, cls = '') => text.split('\n\n').filter(Boolean).map((t) => `<p${cls ? ` class="${cls}"` : ''}>${t}</p>`).join('\n      ');
const lowerFirst = (t) => t.charAt(0).toLowerCase() + t.slice(1);

/** An icon for a service, from the words of its title. */
const ICON_WORDS = [[/emergenc/i, 'emergency'], [/appointment|book/i, 'calendar'], [/visit/i, 'clock'], [/nhis|insurance|health/i, 'health'],
  [/admission|programme|course|school|student/i, 'education'], [/transcript|result|certificate/i, 'document-check'], [/report a|problem/i, 'warning'],
  [/pay|rate|fee|tax/i, 'cedi'], [/information|ask/i, 'info'], [/polic|plan|law|rule/i, 'document'], [/agenc|ministry|meet/i, 'building'],
  [/licen|permit|regist|renew/i, 'certificate']];
const serviceIcon = (title) => ICON_WORDS.find(([re]) => re.test(title))?.[1] ?? 'services';

/** What the online form asks people to choose, from the service's title: "Apply for a licence" → licence. */
const chooseNoun = (title) => {
  const m = /^(apply for|apply to|book|ask for|request|register for|get|renew|pay for)\s+(?:(?:an?|the|your)\s+)?(.+)$/i.exec(title);
  return m ? m[2].toLowerCase() : '';
};

// ---------------------------------------------------------------------------------------------------------------
// The pages: [file, title, section, body, extra scripts]. s: the settings, escaped for HTML; has(file): whether
// this website has that page; c: the content (services with their pages, the kind's words), escaped.
const PAGES = (s, has, c) => [
  ['index.html', 'Home', '', () => `${hero({
    purpose: s.raw.purpose,
    title: s.raw.question,
    lede: s.raw.lede,
    search: { action: 'search.html', label: `Search ${s.raw.name}`, placeholder: `For example: ${c.kind.searchExample}` },
    tasksLabel: 'Most people come to:',
    tasks: [...c.services.filter((x) => x.task).slice(0, 5).map((x) => ({ label: x.raw.title, href: x.file })), { label: 'Contact us', href: 'contact.html' }],
  })}
<div class="ggds-main ggds-container">
  <section class="st-section" aria-labelledby="services-h">
    <h2 id="services-h">Services</h2>
    <ul class="ggds-card-grid">
      ${[...c.services.slice(0, 6).map((x) => [serviceIcon(x.raw.title), x.file, x.title, x.summary]), ...only(has, c.more)].map((x) => card(...x)).join('\n      ')}
    </ul>
  </section>${has('news.html') && c.currentNews.length ? `
  <section class="st-section" aria-labelledby="news-h">
    <div class="st-section-head"><h2 id="news-h">News and notices</h2><a class="ggds-with-icon" href="news.html"><span>All news and notices</span>${ic('arrow-right')}</a></div>
    <ul class="ggds-card-grid">${c.currentNews.slice(0, 3).map(newsItem).join('')}</ul>
  </section>` : ''}
</div>`],

  ['services.html', 'Services', 'services', () => `<div class="ggds-main ggds-container">
  ${crumbs([], 'Services')}
  <h1>Services</h1>
  <p class="ggds-lead ggds-measure">Everything you can do with ${s.name}, online or at our offices.</p>${[
    ...c.groups.map((g) => [g, c.services.filter((x) => x.group === g).map((x) => [serviceIcon(x.raw.title), x.file, x.title, x.summary])]),
    ['Help and feedback', only(has, [c.complaintCard, ['phone', 'contact.html', 'Contact us', 'Phone, email, offices and opening hours.']])],
    ['Information', only(has, [c.feesCard, c.docsCard, ['briefcase', 'jobs.html', 'Jobs and tenders', 'Work for us, or bid to supply us.'], ['news', 'news.html', 'News and notices', 'What is new, and notices that affect you.']])],
  ].filter(([, cards]) => cards.length).map(([h, cards]) => `
  <h2>${h}</h2>
  <ul class="ggds-card-grid">
    ${cards.map((x) => card(...x)).join('\n    ')}
  </ul>`).join('')}
</div>`],

  ...c.services.map((x) => [x.file, x.raw.title, 'services', () => `<div class="ggds-main ggds-container">
  ${crumbs([['Services', 'services.html']], x.title)}
  <div class="st-layout">
    <div>
      <h1>${x.title}</h1>${x.summary ? `
      <p class="ggds-lead">${x.summary}</p>` : ''}${x.who.length ? `
      <h2>Who it is for</h2>
      <ul>${x.who.map((w) => `<li>${w}</li>`).join('')}</ul>` : ''}${x.need.length ? `
      <h2>What you need</h2>
      <ul>${x.need.map((w) => `<li>${w}</li>`).join('')}</ul>` : ''}${x.time ? `
      <h2>How long it takes</h2>
      ${paras(x.time)}` : ''}${x.cost || (x.online && has('fees.html')) ? `
      <h2>What it costs</h2>
      ${x.cost ? paras(x.cost) : ''}${has('fees.html') ? `
      <p>See <a href="fees.html">fees and charges</a>.</p>` : ''}` : ''}${x.how || x.startsOnline ? `
      <h2>What to do</h2>
      ${x.how ? paras(x.how) : ''}` : ''}${x.startsOnline ? `
      <p><a class="ggds-button ggds-with-icon" href="apply.html"><span>Start now</span>${ic('arrow-right')}</a></p>` : ''}
    </div>
    <aside class="st-aside" aria-labelledby="help-h">
      <h2 id="help-h" class="st-aside__title">${ic('help')} Need help?</h2>
      <p>Call <strong>${s.phone}</strong>, ${s.hours}, or <a href="contact.html">visit an office</a>.</p>
    </aside>
  </div>
</div>`]),

  ...(c.online ? [
    ['apply.html', 'Your details', 'services', () => `<div class="ggds-main ggds-container st-narrow">
  ${back(c.online.file)}
  ${errorSummary}
  ${progress('Step 1 of 3: your details', 1, 3)}
  <h1>Your details</h1>
  <form action="apply-check.html" method="get" novalidate data-validate>
    ${field('name', 'Full name', { hint: 'As shown on your Ghana Card', width: 'long', autocomplete: 'name', spellcheck: false, required: 'Enter your full name' })}
    ${field('card', 'Ghana Card number', { hint: 'For example, GHA-123456789-0', width: 'medium', spellcheck: false, required: 'Enter your Ghana Card number', pattern: '^GHA-?\\d{9}-?\\d$', patternMessage: 'Enter a Ghana Card number in the right format, like GHA-123456789-0' })}
    ${field('phone', 'Mobile phone number', { hint: 'We will text you about your application. For example, 024 123 4567', width: 'medium', type: 'tel', autocomplete: 'tel', inputmode: 'tel', required: 'Enter your mobile phone number', pattern: '^(\\+?233|0)\\s?\\d{2}\\s?\\d{3}\\s?\\d{4}$', patternMessage: 'Enter a mobile phone number with 10 digits, like 024 123 4567' })}${c.online.options.length ? `
    ${radios(c.choice.name, c.choice.which, c.online.options.map((o, i) => [slugify(c.online.raw.options[i]), o]), esc(c.choice.required))}` : ''}
    <div class="ggds-button-group"><button class="ggds-button" type="submit">Continue</button></div>
  </form>
</div>`],

    ['apply-check.html', 'Check your answers', 'services', () => `<div class="ggds-main ggds-container st-narrow">
  ${back('apply.html')}
  ${progress('Step 2 of 3: check your answers', 2, 3)}
  <h1>Check your answers before you apply</h1>
  ${summary([['Full name', '<span data-answer="name">Ama Owusu</span>'], ['Ghana Card number', '<span data-answer="card">GHA-000000000-0</span>'], ['Mobile phone number', '<span data-answer="phone">024 000 0000</span>'],
    ...(c.online.options.length ? [[c.choice.label, `<span data-answer="${c.choice.name}">${c.online.options[0]}</span>`]] : [])], 'apply.html')}
  ${s.form('apply-done.html', 'application')}
    ${errorSummary}${s.raw.forms ? `
    ${['name', 'card', 'phone', ...(c.online.options.length ? [c.choice.name] : [])].map((n) => `<input type="hidden" name="${n}" value="" data-answer="${n}">`).join('\n    ')}` : ''}
    <div class="ggds-field">
      <fieldset class="ggds-fieldset" data-required="Confirm your answers are true">
        <legend class="ggds-fieldset__legend">Declaration</legend>
        <div class="ggds-choices">
          <div class="ggds-choice"><input class="ggds-choice__input" id="declare-yes" name="declare" type="checkbox" value="yes"><label class="ggds-choice__label" for="declare-yes">I confirm my answers are true and complete.</label></div>
        </div>
      </fieldset>
    </div>
    <div class="ggds-button-group"><button class="ggds-button" type="submit">Send application</button></div>
  </form>
</div>`],

    ['apply-done.html', 'Application sent', 'services', () => `<div class="ggds-main ggds-container st-narrow">
  <div class="ggds-panel">
    <h1 class="ggds-panel__title">Application sent</h1>
    <p class="ggds-panel__body">Your reference number <strong class="ggds-panel__reference">${s.short}-${c.kind.code}-2026-00412</strong></p>
  </div>
  <p>We have sent the reference to your phone by SMS. You will need it if you contact us.</p>
  <h2>What happens next</h2>
  ${timeline([['done', 'Application received', 'Today'], ...c.online.steps.map(([t, w], i) => [i === 0 ? 'current' : '', t, w])])}
  <p><a href="index.html">Go to the homepage</a></p>
</div>`],
  ] : []),

  ['fees.html', 'Fees and charges', 'services', () => `<div class="ggds-main ggds-container">
  ${crumbs([['Services', 'services.html']], 'Fees and charges')}
  <h1>Fees and charges</h1>
  <p class="ggds-lead ggds-measure">${c.fees.lead}</p>
  <div class="ggds-table-wrap" role="region" aria-labelledby="fees-caption" tabindex="0">
    <table class="ggds-table">
      <caption class="ggds-table__caption" id="fees-caption">${c.fees.caption}</caption>
      <thead><tr>${c.fees.columns.map((h, i) => `<th scope="col"${i ? ' class="ggds-table__numeric"' : ''}>${h}</th>`).join('')}</tr></thead>
      <tbody>
        ${c.fees.rows.map((r) => `<tr>${r.map((v, i) => (i ? `<td class="ggds-table__numeric">${v}</td>` : `<th scope="row">${v}</th>`)).join('')}</tr>`).join('\n        ')}
      </tbody>
    </table>
  </div>${has('news-article.html') && c.article?.raw.type === 'Consultation' ? `
  <div class="ggds-notice">
    <p class="ggds-notice__title"><span class="ggds-visually-hidden">Information:</span> Have your say</p>
    <p><a href="news-article.html">${c.article.title}</a>. ${c.article.summary}</p>
  </div>` : ''}
</div>`],

  ['complaint.html', c.complaint.raw.title, 'services', () => `<div class="ggds-main ggds-container st-narrow">
  ${crumbs([['Services', 'services.html']], c.complaint.title)}
  ${errorSummary}
  <h1>${c.complaint.title}</h1>
  <p>${c.complaint.intro}</p>
  ${s.form('complaint-done.html', 'complaint')}
    ${field('company', c.complaint.about, { width: 'long', required: c.complaint.raw.aboutRequired })}
    ${field('problem', 'What happened?', { textarea: true, hint: 'Include dates and what you were told. Do not include your PIN or passwords.', required: 'Tell us what happened' })}
    ${radios('outcome', 'What would you like to happen?', [['fix', 'The problem is put right'], ['refund', 'I get my money back'], ['other', 'Something else']], 'Select what you would like to happen')}
    ${field('contact-phone', 'Mobile phone number', { hint: 'So we can tell you what happens next', width: 'medium', type: 'tel', autocomplete: 'tel', inputmode: 'tel', required: 'Enter your mobile phone number', pattern: '^(\\+?233|0)\\s?\\d{2}\\s?\\d{3}\\s?\\d{4}$', patternMessage: 'Enter a mobile phone number with 10 digits, like 024 123 4567' })}
    <div class="ggds-button-group"><button class="ggds-button" type="submit">Send</button></div>
  </form>
</div>`],

  ['complaint-done.html', c.complaint.sent, 'services', () => `<div class="ggds-main ggds-container st-narrow">
  <div class="ggds-panel">
    <h1 class="ggds-panel__title">${c.complaint.sent}</h1>
    <p class="ggds-panel__body">Your reference number <strong class="ggds-panel__reference">${s.short}-${c.complaint.raw.code}-2026-01187</strong></p>
  </div>
  <h2>What happens next</h2>
  ${timeline([['done', 'We have it', 'Today'], ...c.complaint.steps.map(([t, w], i) => [i === 0 ? 'current' : '', t, w])])}
  <p><a href="index.html">Go to the homepage</a></p>
</div>`],

  ['news.html', 'News and notices', 'news', () => `<div class="ggds-main ggds-container">
  ${crumbs([], 'News and notices')}
  <h1>News and notices</h1>
  <p class="ggds-lead ggds-measure">News, notices and consultations from ${s.name}.</p>${c.currentNews.length ? `
  <ul class="ggds-card-grid">${c.currentNews.map(newsItem).join('')}</ul>` : `
  <p>There is no news now.</p>`}
  <p>Older news and notices are in the <a href="archive.html">archive</a>.</p>
</div>`],

  ['news-article.html', c.article?.raw.title ?? 'News', 'news', () => `<div class="ggds-main ggds-container">
  ${crumbs([['News and notices', 'news.html']], c.article?.title ?? 'News')}${c.article ? `
  <p class="st-meta">${tag(c.article.type, TAG_KIND[c.article.raw.type] ?? '')} ${when(c.article.date)}</p>
  <h1>${c.article.title}</h1>
  <div class="ggds-prose">
    <p class="ggds-lead">${c.article.summary}</p>
    ${paras(c.article.body || c.article.summary)}${c.article.raw.type === 'Consultation' ? `
    <p>Email <a href="mailto:${s.mail('consultations')}">${s.mail('consultations')}</a>, or write to us at our head office.</p>` : ''}
  </div>` : `
  <h1>News</h1>
  <p>There is no news yet.</p>`}
</div>`],

  ['publications.html', c.docsLabel, 'publications', () => `<div class="ggds-main ggds-container">
  ${crumbs([], esc(c.docsLabel))}
  <h1>${esc(c.docsLabel)}</h1>
  <p class="ggds-lead ggds-measure">${esc(c.kind.publications.lead)}</p>${c.docs.length ? `
  <div class="ggds-table-wrap" role="region" aria-labelledby="docs-caption" tabindex="0">
    <table class="ggds-table">
      <caption class="ggds-table__caption" id="docs-caption">Publications, newest first</caption>
      <thead><tr><th scope="col">Title</th><th scope="col">Type</th><th scope="col">Published</th></tr></thead>
      <tbody>
        ${c.docs.map((d) => `<tr><th scope="row"><a class="ggds-with-icon" href="assets/files/${d.file}" download>${ic('download', 'ggds-icon ggds-icon--sm')}<span>${d.title} <span class="st-muted">(TXT, 1 KB)</span></span></a></th><td>${d.type}</td><td>${when(d.date)}</td></tr>`).join('\n        ')}
      </tbody>
    </table>
  </div>` : `
  <p>There are no documents yet.</p>`}
  <p>The laws we work under are on <a href="laws.html">Laws and regulations</a>. Documents that are no longer current are in the <a href="archive.html">archive</a>.</p>
</div>`],

  ['jobs.html', 'Jobs and tenders', 'about', () => `<div class="ggds-main ggds-container">
  ${crumbs([['About us', 'about.html']], 'Jobs and tenders')}
  <h1>Jobs and tenders</h1>
  <div class="ggds-notice ggds-notice--danger">
    <p class="ggds-notice__title"><span class="ggds-visually-hidden">Important:</span> We never charge a fee to apply</p>
    <p>Not for a job and not for a tender. If anyone asks you for money, call ${s.phone}.</p>
  </div>
  <h2 id="jobs">Jobs</h2>${c.jobs.length ? `
  <ul class="ggds-card-grid">
    ${c.jobs.map((j, i) => `<li class="ggds-card"><p class="st-meta">${tag(`Closes ${j.closes}`, i % 2 ? 'info' : 'warning')}</p><h3 class="ggds-card__title"><a class="ggds-card__link" href="assets/files/${j.file}" download>${j.title}</a></h3><p class="ggds-card__body">${[j.place, j.terms].filter(Boolean).join(' · ')}. Job description (TXT).</p></li>`).join('\n    ')}
  </ul>` : `
  <p>There are no jobs open now.</p>`}
  <h2 id="tenders">Tenders</h2>
  <p>Open tenders, contract awards and our procurement plan are on <a href="procurement.html">Procurement</a>.</p>
</div>`],

  ['about.html', 'About us', 'about', () => `<div class="ggds-main ggds-container">
  ${crumbs([], 'About us')}
  <div class="st-layout">
    <div class="ggds-prose">
      <h1>About us</h1>
      <p class="ggds-lead">${s.purpose}</p>${c.about.what.length ? `
      <h2>What we do</h2>
      <ul>${c.about.what.map((w) => `<li>${w}</li>`).join('')}</ul>` : ''}${c.about.who ? `
      <h2>Who runs us</h2>
      ${paras(c.about.who)}
      <p>Our leaders and how we are organised are on <a href="leadership.html">Leadership and structure</a>.</p>` : ''}${c.about.funded ? `
      <h2>How we are funded</h2>
      ${paras(c.about.funded)}` : ''}${has('publications.html') ? `
      <p>Our reports are on <a href="publications.html">${esc(c.docsLabel)}</a>.</p>` : ''}
    </div>
    <aside class="st-aside" aria-labelledby="about-more-h">
      <h2 id="about-more-h" class="st-aside__title">${ic('building')} More about us</h2>
      <ul class="st-links">${only(has, [['Leadership and structure', 'leadership.html'], ['Client Service Charter', 'service-charter.html'], ['Right to Information', 'rti.html'], ['Procurement', 'procurement.html'], ['Laws and regulations', 'laws.html'], ['Contact us', 'contact.html'], ['Jobs and tenders', 'jobs.html'], [esc(c.docsLabel), 'publications.html'], ['Archive', 'archive.html']]).map(([l, h]) => `<li><a href="${h}">${l}</a></li>`).join('')}</ul>
    </aside>
  </div>
</div>`],

  ['leadership.html', 'Leadership and structure', 'about', () => `<div class="ggds-main ggds-container">
  ${crumbs([['About us', 'about.html']], 'Leadership and structure')}
  <h1>Leadership and structure</h1>
  <p class="ggds-lead ggds-measure">Who leads ${s.name}, and how we are organised.</p>
  <h2 id="leaders-h">Who leads us</h2>
  <ul class="ggds-card-grid" aria-labelledby="leaders-h">
    ${c.leaders.map((x) => `<li class="ggds-card"><h3 class="ggds-card__title">${x.role}</h3>${x.name ? `<p class="st-name">${x.name}</p>` : ''}${x.bio ? `<p class="ggds-card__body">${x.bio}</p>` : ''}</li>`).join('\n    ')}
  </ul>
  <h2 id="structure-h">How we are organised</h2>
  <p class="ggds-measure">Each part of ${s.name}, what it does, and who it reports to.</p>
  ${c.orgChart}
</div>`],

  ['service-charter.html', 'Client Service Charter', 'about', () => `<div class="ggds-main ggds-container">
  ${crumbs([['About us', 'about.html']], 'Client Service Charter')}
  <div class="ggds-prose">
    <h1>Client Service Charter</h1>
    <p class="ggds-lead">What you can expect from ${s.name}, and what to do if we do not live up to it.</p>
    <h2>Our promises</h2>
    <p>We will:</p>
    <ul>${c.charter.promises.map((x) => `<li>${x}</li>`).join('')}</ul>
  </div>${c.standards.length ? `
  <h2 id="standards-h">How long our services take</h2>
  <div class="ggds-table-wrap" role="region" aria-labelledby="standards-caption" tabindex="0">
    <table class="ggds-table">
      <caption class="ggds-table__caption" id="standards-caption">Our service standards</caption>
      <thead><tr><th scope="col">Service</th><th scope="col">How long it takes</th><th scope="col">What it costs</th></tr></thead>
      <tbody>
        ${c.standards.map((x) => `<tr><th scope="row"><a href="${x.file}">${x.title}</a></th><td>${x.time || 'See the service'}</td><td>${x.cost || 'Free'}</td></tr>`).join('\n        ')}
      </tbody>
    </table>
  </div>` : ''}
  <div class="ggds-prose">
    <h2>If we break a promise</h2>
    ${c.charter.redress ? paras(c.charter.redress) : `<p>Tell the officer who served you${has('complaint.html') ? ', or <a href="complaint.html">make a complaint</a>' : ''}. A senior officer will look into it and reply within 10 working days.</p>`}
    <p>This charter was last reviewed on <time datetime="${s.raw.charter.reviewed}">${longDate(s.raw.charter.reviewed)}</time>.</p>
  </div>
</div>`],

  ['rti.html', 'Right to Information', 'about', () => `<div class="ggds-main ggds-container">
  ${crumbs([['About us', 'about.html']], 'Right to Information')}
  <div class="st-layout">
    <div class="ggds-prose">
      <h1>Right to Information</h1>
      <p class="ggds-lead">You have the right to ask for information we hold, under the Right to Information Act, 2019 (Act 989).</p>
      <h2>How to ask</h2>
      <p>Anyone can ask. You do not have to say why you want it, and it is free to ask.${c.rtiService ? ` <a href="${c.rtiService.file}">Ask for information online</a>, or` : ''} Email or write to our ${esc(s.raw.rti.officer)}. Say what information you want, as clearly as you can, and how you want to get it.</p>
      <p>We will reply within 14 days. If we need more time, we will tell you why, and it will be no more than 7 days more. We may charge for copying or translating, and we will tell you the cost before we do.</p>
      <h2>If you are not happy with our answer</h2>
      <p>Ask the head of ${s.name} to look at the decision again, within 30 days. If you are still not happy, you can apply to the Right to Information Commission.</p>
      <h2>What we publish without being asked</h2>
      <ul>
        ${[...c.rti.disclosures.map((x) => `<li>${x.href ? `<a href="${x.href}">${x.title}</a>` : x.title}${x.date ? `, ${when(x.date)}` : ''}</li>`), ...only(has, [['Leadership and structure', 'leadership.html'], ['Client Service Charter', 'service-charter.html'], ['Fees and charges', 'fees.html'], ['Procurement', 'procurement.html'], ['Laws and regulations', 'laws.html'], [esc(c.docsLabel), 'publications.html']]).filter(([, h]) => !c.rti.disclosures.some((x) => x.href === h)).map(([l, h]) => `<li><a href="${h}">${l}</a></li>`)].join('\n        ')}
      </ul>
    </div>
    <aside class="st-aside" aria-labelledby="rti-officer-h">
      <h2 id="rti-officer-h" class="st-aside__title">${ic('info')} ${esc(s.raw.rti.officer)}</h2>
      <p><a href="mailto:${esc(s.raw.rti.email)}">${esc(s.raw.rti.email)}</a></p>${s.raw.rti.phone ? `
      <p>${esc(s.raw.rti.phone)}</p>` : ''}
      <address>${s.offices[0].lines.join('<br>')}</address>
    </aside>
  </div>
  <section id="disclosure-log" aria-labelledby="log-h">
    <h2 id="log-h">Disclosure log</h2>
    <p class="ggds-measure">The requests we received, and what we did, each quarter.</p>${c.rti.log.length ? `
    <div class="ggds-table-wrap" role="region" aria-labelledby="log-caption" tabindex="0">
      <table class="ggds-table">
        <caption class="ggds-table__caption" id="log-caption">Right to Information requests, each quarter</caption>
        <thead><tr><th scope="col">Quarter</th><th scope="col">Published</th><th scope="col">Received</th><th scope="col">Granted</th><th scope="col">Granted in part</th><th scope="col">Refused</th><th scope="col">Transferred</th><th scope="col">Still open</th></tr></thead>
        <tbody>
          ${c.rti.log.slice().reverse().map((r) => `<tr><th scope="row">${r.period}</th><td>${r.raw.date ? `<time datetime="${r.raw.date}">${longDate(r.raw.date)}</time>` : ''}</td><td>${r.received}</td><td>${r.granted}</td><td>${r.partly}</td><td>${r.refused}</td><td>${r.transferred}</td><td>${r.pending}</td></tr>`).join('\n          ')}
        </tbody>
      </table>
    </div>` : `
    <p>We publish the log at the end of each quarter. The first one will be here by the end of this quarter.</p>`}
  </section>
</div>`],

  ['procurement.html', 'Procurement', 'about', () => `<div class="ggds-main ggds-container">
  ${crumbs([['About us', 'about.html']], 'Procurement')}
  <h1>Procurement</h1>
  <p class="ggds-lead ggds-measure">How we buy goods, works and services, under the Public Procurement Act: our plan, open tenders and the contracts we have awarded.</p>
  <div class="ggds-notice ggds-notice--danger">
    <p class="ggds-notice__title"><span class="ggds-visually-hidden">Important:</span> Nobody can win a contract by paying an officer</p>
    <p>If anyone asks you for money to help you win a contract, call ${s.phone}.</p>
  </div>
  <h2 id="plan">Procurement plan</h2>
  <p>${c.procurement.plan ? `${c.procurement.plan}${has('publications.html') ? `: on <a href="publications.html">${esc(c.docsLabel)}</a>` : ''}.` : 'We publish our procurement plan for each year here, once it is approved.'}</p>
  <h2 id="tenders">Open tenders</h2>${c.procurement.tenders.length ? `
  <div class="ggds-table-wrap" role="region" aria-labelledby="tenders-caption" tabindex="0">
    <table class="ggds-table">
      <caption class="ggds-table__caption" id="tenders-caption">Tenders open now</caption>
      <thead><tr><th scope="col">Tender</th><th scope="col">Reference</th><th scope="col">Published</th><th scope="col">Closes</th></tr></thead>
      <tbody>
        ${c.procurement.tenders.map((t) => `<tr><th scope="row">${t.href ? `<a href="${t.href}">${t.title}</a>` : t.title}</th><td>${t.ref}</td><td>${when(t.published)}</td><td>${when(t.closes)}</td></tr>`).join('\n        ')}
      </tbody>
    </table>
  </div>` : `
  <p>There are no tenders open now.</p>`}
  <h2 id="awards">Contracts awarded</h2>${c.procurement.awards.length ? `
  <div class="ggds-table-wrap" role="region" aria-labelledby="awards-caption" tabindex="0">
    <table class="ggds-table">
      <caption class="ggds-table__caption" id="awards-caption">Contracts we have awarded</caption>
      <thead><tr><th scope="col">Contract</th><th scope="col">Supplier</th><th scope="col">Value</th><th scope="col">Awarded</th></tr></thead>
      <tbody>
        ${c.procurement.awards.map((a) => `<tr><th scope="row">${a.title}</th><td>${a.supplier}</td><td>${a.amount}</td><td>${when(a.date)}</td></tr>`).join('\n        ')}
      </tbody>
    </table>
  </div>` : `
  <p>We publish each contract we award here.</p>`}
</div>`],

  ['laws.html', 'Laws and regulations', 'about', () => `<div class="ggds-main ggds-container">
  ${crumbs([['About us', 'about.html']], 'Laws and regulations')}
  <h1>Laws and regulations</h1>
  <p class="ggds-lead ggds-measure">The laws and regulations ${s.name} works under. The official versions are published by Parliament and in the Gazette.</p>
  <div class="ggds-table-wrap" role="region" aria-labelledby="laws-caption" tabindex="0">
    <table class="ggds-table">
      <caption class="ggds-table__caption" id="laws-caption">Laws and regulations</caption>
      <thead><tr><th scope="col">Title</th><th scope="col">Type</th><th scope="col">Year</th></tr></thead>
      <tbody>
        ${c.laws.map((l) => `<tr><th scope="row">${l.href ? `<a href="${l.href}">${l.title}</a>` : l.title}</th><td>${l.type}</td><td>${l.year}</td></tr>`).join('\n        ')}
      </tbody>
    </table>
  </div>${has('publications.html') ? `
  <p>Our own rules, policies and reports are on <a href="publications.html">${esc(c.docsLabel)}</a>.</p>` : ''}
</div>`],

  ['archive.html', 'Archive', '', () => `<div class="ggds-main ggds-container">
  ${crumbs([], 'Archive')}
  <h1>Archive</h1>
  <p class="ggds-lead ggds-measure">News, notices and documents that are no longer current. We keep them here, unchanged, instead of deleting them, so you can still find what we said and when.</p>${c.archivedNews.length || c.archivedDocs.length ? `${c.archivedNews.length ? `
  <h2 id="old-news">News and notices</h2>
  <ul class="st-links">${c.archivedNews.map((n) => `<li>${n.title}, ${when(n.date)}</li>`).join('')}</ul>` : ''}${c.archivedDocs.length ? `
  <h2 id="old-documents">Documents</h2>
  <ul class="st-links">${c.archivedDocs.map((d) => `<li><a href="assets/files/${d.file}" download>${d.title}</a>, ${when(d.date)}</li>`).join('')}</ul>` : ''}` : `
  <p>Nothing has been archived yet.</p>`}
</div>`],

  ['contact.html', 'Contact us', 'about', () => `<div class="ggds-main ggds-container">
  ${crumbs([['About us', 'about.html']], 'Contact us')}
  <h1>Contact us</h1>${(() => {
    const online = [...(c.online ? [[lowerFirst(c.online.title), c.online.file]] : []), ...only(has, [[lowerFirst(c.complaint.title), 'complaint.html']])];
    if (!online.length) return '';
    return `\n  <p class="ggds-lead ggds-measure">It is quickest online: ${online.map(([l, h]) => `<a href="${h}">${l}</a>`).join(' or ')}.</p>`;
  })()}
  <div class="st-layout">
    <div>
      <h2>Phone and email</h2>
      ${summary([['Phone', `${s.phone}, ${s.hours}`], ['Email', `<a href="mailto:${s.email}">${s.email}</a>. We reply within 5 working days.`], ['WhatsApp', c.whatsapp ? `<a href="${c.whatsapp}" rel="me">Our WhatsApp channel</a>` : 'Not available']])}
      <h2>Send us a message</h2>
      ${errorSummary}
      ${s.form('contact-done.html', 'message', '      ')}
        ${field('your-name', 'Your name', { width: 'long', autocomplete: 'name', required: 'Enter your name' })}
        ${field('your-email', 'Email address', { hint: 'So we can reply', width: 'long', type: 'email', autocomplete: 'email', spellcheck: false, required: 'Enter your email address', pattern: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$', patternMessage: 'Enter an email address in the right format, like name@example.com' })}
        ${field('message', 'Your message', { textarea: true, required: 'Enter your message' })}
        <div class="ggds-button-group"><button class="ggds-button" type="submit">Send message</button></div>
      </form>
    </div>
    <aside class="st-aside" aria-labelledby="offices-h">
      <h2 id="offices-h" class="st-aside__title">${ic('location')} Offices</h2>${s.offices.map((o) => `
      <h3>${o.name}</h3>
      <address>${o.lines.join('<br>')}</address>`).join('')}
      <p>Open ${s.hours}. Closed on public holidays.</p>
    </aside>
  </div>
</div>`],

  ['contact-done.html', 'Message sent', 'about', () => `<div class="ggds-main ggds-container st-narrow">
  <div class="ggds-panel">
    <h1 class="ggds-panel__title">Message sent</h1>
    <p class="ggds-panel__body">We will reply within 5 working days.</p>
  </div>
  <p><a href="index.html">Go to the homepage</a></p>
</div>`],

  ['search.html', 'Search', '', () => `<div class="ggds-main ggds-container">
  ${crumbs([], 'Search')}
  <h1>Search</h1>
  <form class="st-search" action="search.html" method="get" role="search">
    <div class="ggds-field">
      <label class="ggds-label" for="q">Search ${s.name}</label>
      <input class="ggds-input ggds-input--width-long" id="q" name="q" type="search" enterkeyhint="search" autocomplete="off">
    </div>
    <div class="ggds-field">
      <fieldset class="ggds-fieldset" aria-describedby="type-hint">
        <legend class="ggds-fieldset__legend">Show results from</legend>
        <p class="ggds-hint" id="type-hint">Leave them all ticked to search everything.</p>
        <div class="ggds-choices">
          ${c.searchTypes.map((t, i) => `<div class="ggds-choice"><input class="ggds-choice__input" id="type-${i}" name="type" type="checkbox" value="${esc(t)}" checked><label class="ggds-choice__label" for="type-${i}">${esc(t)}</label></div>`).join('\n          ')}
        </div>
      </fieldset>
    </div>
    <div class="ggds-button-group"><button class="ggds-button" type="submit">Search</button></div>
  </form>
  <p class="st-search__status" id="search-status" role="status"></p>
  <ol class="st-results" id="search-results"></ol>
  <section id="all-pages" aria-labelledby="all-pages-h">
    <h2 id="all-pages-h">Every page, A to Z</h2>
    <ul class="st-links">{{A_TO_Z}}</ul>
  </section>
</div>`, ['assets/search.js']],

  ['404.html', 'Page not found', '', () => `<div class="ggds-main ggds-container ggds-measure">
  <h1>Page not found</h1>
  <p>If you typed the web address, check it is correct.</p>
  <p>If you pasted the web address, check you copied the entire address.</p>
  <p>You can <a href="search.html">search the website</a> or <a href="index.html">go to the homepage</a>.</p>
</div>`],

  ['accessibility.html', 'Accessibility statement', '', () => `<div class="ggds-main ggds-container">
  ${crumbs([], 'Accessibility statement')}
  <div class="ggds-prose">
    <h1>Accessibility statement</h1>
    <p class="ggds-lead">We want everyone to be able to use this website, whatever their abilities and whatever phone or computer they use.</p>
    <h2>How accessible this website is</h2>
    <p>It is built with the Ghana Government Design System (GGDS), which is tested against the WCAG 2.2 AA standard. You can zoom to 400%, use a keyboard alone, and use a screen reader.</p>
    <p>${{ full: 'This website fully meets WCAG 2.2 at level AA.', partial: 'This website partly meets WCAG 2.2 at level AA, because of the problems listed below.', none: 'This website does not yet meet WCAG 2.2 at level AA, because of the problems listed below.' }[s.raw.accessibility.status]}</p>
    <h2>Problems we know about</h2>${c.a11yIssues.length ? `
    <ul>${c.a11yIssues.map((x) => `<li>${x}</li>`).join('')}</ul>
    <p>We are fixing them. Until then, call us and we will give you the information another way.</p>` : `
    <p>We know of none. If you find one, tell us.</p>`}
    <h2>If something does not work for you</h2>
    <p>Call ${s.phone} or email <a href="mailto:${s.mail('accessibility')}">${s.mail('accessibility')}</a>. We will reply within 5 working days, and give you the information in another way if you need it: large print, audio or a phone call.</p>
    <h2>How we checked</h2>
    <p>${esc(s.raw.accessibility.method)}</p>
    <p>We check the whole website at least once a year, and after every big change.</p>
    <p>This statement was last checked on <time datetime="${s.raw.accessibility.checked}">${longDate(s.raw.accessibility.checked)}</time>.${s.raw.accessibility.next ? ` We will check it again by <time datetime="${s.raw.accessibility.next}">${longDate(s.raw.accessibility.next)}</time>.` : ''}</p>
  </div>
</div>`],

  ['privacy.html', 'Privacy', '', () => `<div class="ggds-main ggds-container">
  ${crumbs([], 'Privacy')}
  <div class="ggds-prose">
    <h1>Privacy</h1>
    <p class="ggds-lead">How we use the information you give us, under the Data Protection Act.</p>
    <h2>What we collect</h2>
    <p>Only what each service needs: for example, ${esc(c.kind.privacy)}.</p>
    <h2>How long we keep it</h2>
    <p>For as long as the law says, then we delete it.</p>
    <h2>Your rights</h2>
    <p>You can ask to see or correct what we hold about you, or ask us to stop using it. Email <a href="mailto:${esc(s.raw.privacy.email)}">${esc(s.raw.privacy.email)}</a>.</p>
    <h2>Who to contact</h2>
    <p>Our ${esc(s.raw.privacy.officer)} looks after the information we hold: <a href="mailto:${esc(s.raw.privacy.email)}">${esc(s.raw.privacy.email)}</a>.${s.raw.privacy.registration ? ` We are registered with the Data Protection Commission, number ${esc(s.raw.privacy.registration)}.` : ' We are registered with the Data Protection Commission.'}</p>
    <p>If you are not happy with how we have used your information, you can complain to the Data Protection Commission.</p>
  </div>
</div>`],

  ['disclaimer.html', 'Disclaimer', '', () => `<div class="ggds-main ggds-container">
  ${crumbs([], 'Disclaimer')}
  <div class="ggds-prose">
    <h1>Disclaimer</h1>
    <p class="ggds-lead">What you can rely on from this website, and what you cannot.</p>
    <h2>The information on this website</h2>
    <p>We check what we publish and keep it up to date, but it is guidance, not a statement of the law. The laws and regulations themselves are ${has('publications.html') ? `on <a href="publications.html">${esc(c.docsLabel)}</a>` : 'published by Parliament and in the Gazette'}. If something here differs from them, they apply.</p>
    <h2>Links to other websites</h2>
    <p>We link to other websites when they help. We are not responsible for what they say or how they work.</p>
    <h2>If something is wrong</h2>
    <p>Tell us at <a href="mailto:${s.email}">${s.email}</a> and we will correct it.</p>
  </div>
</div>`],
];

/**
 * The organisational chart, as nested lists: each part under the part it reports to. A list reads well with a
 * screen reader and on a phone, where a drawn chart would not. structure: [{ name, does, reports }].
 */
function orgChart(structure) {
  const names = new Set(structure.map((x) => x.name));
  const kids = (name) => structure.filter((x) => (name ? x.reports === name : !x.reports || !names.has(x.reports)));
  const seen = new Set();
  const branch = (items, level) => (items.length && level < 8 ? `<ul class="${level ? 'st-org__list' : 'st-org'}">${items.filter((x) => !seen.has(x.name)).map((x) => {
    seen.add(x.name);
    return `<li class="st-org__item"><p class="st-org__name">${esc(x.name)}</p>${x.does ? `<p class="st-org__does">${esc(x.does)}</p>` : ''}${branch(kids(x.name), level + 1)}</li>`;
  }).join('')}</ul>` : '');
  return branch(kids(''), 0);
}

/** The theme stylesheet a page loads: a ready-made theme in ggds/themes/, or the website's own colour in assets/. */
const themeHref = (theme) => (/^#[0-9a-f]{6}$/i.test(theme) ? 'assets/theme.css' : `ggds/themes/${theme}.css`);

/**
 * Everything a starter is made from, whatever it is written in (docs/starter-stacks.mjs writes it in a framework):
 * the settings, the pages, the parts around every page (frame) and the website's other files (assets).
 * site: the institution's settings (docs/starter-site.mjs); left out, the made-up Example Agency. theme: the
 * ready-made theme when site does not give one.
 */
export function starterModel({ version, theme, site } = {}) {
  const raw = normaliseSite({ ...(theme && !site?.theme ? { theme } : {}), ...site });
  const present = pagesFor(raw);
  const has = (file) => present.has(file);
  const mailDomain = raw.email.split('@')[1] ?? raw.host.replace(/^www\./, '');
  const s = {
    raw,
    name: esc(raw.name), short: esc(raw.short), purpose: esc(raw.purpose), phone: esc(raw.phone), hours: esc(raw.hours), email: esc(raw.email),
    offices: raw.offices.map((o) => ({ name: esc(o.name), lines: o.lines.map(esc) })),
    mail: (who) => esc(`${who}@${mailDomain}`),
    // A form's opening tag: to the next page of the example, or, when the website has a server for its forms, to it.
    form: (next, kind, indent = '  ') => (raw.forms
      ? `<form action="${esc(raw.forms)}" method="post" novalidate data-validate>\n${indent}  <input type="hidden" name="form" value="${kind}">`
      : `<form action="${next}" method="get" novalidate data-validate>`),
  };
  // The content, escaped: services with the address of their pages, and the kind's words.
  const kind = kindOf(raw.kind);
  const e = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' ? esc(v) : Array.isArray(v) ? v.map((x) => (typeof x === 'string' ? esc(x) : Array.isArray(x) ? x.map(esc) : x)) : v]));
  const serviceFiles = servicePages(raw);
  const online = hasOnline(raw);
  const services = raw.services.map((x, i) => ({ ...e(x), raw: x, file: serviceFiles[i], startsOnline: online && x.online }));
  const onlineService = services.find((x) => x.startsOnline) ?? null;
  const noun = onlineService ? chooseNoun(onlineService.raw.title) : '';
  // What has expired by the review date moves to the archive (Volume III B3.9, B3.10).
  const expired = (n) => { const d = isoDate(n.expires); return Boolean(d) && d < raw.reviewed; };
  const isArchived = (d) => /^(yes|true|archived)$/i.test(d.archived ?? '');
  const currentNews = raw.news.filter((n) => !expired(n));
  const article = currentNews.find((n) => n.body) ?? currentNews[0];
  const c = {
    kind, services, online: onlineService, groups: [...new Set(services.map((x) => x.group))],
    // What the form asks people to choose: "Which licence do you need?", or "Which one do you need?".
    choice: noun ? { which: `Which ${esc(noun)} do you need?`, required: `Select the ${noun} you need`, name: slugify(noun), label: esc(noun.charAt(0).toUpperCase() + noun.slice(1)) }
      : { which: 'Which one do you need?', required: 'Select one', name: 'choice', label: 'Your choice' },
    complaint: { ...e(kind.complaint), raw: kind.complaint, sent: /feedback/i.test(kind.complaint.title) ? 'Feedback sent' : 'Complaint sent' },
    fees: e({ ...raw.fees, rows: raw.fees.rows }),
    news: raw.news.map((n) => ({ ...e(n), raw: n })),
    currentNews: currentNews.map((n) => ({ ...e(n), raw: n })),
    archivedNews: raw.news.filter(expired).map((n) => ({ ...e(n), raw: n })),
    article: article ? { ...e(article), raw: article } : null,
    docs: raw.publications.filter((d) => !isArchived(d)).map((d) => ({ ...e(d), raw: d, file: `${slugify(d.title)}.txt` })),
    archivedDocs: raw.publications.filter(isArchived).map((d) => ({ ...e(d), raw: d, file: `${slugify(d.title)}.txt` })),
    leaders: raw.leaders.map(e),
    orgChart: orgChart(raw.structure),
    charter: { promises: raw.charter.promises.map(esc), redress: esc(raw.charter.redress) },
    standards: services.filter((x) => x.raw.time || x.raw.cost).map((x) => ({ title: x.title, file: x.file, time: x.time, cost: x.cost })),
    rti: { log: raw.rti.log.map((r) => ({ ...e(r), raw: r })), disclosures: raw.rti.disclosures.map(e) },
    rtiService: services.find((x) => /information/i.test(x.raw.title) && /ask|request/i.test(x.raw.title)) ?? null,
    procurement: { plan: esc(raw.procurement.plan), tenders: raw.procurement.tenders.map(e), awards: raw.procurement.awards.map(e) },
    laws: raw.laws.map(e),
    whatsapp: esc(raw.social.find((x) => x.platform === 'WhatsApp channel')?.url ?? ''),
    a11yIssues: raw.accessibility.issues.map(esc),
    jobs: raw.jobs.map((j) => ({ ...e(j), raw: j, file: `job-${slugify(j.title)}.txt` })),
    about: e(raw.about),
    docsLabel: kind.publications.label,
    complaintCard: ['comment', 'complaint.html', esc(kind.complaint.title), esc(kind.complaint.card)],
    feesCard: ['cedi', 'fees.html', 'Fees and charges', 'What each service costs, and how to pay.'],
    docsCard: ['document', 'publications.html', esc(kind.publications.label), esc(kind.publications.card)],
  };
  // The homepage's other cards, after the services.
  c.more = [c.complaintCard, c.feesCard, c.docsCard, ['briefcase', 'jobs.html', 'Jobs and tenders', 'Work for us, or bid to supply us.'], ['phone', 'contact.html', 'Contact us', 'Phone, email, offices and opening hours.']];
  // What each page is, for the search filters (Volume III B2.5).
  const TYPE = { services: 'Services', news: 'News and notices', publications: c.docsLabel, about: 'About us' };
  const typeOf = (p) => TYPE[p.section] ?? 'Information';
  c.searchTypes = [...new Set(PAGES(s, has, c).filter(([file]) => has(file) && !['404.html', 'search.html'].includes(file)).map(([, , section]) => TYPE[section] ?? 'Information'))];
  const pages = PAGES(s, has, c).filter(([file]) => has(file)).map(([file, title, section, body, scripts = []]) => ({ file, title, section, body: body(), scripts }));
  const aToZ = pages.filter((p) => p.file !== '404.html').slice().sort((a, b) => a.title.localeCompare(b.title))
    .map((p) => `<li><a href="${p.file}">${esc(p.title)}</a></li>`).join('');
  // main: what goes inside <main>.
  // Around every page's own content: the other languages, an emergency notice while one applies, and when the page
  // was last reviewed (Volume III B2.6, D3.3, B3.8).
  const languages = raw.languages.length ? `<div class="ggds-container"><nav class="ggds-language-switcher" aria-label="Choose a language">
  <ul class="ggds-language-switcher__list">
    <li><a class="ggds-language-switcher__link" href="index.html" lang="en" hreflang="en" aria-current="true">English</a></li>
    ${raw.languages.map((l) => `<li><a class="ggds-language-switcher__link" href="${esc(l.url)}" lang="${esc(l.code)}" hreflang="${esc(l.code)}">${esc(l.name)}</a></li>`).join('\n    ')}
  </ul>
</nav></div>\n` : '';
  const emergency = raw.emergency ? `<div class="ggds-notice ggds-notice--urgent" role="region" aria-label="Emergency notice">
  <div class="ggds-container">
    <p class="ggds-notice__title">${esc(raw.emergency.title)}${raw.emergency.url ? ` <a href="${esc(raw.emergency.url)}">Read what to do</a>` : ''}</p>${raw.emergency.text ? `
    <p>${esc(raw.emergency.text)}</p>` : ''}
  </div>
</div>\n` : '';
  const reviewed = `\n<div class="ggds-container"><p class="ggds-page-meta">Page last reviewed: <time datetime="${raw.reviewed}">${longDate(raw.reviewed)}</time></p></div>`;
  for (const p of pages) p.main = `${emergency}${languages}${p.body.replace('{{A_TO_Z}}', aToZ)}${p.file === '404.html' ? '' : reviewed}`;
  const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim();
  const logo = mark({ logo: raw.logo, alt: '', initials: raw.short });
  const footerLogo = mark({ logo: raw.logo, alt: '', initials: raw.short, cls: 'ggds-footer__logo', size: 48 });
  const footerAddress = (lines) => (lines.length > 2 ? `${lines.slice(0, -1).join(', ')} · ${lines.at(-1)}` : lines.join(', '));
  const frame = {
    banner: { unofficial: false, shortName: raw.short, host: raw.host, registerHref: 'https://ghana-gds.github.io/ggds/register.html' },
    header: { name: raw.name, logo, nav: only(has, NAV, (n) => n.href), navId: 'site-nav', home: 'index.html', search: 'search.html' },
    /** The header link a page marks as current. */
    current: (p) => SECTION[p.section],
    footer: {
      name: raw.name,
      logo: footerLogo,
      purpose: raw.purpose,
      contact: { address: footerAddress(raw.offices[0].lines), email: raw.email, phone: raw.phone, moreHref: 'contact.html' },
      sections: [
        { label: 'Services', href: 'services.html', links: [...services.slice(0, 3).map((x) => ({ label: x.raw.title, href: x.file })), ...only(has, [{ label: kind.complaint.title, href: 'complaint.html' }, { label: 'Fees and charges', href: 'fees.html' }], (l) => l.href)].slice(0, 5) },
        { label: 'Information', href: has('publications.html') ? 'publications.html' : 'laws.html', links: only(has, [{ label: kind.publications.label, href: 'publications.html' }, { label: 'Laws and regulations', href: 'laws.html' }, { label: 'Right to Information', href: 'rti.html' }, { label: 'Procurement', href: 'procurement.html' }, { label: 'News and notices', href: 'news.html' }, { label: 'Archive', href: 'archive.html' }], (l) => l.href).slice(0, 5) },
        { label: 'About & contact', href: 'about.html', links: only(has, [{ label: 'About us', href: 'about.html' }, { label: 'Leadership and structure', href: 'leadership.html' }, { label: 'Client Service Charter', href: 'service-charter.html' }, { label: 'Jobs and tenders', href: 'jobs.html' }, { label: 'Contact us', href: 'contact.html' }], (l) => l.href) },
      ].filter((sec) => sec.links.length),
      bar: [['Accessibility', 'accessibility.html'], ['Privacy', 'privacy.html'], ['Disclaimer', 'disclaimer.html'], ['Archive', 'archive.html'], ['Search', 'search.html']],
      social: raw.social.map((x) => ({ label: x.platform, href: x.url })),
    },
    /** The tab bar on a page, with its current tab. */
    tabs: (p) => [
      { label: 'Home', href: 'index.html', icon: 'home', current: p.file === 'index.html' },
      { label: 'Services', href: 'services.html', icon: 'services', current: p.section === 'services' },
      { label: 'Contact', href: 'contact.html', icon: 'phone', current: p.file === 'contact.html' },
      { label: 'Search', href: 'search.html', icon: 'search', current: p.file === 'search.html' },
    ],
  };
  const doc = (title) => `${title}\n${raw.name} (an example document: replace this file with your own)\n\nReplace this file with your own.\n`;
  const documents = {};
  if (has('publications.html')) for (const d of c.docs) documents[`assets/files/${d.file}`] = doc(d.raw.title);
  for (const d of c.archivedDocs) documents[`assets/files/${d.file}`] = doc(d.raw.title);
  if (has('jobs.html')) for (const j of c.jobs) documents[`assets/files/${j.file}`] = doc(`${j.raw.title}: job description`);
  const colour = themeHref(raw.theme) === 'assets/theme.css' ? checkInstitutionColour(raw.theme) : null;
  const assets = {
    searchIndex: `${JSON.stringify(pages.filter((p) => !['404.html', 'search.html'].includes(p.file) && !/-done\.html$|apply(-check)?\.html$/.test(p.file))
      .map((p) => ({ url: p.file, title: p.title, type: typeOf(p), text: text(p.body).slice(0, 600) })))}\n`,
    documents,
    themeCss: colour ? `/* ${raw.name.replace(/\*\//g, '')}: the institution's colour${colour.ok ? '' : ` (${raw.theme} is too light to read on white, so this is the nearest shade that passes)`}. Made with the GGDS website builder. */\n${institutionCss(colour.ok ? raw.theme : colour.suggestion)}` : '',
    siteCss: siteCss(raw.name),
    siteJs: SITE_JS,
    searchJs: has('search.html') ? SEARCH_JS : '',
    hosting: hostingFiles({ host: raw.host, formsOrigin: raw.forms ? new URL(raw.forms).origin : '' }),
    siteJson: siteJson(raw, version),
    governance: governanceFiles(raw, { pages: pages.map((p) => ({ file: p.file, title: p.title })), version }),
  };
  return { raw, s, has, pages, frame, assets, content: c, examples: exampleWords(raw) };
}

/**
 * Every file in the plain HTML starter, as { path: text }, except the GGDS files (ggds/), which the build copies in.
 * With stack (next, astro, django), the same website as a framework project: see starterProject.
 */
export function starterFiles({ version, theme, site, stack = 'html' } = {}) {
  return starterProject({ version, theme, site, stack }).files;
}

/**
 * The starter as { files: { path: text }, assetDir, ggds }: assetDir is where the website's own files (its logo)
 * go; ggds is true when the GGDS files must be copied into ggds/ (plain HTML). stack: html (default), next, astro or
 * django.
 */
export function starterProject({ version, theme, site, stack = 'html' } = {}) {
  const model = starterModel({ version, theme, site });
  // WordPress: an import for the GGDS theme; its logo goes at the top of the folder.
  if (stack === 'wordpress') return { files: { ...wordpressFiles(model, { version }), ...model.assets.governance }, assetDir: '', ggds: false };
  const agents = agentsMd(version, model.raw, stack);
  if (stack !== 'html') { const p = stackFiles(model, stack, { version }); return { ...p, files: { ...p.files, ...model.assets.governance, 'AGENTS.md': agents }, ggds: false }; }
  const { raw, s, pages, frame, assets } = model;
  const files = {};
  for (const p of pages) {
    const isHome = p.file === 'index.html';
    files[p.file] = `<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${isHome ? s.name : `${esc(p.title)} | ${s.name}`}</title>
  <meta name="description" content="${s.purpose}">
  <meta name="dcterms.modified" content="${raw.reviewed}">${raw.languages.map((l) => `\n  <link rel="alternate" hreflang="${esc(l.code)}" href="${esc(l.url)}">`).join('')}${raw.live ? '' : `
  <!-- Remove this line when your website goes live, so search engines can find it. -->
  <meta name="robots" content="noindex, nofollow">`}
  <link rel="stylesheet" href="ggds/ggds.min.css">
  <link rel="stylesheet" href="${themeHref(raw.theme)}">
  <link rel="stylesheet" href="assets/site.css">
  <script type="module" src="ggds/auto.js"></script>
  <script type="module" src="assets/site.js"></script>${p.scripts.map((x) => `\n  <script type="module" src="${x}"></script>`).join('')}
</head>
<body>
<a class="ggds-skip-link" href="#main">Skip to main content</a>
${banner(frame.banner)}
${header({ ...frame.header, current: frame.current(p) })}
<main id="main" tabindex="-1">
${p.main}
</main>
${footer(frame.footer)}
${tabBar(frame.tabs(p))}
</body>
</html>
`;
  }
  files['search-index.json'] = assets.searchIndex;
  Object.assign(files, assets.documents);
  if (assets.themeCss) files['assets/theme.css'] = assets.themeCss;
  files['assets/site.css'] = assets.siteCss;
  files['assets/site.js'] = assets.siteJs;
  if (assets.searchJs) files['assets/search.js'] = assets.searchJs;
  Object.assign(files, assets.hosting);
  files[SITE_FILE] = assets.siteJson;
  Object.assign(files, assets.governance);
  files['README.md'] = readme(version, raw, pages.length);
  files['HANDOVER.md'] = handover(raw);
  files['AGENTS.md'] = agents;
  return { files, assetDir: 'assets/', ggds: true };
}

// The site's own layout, on top of GGDS: only GGDS tokens.
const siteCss = (name) => `/* ${name.replace(/\*\//g, '')}: the layout this website adds to GGDS. Only GGDS tokens: change the theme, not these. */
.st-section { margin-bottom: var(--ggds-space-12); }
.st-section-head { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: var(--ggds-space-2) var(--ggds-space-6); }
.st-layout { display: grid; gap: var(--ggds-space-8); align-items: start; }
.st-layout > * { min-width: 0; }
@media (min-width: 64rem) { .st-layout { grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); } }
.st-narrow { max-width: 40rem; }
.st-aside { padding: var(--ggds-space-6); border-top: 4px solid var(--ggds-color-institution); border-radius: var(--ggds-radius-lg); background: var(--ggds-color-surface-sunken); }
.st-aside > :last-child { margin-bottom: 0; }
.st-aside__title { display: flex; align-items: center; gap: var(--ggds-space-2); margin-top: 0; font-size: var(--ggds-font-size-xl); }
.st-meta { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ggds-space-2); margin: 0 0 var(--ggds-space-2); color: var(--ggds-color-text-muted); font-size: var(--ggds-font-size-sm); }
.st-muted { color: var(--ggds-color-text-muted); font-weight: 400; }
.st-links { padding-left: var(--ggds-space-6); }
.st-links li { margin-bottom: var(--ggds-space-2); }
.st-search { max-width: 40rem; }
.st-results { padding-left: var(--ggds-space-6); }
.st-results li { margin-bottom: var(--ggds-space-4); }
.st-results p { margin: var(--ggds-space-1) 0 0; color: var(--ggds-color-text-muted); }
.st-name { margin: 0 0 var(--ggds-space-2); font-weight: 700; }
.st-org, .st-org__list { margin: 0; padding: 0; list-style: none; }
.st-org__list { margin-left: var(--ggds-space-4); padding-left: var(--ggds-space-4); border-left: 2px solid var(--ggds-color-border-subtle); }
.st-org__item { margin: var(--ggds-space-3) 0; }
.st-org__name { display: inline-block; margin: 0; padding: var(--ggds-space-2) var(--ggds-space-3); border-left: 4px solid var(--ggds-color-institution); border-radius: var(--ggds-radius-md); background: var(--ggds-color-surface-sunken); font-weight: 700; }
.st-org__does { margin: var(--ggds-space-1) 0 0; color: var(--ggds-color-text-muted); font-size: var(--ggds-font-size-sm); }
`;

// Checks forms marked data-validate before they are sent, the GGDS way: the error summary, a message on each field,
// "Error:" in the page title. A field says what it needs with data-required ("Enter your full name") and, for a
// format, data-pattern and data-pattern-message. Your server must check everything again.
const SITE_JS = `import { initErrorSummary } from '../ggds/index.js';

const pageTitle = document.title;

function setError(field, target, message) {
  const id = \`\${target.id || target.querySelector('input')?.name}-error\`;
  document.getElementById(id)?.remove();
  field.classList.toggle('ggds-field--error', Boolean(message));
  const inputs = target.matches('fieldset') ? [] : [target];
  const describedBy = (target.getAttribute('aria-describedby') ?? '').split(' ').filter((x) => x && x !== id);
  if (!message) {
    inputs.forEach((i) => i.removeAttribute('aria-invalid'));
    if (describedBy.length) target.setAttribute('aria-describedby', describedBy.join(' ')); else target.removeAttribute('aria-describedby');
    return;
  }
  const p = document.createElement('p');
  p.className = 'ggds-error-message';
  p.id = id;
  const hidden = document.createElement('span');
  hidden.className = 'ggds-visually-hidden';
  hidden.textContent = 'Error:';
  p.append(hidden, \` \${message}\`);
  if (target.matches('fieldset')) target.querySelector('legend').after(...[target.querySelector('.ggds-hint')].filter(Boolean), p);
  else target.before(p);
  inputs.forEach((i) => i.setAttribute('aria-invalid', 'true'));
  target.setAttribute('aria-describedby', [...describedBy, id].join(' '));
}

function check(target) {
  if (target.matches('fieldset')) return target.querySelector('input:checked') ? '' : target.dataset.required;
  const value = target.value.trim();
  if (!value) return target.dataset.required ?? '';
  if (target.dataset.pattern && !new RegExp(target.dataset.pattern, 'i').test(value)) return target.dataset.patternMessage;
  return '';
}

for (const form of document.querySelectorAll('form[data-validate]')) {
  const summary = form.querySelector('.ggds-error-summary') ?? document.querySelector('.ggds-error-summary');
  form.addEventListener('submit', (event) => {
    const errors = [];
    for (const target of form.querySelectorAll('[data-required]')) {
      const message = check(target);
      setError(target.closest('.ggds-field'), target, message);
      const first = target.matches('fieldset') ? target.querySelector('input') : target;
      if (message) errors.push({ id: first.id, message });
    }
    if (!errors.length) {
      // Remember the answers for the next page (only in this browser tab). Your server would do this instead.
      try { for (const [k, v] of new FormData(form)) sessionStorage.setItem(\`answer-\${k}\`, form.querySelector(\`[name="\${k}"]:checked + label\`)?.textContent ?? v); } catch { /* private browsing */ }
      return;
    }
    event.preventDefault();
    summary.querySelector('.ggds-error-summary__list').replaceChildren(...errors.map(({ id, message }) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = \`#\${id}\`;
      a.textContent = message;
      li.append(a);
      return li;
    }));
    summary.hidden = false;
    document.title = \`Error: \${pageTitle}\`;
    if (summary.dataset.ggdsReady) summary.focus(); else initErrorSummary(summary);
  });
}

// "Check your answers" shows what was entered on the page before, in this browser tab, and, when the forms send to a
// server, puts it in the hidden fields that go with the declaration.
for (const el of document.querySelectorAll('[data-answer]')) {
  try { const v = sessionStorage.getItem(\`answer-\${el.dataset.answer}\`); if (v && el.matches('input')) el.value = v; else if (v) el.textContent = v; } catch { /* private browsing */ }
}
`;

// Search: finds pages in search-index.json as the visitor types, and keeps the search in the address. Without
// JavaScript (or opened from the disk, where the index cannot be read) the A to Z list of pages is there instead.
const SEARCH_JS = `const form = document.querySelector('.st-search');
const input = document.getElementById('q');
const status = document.getElementById('search-status');
const list = document.getElementById('search-results');
const all = document.getElementById('all-pages');

let pages = [];
try { pages = await (await fetch('search-index.json')).json(); } catch { pages = []; }

const types = [...form.querySelectorAll('input[name="type"]')];
const chosen = () => new Set(types.filter((t) => t.checked).map((t) => t.value));

function show(q) {
  const words = q.toLowerCase().split(/\\s+/).filter(Boolean);
  if (!words.length || !pages.length) { list.replaceChildren(); status.textContent = ''; all.hidden = false; return; }
  const only = chosen();
  const found = pages.filter((p) => !only.size || only.has(p.type)).map((p) => {
    const hay = \`\${p.title} \${p.text}\`.toLowerCase();
    const score = words.reduce((n, w) => n + (hay.includes(w) ? 1 : 0) + (p.title.toLowerCase().includes(w) ? 2 : 0), 0);
    return { ...p, score, every: words.every((w) => hay.includes(w)) };
  }).filter((p) => p.every).sort((a, b) => b.score - a.score);
  status.textContent = \`\${found.length} \${found.length === 1 ? 'result' : 'results'} for “\${q}”\`;
  list.replaceChildren(...found.map((p) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = p.url;
    a.textContent = p.title;
    const text = document.createElement('p');
    text.textContent = \`\${p.text.slice(0, 160)}…\`;
    li.append(a, text);
    return li;
  }));
  all.hidden = found.length > 0;
}

const params = new URLSearchParams(location.search);
const q = params.get('q') ?? '';
const asked = params.getAll('type');
if (asked.length) for (const t of types) t.checked = asked.includes(t.value);
input.value = q;
show(q);
for (const t of types) t.addEventListener('change', () => show(input.value));
input.addEventListener('input', () => {
  show(input.value);
  const url = new URL(location.href);
  if (input.value) url.searchParams.set('q', input.value); else url.searchParams.delete('q');
  history.replaceState(null, '', url);
});
form.addEventListener('submit', (e) => { e.preventDefault(); show(input.value); });
`;

/** AGENTS.md: what an AI coding agent needs to change this website without breaking GGDS's rules. */
const agentsMd = (version, site, stack) => {
  const name = String(site.name ?? '').replace(/\s+/g, ' ').trim();
  const stackName = { html: 'plain HTML', next: 'Next.js', astro: 'Astro', django: 'Django' }[stack] ?? stack;
  const run = {
    html: 'There is no build step: edit the `.html` files and open them in a browser. Copy the whole folder to any web server to publish it.',
    next: 'Run `npm install`, then `npm run dev` to preview. `npm run build` writes the static website to `out/`.',
    astro: 'Run `npm install`, then `npm run dev` to preview. `npm run build` writes the static website to `dist/`.',
    django: 'Install `requirements.txt` in a virtual environment, then `python manage.py runserver` to preview. The pages are templates in `website/templates/website/` and the page parts come from `ggds-django`.',
  }[stack] ?? '';
  const check = {
    html: 'npx @ggds/check . --json',
    next: 'npm run build && npx @ggds/check out --json',
    astro: 'npm run build && npx @ggds/check dist --json',
    django: `npx @ggds/check https://${site.host} --json   # after deploying`,
  }[stack] ?? 'npx @ggds/check . --json';
  const pages = {
    html: 'the `.html` files at the top of this folder',
    next: 'the page files under `app/` and the shared parts in `lib/` and `components/`',
    astro: 'the page files under `src/pages/` and the layout in `src/layouts/`',
    django: 'the page templates under `website/templates/website/`',
  }[stack] ?? 'the page files';
  return `# AGENTS.md: the ${name} website

This is a Government of Ghana website made with GGDS ${version}, the Ghana Government Design System, in ${stackName}. Read \`README.md\` first, then follow this file. If the user's instructions differ, ask before breaking a rule here.

## How this website is built

${run}

- \`${'ggds-site.json'}\`: the institution's settings. Keep it: \`npx @ggds/create --from ggds-site.json${stack === 'html' ? '' : ` --stack ${stack}`} --force --out .\` makes this website again. It does not keep changes you made to the pages.
- Change the pages in ${pages}.
- GGDS reference files: <https://ghana-gds.github.io/ggds/llms.txt> lists every component and pattern; each page has a Markdown copy at the same address with \`.md\` (for example <https://ghana-gds.github.io/ggds/components/button.md>), with its guidance, classes and canonical HTML. The same catalogue is <https://ghana-gds.github.io/ggds/ggds-reference.json>. If the user installed \`@ggds/skills\`, use its \`references/\` files instead.
- The settings schema is <https://ghana-gds.github.io/ggds/ggds-site.schema.json> (or \`node_modules/@ggds/create/ggds-site.schema.json\`).

## Rules every change must keep

- **Strict Content Security Policy:** no inline scripts, no inline styles, no \`style\` attributes, no \`on…\` event attributes. Scripts go in files.
- **Works without JavaScript**, and at 320px wide. JavaScript only adds to what already works.
- **WCAG 2.2 AA:** keep the language, a unique title, one \`h1\`, the skip link first, one \`main\`, the GGDS banner, header, footer and phone tab bar, alt text on images, labels, hints and error messages wired to their fields, and targets at least 44px.
- **GGDS classes and tokens only.** Keep the classes, attributes and structure of GGDS examples exact. If you add CSS, put it in a stylesheet (not inline), use \`var(--ggds-…)\` tokens only, no raw colours, and the supported breakpoints (48rem, 64rem, 80rem and 36rem height, and user preferences).
- **Do not edit GGDS itself** in \`ggds/\` or inside installed \`@ggds/*\` packages. Update it with \`npx @ggds/create --update <folder>\` (plain HTML) or \`npm update @ggds/…\` (a framework project).
- **Real content, no invented facts.** Never invent an agency logo, address, email address or phone number. Use \`Example Agency\`, \`info@example.gov.gh\` and \`030 000 0000\` only as clearly marked placeholders, and tell the user to replace them before going live. Replace example words with real content; no lorem ipsum, "coming soon" or demonstration pages.
- **Keep pages current:** when you change a page's content, update its last-reviewed date (\`<meta name="dcterms.modified">\` and the visible "Page last reviewed" date) to today.
${stack === 'html' ? '- When you add or remove an HTML page, update `search-index.json` too.\n' : ''}
## Check before finishing

Run the check and fix what it reports:

\`\`\`sh
${check}
\`\`\`

Exit code \`0\` means no failures, \`1\` means a fail (or a warning with \`--strict\`), \`2\` means the check could not run. It prints JSON with \`results\` (each rule's \`status\`, \`detail\` and pages) and \`summary\` counts. Fix \`fail\` first, then review \`warn\`. Do not say the website passes a check you did not run, and say what still needs a person: real content, hosting, DNS and testing with disabled people. More at <https://ghana-gds.github.io/ggds/agents.html> and <https://github.com/ghana-gds/ggds/blob/main/packages/check/README.md>.
`;
};

const readme = (version, site, count) => {
  const example = site.name === DEFAULT_SITE.name;
  const parts = PARTS.filter((p) => site.parts[p.id]).map((p) => p.label.toLowerCase());
  return `# ${site.name}: a GGDS website

A complete government website, built with GGDS ${version}, the Ghana Government Design System.${example ? ` ${site.name} is made
up: make it yours with the website builder (https://ghana-gds.github.io/ggds/builder.html), or by hand.` : ''}

## What is in it

- ${count} pages: a homepage, services, about us, contact us with a message form, search, page not found, an
  accessibility statement, a privacy page and a disclaimer${parts.length ? `, with ${parts.join(', ')}` : ''}.
- \`ggds/\`: GGDS itself, with every institution theme in \`ggds/themes/\`.
- \`assets/site.css\`: the little layout this website adds, with GGDS tokens only.
- \`assets/site.js\`: checks forms before they are sent and shows errors the GGDS way.
- \`assets/search.js\` and \`search-index.json\`: search, as you type.
- \`.htaccess\`, \`_headers\` and \`hosting/\`: the server settings for security and speed, for each kind of hosting.
- \`${SITE_FILE}\`: your settings. Keep it: it makes this website again with a newer GGDS.

Everything works without a server, without JavaScript, and under a strict Content Security Policy.

## Make it yours

1. **Your name, address, contact details and colour.** These are already in every page${example ? ' (as the made-up example)' : ''}. To change
   them, open https://ghana-gds.github.io/ggds/builder.html, open \`${SITE_FILE}\` there ("Made a website here
   before?"), change what you need, and download the website again. Or, with Node.js:
   \`npx @ggds/create --from ${SITE_FILE}\`.
2. **Your logo.** Until your logo is approved, your initials (${site.short}) are shown in a round badge.
3. **Your words.** Write them in the website builder: your services, each with its own page, your homepage, about
   us, fees, news, documents and jobs. ${(() => { const left = exampleWords(site); return left.length ? `These are still the example's:\n${left.map((x) => `   - ${x.where}: ${x.what}`).join('\n')}\n  ` : 'They are all your own.'; })()} https://ghana-gds.github.io/ggds/get-started/content.html helps you write them.
4. **Your documents.** Put them in \`assets/files/\` and link to them from the page they belong to.
5. **Search.** \`search-index.json\` lists every page, its title and a little of its text. Update it when you add
   or change a page.

If you change the words in the pages themselves, keep your own copy: making the website again from \`${SITE_FILE}\`
makes the pages from the words in it. To move to a newer GGDS without losing your words, replace only the \`ggds/\` folder.

## Before you go live

- **Forms.** ${site.forms ? `Every form sends to ${site.forms}. Your server must check every answer again, keep what people send, and
  give them a reference number. The form's hidden \`form\` field says which form it is.` : `Each form's \`action\` is the next page of this example, so nothing is sent anywhere yet. Give the
  builder the address of the server that receives your forms, or set each form's \`action\` yourself. Your server
  must check every answer again, keep what people send, and give them a reference number.`}
- **Search engines.** ${site.live ? 'The pages let search engines find them.' : `Remove \`<meta name="robots" content="noindex, nofollow">\` from every page (or tick "Ready to go live" in
  the builder), so search engines can find the website.`}
- Test it with a keyboard only, with a screen reader, at 200% zoom and on a low-cost phone.
- Ask for your address to be added to the register of official government websites.

${hostingGuide(site.host)}
## AI coding agents

This folder has \`AGENTS.md\`, written for AI coding agents: how to change the pages, the rules every GGDS website
follows, and the commands to check it. If you use an agent, ask it to read that file first.

## Help

The GGDS documentation: https://ghana-gds.github.io/ggds/ · Questions and problems: https://github.com/ghana-gds/ggds/issues

Licence: Apache-2.0 (LICENSE). The flag, the coat of arms and institutions' logos are not covered (LICENSE.md).
`;
};
