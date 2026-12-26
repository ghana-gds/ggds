// The documentation's search (docs/search.js, docs/search-index.mjs), run in Node on the built index: letter folding,
// corrections, questions, and what the index leaves out. The browser side is in tests/browser/search.spec.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fold, prepare, search, correctedNote } from '../../docs/search.js';

const site = fileURLToPath(new URL('../../site', import.meta.url));
const built = existsSync(join(site, 'assets', 'search-titles.json'));
const read = (f) => JSON.parse(readFileSync(join(site, 'assets', f), 'utf8'));
const titles = built ? read('search-titles.json') : null;
const full = built ? prepare(titles, read('search-index.json')) : null;
const first = (items, q) => search(items, q)[0]?.e.u;

test('Ghanaian letters fold to their Latin neighbours, and marks and case go', () => {
  const pairs = { ɛ: 'e', ɔ: 'o', ŋ: 'n', ɖ: 'd', ƒ: 'f', ɣ: 'g', ʋ: 'v', ʒ: 'z', ɓ: 'b', ɗ: 'd', ƙ: 'k', ƴ: 'y', '₵': 'c', Ɛ: 'e', Ɔ: 'o', Ŋ: 'n' };
  for (const [from, to] of Object.entries(pairs)) assert.equal(fold(from).f, to, from);
  assert.equal(fold('Eʋegbe').f, 'evegbe');
  assert.equal(fold('Gã').f, 'ga');
  assert.equal(fold('Côte').f, 'cote');
  // Each folded character remembers where it came from, so a match is marked on the original letters.
  assert.deepEqual(fold('ã b').map, [0, 1, 2]);
});

test('a single letter matches only where it stands alone', () => {
  const items = prepare({ v: '1', syn: {}, pages: [
    ['Letters', 'letters.html', 'Guidance', 'The letters ɛ, ɔ and ŋ.', []],
    ['Words', 'words.html', 'Guidance', 'A word with ɔx inside it.', []],
  ] });
  assert.deepEqual(search(items, 'ɔ').map((r) => r.e.u), ['letters.html']);
  assert.deepEqual(search(items, 'Ɔ').map((r) => r.e.u), ['letters.html']);
});

test('the built index: Evegbe finds Eʋegbe, Ga finds Gã, and both spellings give the same results', { skip: !built && 'build the site first' }, () => {
  assert.equal(first(full, 'Evegbe'), first(full, 'Eʋegbe'));
  assert.ok(search(full, 'Evegbe').some((r) => r.e.u === 'get-started/developers.html#languages'), 'Evegbe finds the languages table');
  // The same pages; the exact spelling comes first among them.
  const urls = (q) => search(full, q).map((r) => r.e.u).sort();
  assert.deepEqual(urls('Ga'), urls('Gã'));
});

test('a misspelt word is corrected, and says so', { skip: !built && 'build the site first' }, () => {
  const res = search(full, 'buton');
  assert.deepEqual(res.corrected, [['buton', 'button']]);
  assert.equal(res[0].e.u, 'components/button.html');
  assert.equal(correctedNote(res, 'buton'), 'Nothing found for ‘buton’. Showing results for ‘button’. ');
  assert.deepEqual(search(full, 'tabel').corrected, [['tabel', 'table']]);
  // Short words must be right: three letters are never corrected.
  assert.deepEqual(search(full, 'tba').corrected, []);
  // Two edits for long words.
  assert.deepEqual(search(full, 'accesibilty').corrected, [['accesibilty', 'accessibility']]);
});

test('a question finds its page, and a section title outranks a mention', { skip: !built && 'build the site first' }, () => {
  assert.equal(first(full, 'how do I start'), 'get-started.html');
  assert.equal(first(full, 'error summary'), 'components/error-summary.html');
});

test('the index holds the pages\' own words, not controls or the frame around them', { skip: !built && 'build the site first' }, () => {
  const body = read('search-index.json');
  assert.equal(body.v, titles.v, 'both levels come from the same build');
  assert.equal(body.x.length, titles.pages.reduce((n, p) => n + 1 + p[4].length, 0), 'one text for each page and section');
  const all = body.x.join('\n');
  for (const control of ['Copy code', 'Wrap lines', 'Phone, 390 px', 'Something wrong, unclear or missing?', 'Back to top']) {
    assert.ok(!all.includes(control), `the index has "${control}"`);
  }
  const urls = titles.pages.map((p) => p[1]);
  assert.ok(!urls.includes('search.html') && !urls.some((u) => /^(examples|starter)\//.test(u)), 'no search page, examples or starter pages');
  assert.ok(!urls.includes('showcase/pay.html'), 'no made-up service screens');
  // Every indexed page is listed on the search page, for browsers without JavaScript.
  const page = readFileSync(join(site, 'search.html'), 'utf8');
  for (const u of urls) assert.ok(page.includes(`<li><a href="${u}">`), `search.html lists ${u}`);
});
