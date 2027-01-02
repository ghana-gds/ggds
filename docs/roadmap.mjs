// The roadmap to version 1.0 (site/roadmap.html): what each version is for, the work in it, who does it and where it
// stands. To update the page, change a status here: the counts and the path are worked out from it. docs/roadmap.js
// lets people open one version at a time and filter by who does the work; without it every version is on the page.
// Tested in tests/unit/roadmap.test.mjs and tests/browser/roadmap.spec.ts.

/** Who does the work. key: the filter's value. */
export const WHO = { ggds: 'GGDS team', nita: 'NITA', institutions: 'Institutions', anyone: 'Anyone can help' };

/** Where a piece of work stands. */
export const STATES = { done: ['Done', 'ggds-tag--success'], now: ['In progress', 'ggds-tag--warning'], next: ['To do', ''] };

/**
 * The versions, in order. when: shown as it is; a version that depends on a decision says so instead of a date.
 * work: [title, state, [who], why or how (HTML)].
 */
export const ROADMAP = [
  { version: '0.7.0', slug: 'v0-7-0', released: true, when: 'Released 31 December 2026', goal: 'The foundation',
    about: 'What GGDS already gives every institution. It is a draft, and government websites are running on it.',
    work: ({ components, patterns, clauses }) => [
      [`${components} components and ${patterns} patterns`, 'done', ['ggds'], 'For information pages and online services, including what is particular to Ghana: the Ghana Card number, mobile money and digital addresses. See <a href="components/index.html">Components</a> and <a href="patterns/index.html">Patterns</a>.'],
      ['Packages for the tools teams use', 'done', ['ggds', 'anyone'], 'HTML, React, Astro, Django and WordPress. See <a href="get-started/developers.html">Get started for developers</a>.'],
      ['Ways to make a website, or move one', 'done', ['ggds'], 'The <a href="builder.html">website builder</a> makes a new one. <a href="wordpress.html">GGDS Switch</a> moves an existing WordPress website, with undo.'],
      [`${clauses} clauses of the Government Digital Presence Framework covered`, 'done', ['ggds'], 'What each clause asks, what GGDS gives you for it, and what your institution must still do. See <a href="framework.html">the framework</a>.'],
    ] },
  { version: '0.7.1', slug: 'v0-7-1', when: 'January 2027', goal: 'Help institutions with their first return',
    about: 'Each institution’s first progress return under the Government Digital Presence Framework is due by 31 March 2027. This version makes the return and its evidence easier to prepare.',
    work: () => [
      ['A free tool for the first return', 'done', ['ggds', 'institutions'], '<a href="first-return.html">Prepare your first return</a> asks questions in plain words, then makes the progress return, an improvement plan and the registers, in Word and Excel, for your institution to review and sign.'],
      ['GGDS parts on websites made with page builders', 'done', ['ggds', 'anyone'], 'A WordPress plugin and a stylesheet for websites that cannot move to GGDS yet. See <a href="page-builders.html">GGDS with page builders</a>.'],
      ['Fixes from contributors', 'done', ['ggds', 'anyone'], 'Contrast themes, the regions map and the character count. Each is in <a href="changelog.html">What’s new</a>.'],
      ['Try the evidence report on live government websites', 'next', ['ggds', 'institutions'], '<code>npx @ggds/check --evidence</code> fills in the parts of the framework’s forms that a computer can test. We run it on real websites and fix what is unclear.'],
      ['Release 0.7.1', 'next', ['ggds'], 'Everything above, in one update.'],
    ] },
  { version: '0.8', slug: 'v0-8', when: 'Aim: by 31 March 2027', goal: 'Test it ourselves, and fill the gaps',
    about: 'Automated tests find only some problems. Before paying for an audit, we find and fix what we can ourselves, and add the last parts services need so the audit covers them.',
    work: () => [
      ['Test the main parts by hand', 'next', ['ggds', 'anyone'], 'With a keyboard only, with screen readers (TalkBack and NVDA), at 400% zoom and with large text. Each result goes on the component’s page. If you use a screen reader, your help counts most. See <a href="research-plan.html#before-the-audit">what we check</a>.'],
      ['Correct every component’s status', 'next', ['ggds'], 'Some parts are still marked “alpha” although government websites may use them now. Each gets the status it has earned.'],
      ['French checked by a speaker', 'now', ['ggds', 'anyone'], 'GGDS’s own words are in French already. Someone who speaks it must confirm them before websites rely on them.'],
      ['A select people can search', 'next', ['ggds'], 'For long lists, such as districts, schools or banks, which are slow to scroll through on a phone.'],
      ['An “Exit this page” button', 'next', ['ggds'], 'Lets someone leave a sensitive page quickly, such as one about domestic violence.'],
      ['Four more patterns', 'next', ['ggds', 'anyone'], 'Upload a document, book an appointment, track an application, and ask for consent to use personal data.'],
    ] },
  { version: '0.9', slug: 'v0-9', when: 'After NITA commissions the audit', goal: 'Test it with people',
    about: 'The step that matters most. People in Ghana, including disabled people, use GGDS for real tasks, and we change what does not work.',
    work: () => [
      ['An independent accessibility audit', 'next', ['nita'], 'To WCAG 2.2 level AA, by an outside auditor working with Ghanaian disability organisations. NITA commissions it. It decides the date of everything after it, so it is the one to start early.'],
      ['The first research with people', 'next', ['nita', 'ggds', 'institutions'], 'Five or six people at a time, doing a real task on their own phone. An institution about to launch a service can hold a round with us. See <a href="research-plan.html#research">how it works</a>.'],
      ['A Figma library', 'next', ['ggds', 'anyone'], 'So designers can work with the same parts as developers.'],
      ['The last changes that affect your pages', 'next', ['ggds'], 'Any name that must change does so here. After this, no new parts are added until 1.0.'],
    ] },
  { version: '1.0', slug: 'v1-0', when: 'When everything below is done', goal: 'Official guidance',
    about: 'GGDS stops being a draft. It is ready for every government website, in English and French, and there is proof.',
    work: () => [
      ['Fix every serious problem the audit found', 'next', ['ggds'], 'Nothing that stops someone finishing a task is left.'],
      ['Publish the audit, and say what GGDS conforms to', 'next', ['ggds', 'nita'], 'The whole report, in public, and an updated <a href="conformance.html">Accessibility conformance</a> page.'],
      ['A guide for moving to 1.0', 'next', ['ggds'], 'Each change you need to make, from any 0.x version.'],
      ['NITA approves GGDS as guidance', 'next', ['nita'], 'Recommended for every government website. From here, a change that could break your pages waits for version 2.0. See <a href="versions.html">Versions and support</a>.'],
    ] },
];

/** Wanted, but 1.0 does not wait for them. */
export const LATER = [
  ['Ghanaian languages', 'An add-on for institutions that need them, each checked by people who speak the language.'],
  ['Support for AI tools', 'So an assistant that writes code uses GGDS’s real parts.'],
  ['Full charts', 'For statistics websites. Key figures and meters cover simple numbers today.'],
];

const count = (work, state) => work.filter(([, s]) => s === state).length;

/** facts: { components, patterns, clauses } counted by the build. */
export function roadmapBody({ esc, repo, facts }) {
  const versions = ROADMAP.map((v) => ({ ...v, work: v.work(facts) }));
  const at = versions.findIndex((v) => !v.released);
  const stop = (v, i) => {
    const done = count(v.work, 'done');
    const state = v.released ? 'done' : i === at ? 'now' : 'next';
    return `<li class="docs-road__stop" data-state="${state}"><a class="docs-road__link" href="#${v.slug}"><span class="docs-road__dot" aria-hidden="true"></span><span class="docs-road__v">${v.version}</span><span class="docs-road__goal">${esc(v.goal)}</span><span class="docs-road__n">${v.released ? 'Released' : `${done} of ${v.work.length} done`}</span></a></li>`;
  };
  const item = ([title, state, who, how], slug, i) => `<li class="docs-work" data-who="${who.join(' ')}"><details class="docs-work__d" id="${slug}-${i + 1}">
<summary class="docs-work__s"><span class="docs-work__t">${esc(title)}</span><strong class="ggds-tag${STATES[state][1] ? ` ${STATES[state][1]}` : ''}">${STATES[state][0]}</strong></summary>
<div class="docs-work__b"><p>${how}</p><p class="docs-work__who"><strong>Who:</strong> ${who.map((w) => esc(WHO[w])).join(', ')}</p></div>
</details></li>`;
  const panel = (v) => {
    const done = count(v.work, 'done');
    return `<section class="docs-stage" aria-labelledby="${v.slug}">
<h2 class="docs-stage__h" id="${v.slug}" tabindex="-1"><span class="docs-stage__v">Version ${v.version}</span> ${esc(v.goal)}</h2>
<p class="docs-stage__when">${esc(v.when)}${v.released ? '' : `. ${done} of ${v.work.length} done`}</p>
<p class="ggds-measure">${esc(v.about)}</p>
<ul class="docs-stage__work">${v.work.map((w, i) => item(w, v.slug, i)).join('\n')}</ul>
<p class="docs-stage__none" hidden></p>
</section>`;
  };
  return `
<h1>Roadmap to 1.0</h1>
<p class="ggds-lead ggds-measure">What has to happen before GGDS becomes official guidance, who does it, and how far we are.</p>

<div class="docs-road" data-start="${versions[at].slug}">
<nav aria-label="Versions"><ol class="docs-road__path">${versions.map(stop).join('')}</ol></nav>
<div class="docs-road__tools" data-pending>
<div class="docs-road__chips" role="group" aria-label="Show work for">
${[['', 'Everyone'], ...Object.entries(WHO)].map(([k, label]) => `<button class="docs-chip" type="button" data-who="${k}" aria-pressed="${k === ''}">${esc(label)}</button>`).join('\n')}
</div>
<button class="docs-road__all" type="button" aria-pressed="false">Show every version</button>
</div>
<p class="ggds-visually-hidden" role="status"></p>
${versions.map(panel).join('\n')}
</div>

<h2 id="later">After 1.0</h2>
<p class="ggds-measure">We want these too, but 1.0 does not wait for them.</p>
<dl class="docs-later">${LATER.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl>

<h2 id="help">Help us get there</h2>
<p class="ggds-measure">You can test with a screen reader, check our French, or bring a service to a round of research. <a href="contribute.html">See how to contribute</a>, or <a href="${repo}/issues/new?title=Roadmap%3A%20">tell us what is missing from this roadmap</a> (you need a GitHub account).</p>
<p class="ggds-measure">This is a plan, not a promise: dates can move, and each change is made on this page.</p>`;
}
