// @ggds/react's list filter and stories render the same HTML as their component examples, element by element, with
// the classes and the attributes that carry meaning, as react.test.mjs checks the other parts.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const dist = join(root, 'packages', 'react', 'dist', 'index.js');
const built = { skip: !existsSync(dist) && 'run pnpm run build' };
const req = createRequire(join(root, 'packages', 'react', 'package.json'));

const KEEP = ['class', 'href', 'id', 'aria-label', 'aria-current', 'aria-hidden', 'aria-controls', 'aria-labelledby', 'aria-describedby', 'aria-invalid', 'aria-expanded', 'role', 'type', 'for', 'name', 'value', 'hidden', 'autocomplete', 'tabindex'];
/** Every start tag in order: its name and the attributes that carry meaning. */
function shape(html) {
  const out = [];
  for (const [, tag, attrs] of html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<([a-z][a-z0-9]*)\b([^>]*)>/gi)) {
    const a = Object.fromEntries([...attrs.matchAll(/([a-z-:]+)(?:="([^"]*)")?/gi)].map(([, k, v]) => [k.toLowerCase(), v ?? '']));
    out.push(`${tag.toLowerCase()} ${KEEP.filter((k) => k in a).map((k) => `${k}="${a[k]}"`).join(' ')}`.trim());
  }
  return out;
}
const example = (path) => readFileSync(join(root, 'packages', 'html', path), 'utf8');

async function load() {
  const React = req('react');
  const { renderToStaticMarkup } = req('react-dom/server');
  const g = await import(pathToFileURL(dist).href);
  return { h: React.createElement, html: (el) => renderToStaticMarkup(el), g };
}

const YEARS = [{ value: '', label: 'All years' }, { value: '2026', label: '2026' }, { value: '2025', label: '2025' }, { value: '2024', label: '2024' }];
const ORDER = [{ value: '', label: 'Newest first' }, { value: 'oldest', label: 'Oldest first' }];

test('the list filter matches its examples', built, async () => {
  const { h, html, g } = await load();
  const news = html(h(g.ListFilter, { action: '/news/', label: 'Filter the news', id: 'news', submit: 'Show results', keep: { kind: 'news', q: '' },
    fields: [{ kind: 'select', name: 'year', label: 'Year', options: YEARS }, { kind: 'select', name: 'order', label: 'Order', options: ORDER }] }));
  assert.deepEqual(shape(news), shape(example('components/list-filter/examples/1-news.html')), 'ListFilter');
  assert.doesNotMatch(news, /name="q"/, 'an empty kept value is left out');
  const laws = html(h(g.ListFilter, { action: '/laws/', label: 'Find a law', id: 'laws', submit: 'Show', primary: true, search: true, clear: { href: '/laws/', label: 'Clear' },
    fields: [{ kind: 'search', name: 'q', label: 'Find a law by title or number', value: 'licence', wide: true },
      { kind: 'select', name: 'type', label: 'Type', options: [{ value: '', label: 'All types' }, { value: 'act', label: 'Acts' }, { value: 'regulation', label: 'Regulations' }] },
      { kind: 'select', name: 'group', label: 'Group by', options: [{ value: 'type', label: 'Type of law' }, { value: 'year', label: 'Year' }] }] }));
  assert.deepEqual(shape(laws), shape(example('components/list-filter/examples/2-search.html')), 'ListFilter, with a search box');
});

test('the stories match their example', built, async () => {
  const { h, html, g } = await load();
  const pic = (src) => h('img', { className: 'ggds-story__picture', src, alt: '', width: 480, height: 320 });
  const out = html(h(g.Stories, null,
    h(g.Story, { href: '/news/coverage-in-the-north/', title: 'New masts', tag: 'News', date: { iso: '2026-10-30', label: '30 October 2026' }, summary: 'Forty towns.', picture: pic('/a.svg') }),
    h(g.Story, { href: '/news/service-restored/', title: 'Restored', tag: 'Official notice', tagClass: 'ggds-tag--warning', date: { iso: '2026-10-26', label: '26 October 2026' }, summary: 'Back to normal.' }),
    h(g.Story, { href: '/news/newsletter-may-august-2026/', title: 'Newsletter', tag: 'Publication', date: { iso: '2026-10-01', label: '1 October 2026' }, summary: 'Four months.', picture: pic('/b.svg') })));
  // React 19 puts a <link rel="preload"> before the markup for each image it renders on the server: not part of the story.
  assert.deepEqual(shape(out).filter((t) => !t.startsWith('link ')), shape(example('components/story/examples/1-news.html')), 'Stories');
});
