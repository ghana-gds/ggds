// ggds-check: each page rule finds what it should, the header rules read real headers, every rule names a real
// source and its Volume III clauses, the website-wide rules read a folder and a live site, the evidence report has the
// manual's shape, and GGDS's own starter passes every page check.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { certResult, check, checkHeaders, checkPage, evidence, mailDomain, pdfInfo, report, reviewDate } from '../../packages/check/check.mjs';
import { AREAS, GROUPS, INSTITUTIONAL, RULES, SOURCES } from '../../packages/check/rules.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));

const GOOD = `<!doctype html><html lang="en"><head><title>Apply for a licence - NCA</title>
<meta name="viewport" content="width=device-width, initial-scale=1"></head><body>
<a class="ggds-skip-link" href="#main">Skip to main content</a>
<div class="ggds-banner">Official website of the Government of Ghana</div>
<header class="ggds-header"><a href="/">Home</a></header>
<main id="main"><h1>Apply</h1><img src="a.png" alt="" width="10" height="10"></main>
<footer class="ggds-footer"><div><footer class="inner"></footer></div>
<a href="/accessibility">Accessibility statement</a> <a href="/privacy">Privacy</a> <a href="/disclaimer">Disclaimer</a></footer>
<nav class="ggds-tab-bar"></nav></body></html>`;

const status = (r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v.status]));

test('a page with every part passes every page rule', () => {
  const r = status(checkPage(GOOD));
  for (const [id, s] of Object.entries(r)) assert.equal(s, 'pass', `${id}: ${checkPage(GOOD)[id].detail}`);
  assert.deepEqual(Object.keys(r).sort(), Object.keys(RULES).filter((id) => id.startsWith('page.') || ['content.placeholder', 'media.captions'].includes(id)).sort());
});

test('content.placeholder finds sample text and example content, and asks a person to check "coming soon"', () => {
  const page = (main) => GOOD.replace('<h1>Apply</h1>', main);
  const lorem = checkPage(page('<h1>Apply</h1><p>Lorem&nbsp;ipsum dolor sit amet, consectetur adipiscing elit.</p>'))['content.placeholder'];
  assert.equal(lorem.status, 'fail');
  assert.match(lorem.detail, /Sample text: "lorem ipsum", "dolor sit amet", "consectetur adipiscing elit"/);
  // WordPress's own example page and post, as WordPress shows them (curly apostrophes, the title as the heading).
  assert.equal(checkPage(page('<h1>Sample Page</h1><p>This is an example page. It’s different from a blog post.</p>'))['content.placeholder'].status, 'fail');
  assert.match(checkPage(page('<h1>Hello world!</h1><p>Our news.</p>'))['content.placeholder'].detail, /WordPress's example content: "hello world!"/);
  assert.equal(checkPage(page('<h1>Apply</h1><p>I am text block. Click edit button to change this text.</p>'))['content.placeholder'].status, 'fail');
  // "Coming soon" can be real ("online payment is coming soon"), so a person checks it; the longer phrase is named once.
  const soon = checkPage(page('<h1>Apply</h1><p>Content coming soon.</p>'))['content.placeholder'];
  assert.deepEqual([soon.status, soon.detail], ['warn', 'Says it is unfinished: "content coming soon"']);
  // Real words that share a few of these words are not placeholders.
  assert.equal(checkPage(page('<h1>Hello world</h1><p>Roads under construction in Accra. A sample of our licences. Your content goes to the board.</p>'))['content.placeholder'].status, 'pass');
});

test('the placeholder list is well formed: lower case, no apostrophes, every kind known', async () => {
  const { PLACEHOLDERS } = await import('../../packages/check/check.mjs');
  for (const p of [...PLACEHOLDERS.phrases, ...PLACEHOLDERS.titles]) {
    assert.equal(p.text, p.text.toLowerCase().replace(/\s+/g, ' ').trim(), p.text);
    assert.doesNotMatch(p.text, /['\u2019]/, p.text);
    assert.ok(PLACEHOLDERS.kinds[p.kind], `${p.text}: kind ${p.kind}`);
  }
  for (const t of PLACEHOLDERS.taglines) assert.equal(t, t.toLowerCase());
});

test('a page in French may name its footer links in French, and a missing one still fails', () => {
  const footer = (a, p, d) => `<a href="/fr/accessibility/">${a}</a> <a href="/fr/privacy/">${p}</a> <a href="/fr/disclaimer/">${d}</a></footer>`;
  const page = (lang, ...names) => GOOD.replace('lang="en"', `lang="${lang}"`).replace(/<a href="\/accessibility">[\s\S]*?<\/footer>/, footer(...names));
  const result = (...args) => checkPage(page(...args))['page.footer-links'];
  const french = ['Accessibilité', 'Confidentialité', 'Avertissement'];
  assert.equal(result('fr', ...french).status, 'pass');
  assert.equal(result('fr-GH', 'Accessibilit&eacute;', 'Vie priv&#233;e', 'Clause de non-responsabilit&#xE9;').status, 'pass');
  assert.equal(result('fr', 'Accessibility', 'Privacy', 'Disclaimer').status, 'pass');
  assert.deepEqual(result('fr', 'Accessibilité', 'Contact', 'Avertissement'), { status: 'fail', detail: 'missing: privacy' });
  // A page in English names them in English.
  assert.equal(result('en', ...french).status, 'fail');
});

test('each page rule fails on the problem it is for', () => {
  const cases = {
    'page.lang': GOOD.replace(' lang="en"', ''),
    'page.title': GOOD.replace('Apply for a licence - NCA', ' '),
    'page.zoom': GOOD.replace('initial-scale=1', 'initial-scale=1, maximum-scale=1'),
    'page.alt': GOOD.replace(' alt=""', ''),
    'page.skip-link': GOOD.replace('href="#main"', 'href="#content"'), // no such id
    'page.banner': GOOD.replace('ggds-banner', 'site-banner'),
    'page.header': GOOD.replace('class="ggds-header"', 'class="top"'),
    'page.main': GOOD.replace('<main id="main">', '<div id="main">').replace('</main>', '</div>'),
    'page.footer': GOOD.replace('class="ggds-footer"', 'class="bottom"'),
    'page.footer-links': GOOD.replace('<a href="/disclaimer">Disclaimer</a>', ''),
  };
  for (const [id, html] of Object.entries(cases)) assert.equal(checkPage(html)[id].status, 'fail', id);
  assert.equal(checkPage(GOOD.replace('class="ggds-tab-bar"', ''))['page.tab-bar'].status, 'warn');
  assert.equal(checkPage(GOOD.replace(' width="10" height="10"', ''))['page.image-size'].status, 'warn');
  // The footer's links are read from the whole footer, even with a <footer> inside it; links elsewhere do not count.
  const outside = GOOD.replace('<a href="/privacy">Privacy</a>', '').replace('<h1>Apply</h1>', '<h1>Apply</h1><a href="/privacy">Privacy</a>');
  assert.match(checkPage(outside)['page.footer-links'].detail, /privacy/);
  // A commented-out banner is not a banner.
  assert.equal(checkPage(GOOD.replace('<div class="ggds-banner">', '<!-- <div class="ggds-banner"> --><div>'))['page.banner'].status, 'fail');
});

test('the header rules read the response headers', () => {
  const none = status(checkHeaders(new Headers({ server: 'Apache/2.4.41 (Ubuntu)' })));
  assert.deepEqual(none, { 'web.hsts': 'fail', 'web.csp': 'fail', 'web.frames': 'fail', 'web.nosniff': 'fail', 'web.referrer': 'fail', 'web.permissions': 'warn', 'web.server-version': 'warn' });
  const good = status(checkHeaders(new Headers({
    'strict-transport-security': 'max-age=63072000; includeSubDomains', 'content-security-policy': "default-src 'self'; frame-ancestors 'self'",
    'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'permissions-policy': 'camera=()', server: 'nginx',
  })));
  for (const [id, s] of Object.entries(good)) assert.equal(s, 'pass', id);
  assert.equal(checkHeaders(new Headers({ 'strict-transport-security': 'max-age=300' }))['web.hsts'].status, 'warn');
  assert.equal(checkHeaders(new Headers({ 'content-security-policy': "script-src 'self' 'unsafe-inline'" }))['web.csp'].status, 'warn');
  assert.equal(checkHeaders(new Headers({ 'x-frame-options': 'DENY' }))['web.frames'].status, 'pass');
});

test('every rule has a group, a title, sources that exist and its Volume III clauses, and is in one review area', () => {
  const inAreas = Object.values(AREAS).flat();
  for (const [id, rule] of Object.entries(RULES)) {
    assert.ok(rule.group && rule.title, id);
    assert.ok(GROUPS.includes(rule.group), `${id}: unknown group ${rule.group}`);
    assert.ok(rule.sources.length, `${id} names no source`);
    for (const s of rule.sources) assert.ok(SOURCES[s], `${id}: unknown source ${s}`);
    assert.ok(rule.sources.includes('vol3'), `${id} does not name Volume III`);
    assert.ok(rule.clauses?.length, `${id} has no Volume III clauses`);
    for (const c of rule.clauses) assert.match(c, /^[A-G]\d+\.\d+$/, `${id}: clause ${c}`);
    assert.ok(!('nita' in rule), `${id} still has a nita field`);
    assert.equal(inAreas.filter((x) => x === id).length, 1, `${id} must be in exactly one review area`);
  }
  for (const id of inAreas) assert.ok(RULES[id], `AREAS names an unknown rule ${id}`);
  assert.deepEqual(Object.keys(AREAS), ['Domain', 'Hosting', 'Content Currency', 'RTI/Disclosure', 'Accessibility', 'Security', 'Mobile Usability', 'Broken Links', 'Services/Forms', 'Interoperability']);
  for (const item of INSTITUTIONAL) assert.ok(item.title && item.clauses.length, item.title);
  assert.equal(RULES['web.https'].clauses.join(), 'B1.7');
  assert.equal(mailDomain('www.nca.gov.gh'), 'nca.gov.gh');
});

// The starter's sample dates are fixed when it is built, so a warning that they have grown old is allowed; nothing else.
const aged = ([, r]) => r.status === 'warn' && /days ago/.test(r.detail) && !/no review date|no date|no disclosure log/.test(r.detail);

test('GGDS’s own agency starter passes every page check, and the report says it is not a certificate of compliance', { skip: !existsSync(join(root, 'site', 'starter', 'index.html')) && 'run pnpm run build' }, async () => {
  const res = await check(join(root, 'site', 'starter'), { a11y: false, pages: Infinity });
  const failed = Object.entries(res.results).filter(([, r]) => r.status === 'fail' || r.status === 'warn').filter((x) => !aged(x));
  assert.deepEqual(failed, []);
  assert.ok(res.pages.length >= 20);
  assert.equal(res.results['ggds.css'].status, 'pass');
  assert.match(report(res), /not a certificate of\ncompliance/);
  assert.match(report(res), /Volume III: Implementation Standards & Operational/);
});

// The browser checks need @playwright/test, @axe-core/playwright and Chromium (GGDS's own tests have them).
const browserReady = async () => {
  try {
    const { chromium } = await import('@playwright/test');
    await (await chromium.launch()).close();
    return true;
  } catch { return false; }
};

test('GGDS’s own starter passes the browser checks: axe on a computer and a phone, 320px, the first Tab, no JavaScript', { skip: !existsSync(join(root, 'site', 'starter', 'index.html')) && 'run pnpm run build' }, async (t) => {
  if (!(await browserReady())) return t.skip('no browser');
  const res = await check(join(root, 'site', 'starter'), { pages: 4 });
  for (const id of ['a11y.axe', 'a11y.axe-phone', 'a11y.reflow', 'a11y.focus-start', 'a11y.no-javascript']) {
    assert.equal(res.results[id].status, 'pass', `${id}: ${res.results[id].detail}`);
  }
  assert.equal(res.results['privacy.cookies'], undefined, 'privacy is checked on a live site only');
  assert.equal(res.results['fast.load'].status, 'skip', 'load times are measured on a live site only');
  const failed = Object.entries(res.results).filter(([, r]) => r.status === 'fail' || r.status === 'warn').filter((x) => !aged(x));
  assert.deepEqual(failed, []);
});

test('the browser checks find a page that is too wide, has no skip link, needs JavaScript and loads from other websites', async (t) => {
  if (!(await browserReady())) return t.skip('no browser');
  const { createServer } = await import('node:http');
  const bad = (port) => `<!doctype html><html lang="en"><head><title>Bad</title><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body><button>First</button><main id="main"></main><div style="width:400px">wide</div>
<img src="http://localhost:${port}/pixel.png" alt="" width="1" height="1">
<script>document.querySelector('main').textContent = 'Only with JavaScript';</script></body></html>`;
  const server = createServer((req, res) => {
    // Another origin for the same server (localhost, not 127.0.0.1): a third party that answers at once, with no network.
    if (req.url === '/pixel.png') return res.writeHead(204).end();
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Set-Cookie': 'tracker=1; Path=/' });
    res.end(bad(server.address().port));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  try {
    const res = await check(`http://127.0.0.1:${server.address().port}/`, { pages: 1, dns: false });
    const s = (id) => res.results[id].status;
    assert.equal(s('a11y.reflow'), 'fail');
    assert.equal(s('a11y.focus-start'), 'fail');
    assert.equal(s('a11y.no-javascript'), 'fail');
    assert.equal(s('privacy.third-parties'), 'warn', 'a warning: no published rule makes it a failure');
    assert.match(res.results['privacy.third-parties'].detail, /localhost/);
    assert.equal(s('privacy.cookies'), 'warn');
    assert.match(res.results['privacy.cookies'].detail, /tracker/);
    assert.equal(s('fast.weight'), 'info', 'no budget given: information only');
    assert.equal(s('fast.load'), 'pass', 'a page from this machine loads well within three seconds');
    assert.match(res.results['fast.load'].detail, /the slowest of 1 page: \/ \(\d+\.\d s\) \(measured on a computer, from where this check ran\)/);
    const budget = await check(`http://127.0.0.1:${server.address().port}/`, { pages: 1, dns: false, a11y: false, budgetKb: 0.1 });
    assert.equal(budget.results['fast.weight'].status, 'fail');
  } finally {
    server.close();
  }
});

test('without the browser tools, the browser checks say they did not run, never that they passed', async () => {
  const res = await check(join(root, 'packages', 'html', 'components', 'back-link', 'examples'), { a11y: false });
  for (const id of ['a11y.axe', 'a11y.axe-phone', 'a11y.reflow', 'a11y.focus-start', 'a11y.no-javascript', 'fast.load']) assert.equal(res.results[id].status, 'skip', id);
});

test('content.wp-sample searches a WordPress website for sample pages nothing links to, and confirms each one', async () => {
  const { createServer } = await import('node:http');
  const { checkWpSample } = await import('../../packages/check/check.mjs');
  const pages = {
    '/sample-page/': '<html><body><main><h1>Sample Page</h1><p>This is an example page.</p></main></body></html>',
    '/about/': '<html><body><main><h1>About us</h1><p>Lorem has been fixed since the search index was built.</p></main></body></html>',
  };
  let wordpress = true;
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/wp-json/wp/v2/search' && wordpress) {
      const q = url.searchParams.get('search');
      const hits = q === '"this is an example page"' ? ['/sample-page/'] : q === '"lorem ipsum"' ? ['/about/'] : [];
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify(hits.map((p, i) => ({ id: i + 1, title: p, url: `http://127.0.0.1:${server.address().port}${p}` }))));
    }
    if (pages[url.pathname]) { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(pages[url.pathname]); }
    res.writeHead(404); res.end();
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const origin = `http://127.0.0.1:${server.address().port}`;
  try {
    const r = await checkWpSample(origin);
    // The sample page fails; the page the search index wrongly remembers does not, because each page is read.
    assert.equal(r.status, 'fail');
    assert.deepEqual(r.pages, ['/sample-page/']);
    assert.match(r.detail, /\/sample-page\/: WordPress's example content: "this is an example page", "sample page"/);
    wordpress = false;
    assert.equal((await checkWpSample(origin)).status, 'skip', 'not WordPress: not run, never passed');
  } finally {
    server.close();
  }
});

test('media.captions: a video needs captions, an embedded video and audio are for a person to check', () => {
  const page = (media) => GOOD.replace('<h1>Apply</h1>', `<h1>Apply</h1>${media}`);
  const r = (media) => checkPage(page(media))['media.captions'];
  assert.equal(r('').detail, 'no video or audio');
  assert.equal(r('<video src="a.mp4" controls><track kind="captions" src="a.vtt" srclang="en"></video>').status, 'pass');
  assert.equal(r('<video src="a.mp4" controls><track kind="subtitles" src="a.vtt"></video>').status, 'pass');
  assert.deepEqual([r('<video src="a.mp4" controls></video>').status, r('<video src="a.mp4" controls></video>').detail], ['fail', '1 of 1 video has no captions (<track kind="captions">)']);
  assert.equal(r('<video src="a.mp4"><track kind="chapters" src="c.vtt"></video>').status, 'fail', 'chapters are not captions');
  const yt = r('<iframe src="https://www.youtube-nocookie.com/embed/x" title="Launch"></iframe>');
  assert.deepEqual([yt.status, yt.detail], ['warn', '1 embedded video (www.youtube-nocookie.com): check each has captions']);
  assert.match(r('<audio src="a.mp3" controls></audio>').detail, /1 audio player and no link to a transcript: publish a transcript/);
  assert.equal(r('<audio src="a.mp3" controls></audio><a href="t.html">Read the transcript</a>').status, 'pass');
});

test('reviewDate reads dcterms.modified, the GGDS page meta, and a date next to "last updated"', () => {
  const d = (html) => reviewDate(html)?.toISOString().slice(0, 10) ?? null;
  assert.equal(d('<head><meta name="dcterms.modified" content="2026-11-02"></head>'), '2026-11-02');
  assert.equal(d('<p class="ggds-page-meta">Page last reviewed: <time datetime="2026-12-16">16 December 2026</time></p>'), '2026-12-16');
  assert.equal(d('<p>Last updated: 3 March 2026</p>'), '2026-03-03');
  assert.equal(d('<p>Published <time datetime="2026-01-01">1 January</time></p>'), null, 'a news date is not a review date');
});

// A small website in a folder: one of each page the manual asks for, with dates. `now` is the day it is checked.
const NOW = new Date('2026-12-16T09:00:00Z');
const AREA_PAGES = { 'leadership.html': 'Our leadership', 'structure.html': 'Organisational structure', 'contact.html': 'Contact us', 'publications.html': 'Publications', 'news.html': 'News', 'services.html': 'Services', 'charter.html': 'Service charter', 'rti.html': 'Right to information', 'procurement.html': 'Procurement and tenders', 'laws.html': 'Laws and regulations', 'archive.html': 'Archive', 'accessibility.html': 'Accessibility', 'privacy.html': 'Privacy', 'disclaimer.html': 'Disclaimer', 'search.html': 'Search' };
const shell = ({ title = 'NCA', main = '', reviewed = '2026-12-01', head = '' } = {}) => `<!doctype html><html lang="en"><head><title>${title}</title>
<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="dcterms.modified" content="${reviewed}">${head}</head><body>
<a class="ggds-skip-link" href="#main">Skip to main content</a><div class="ggds-banner">Official website of the Government of Ghana</div>
<header class="ggds-header"><a href="/">Home</a><nav>${Object.entries(AREA_PAGES).slice(0, 11).map(([f, t]) => `<a href="/${f}">${t}</a>`).join(' ')}</nav>
<form role="search" action="/search.html"><label for="q">Search</label><input type="search" id="q" name="q"></form></header>
<main id="main"><h1>${title}</h1>${main}<p class="ggds-page-meta">Page last reviewed: <time datetime="${reviewed}">${reviewed}</time></p></main>
<footer class="ggds-footer"><a href="/accessibility.html">Accessibility</a> <a href="/privacy.html">Privacy</a> <a href="/disclaimer.html">Disclaimer</a>
<ul class="ggds-footer__social"><li><a href="https://www.facebook.com/NCAGhana">Facebook</a></li><li><a href="https://x.com/NCAGhana">X</a></li></ul></footer>
<nav class="ggds-tab-bar"></nav></body></html>`;

/** A PDF, by hand: with fonts (so it has text) or not, and with a title or not. */
const pdf = ({ font = true, title = 'Annual report 2026' } = {}) => Buffer.from(`%PDF-1.4
1 0 obj << /Type /Catalog >> endobj
${font ? '2 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n' : ''}3 0 obj << /Producer (Scanner) ${title === null ? '' : `/Title (${title})`} >> endobj
trailer << /Root 1 0 R /Info 3 0 R >>
%%EOF`, 'latin1');

const SITE = {
  'index.html': shell({ title: 'National Communications Authority', head: '<link rel="alternate" hreflang="tw" href="/tw/index.html">',
    main: '<ul><li><a href="news.html">Licence fees for 2027</a> <time datetime="2026-12-02">2 December 2026</time></li></ul><a href="/files/report.pdf">Annual report (PDF)</a> <a href="https://example.org/">A partner</a>' }),
  'rti.html': shell({ title: 'Right to information', main: '<section id="disclosure-log"><h2>Disclosure log</h2><ol><li><time datetime="2026-10-20">20 October 2026</time> Request 12</li></ol></section>' }),
  'search.html': shell({ title: 'Search', main: '<form role="search" action="/search.html"><input type="search" name="q"><select name="type"><option>All</option></select></form>' }),
  'accessibility.html': shell({ title: 'Accessibility', main: '<p>The website was last audited on 10 November 2026.</p>' }),
  'tw/index.html': shell({ title: 'Akwaaba' }).replace('lang="en"', 'lang="tw"'),
  'files/report.pdf': pdf(),
};
for (const [f, t] of Object.entries(AREA_PAGES)) SITE[f] ??= shell({ title: t });

function writeSite(files) {
  const dir = mkdtempSync(join(tmpdir(), 'ggds-check-'));
  for (const [f, body] of Object.entries(files)) {
    if (body === null) continue;
    mkdirSync(dirname(join(dir, f)), { recursive: true });
    writeFileSync(join(dir, f), body);
  }
  return dir;
}
async function checkSiteFolder(changes = {}, opts = {}) {
  const dir = writeSite({ ...SITE, ...changes });
  try { return (await check(dir, { a11y: false, now: NOW, pages: Infinity, ...opts })).results; } finally { rmSync(dir, { recursive: true, force: true }); }
}

test('a website with what the manual asks for passes the website-wide rules', async () => {
  const r = await checkSiteFolder();
  const s = (id) => [r[id].status, r[id].detail];
  assert.deepEqual(s('content.pages'), ['pass', 'all found: leadership, organisation structure, contact details, publications, news and notices, services, service charter, right to information, procurement, laws and regulations, archive']);
  assert.deepEqual(s('content.reviewed'), ['pass', '17 pages reviewed in the last six months']);
  assert.deepEqual(s('content.notices'), ['pass', 'the newest dated item on the homepage is from 2026-12-02']);
  assert.deepEqual(s('content.rti-log'), ['pass', 'rti.html: the newest disclosure log entry is from 2026-10-20']);
  assert.deepEqual(s('content.search'), ['pass', 'search.html: a search with filters']);
  assert.deepEqual(s('content.languages'), ['info', 'offered in English, Twi']);
  assert.equal(r['content.social'].status, 'info');
  assert.match(r['content.social'].detail, /^facebook\.com\/NCAGhana, x\.com\/NCAGhana: link only verified official accounts, and record each in the Digital Platform & Social Media Register \(Volume III G2\.2\)$/);
  assert.deepEqual(s('a11y.statement'), ['pass', 'accessibility.html, dated 2026-12-01']);
  assert.equal(r['links.broken'].status, 'pass');
  assert.match(r['links.broken'].detail, /^\d+ links checked, none broken\n3 links to other websites are checked on the live site only$/);
  assert.deepEqual(s('files.documents'), ['pass', '1 PDF has a text layer and a title']);
  assert.equal(r['web.tls'], undefined, 'the certificate is read on a live site only');
});

test('the website-wide rules find what is missing, out of date or broken', async () => {
  // A year later, nothing has been touched.
  const later = await checkSiteFolder({}, { now: new Date('2027-12-16') });
  assert.equal(later['content.reviewed'].status, 'warn');
  assert.match(later['content.reviewed'].detail, /last reviewed more than six months ago \(review general information twice a year\): index\.html \(2026-12-01, 380 days ago\)/);
  assert.match(later['content.notices'].detail, /^the newest dated item on the homepage is from 2026-12-02, 379 days ago: publish a notice at least every four weeks$/);
  assert.match(later['content.rti-log'].detail, /^rti\.html: the newest disclosure log entry is from 2026-10-20, 422 days ago: update the log every quarter$/);
  assert.equal(later['a11y.statement'].status, 'warn');
  assert.match(later['a11y.statement'].detail, /audit accessibility every year and publish the report/);

  // No review dates; no dated items on the homepage.
  const undated = await checkSiteFolder({ 'index.html': SITE['index.html'].replace(/<meta name="dcterms\.modified"[^>]*>/, '').replace(/<p class="ggds-page-meta">.*?<\/p>/, '').replace(/<time datetime="2026-12-02">.*?<\/time>/, '') });
  assert.deepEqual([undated['content.reviewed'].status, undated['content.reviewed'].pages], ['warn', ['index.html']]);
  assert.match(undated['content.reviewed'].detail, /^no review date/);
  assert.equal(undated['content.notices'].status, 'info');

  // Missing pages: three or more fail, one or two warn.
  const fewer = (names) => Object.fromEntries(Object.keys(SITE).filter((f) => f.endsWith('.html')).map((f) => [f, SITE[f].replace(new RegExp(`<a href="/(${names.join('|')})">[^<]*</a>`, 'g'), '')]));
  const two = await checkSiteFolder({ ...fewer(['archive.html', 'charter.html']), 'archive.html': null, 'charter.html': null });
  assert.deepEqual([two['content.pages'].status, two['content.pages'].detail], ['warn', 'not among or linked from the pages checked: service charter, archive']);
  const three = await checkSiteFolder({ ...fewer(['archive.html', 'charter.html', 'leadership.html']), 'archive.html': null, 'charter.html': null, 'leadership.html': null });
  assert.equal(three['content.pages'].status, 'fail');

  // No Right to Information page; one without a log.
  const noRti = await checkSiteFolder({ ...fewer(['rti.html']), 'rti.html': null });
  assert.equal(noRti['content.rti-log'].status, 'fail');
  const noLog = await checkSiteFolder({ 'rti.html': shell({ title: 'Right to information', main: '<p>Write to us.</p>' }) });
  assert.match(noLog['content.rti-log'].detail, /^rti\.html has no disclosure log with dated entries/);

  // A search without filters warns; no search fails.
  const plain = await checkSiteFolder({ 'search.html': shell({ title: 'Search', main: '<p>Results</p>' }) });
  assert.equal(plain['content.search'].status, 'warn');
  const strip = (h) => h.replace(/<form role="search"[\s\S]*?<\/form>/g, '');
  const none = await checkSiteFolder(Object.fromEntries(Object.entries(SITE).map(([f, b]) => [f, typeof b === 'string' ? strip(b) : b])));
  assert.equal(none['content.search'].status, 'fail');

  // The Twi version does not load; a social link shares a page instead of going to an account.
  const noTwi = await checkSiteFolder({ 'tw/index.html': null });
  assert.deepEqual([noTwi['content.languages'].status, noTwi['content.languages'].detail], ['warn', 'offered in English, Twi, but these versions do not load: Twi (tw/index.html)']);
  const share = await checkSiteFolder({ 'index.html': SITE['index.html'].replace('https://x.com/NCAGhana', 'https://twitter.com/intent/tweet?text=Hello') });
  assert.equal(share['content.social'].status, 'warn');
  assert.match(share['content.social'].detail, /share a page rather than go to an account: twitter\.com\/intent\/tweet\?text=Hello/);

  // No accessibility statement in the footer.
  const noStatement = await checkSiteFolder(Object.fromEntries(Object.entries(SITE).map(([f, b]) => [f, typeof b === 'string' ? b.replace('<a href="/accessibility.html">Accessibility</a>', '') : b])));
  assert.equal(noStatement['a11y.statement'].status, 'fail');

  // A scanned PDF with no title.
  const scan = await checkSiteFolder({ 'files/report.pdf': pdf({ font: false, title: '' }) });
  assert.deepEqual([scan['files.documents'].status, scan['files.documents'].detail], ['warn', 'report.pdf: no text layer (it looks like a scanned image: publish a version people can read and search); no document title (set the title in the document’s properties)']);
});

test('links.broken: one broken link in a few dozen is over 1% and fails; in hundreds it warns', async () => {
  const one = await checkSiteFolder({ 'news.html': shell({ title: 'News', main: '<a href="old-news.html">Last year</a> <a href="../outside.html">Not this website</a>' }) });
  assert.equal(one['links.broken'].status, 'fail');
  assert.match(one['links.broken'].detail, /^1 of \d+ links broken \(\d\.\d%; the limit is 1%\)\nnews\.html → old-news\.html \(404\)/);
  assert.deepEqual(one['links.broken'].pages, ['news.html']);
  const many = Array.from({ length: 120 }, (_, i) => `<a href="files/f${i}.txt">File ${i}</a>`).join(' ');
  const files = Object.fromEntries(Array.from({ length: 120 }, (_, i) => [`files/f${i}.txt`, 'x']));
  const few = await checkSiteFolder({ ...files, 'news.html': shell({ title: 'News', main: `${many} <a href="old-news.html">Last year</a>` }) });
  assert.equal(few['links.broken'].status, 'warn');
  // A folder with an index.html is a page; an address without .html finds the file.
  const dirs = await checkSiteFolder({ 'about/index.html': shell({ title: 'About' }), 'news.html': shell({ title: 'News', main: '<a href="about/">About</a> <a href="/leadership">Leaders</a>' }) });
  assert.equal(dirs['links.broken'].status, 'pass');
});

test('pdfInfo finds the text layer and the title, also inside compressed object streams and XMP', async () => {
  const { deflateSync } = await import('node:zlib');
  assert.deepEqual(pdfInfo(pdf()), { pdf: true, text: true, title: 'Annual report 2026' });
  assert.deepEqual(pdfInfo(pdf({ font: false, title: null })), { pdf: true, text: false, title: null });
  assert.equal(pdfInfo(Buffer.from('<html>Not found</html>')).pdf, false);
  const o2 = '<< /Type /Font /Subtype /Type0 >>';
  const o3 = '<< /Title (Inside the stream) >>';
  const header = `2 0 3 ${o2.length + 1} `;
  const stream = deflateSync(header + o2 + ' ' + o3);
  const packed = Buffer.concat([
    Buffer.from(`%PDF-1.5\n1 0 obj << /Type /Catalog >> endobj\n4 0 obj << /Type /ObjStm /N 2 /First ${header.length} /Filter /FlateDecode /Length ${stream.length} >>\nstream\n`, 'latin1'),
    stream, Buffer.from('\nendstream\nendobj\n5 0 obj << /Type /XRef /Root 1 0 R /Info 3 0 R >>\n%%EOF', 'latin1'),
  ]);
  assert.deepEqual(pdfInfo(packed), { pdf: true, text: true, title: 'Inside the stream' });
  const xmp = Buffer.from('%PDF-1.7\n6 0 obj << /Type /Metadata /Subtype /XML >>\nstream\n<x:xmpmeta><dc:title><rdf:Alt><rdf:li xml:lang="x-default">Fees 2027</rdf:li></rdf:Alt></dc:title></x:xmpmeta>\nendstream\nendobj\n%%EOF', 'latin1');
  assert.equal(pdfInfo(xmp).title, 'Fees 2027');
});

test('web.tls reads the certificate: expired, for another address, about to expire, or valid', () => {
  const cert = { valid_from: 'Jan  1 00:00:00 2026 GMT', valid_to: 'Jun  1 00:00:00 2027 GMT', subject: { CN: 'www.nca.gov.gh' }, subjectaltname: 'DNS:www.nca.gov.gh, DNS:nca.gov.gh', issuer: { O: 'Let’s Encrypt' } };
  assert.deepEqual(certResult(cert, 'www.nca.gov.gh', NOW), { status: 'pass', detail: 'valid until 2027-06-01, from Let’s Encrypt' });
  assert.deepEqual(certResult(cert, 'nca.gov.gh', NOW).status, 'pass');
  assert.deepEqual(certResult(cert, 'www.gmet.gov.gh', NOW), { status: 'fail', detail: 'the certificate is not for www.gmet.gov.gh: it is for www.nca.gov.gh, nca.gov.gh' });
  assert.deepEqual(certResult(cert, 'www.nca.gov.gh', new Date('2027-05-20')), { status: 'warn', detail: 'the certificate expires on 2027-06-01, in 12 days: renew it now' });
  assert.deepEqual(certResult(cert, 'www.nca.gov.gh', new Date('2027-06-02')), { status: 'fail', detail: 'the certificate expired on 2027-06-01' });
});

test('a live site: broken links, a log the crawl did not reach, a scanned PDF and an open WordPress sign-in page', async () => {
  const { createServer } = await import('node:http');
  // A port nothing answers on: a link to it is refused.
  const closed = createServer();
  await new Promise((r) => closed.listen(0, '127.0.0.1', r));
  const deadPort = closed.address().port;
  await new Promise((r) => closed.close(r));
  const home = shell({ title: 'NCA', main: `<a href="/gone">Old page</a> <a href="/members">Members</a> <a href="/doc.pdf">Report</a> <a href="http://127.0.0.1:${deadPort}/">Old partner</a>` }).replace('href="/rti.html"', 'href="/rti/"');
  const server = createServer((req, res) => {
    const html = (b) => { res.writeHead(200, { 'content-type': 'text/html' }); res.end(b); };
    if (req.url === '/') return html(home);
    if (req.url === '/rti/') return html(SITE['rti.html']);
    if (req.url === '/accessibility.html') return html(SITE['accessibility.html']);
    if (req.url === '/members') { res.writeHead(403); return res.end(); }
    if (req.url === '/doc.pdf') { res.writeHead(200, { 'content-type': 'application/pdf' }); return res.end(pdf({ font: false, title: null })); }
    if (req.url === '/wp-login.php') return html('<form name="loginform" id="loginform" action="/wp-login.php" method="post"><input name="log" id="user_login"></form>');
    if (req.url === '/xmlrpc.php') { res.writeHead(405, { allow: 'POST' }); return res.end('XML-RPC server accepts POST requests only.'); }
    if (req.url === '/wp-admin/') { res.writeHead(302, { location: '/wp-login.php?redirect_to=%2Fwp-admin%2F' }); return res.end(); }
    if (AREA_PAGES[req.url.slice(1)]) return html(shell({ title: AREA_PAGES[req.url.slice(1)] }));
    res.writeHead(404); res.end();
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  try {
    const res = await check(`http://127.0.0.1:${server.address().port}/`, { pages: 1, dns: false, a11y: false, now: NOW });
    const r = res.results;
    assert.equal(r['links.broken'].status, 'fail');
    assert.match(r['links.broken'].detail, /^2 of \d+ links broken/);
    assert.match(r['links.broken'].detail, /\n\/ → \/gone \(404\)/);
    assert.match(r['links.broken'].detail, new RegExp(`\\n/ → http://127\\.0\\.0\\.1:${deadPort}/ \\(refused\\)`));
    assert.match(r['links.broken'].detail, /1 link could not be confirmed/, 'a 403 is not counted as broken');
    assert.deepEqual([r['content.rti-log'].status, r['content.rti-log'].detail], ['pass', '/rti/: the newest disclosure log entry is from 2026-10-20'], 'read although the crawl stopped at one page');
    assert.equal(r['a11y.statement'].status, 'pass');
    assert.deepEqual([r['files.documents'].status, r['files.documents'].detail.split(':')[0]], ['warn', 'doc.pdf']);
    assert.equal(r['web.admin'].status, 'warn');
    assert.match(r['web.admin'].detail, /^the WordPress sign-in page \(\/wp-login\.php\) is public: restrict it \(by IP or VPN\) and require two-step verification for every administrator; \/wp-admin\/ leads to it\nXML-RPC is on \(\/xmlrpc\.php answers 405\): turn it off$/);
    assert.deepEqual([r['web.tls'].status, r['web.tls'].detail], ['skip', 'not https']);
    // Not WordPress: the sign-in page and XML-RPC are not there.
    const report2 = report(res);
    assert.match(report2, /links\.broken · Volume III B3\.11 · Volume I: Website Governance Guidelines for Public Institutions/);
  } finally {
    server.close();
  }
});

test('web.admin passes a website that is not WordPress, or has the doors shut', async () => {
  const { createServer } = await import('node:http');
  const { checkAdmin } = await import('../../packages/check/check.mjs');
  // A website that answers every address with its homepage is not WordPress.
  const server = createServer((req, res) => { res.writeHead(200, { 'content-type': 'text/html' }); res.end('<html><body>Home</body></html>'); });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  try {
    assert.deepEqual(await checkAdmin(`http://127.0.0.1:${server.address().port}`), { status: 'pass', detail: 'not WordPress, or locked down' });
  } finally {
    server.close();
  }
});

test('the evidence report has the shape of the Website Review Submission Form and the Compliance Checklist', async () => {
  const dir = writeSite({ ...SITE, 'news.html': shell({ title: 'News', main: '<a href="old-news.html">Last year</a>' }) });
  try {
    const res = await check(dir, { a11y: false, now: NOW, pages: Infinity });
    const md = evidence(res, { institution: 'National Communications Authority' });
    assert.match(md, /^# Website Review Submission and Compliance Checklist\n/);
    assert.match(md, /\| Institution \| National Communications Authority \|/);
    assert.match(md, /\| Date of review \| 2026-12-16 \|/);
    assert.match(md, /\| Review type \| Self-assessment: automated check with ggds-check [\d.]+ \(17 pages, built pages in a folder\)/);
    assert.match(md, /\| RTI\/Disclosure \| Compliant \| Pass: A Right to Information page, with a disclosure log updated every quarter<br>rti\.html: the newest disclosure log entry is from 2026-10-20 \| B3\.6 \|/);
    assert.match(md, /\| Broken Links \| Non-Compliant \| Fail: Links work: not more than 1% broken/);
    assert.match(md, /\| Domain \| Not checked automatically \| No rule ran for this area \|/, 'a folder has no address to check');
    assert.match(md, /## Corrective action\n\n\| # \| Finding \| Action required \| Clauses \| Responsible officer \| Target date \| Status \|/);
    assert.match(md, /\| 1 \| Fail: 1 of \d+ links broken .*news\.html → old-news\.html \(404\).* \| Links work: not more than 1% broken \| B3\.11 \| ____ \| ____ \| Open \|/);
    assert.match(md, /## Not tested automatically: your institution must evidence these/);
    for (const c of ['A6', 'B3.3', 'B1.8', 'B2.9', 'F2.2', 'F4.4', 'G2.2', 'D2.2, D5.2', 'D3.4', 'F5.2']) assert.ok(md.includes(`| ${c} |`), c);
    assert.ok(!/\n\|[^\n]*\n[^|]/.test(md.split('## Website Compliance Checklist')[1].split('##')[0].trim() + '\n|'), 'no line breaks inside a table row');
    assert.match(evidence(res), /\| Institution \| ____ \|/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('the command: --evidence writes the report, and cannot be used with --json', () => {
  const bin = join(root, 'packages', 'check', 'check.mjs');
  const both = spawnSync(process.execPath, [bin, '.', '--json', '--evidence'], { encoding: 'utf8' });
  assert.equal(both.status, 2);
  assert.match(both.stderr, /choose --json or --evidence, not both/);
  const dir = writeSite(SITE);
  try {
    // --pages 1: the browser checks run on one page only, if the tools are installed.
    const out = spawnSync(process.execPath, [bin, dir, '--evidence', '--institution', 'Ghana Meteorological Agency', '--pages', '1'], { encoding: 'utf8', timeout: 120000 });
    assert.match(out.stdout, /\| Institution \| Ghana Meteorological Agency \|/);
    assert.equal(spawnSync(process.execPath, [bin, dir, '--institution'], { encoding: 'utf8' }).status, 2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
