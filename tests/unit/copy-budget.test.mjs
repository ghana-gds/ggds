// The copy budget (DESIGN-FIDELITY.md section 15, 21 December 2026), measured on the built site as it is served.
// Written from the design, not from the code: the over-long intros, card bodies and showcase summaries fail before
// the copy pass. All failures are collected so one run names every offending page.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const builtSite = { skip: !existsSync(join(root, 'site', 'index.html')) && 'run pnpm run build' };
const site = join(root, 'site');

// A page that must say more is named here with its reason.
const EXCEPTIONS = new Map();

const pages = existsSync(site) ? readdirSync(site, { recursive: true })
  .map((file) => file.replaceAll('\\', '/'))
  .filter((file) => file.endsWith('.html'))
  .filter((file) => !/^(?:examples|agencies|starter|assets)\//.test(file))
  .filter((file) => !file.startsWith('showcase/') || file === 'showcase/index.html')
  .sort() : [];
const readPage = (file) => read(`site/${file}`);

const VOID_ELEMENTS = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);

/** Elements with their source ranges and contents, using only Node's built-in modules. */
function elements(html) {
  const stack = [];
  const found = [];
  for (const match of html.matchAll(/<(\/?)([a-z][\w:-]*)\b[^>]*>/gi)) {
    const [token, slash, rawTag] = match;
    const tag = rawTag.toLowerCase();
    if (slash) {
      let at = stack.length - 1;
      while (at >= 0 && stack[at].tag !== tag) at--;
      if (at < 0) continue;
      const element = stack[at];
      stack.length = at;
      found.push({ ...element, html: html.slice(element.contentStart, match.index), end: match.index + token.length });
      continue;
    }
    if (VOID_ELEMENTS.has(tag) || /\/\s*>$/.test(token)) continue;
    const classValue = token.match(/\bclass\s*=\s*(["'])([\s\S]*?)\1/i)?.[2] ?? '';
    stack.push({
      tag,
      classes: classValue.split(/\s+/).filter(Boolean),
      insideNotice: stack.some((element) => element.classes.includes('ggds-notice')),
      start: match.index,
      contentStart: match.index + token.length,
    });
  }
  return found.sort((a, b) => a.start - b.start);
}

function withoutClass(html, className) {
  return elements(html).filter((element) => element.classes.includes(className))
    .sort((a, b) => b.start - a.start)
    .reduce((text, element) => `${text.slice(0, element.start)} ${text.slice(element.end)}`, html);
}

function wordCount(html, excludeVisuallyHidden = false) {
  const source = excludeVisuallyHidden ? withoutClass(html, 'ggds-visually-hidden') : html;
  const text = source.replace(/<[^>]+>/g, ' ').replace(/&(?:nbsp|#160);/gi, ' ').trim();
  return text ? text.split(/\s+/).length : 0;
}

/** The part of main after its h1, ending at the first h2, section, documentation list, card grid or page end. */
function intro(html) {
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1];
  if (main === undefined) return null;
  const h1End = /<\/h1\s*>/i.exec(main);
  if (!h1End) return null;
  const afterH1 = main.slice(h1End.index + h1End[0].length);
  const boundary = /<h2\b|<section\b|<ul\b[^>]*\bclass=["'](?:docs-|ggds-card-grid)|<div\b[^>]*\bclass=["']docs-end\b/i.exec(afterH1);
  return afterH1.slice(0, boundary?.index ?? afterH1.length);
}

// DESIGN-FIDELITY section 15: every documentation intro has at most two blocks and stays within its word budget.
test('documentation intros stay within the copy budget', builtSite, () => {
  const failures = [];
  for (const page of pages) {
    if (EXCEPTIONS.has(page)) continue;
    const source = intro(readPage(page));
    if (source === null) {
      failures.push(`${page}: no <main> containing an </h1>`);
      continue;
    }
    const parsed = elements(source);
    const paragraphs = parsed.filter((element) => element.tag === 'p' && !element.insideNotice && !element.classes.includes('ggds-notice'));
    const notices = parsed.filter((element) => element.classes.includes('ggds-notice') && !element.insideNotice);
    const blocks = paragraphs.length + notices.length;
    if (blocks > 2) failures.push(`${page}: intro has ${blocks} blocks (at most 2)`);

    const total = paragraphs.reduce((sum, paragraph) => sum + wordCount(paragraph.html), 0);
    if (total > 45) failures.push(`${page}: intro paragraphs have ${total} words (at most 45)`);
    const lead = paragraphs[0] ? wordCount(paragraphs[0].html) : 0;
    if (lead > 30) failures.push(`${page}: lead has ${lead} words (at most 30)`);
    for (const [index, notice] of notices.entries()) {
      const count = wordCount(notice.html, true);
      if (count > 45) failures.push(`${page}: notice ${index + 1} has ${count} words (at most 45, excluding visually hidden text)`);
    }
  }
  assert.deepEqual(failures, []);
});

const CARD_PAGES = ['index.html', 'components/index.html', 'patterns/index.html', 'get-started.html', 'standards.html', 'showcase/index.html'];

// DESIGN-FIDELITY section 15: every card body on the homepage and index pages is at most 20 words.
test('card bodies stay within the copy budget', builtSite, () => {
  const failures = [];
  for (const page of CARD_PAGES) {
    const bodies = elements(readPage(page)).filter((element) => element.classes.includes('ggds-card__body'));
    for (const [index, body] of bodies.entries()) {
      const count = wordCount(body.html);
      if (count > 20) failures.push(`${page}: card body ${index + 1} has ${count} words (at most 20)`);
    }
  }
  assert.deepEqual(failures, []);
});

// DESIGN-FIDELITY section 15: every showcase tile's title is at most eight words.
test('showcase summaries stay within the copy budget', builtSite, () => {
  const failures = [];
  for (const page of pages) {
    const summaries = elements(readPage(page)).filter((element) => element.classes.includes('docs-showcase__summary'));
    for (const [index, summary] of summaries.entries()) {
      const count = wordCount(summary.html);
      if (count > 8) failures.push(`${page}: showcase summary ${index + 1} has ${count} words (at most 8)`);
    }
  }
  assert.deepEqual(failures, []);
});
