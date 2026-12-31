// What ggds-check checks, and where each rule comes from. Every rule names its published sources, so a report can
// be traced and argued with. `clauses` are the clauses of Volume III: Implementation Standards & Operational Manual
// (Office of the President, 2026) that the rule gives evidence for. A report is still a readiness check: it finds what
// can be tested automatically, and is not a certificate of compliance. The institutional parts (registers, people,
// backups, tests of the systems behind the website) are listed in INSTITUTIONAL, for the institution to evidence.
const DOCS = 'https://ghana-gds.github.io/ggds';

export const SOURCES = {
  wcag: { name: 'WCAG 2.2', url: 'https://www.w3.org/TR/WCAG22/' },
  ggdsPage: { name: 'GGDS page template', url: `${DOCS}/components/page.html` },
  ggdsBanner: { name: 'GGDS government website banner', url: `${DOCS}/components/banner.html` },
  ggdsFooter: { name: 'GGDS footer guidance (the links NITA’s standards ask for)', url: `${DOCS}/components/footer.html` },
  ggdsFast: { name: 'GGDS Fast pages', url: `${DOCS}/performance.html` },
  ggdsVersions: { name: 'GGDS versions and support', url: `${DOCS}/versions.html` },
  owasp: { name: 'OWASP Secure Headers Project', url: 'https://owasp.org/www-project-secure-headers/' },
  audit: { name: 'MoCDTI website audits (October 2026)' }, // the checks every MoCDTI agency website was audited against
  spf: { name: 'RFC 7208 (SPF)', url: 'https://www.rfc-editor.org/rfc/rfc7208' },
  dmarc: { name: 'RFC 7489 (DMARC)', url: 'https://www.rfc-editor.org/rfc/rfc7489' },
  caa: { name: 'RFC 8659 (CAA)', url: 'https://www.rfc-editor.org/rfc/rfc8659' },
  axe: { name: 'axe-core WCAG 2.2 A and AA rules', url: 'https://github.com/dequelabs/axe-core' },
  ggdsNoJs: { name: 'GGDS: every part works without JavaScript', url: `${DOCS}/contribute.html` },
  ggdsContent: { name: 'GGDS content guide (every page is real, finished content)', url: `${DOCS}/get-started/content.html` },
  ggdsCookies: { name: 'GGDS cookie banner guidance (nothing the website does not need before people agree)', url: `${DOCS}/components/cookie-banner.html` },
  vol1: { name: 'Volume I: Website Governance Guidelines for Public Institutions' },
  vol2: { name: 'Volume II: Social Media & Digital Presence Guidelines' },
  vol3: { name: 'Volume III: Implementation Standards & Operational Manual (Office of the President, 2026)' },
};

/** Each rule: its group, what it asks, its sources (keys of SOURCES) and the Volume III clauses it gives evidence for. */
export const RULES = {
  'page.lang': { group: 'Every page', title: 'The page says its language (<html lang>)', sources: ['wcag', 'vol3'], ref: '3.1.1', clauses: ['E2.1'] },
  'page.title': { group: 'Every page', title: 'The page has a title', sources: ['wcag', 'vol3'], ref: '2.4.2', clauses: ['E2.1'] },
  'page.zoom': { group: 'Every page', title: 'People can zoom: a phone viewport that does not stop zooming', sources: ['wcag', 'vol3'], ref: '1.4.4', clauses: ['E2.1', 'B2.3'] },
  'page.alt': { group: 'Every page', title: 'Every image has alternative text (alt, empty for decoration)', sources: ['wcag', 'vol3'], ref: '1.1.1', clauses: ['E2.1', 'E3.1'] },
  'page.skip-link': { group: 'Every page', title: 'A skip link to the main content comes first', sources: ['wcag', 'ggdsPage', 'vol3'], ref: '2.4.1', clauses: ['E2.1', 'B2.4'] },
  'page.banner': { group: 'Every page', title: 'The government website banner', sources: ['ggdsBanner', 'ggdsPage', 'vol2', 'vol3'], clauses: ['B1.2', 'D1.4'] },
  'page.header': { group: 'Every page', title: 'The GGDS header', sources: ['ggdsPage', 'vol3'], clauses: ['B2.4'] },
  'page.main': { group: 'Every page', title: 'One main landmark (<main>)', sources: ['wcag', 'ggdsPage', 'vol3'], ref: '1.3.1', clauses: ['E2.1'] },
  'page.footer': { group: 'Every page', title: 'The GGDS footer', sources: ['ggdsPage', 'vol3'], clauses: ['B2.2'] },
  'page.footer-links': { group: 'Every page', title: 'The footer links Accessibility, Privacy and Disclaimer', sources: ['ggdsFooter', 'vol3'], clauses: ['B2.2', 'E3.4'] },
  'page.tab-bar': { group: 'Every page', title: 'The phone tab bar', sources: ['ggdsPage', 'vol3'], clauses: ['B2.3', 'B2.4'] },
  'media.captions': { group: 'Every page', title: 'Videos have captions, and audio has a transcript', sources: ['wcag', 'vol3'], ref: '1.2.2', clauses: ['E2.4', 'E3.1'] },
  'page.image-size': { group: 'Every page', title: 'Images have width and height, so the page does not move as it loads', sources: ['ggdsFast', 'vol3'], clauses: ['B2.7'] },

  'content.placeholder': { group: 'Content', title: 'No sample text (such as lorem ipsum), example content or "coming soon" pages', sources: ['ggdsContent', 'vol3'], clauses: ['B3.7', 'B3.8'] },
  'content.wp-sample': { group: 'Content', title: 'No sample text or example posts and pages anywhere on the website, linked or not (WordPress)', sources: ['ggdsContent', 'vol3'], clauses: ['B3.8'] },

  'content.pages': { group: 'Content', title: 'The pages every government website must have', sources: ['vol1', 'vol3'], clauses: ['B2.2'] },
  'content.reviewed': { group: 'Content', title: 'Every page says when it was last reviewed, within the last six months', sources: ['vol3'], clauses: ['B3.8', 'B3.5'] },
  'content.notices': { group: 'Content', title: 'The homepage has notices from the last four weeks', sources: ['vol3'], clauses: ['B3.5'] },
  'content.rti-log': { group: 'Content', title: 'A Right to Information page, with a disclosure log updated every quarter', sources: ['vol1', 'vol3'], clauses: ['B3.6'] },
  'content.search': { group: 'Content', title: 'A site search, with filters', sources: ['vol3'], clauses: ['B2.5'] },
  'content.languages': { group: 'Content', title: 'The languages the website is offered in', sources: ['vol3'], clauses: ['B2.6'] },
  'content.social': { group: 'Content', title: 'The official social media accounts, linked from the footer', sources: ['vol2', 'vol3'], clauses: ['D1.4'] },

  'links.broken': { group: 'Links and files', title: 'Links work: not more than 1% broken', sources: ['vol1', 'vol3'], clauses: ['B3.11'] },
  'files.documents': { group: 'Links and files', title: 'PDF documents have real text and a title', sources: ['vol3'], clauses: ['E2.5'] },

  'ggds.css': { group: 'GGDS', title: 'The site uses GGDS', sources: ['ggdsPage', 'vol3'], clauses: ['B2.1'] },
  'ggds.version': { group: 'GGDS', title: 'GGDS is up to date', sources: ['ggdsVersions', 'vol3'], clauses: ['B2.1', 'F3.3'] },

  'a11y.axe': { group: 'Accessibility', title: 'No WCAG 2.2 A or AA failures found by automated testing', sources: ['wcag', 'axe', 'vol3'], clauses: ['E3.1', 'B2.7'] },
  'a11y.axe-phone': { group: 'Accessibility', title: 'No WCAG 2.2 A or AA failures on a phone-sized screen', sources: ['wcag', 'axe', 'vol3'], clauses: ['E3.1', 'E4.1'] },
  'a11y.reflow': { group: 'Accessibility', title: 'Nothing scrolls sideways on a 320px screen', sources: ['wcag', 'vol3'], ref: '1.4.10', clauses: ['B2.3', 'E4.1'] },
  'a11y.focus-start': { group: 'Accessibility', title: 'The first Tab goes to a skip link whose target is on the page', sources: ['wcag', 'ggdsPage', 'vol3'], ref: '2.4.1', clauses: ['E2.1', 'B2.4'] },
  'a11y.statement': { group: 'Accessibility', title: 'An accessibility statement, reviewed in the last year', sources: ['vol1', 'vol3'], clauses: ['E3.2', 'E3.4'] },
  'a11y.no-javascript': { group: 'Accessibility', title: 'The main content shows without JavaScript', sources: ['ggdsNoJs', 'vol3'], clauses: ['E1.2'] },

  'web.domain': { group: 'Address and server', title: 'The address ends in .gov.gh', sources: ['ggdsBanner', 'vol3'], clauses: ['B1.2', 'B1.3'] },
  'web.tls': { group: 'Address and server', title: 'The HTTPS certificate is valid for the address, and not about to expire', sources: ['vol3'], clauses: ['B1.7'] },
  'web.https': { group: 'Address and server', title: 'HTTPS only: the http:// address moves to https://', sources: ['owasp', 'audit', 'vol3'], clauses: ['B1.7'] },
  'web.hsts': { group: 'Address and server', title: 'Strict-Transport-Security, for at least a year', sources: ['owasp', 'audit', 'vol3'], clauses: ['B1.7'] },
  'web.csp': { group: 'Address and server', title: 'Content-Security-Policy, without unsafe-inline scripts', sources: ['owasp', 'audit', 'vol3'], clauses: ['B2.1', 'F3.3'] },
  'web.frames': { group: 'Address and server', title: 'Other sites cannot frame it (frame-ancestors or X-Frame-Options)', sources: ['owasp', 'audit', 'vol3'], clauses: ['B2.1', 'F3.3'] },
  'web.nosniff': { group: 'Address and server', title: 'X-Content-Type-Options: nosniff', sources: ['owasp', 'audit', 'vol3'], clauses: ['B2.1', 'F3.3'] },
  'web.referrer': { group: 'Address and server', title: 'Referrer-Policy', sources: ['owasp', 'audit', 'vol3'], clauses: ['B2.1', 'F3.3'] },
  'web.permissions': { group: 'Address and server', title: 'Permissions-Policy', sources: ['owasp', 'audit', 'vol3'], clauses: ['B2.1', 'F3.3'] },
  'web.server-version': { group: 'Address and server', title: 'The server does not announce its software version', sources: ['owasp', 'vol3'], clauses: ['B2.1', 'F3.3'] },
  'web.wp-users': { group: 'Address and server', title: 'No public list of the site’s user accounts (WordPress)', sources: ['audit', 'vol3'], clauses: ['F2.1', 'F3.3'] },
  'web.admin': { group: 'Address and server', title: 'The WordPress sign-in page and XML-RPC are not open to everyone', sources: ['vol3'], clauses: ['B2.1', 'F2.1'] },

  'dns.spf': { group: 'Email domain', title: 'SPF: which servers may send the domain’s email', sources: ['spf', 'audit', 'vol3'], clauses: ['B1.5'] },
  'dns.dmarc': { group: 'Email domain', title: 'DMARC, at quarantine or reject: forged email from the domain is stopped', sources: ['dmarc', 'audit', 'vol3'], clauses: ['B1.5'] },
  'dns.caa': { group: 'Email domain', title: 'CAA: which authorities may issue the domain’s certificates', sources: ['caa', 'audit', 'vol3'], clauses: ['B1.5'] },

  // Privacy (a live site only)
  'privacy.third-parties': { group: 'Privacy', title: 'Nothing is loaded from other websites before people agree', sources: ['ggdsCookies', 'vol3'], clauses: ['C3.4'] },
  'privacy.cookies': { group: 'Privacy', title: 'No cookies are set on the first visit, before people agree', sources: ['ggdsCookies', 'vol3'], clauses: ['C3.4'] },

  'fast.compression': { group: 'Speed', title: 'Text files are sent compressed', sources: ['ggdsFast', 'vol3'], clauses: ['B2.7'] },
  'fast.cache': { group: 'Speed', title: 'Browsers may keep CSS, scripts and images', sources: ['ggdsFast', 'vol3'], clauses: ['B2.7'] },
  'fast.load': { group: 'Speed', title: 'Pages load fully within three seconds', sources: ['vol1', 'vol3'], clauses: ['B2.7'] },
  'fast.weight': { group: 'Speed', title: 'What the homepage downloads', sources: ['ggdsFast', 'vol3'], clauses: ['B2.7'] },
};

export const GROUPS = ['Every page', 'Content', 'Links and files', 'GGDS', 'Accessibility', 'Address and server', 'Email domain', 'Privacy', 'Speed'];

/**
 * The review areas of Volume III's Website Compliance Checklist (G5.1), and the rules that give evidence for each.
 * Every rule is in one area. An area is Compliant, Partial or Non-Compliant from its rules' results.
 */
export const AREAS = {
  Domain: ['web.domain', 'dns.spf', 'dns.dmarc', 'dns.caa'],
  Hosting: ['web.https', 'web.hsts', 'web.tls', 'fast.load', 'fast.compression', 'fast.cache', 'fast.weight', 'page.image-size'],
  'Content Currency': ['content.reviewed', 'content.notices', 'content.placeholder', 'content.wp-sample'],
  'RTI/Disclosure': ['content.rti-log'],
  Accessibility: ['page.lang', 'page.title', 'page.alt', 'page.skip-link', 'page.main', 'a11y.axe', 'a11y.focus-start', 'a11y.no-javascript', 'a11y.statement', 'media.captions', 'files.documents'],
  Security: ['web.csp', 'web.frames', 'web.nosniff', 'web.referrer', 'web.permissions', 'web.server-version', 'web.wp-users', 'web.admin', 'ggds.version', 'privacy.third-parties', 'privacy.cookies'],
  'Mobile Usability': ['page.zoom', 'page.tab-bar', 'a11y.reflow', 'a11y.axe-phone'],
  'Broken Links': ['links.broken'],
  'Services/Forms': ['content.search', 'content.pages'],
  Interoperability: ['ggds.css', 'page.banner', 'page.header', 'page.footer', 'page.footer-links', 'content.languages', 'content.social'],
};

/** What Volume III asks of the institution that no automated check can see: the institution evidences these itself. */
export const INSTITUTIONAL = [
  { title: 'A Website Administrator is designated, in writing', clauses: ['A6'] },
  { title: 'A Content Ownership Register names who owns each section of the website', clauses: ['B3.3'] },
  { title: 'Every administrator account uses two-step verification', clauses: ['B2.1', 'F2.4'] },
  { title: 'The website is backed up, and a restore is tested twice a year', clauses: ['B1.8'] },
  { title: 'A penetration test and a vulnerability scan every year', clauses: ['B2.9'] },
  { title: 'Who has access to the website is reviewed, and leavers removed', clauses: ['F2.2'] },
  { title: 'An incident register is kept', clauses: ['F4.4'] },
  { title: 'The Digital Platform & Social Media Register lists every official website and account', clauses: ['G2.2'] },
  { title: 'Social media accounts use multi-factor authentication, with no more than three administrators', clauses: ['D2.2', 'D5.2'] },
  { title: 'Social media accounts are archived every quarter', clauses: ['D3.4'] },
  { title: 'An internal compliance review every year', clauses: ['F5.2'] },
];
