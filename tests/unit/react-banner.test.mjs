// @ggds/react's banner lists the site's languages beside "How to tell" as its component example does (element by
// element, the classes and the attributes that carry meaning), as react.test.mjs checks the other parts.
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

const KEEP = ['class', 'href', 'id', 'aria-label', 'aria-current', 'aria-hidden', 'aria-controls', 'aria-labelledby', 'aria-describedby', 'aria-invalid', 'aria-expanded', 'role', 'type', 'for', 'name', 'value', 'hidden', 'autocomplete', 'tabindex', 'lang', 'hreflang'];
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


const LANGS = [{ code: 'en', href: '/' }, { code: 'fr', href: '/fr/' }];

test('the React banner puts the site\'s languages beside "How to tell", as its example does', built, async () => {
  const { html, h, g } = await load();
  const ex = shape(example('components/banner/examples/3-languages.html').split('-->').slice(1).join('-->'));
  const got = shape(html(h(g.Banner, { official: true, shortName: 'EA', host: 'example.gov.gh', languages: LANGS, current: 'en' })));
  assert.deepEqual(got.slice(0, 3), ex.slice(0, 3), 'the section, its row and the details');
  const nav = (s) => s.slice(s.findIndex((x) => x.startsWith('nav ')));
  assert.deepEqual(nav(got), nav(ex), 'the languages, English marked current');
  const fr = html(h(g.Banner, { official: true, shortName: 'EA', host: 'example.gov.gh', languages: LANGS, current: 'fr', strings: { 'languageSwitcher.label': 'Choisir une langue' } }));
  assert.match(fr, /aria-label="Choisir une langue"/);
  assert.doesNotMatch(html(h(g.Banner, { shortName: 'EA', host: 'example.gov.gh' })), /ggds-banner__row|ggds-language-switcher/, 'no row without languages');
});

test('the React banner names the institution as a sentence does, in English and in French', built, async () => {
  const { html, h, g } = await load();
  const en = html(h(g.Banner, { shortName: 'NCA', host: '' }));
  assert.match(en, /This copy is not the NCA’s official website/);
  assert.match(en, /The NCA has not confirmed its official address yet\./);
  const fr = html(h(g.Banner, { shortName: 'NCA', theShortName: 'la NCA', host: 'nca.gov.gh', current: 'fr', strings: g.stringsFor('fr') }));
  assert.match(fr, /Cette copie n’est pas le site officiel publié par la NCA/);
  assert.match(fr, /La NCA a pour site officiel <strong>nca\.gov\.gh<\/strong>\./);
});
