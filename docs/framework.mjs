// The Government Digital Presence Governance Framework, Volume III: Implementation Standards & Operational Manual
// (Office of the President, 2026), clause by clause: what the manual asks, what GGDS gives, and what the institution
// must still do. Rendered on docs/pages/framework.html in place of {{FRAMEWORK_TABLE}} (docs/build.mjs), and tested in
// tests/unit/framework.test.mjs. "requires" is a short summary in plain words: the manual's own wording is what counts.
//
// Links are relative to the site root. Check rule ids are written with check(); some are new in this release.

const repo = 'https://github.com/ghana-gds/ggds';
const check = (...ids) => `${ids.map((id) => `<code>${id}</code>`).join(', ')} in the <a href="${repo}/tree/main/packages/check#readme">GGDS check</a>`;
const builder = (what) => `${what} in the <a href="builder.html">website builder</a>`;
const template = (what) => `${what}, ready to fill in, in the <code>governance</code> folder of a website made with the <a href="builder.html">builder</a>`;
const presence = (anchor) => `<a href="digital-presence.html#${anchor}">Social media and digital presence</a>`;
const switchReport = 'On WordPress, the <a href="wordpress.html#switch">GGDS Switch</a> security report';

/** Each Part of Volume III, with its title in the manual and what to say about it. */
export const PARTS = [
  { part: 'A', title: 'Implementation governance and operational structure',
    note: 'Part A is for the institution: who is responsible, the officers each institution designates (A6), and how implementation is coordinated and reported. GGDS has no tool for it. The registers and forms below help you record who does what.' },
  { part: 'B', title: 'Website implementation standards',
    note: 'What a government website must have and how it is run. GGDS gives the parts, the pages and an automatic check. Your institution still writes and keeps the content, and runs the reviews.' },
  { part: 'C', title: 'Whole-of-government integration and interoperability standards',
    note: 'Most of Part C is about systems talking to each other: APIs, data exchange, logging and integration testing. GGDS has nothing for those. It helps with the parts people see: moving to a national platform, paying, and clear instructions.' },
  { part: 'D', title: 'Social media and digital presence operations',
    note: 'Mostly the work of the people who run your accounts. GGDS gives guidance, the register and the website side: linking your verified accounts. Sections D6 (crisis communication) and D7 (political appointees) are for the institution and the people concerned.' },
  { part: 'E', title: 'Accessibility, inclusive design and digital service usability standards',
    note: 'GGDS components aim for WCAG 2.2 level AA, which includes the WCAG 2.1 the manual names, and are tested on every change. Your own pages, documents and media still need testing by people. Capacity building (E5) is for the institution.' },
  { part: 'F', title: 'Cyber security, monitoring and compliance operations',
    note: 'Most of Part F is for the people who run your systems: risk assessment, monitoring, incident response, compliance review and audit. GGDS gives the registers and forms, and checks what can be seen from outside the website.' },
  { part: 'G', title: 'Implementation tools, standard operating procedures and operational templates',
    note: 'Part G gives the registers, forms, checklists and trackers an institution keeps. GGDS gives them ready to fill in: registers and trackers as spreadsheets (CSV), forms and checklists as documents. You still fill them in and keep them up to date.' },
  { part: 'H', title: 'Implementation roadmap, maturity model and phased rollout framework',
    note: 'Part H is for the institution: the phases, the readiness assessment and the maturity levels. GGDS gives the <a href="maturity-model.html">maturity model</a> in the manual’s five levels, and what GGDS gives at each.' },
];

/** One row for each clause with a website or tool side. ggds and institution are HTML. */
export const FRAMEWORK = [
  // Part B: website implementation standards
  { clause: 'B1.2', requires: 'Every official website runs on an approved .gov.gh domain, registered to the institution, not a person.',
    ggds: `The <a href="components/banner.html">government website banner</a>, which names the official address. ${check('web.domain')}.`,
    institution: 'Get NITA approval for the domain, register it in the institution’s name and record it in the Official Website Register.' },
  { clause: 'B1.7', requires: 'Every website uses HTTPS with a valid certificate, renewed before it expires.',
    ggds: `${check('web.https', 'web.hsts', 'web.tls')}. ${builder('Server settings for HTTPS and HSTS')}.`,
    institution: 'Record the certificate’s expiry date, renew it in time and check the website afterwards.' },
  { clause: 'B1.8', requires: 'Backups are taken, and restoring them is tested at least twice a year.',
    ggds: template('The Backup Restoration Test Record'),
    institution: 'Take the backups, test a restore twice a year and record the result.' },
  { clause: 'B2.1', requires: 'The website uses supported software, hardened before launch: no default accounts or unused plugins, restricted administration, 2FA for administrators, current updates.',
    ggds: `${switchReport}, with safe fixes: XML-RPC, the file editor, user listing, 2FA, inactive administrators, updates and a record of the software. ${check('web.admin', 'web.wp-users', 'web.server-version')}.`,
    institution: 'Harden the website before it goes live, and keep it updated.' },
  { clause: 'B2.2', requires: 'The website gives clear access to the minimum content Volume I sets, from identity and leadership to the Service Charter, RTI, procurement and archive.',
    ggds: `${builder('A page for each: about, leadership and organisational structure, contact, publications, news, services, forms, laws and regulations, Client Service Charter, Right to Information, procurement and archive')}. ${check('content.pages')}.`,
    institution: 'Write the content for each page and keep it true.' },
  { clause: 'B2.3', requires: 'Websites work on phones, tablets and computers, tested before launch and after big changes.',
    ggds: `Every GGDS component works from a 320px screen up. ${check('a11y.reflow', 'page.zoom')}.`,
    institution: 'Test on real phones before launch and after each big change.' },
  { clause: 'B2.4', requires: 'Clear, consistent navigation, with breadcrumbs and a route to the homepage.',
    ggds: 'The <a href="components/header.html">header</a>, <a href="components/breadcrumbs.html">breadcrumbs</a> and <a href="components/side-navigation.html">side navigation</a> components.',
    institution: 'Organise the website around what people come to do.' },
  { clause: 'B2.5', requires: 'A search that works with a keyboard and screen readers, with filtered results.',
    ggds: `The <a href="patterns/search-results.html">search pattern</a>. ${builder('Search with filters')}. ${check('content.search')}.`,
    institution: 'Test search after big changes. Treat searches that fail as defects.' },
  { clause: 'B2.6', requires: 'English by default, with Ghanaian languages and French where appropriate, translated accurately and kept in step.',
    ggds: `GGDS’s own text, ready to translate, now including French (see <a href="get-started/developers.html#languages">Languages</a>). The <a href="components/language-switcher.html">language switcher</a>. ${check('content.languages')}.`,
    institution: 'Decide which languages people need. Have translations checked by people who speak them, and update them when the English changes.' },
  { clause: 'B2.7', requires: 'Documented testing before launch and big changes, including that pages load fully within three seconds.',
    ggds: `${check('fast.load', 'fast.weight', 'a11y.axe', 'web.https')} and the rest of the check, for the parts a computer can test. <a href="performance.html">Fast pages</a>.`,
    institution: 'Test what the check cannot, such as forms and integrations, and keep the test record.' },
  { clause: 'B2.8', requires: 'No new website or big change goes live until the technical, security, data protection, accessibility and content reviews are done and recorded.',
    ggds: template('The Deployment Approval Record'),
    institution: 'Do each review and get management approval before going live.' },
  { clause: 'B2.9', requires: 'A vulnerability assessment and penetration test at least once a year.',
    ggds: 'None. The GGDS check looks at security settings from outside. It is not a penetration test.',
    institution: 'Have the website tested every year by authorised testers, and fix what they find.' },
  { clause: 'B3.3', requires: 'Every major content area has a named owner, in the Content Ownership Register.',
    ggds: template('The Content Ownership Register'),
    institution: 'Name an owner for every content area.' },
  { clause: 'B3.5', requires: 'Content is updated on a set cycle: homepage notices every 4 weeks, the RTI disclosure log quarterly, contact information quarterly.',
    ggds: `${check('content.notices', 'content.reviewed')}. ${builder('A site-wide emergency notice')}.`,
    institution: 'Keep to the cycle. Move old notices to the archive.' },
  { clause: 'B3.6', requires: 'RTI information is published, and the RTI disclosure log updated every quarter.',
    ggds: `${builder('A Right to Information page with a quarterly disclosure log')}. ${check('content.rti-log')}.`,
    institution: 'Have the RTI Officer update the log every quarter.' },
  { clause: 'B3.8', requires: 'High-traffic content is reviewed quarterly and other content twice a year.',
    ggds: `${builder('"Page last reviewed" on every page')}, and in the WordPress theme. ${check('content.reviewed')}. ${template('The Corrective Action Tracker')}.`,
    institution: 'Review on time, and change the date only when someone has checked the page.' },
  { clause: 'B3.9', requires: 'Expired content is removed, archived or updated, not left looking current.',
    ggds: 'The <a href="patterns/publish-a-document.html">publish news, notices and documents pattern</a>: dates, changes and withdrawn notices.',
    institution: 'Give time-bound content an expiry or review date.' },
  { clause: 'B3.10', requires: 'Content that must be kept is archived and can be found again.',
    ggds: builder('An archive page'),
    institution: 'Decide what to keep, and for how long.' },
  { clause: 'B3.11', requires: 'A weekly review for broken links and files, with no more than 1% of links broken.',
    ggds: check('links.broken'),
    institution: 'Review every week, and fix links to services, emergency information and RTI first.' },

  // Part C: integration and interoperability
  { clause: 'C1.4', requires: 'Shared sign-in asks only for what the service needs and protects people’s details.',
    ggds: 'The <a href="patterns/sign-in.html">sign in pattern</a>.',
    institution: 'Document the sign-in arrangement and what to do when it fails.' },
  { clause: 'C1.5', requires: 'Services are consistent, and moving between your website and a national platform makes clear which service it is and who is responsible.',
    ggds: 'The <a href="patterns/going-to-a-national-platform.html">send people to a national platform pattern</a>. Shared components and patterns, so services look and work the same way.',
    institution: 'Say before the link which platform it is, what people will do there and what happens after.' },
  { clause: 'C2.1', requires: 'Digital public services integrate with Ghana.gov or another approved national platform where required, with the whole journey tested.',
    ggds: 'The <a href="patterns/going-to-a-national-platform.html">send people to a national platform pattern</a>.',
    institution: 'Onboard the service, test the whole journey and keep fees and requirements up to date.' },
  { clause: 'C2.2', requires: 'Each payment has a unique reference, its status and a receipt for the user.',
    ggds: 'The <a href="patterns/take-a-payment.html">take a payment pattern</a>: reference, receipt and what to do when a payment fails.',
    institution: 'Reconcile payments, and deal with failed and disputed ones.' },
  { clause: 'C2.3', requires: 'Clear instructions, required fields marked, clear success or failure, and a way to recover after a failure.',
    ggds: 'The <a href="patterns/ask-for-information.html">ask for information pattern</a>, <a href="components/error-summary.html">error summary</a> and <a href="components/panel.html">confirmation panel</a>.',
    institution: 'Ask only for what the service needs.' },
  { clause: 'C3.4', requires: 'Analytics are documented and limited to what is needed, and third-party analytics assessed before use.',
    ggds: `The <a href="components/cookie-banner.html">cookie banner</a>. ${check('privacy.third-parties', 'privacy.cookies')}.`,
    institution: 'Document why you collect each measure, who sees it and how long you keep it.' },

  // Part D: social media and digital presence
  { clause: 'D1.3', requires: 'A register of every official digital account, reviewed quarterly.',
    ggds: `${template('The Digital Platform & Social Media Register')}. ${presence('verified')}.`,
    institution: 'Record every account, and review the register every quarter.' },
  { clause: 'D1.4', requires: 'Official accounts are verified where the platform allows, link to the official website, and alone may use the coat of arms and logos.',
    ggds: `The <a href="components/footer.html">footer</a>’s "Follow us" section. ${builder('Social links')}. ${check('content.social')}. ${presence('verified')}.`,
    institution: 'Verify each account and link only your official accounts from the website.' },
  { clause: 'D1.5', requires: 'Official accounts use institutional email, and recovery the institution controls.',
    ggds: presence('email'), institution: 'Move any account on a personal email address to an institutional one.' },
  { clause: 'D2.1', requires: 'Accounts are classified as official, personal, hybrid or campaign-related before official use.',
    ggds: presence('accounts'), institution: 'Classify every account and record it.' },
  { clause: 'D2.2', requires: 'No more than three administrators for each official account, without written approval from the Office of the President. No shared credentials.',
    ggds: `${presence('access')}. ${template('The Administrative Access Register')}.`,
    institution: 'Name the administrators and remove anyone else.' },
  { clause: 'D2.4', requires: 'Administrative access is approved, recorded, protected with MFA and recertified every quarter.',
    ggds: `${presence('access')}. ${template('The Administrative Access Register')}.`,
    institution: 'Review every administrator every quarter.' },
  { clause: 'D2.5', requires: 'All access is revoked within 24 hours of someone leaving.',
    ggds: `${presence('leaving')}. ${template('The Administrative Access Transfer Form and Administrator Handover Checklist')}.`,
    institution: 'Make removing access part of every leaving process.' },
  { clause: 'D3.2', requires: 'A documented content approval workflow, from preparation to a record of publication.', ggds: presence('approval'), institution: 'Name who prepares, checks, approves and publishes.' },
  { clause: 'D3.3', requires: 'An emergency publishing chain, with alternates.', ggds: `${presence('emergency')}. ${builder('A site-wide emergency notice')}.`, institution: 'Agree the chain in advance, and record approvals afterwards if you had to act fast.' },
  { clause: 'D3.4', requires: 'A content calendar, and all official content archived every quarter.', ggds: presence('archive'), institution: 'Archive every quarter in a secure institutional store.' },
  { clause: 'D3.5', requires: 'Wrong content is corrected or withdrawn, and recorded, with a visible correction where the public was misled.', ggds: presence('corrections'), institution: 'Keep a Correction/Withdrawal Record.' },
  { clause: 'D4.2', requires: 'Moderation is based on content and conduct, never to suppress criticism.', ggds: presence('moderation'), institution: 'Publish your moderation rules and record what you moderate.' },
  { clause: 'D4.3', requires: 'A target of at least 90% of citizen responses within 48 hours.', ggds: presence('responding'), institution: 'Name who answers, including at weekends and on holidays.' },
  { clause: 'D4.5', requires: 'Impersonation is recorded, reported to the platform and clarified publicly where necessary.', ggds: presence('impersonation'), institution: 'Look for fake accounts and act on them.' },
  { clause: 'D5.1', requires: 'Accounts are used only from approved, secure devices: never public computers.', ggds: presence('access'), institution: 'Say which devices are approved.' },
  { clause: 'D5.2', requires: 'MFA for every administrator, with an authenticator app, security key or passkey; SMS only in an emergency.', ggds: presence('access'), institution: 'Turn on MFA and record it in the register.' },
  { clause: 'D5.3', requires: 'Credentials are unique, never shared and stored securely.', ggds: presence('access'), institution: 'Use a password manager.' },
  { clause: 'D5.4', requires: 'A compromised account is contained and reported to the Cyber Security Authority within 24 hours of detection.',
    ggds: `${presence('compromised')}. ${template('The Digital Incident Register and Incident Escalation Form')}.`,
    institution: 'Report within 24 hours, and review what happened afterwards.' },
  { clause: 'D6.2', requires: 'A set crisis timeline: internal notice within 1 hour, a public response within 3 hours, records within 72 hours.', ggds: presence('crisis'), institution: 'Write your Crisis Escalation Matrix and practise it.' },
  { clause: 'D7.1', requires: 'Political appointees’ personal accounts stay separate from official ones and carry the set disclaimer.', ggds: presence('personal'), institution: 'Tell appointees the rules and the disclaimer.' },

  // Part E: accessibility
  { clause: 'E2.1', requires: 'Accessible design: structure, headings, link text, alternative text, keyboard use, visible focus, screen reader support, forms, resizing.',
    ggds: `<a href="components/index.html">Components</a> built and tested for this. <a href="conformance.html">Accessibility conformance</a>. ${check('a11y.axe', 'page.alt', 'page.title', 'page.lang')}.`,
    institution: 'Use the components as they are, and test your own pages.' },
  { clause: 'E2.2', requires: 'Enough contrast, nothing shown by colour alone, and visible focus.',
    ggds: 'Colours with measured contrast in <a href="foundations.html">Foundations</a>, and a <a href="themes.html">theme checker</a> that refuses colours too light for text.',
    institution: 'Check charts, images with text on them and your own colours.' },
  { clause: 'E2.3', requires: 'Readable type, with consistent headings, that can be resized.',
    ggds: 'The type scale in <a href="foundations.html">Foundations</a>.',
    institution: 'Do not put text in images.' },
  { clause: 'E2.4', requires: 'Captions for video, transcripts for audio, and alternative text for images on social media.',
    ggds: `${check('media.captions')}. <a href="patterns/publish-a-document.html#accessible-documents">Accessible documents, video and audio</a>. ${presence('accessible')}.`,
    institution: 'Check captions and alternative text before you publish.' },
  { clause: 'E2.5', requires: 'Accessible documents: headings, reading order, a title, alternative text, tables, real text, forms; an alternative for fixed documents; an annual review.',
    ggds: `<a href="patterns/publish-a-document.html#accessible-documents">Accessible documents, video and audio</a>. ${check('files.documents')}.`,
    institution: 'Make documents accessible before you publish them. Review them every year.' },
  { clause: 'E3.1', requires: 'Accessibility testing before launch and after changes, not by automated tests alone.',
    ggds: `${check('a11y.axe', 'a11y.axe-phone', 'a11y.reflow', 'a11y.no-javascript')}. <a href="research-plan.html">Testing with people</a>.`,
    institution: 'Test with a keyboard and a screen reader, and with disabled people, and keep the test record.' },
  { clause: 'E3.2', requires: 'An accessibility audit of every website at least once a year, and of social media twice a year.',
    ggds: `${builder('A dated accessibility statement with the audit’s details')}. ${check('a11y.statement')}.`,
    institution: 'Have the audit done and keep the audit record.' },
  { clause: 'E3.3', requires: 'Every accessibility barrier is recorded, prioritised, fixed and retested.',
    ggds: template('The Accessibility Remediation Tracker'),
    institution: 'Fix barriers to emergency information and essential services first.' },
  { clause: 'E3.4', requires: 'Accessibility status is reported, including the annual compliance report Volume I asks for.',
    ggds: `${builder('The accessibility statement')}. ${check('a11y.statement')}.`,
    institution: 'Publish the report, and keep the statement up to date.' },
  { clause: 'E4.1', requires: 'Services can be completed on a phone.',
    ggds: `Phone-first components and patterns. ${check('a11y.reflow', 'a11y.axe-phone')}.`,
    institution: 'Test the whole service on a basic phone.' },
  { clause: 'E4.2', requires: 'Plain language: the main point first, familiar words, deadlines and fees clear.',
    ggds: '<a href="get-started/content.html">Get started as a content designer</a>.',
    institution: 'Write and review in plain language.' },
  { clause: 'E4.3', requires: 'Accessible forms, with clear errors, and a quarterly review of forms.',
    ggds: 'The <a href="patterns/ask-for-information.html">ask for information pattern</a>, <a href="components/field.html">field</a> and <a href="components/error-summary.html">error summary</a>.',
    institution: 'Review your forms every quarter, using complaints and failed submissions.' },
  { clause: 'E4.4', requires: 'Emergency information is accessible: clear words, readable text, alternative text, captions.',
    ggds: `The <a href="components/notice.html">notice</a> component. ${builder('A site-wide emergency notice')}.`,
    institution: 'Publish the warning first, and make it accessible as soon as you can.' },

  // Part F: cyber security, monitoring and compliance
  { clause: 'F2.1', requires: 'Administrative access is limited to people who need it, individual, recorded and approved.',
    ggds: `${template('The Administrative Access Register')}. ${check('web.admin')}.`,
    institution: 'Give each administrator their own account, with the least access they need.' },
  { clause: 'F2.2', requires: 'Administrative access is reviewed regularly, and at once when someone leaves.',
    ggds: `${switchReport}, which lists inactive administrators.`,
    institution: 'Remove access nobody needs.' },
  { clause: 'F2.4', requires: 'MFA for administrative access, with its status reviewed every quarter.',
    ggds: `${switchReport}, which says whether administrators use two-factor authentication.`,
    institution: 'Turn on MFA for every administrator.' },
  { clause: 'F3.3', requires: 'A quarterly security configuration review, including unsupported software and exposed services.',
    ggds: `${switchReport}, with updates and a record of the software. ${check('web.admin', 'web.server-version', 'web.csp')}.`,
    institution: 'Do the review every quarter and record what you find.' },
  { clause: 'F4.4', requires: 'Every material incident recorded in a Digital Incident Register.',
    ggds: template('The Digital Incident Register and Incident Escalation Form'),
    institution: 'Record each incident and keep the reference the same across forms.' },

  // Part G: tools and templates
  { clause: 'G2.1', requires: 'One Official Website Register, reviewed quarterly.', ggds: template('The register'), institution: 'Record every website you run.' },
  { clause: 'G2.2', requires: 'A Digital Platform & Social Media Register, reviewed quarterly.', ggds: template('The register'), institution: 'Record every account.' },
  { clause: 'G2.3', requires: 'An Administrative Access Register, with no passwords in it.', ggds: template('The register'), institution: 'Add an entry whenever access changes.' },
  { clause: 'G2.4', requires: 'A Digital Incident Register.', ggds: template('The register'), institution: 'Record every material incident.' },
  { clause: 'G2.5', requires: 'A Content Ownership Register.', ggds: template('The register'), institution: 'Use it to find overdue content.' },
  { clause: 'G4.1', requires: 'A Website Review Submission Form.',
    ggds: `${template('The form')}. <code>npx @ggds/check --evidence</code> writes the check’s results as a report in the same areas, to attach.`,
    institution: 'Fill in the areas a computer cannot check, and sign it off.' },
  { clause: 'G4.3', requires: 'An Incident Escalation Form.', ggds: template('The form'), institution: 'Use it for every incident you escalate.' },
  { clause: 'G4.4', requires: 'An Administrative Access Transfer Form.', ggds: template('The form'), institution: 'Use it whenever an administrator changes.' },
  { clause: 'G4.5', requires: 'An Implementation Status Reporting Form.', ggds: template('The form'), institution: 'Use it for the first progress return, by 31 March 2027.' },
  { clause: 'G5.1', requires: 'A Website Compliance Checklist.',
    ggds: '<code>npx @ggds/check --evidence</code> ticks off the items a computer can test, with the evidence.',
    institution: 'Check the rest yourself: ownership, registers, audits and reviews.' },
  { clause: 'G6.1', requires: 'An Implementation Milestone Tracker.', ggds: template('The tracker'), institution: 'Keep it up to date.' },
  { clause: 'G6.2', requires: 'A Corrective Action Tracker.', ggds: template('The tracker'), institution: 'Track every action to closure.' },
  { clause: 'G6.3', requires: 'An Accessibility Remediation Tracker.', ggds: template('The tracker'), institution: 'Retest before you close an item.' },
  { clause: 'G6.4', requires: 'An Institutional Readiness Tracker.', ggds: template('The tracker'), institution: 'Start it in Phase 1.' },
  { clause: 'G8.2', requires: 'An Administrator Handover Checklist.', ggds: template('The checklist'), institution: 'Use it whenever an administrator leaves.' },

  // Part H: maturity
  { clause: 'H3.1', requires: 'Maturity does not replace compliance, and a higher level does not excuse a mandatory gap.', ggds: '<a href="maturity-model.html#mandatory">Maturity model</a>.', institution: 'Close every mandatory gap, whatever your level.' },
  { clause: 'H3.2', requires: 'Five levels, from Foundational to Optimised, judged from evidence.', ggds: '<a href="maturity-model.html">Maturity model</a>, in the same five levels.', institution: 'Place your institution from evidence, not declaration.' },
  { clause: 'H3.3', requires: 'Indicators for levels 1 and 2 (H3.3), 3 and 4 (H3.4) and 5 (H3.5).', ggds: '<a href="maturity-model.html#level-1">Maturity model</a>: the indicators, and what GGDS gives at each level.', institution: 'Collect the evidence for each indicator.' },
];

/** The tables, one for each Part with clauses, after each Part's note. esc: HTML escaping for plain text. */
export function frameworkTables(esc) {
  return PARTS.map(({ part, title, note }) => {
    const rows = FRAMEWORK.filter((r) => r.clause[0] === part);
    const id = `part-${part.toLowerCase()}`;
    const table = rows.length ? `
<div class="ggds-table-wrap" role="region" aria-labelledby="${id}-caption" tabindex="0"><table class="ggds-table ggds-table--stack">
<caption class="ggds-table__caption" id="${id}-caption">Part ${part}, clause by clause</caption>
<thead><tr><th scope="col">Clause</th><th scope="col">What the manual requires</th><th scope="col">What GGDS gives you</th><th scope="col">What your institution must do</th></tr></thead>
<tbody>${rows.map((r) => `
<tr><th scope="row">${esc(r.clause)}</th><td>${esc(r.requires)}</td><td>${r.ggds}</td><td>${esc(r.institution)}</td></tr>`).join('')}
</tbody></table></div>` : '';
    return `<h2 id="${id}">Part ${part}: ${esc(title)}</h2>\n<p>${note}</p>${table}`;
  }).join('\n');
}

/**
 * The homepage's section on the framework: what GGDS gives for it, and what stays with the institution. icon: the
 * docs' icon helper. Uses the same layout as the homepage's other sections (docs-starter).
 */
export function frameworkHome(icon, today = new Date()) {
  // Days left to the first return, as the page is built; assets/home.js keeps it right between builds.
  const due = '2027-03-31';
  const days = Math.ceil((Date.parse(`${due}T23:59:59Z`) - today.getTime()) / 86400000);
  const countdown = days > 0 ? `\n<p class="docs-framework__due" data-days-until="${due}"><strong><span data-days>${days}</span> ${days === 1 ? 'day' : 'days'}</strong> until each institution’s first progress return is due, on 31 March 2027 (H2.2&nbsp;E).</p>` : '';
  return `
<section class="docs-home-section docs-starter" aria-labelledby="framework-h">
<div class="docs-starter__text">
<p class="docs-starter__kicker">${icon('scale', 'ggds-icon ggds-icon--sm')} The Government Digital Presence Framework</p>
<h2 id="framework-h">Ready for the framework’s first progress return</h2>
<p class="ggds-measure">The Office of the President’s framework sets what every government website and official account must do. From January 2027 each institution assesses itself against it, and by 31 March 2027 sends its first progress return: where it stands, its gaps and what it is doing about them. GGDS gives you what the framework asks of a website and its tools.</p>${countdown}
<ul class="ggds-measure">
<li><strong>The pages it asks for.</strong> A website made with the <a href="builder.html">builder</a> has leadership and structure, a Client Service Charter, Right to Information with the disclosure log, procurement, laws and regulations, and an archive. Every page says when it was last reviewed.</li>
<li><strong>Evidence for your return.</strong> The <a href="https://github.com/ghana-gds/ggds/tree/main/packages/check#readme">GGDS check</a>, run with <code>--evidence</code>, tests your website against the clauses a computer can test, and fills in the Website Review Form and Compliance Checklist.</li>
<li><strong>The return itself.</strong> <a href="first-return.html">Prepare your first return</a> asks plain questions and fills in the manual’s form, an improvement plan and your registers, in Word and Excel.</li>
<li><strong>The registers and forms.</strong> Every website the builder makes comes with the manual’s registers, trackers and forms, ready to fill in.</li>
<li><strong>A safer WordPress website.</strong> <a href="wordpress.html#switch">GGDS Switch</a> checks the website’s security against the manual, and fixes what can be fixed safely, with undo.</li>
</ul>
<div class="ggds-button-group">
<a class="ggds-button ggds-with-icon" href="first-return.html"><span>Prepare your first return</span>${icon('arrow-right')}</a>
<a class="ggds-button ggds-button--secondary ggds-with-icon" href="framework.html"><span>See all ${FRAMEWORK.length} clauses</span>${icon('arrow-right')}</a>
<a class="ggds-button ggds-button--secondary ggds-with-icon" href="digital-presence.html"><span>Social media guidance</span>${icon('arrow-right')}</a>
</div>
<p class="docs-starter__small">GGDS cannot make an institution compliant on its own: naming officers, training and reporting are its own work. The <a href="maturity-model.html">maturity model</a> shows where you are.</p>
</div>
</section>`;
}
