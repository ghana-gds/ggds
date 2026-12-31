// The documentation's search index, in two levels (0.6.2, stage 7). Read from the built pages, so it says exactly
// what the pages say.
//
// - assets/search-titles.json, the first level: every page with its section, the start of its text, and the title
//   and address of each of its sections, plus the synonyms. Small, so it loads when someone puts the cursor in the
//   masthead's search field.
// - assets/search-index.json, the second level: the whole text of each page and section, in the same order. It loads
//   on the search page, or when the first level finds nothing whose title has every word.
//
// Only the documentation's own words are indexed: the masthead, menus, breadcrumbs, the side menu, "On this page",
// Previous and Next, the footer, "Back to top", the feedback line and buttons that only work with JavaScript are
// left out, so a search for "buton" or "phone" is not answered by a control. So are the index pages' filter panels
// (docs/catalogue.mjs), whose hint quotes a misspelling on purpose.
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&rsquo;/g, '\u2019').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&amp;/g, '&');
/** Removes every element whose opening tag matches `open` (with what it holds, nested elements of its kind counted). */
const drop = (h, open) => {
  const re = new RegExp(`<(div|section|form|p|ul|ol|dl|table)\\b(?=[^>]*${open.source})[^>]*>`, 'g');
  let m;
  while ((m = re.exec(h))) {
    const tag = m[1], walk = new RegExp(`<${tag}\\b|</${tag}>`, 'g');
    walk.lastIndex = m.index + m[0].length;
    let depth = 1, t;
    while (depth && (t = walk.exec(h))) depth += t[0][1] === '/' ? -1 : 1;
    h = `${h.slice(0, m.index)} ${h.slice(t ? t.index + t[0].length : h.length)}`;
    re.lastIndex = m.index;
  }
  return h;
};
/** The text of a piece of HTML, without the parts that are not the page's own words (and a component's facts box,
    status and tests, which would crowd out the line under its title). code: false leaves out code blocks. */
export const textOf = (h, code = true) => decode(drop(drop(code ? h : h.replace(/<pre\b[\s\S]*?<\/pre>/g, ' '), /\shidden[\s>=]/), /class="docs-compfacts"/)
  .replace(/<(script|style|svg|nav|button|template|iframe)\b[\s\S]*?<\/\1>/g, ' ')
  .replace(/<p class="[^"]*\bdocs-top\b[^"]*">[\s\S]*?<\/p>/g, ' ')
  // An example's "Open this example on its own page" and its code (shown as code, with its own label and bar)
  .replace(/<p class="docs-example__actions">[\s\S]*?<\/p>|<details class="[^"]*\bdocs-example__code\b[^"]*"[\s\S]*?<\/details>|<div class="docs-codeblock__bar"[\s\S]*?<\/div>/g, ' ')
  .replace(/<div class="[^"]*\bdocs-feedback\b[^"]*">[\s\S]*?<\/div>/g, ' ')
  .replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').replace(/ ([,.;:)])/g, '$1').replace(/\( /g, '(').trim();

/** Where a page belongs, shown under each result. */
export const sectionOf = (url) => (url.startsWith('components/') ? 'Components' : url.startsWith('patterns/') ? 'Patterns' : url.startsWith('get-started') ? 'Get started' : url.startsWith('agencies/') ? 'Example sites' : url.startsWith('showcase/') ? 'Make a website' : 'Guidance');

/** The start of a text, cut at a word, for a result's line under its title. */
const short = (x, n) => (x.length <= n ? x : `${x.slice(0, Math.max(x.lastIndexOf(' ', n), 1))} …`);

/** Pages whose sections are searched by their titles only (the first level), not their text. */
const TITLES_ONLY = new Set(['region-sources.html']);

/**
 * Reads every documentation page in site/ and returns the two levels and the list of pages (for the A to Z).
 * pages: the HTML files to index, relative to site/, with "/".
 */
export function searchIndex(site, pages, synonyms) {
  const entries = []; // { p: page title, s: section title or '', u: address, c: where it belongs, x: text }
  const list = [];
  for (const url of pages) {
    const html = readFileSync(join(site, url), 'utf8');
    const title = decode(html.match(/<title>([^<]*)<\/title>/)?.[1] ?? url).replace(/ \| GGDS$/, '');
    if (/<meta name="robots" content="noindex/.test(html)) continue; // the showcase's made-up service screens
    // The index pages' filter panels hold their own h2, so they go before the page is cut into sections.
    const main = drop(html.match(/<main[^>]*>([\s\S]*)<\/main>/)?.[1] ?? '', /class="docs-filters"/);
    const c = sectionOf(url);
    list.push({ url, title, c });
    // Each section starts at an <h2> with an id, so a result can take people straight to it. The page's own entry
    // leaves out its title (shown as the result's link) and its group's name above it.
    const parts = main.split(/(?=<h2\b[^>]*\bid=")/);
    entries.push({ p: title, s: '', u: url, c, x: textOf(parts[0].replace(/<h1\b[\s\S]*?<\/h1>|<p class="docs-kicker">[\s\S]*?<\/p>/g, ' '), false) });
    for (const part of parts.slice(1)) {
      const m = part.match(/^<h2\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/h2>/);
      if (!m) continue;
      entries.push({ p: title, s: textOf(m[2]), u: `${url}#${m[1]}`, c, x: textOf(part.slice(m[0].length), false) });
    }
  }
  // The first level: one row a page, [title, address, where it belongs, start of its text, [[id, section], …]].
  // Sections come from their page, so the page's title and address are written once.
  const byPage = new Map();
  for (const e of entries) {
    const [u, id] = e.u.split('#');
    if (!id) byPage.set(u, [e.p, u, e.c, short(e.x, 110), []]);
    else byPage.get(u)[4].push([id, e.s]);
  }
  // The second level: the whole text of each page and section, in the order the first level lists them. A list of
  // references is found by its title and section titles only: the region sources are long citations that repeat the
  // same publishers for all 16 regions, so their text added about 5 KB gzip to every search and found nothing the
  // region headings do not.
  const body = entries.map((e) => (e.s && TITLES_ONLY.has(e.u.split('#')[0]) ? '' : e.x.slice(0, 2500)));
  const v = createHash('sha1').update(JSON.stringify(body)).digest('hex').slice(0, 10);
  return {
    titles: JSON.stringify({ v, pages: [...byPage.values()], syn: synonyms }),
    body: JSON.stringify({ v, x: body }),
    list,
    count: entries.length,
  };
}

/** Every documentation page in site/: no examples, starter or example-site pages (placeholders), no search page. */
export function indexedPages(site) {
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(join(d, f.name)) : [join(d, f.name)]));
  return walk(site).filter((f) => f.endsWith('.html'))
    .map((f) => f.slice(site.length + 1).split('\\').join('/'))
    .filter((u) => !/^(examples|starter|previews)\//.test(u) && !/^agencies\/[a-z0-9-]+\//.test(u) && !/^agencies\/(?!index)[a-z0-9-]+\.html$/.test(u) && u !== 'search.html')
    .sort();
}
