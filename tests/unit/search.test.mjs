// The documentation's search (docs/search.js, docs/search-index.mjs), run in Node on the built index: letter folding,
// corrections, questions, and what the index leaves out. The browser side is in tests/browser/search.spec.ts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fold, prepare, search, correctedNote, partialNote } from '../../docs/search.js';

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

test('a correction prefers a word in headings and beside the other words ("mobile mony" is mobile money)', { skip: !built && 'build the site first' }, () => {
  const pay = (res) => res.some((r) => r.e.u.startsWith('patterns/take-a-payment.html'));
  const two = search(full, 'mobile mony');
  assert.deepEqual(two.corrected, [['mony', 'money']]);
  assert.ok(pay(two), 'Take a payment is among the results');
  assert.deepEqual(search(full, 'mony').corrected, [['mony', 'money']]);
  const long = search(full, 'how to take a mobile mony payment');
  assert.deepEqual(long.corrected, [['mony', 'money']]);
  assert.ok(pay(long), 'Take a payment is among the results');
  assert.equal(long[0].e.u.split('#')[0], 'patterns/take-a-payment.html');
  // The ones that already worked still do.
  for (const [q, typed, used] of [['paymnt', 'paymnt', 'payment'], ['paymnet', 'paymnet', 'payment'], ['text imput', 'imput', 'input']]) {
    assert.deepEqual(search(full, q).corrected, [[typed, used]], q);
  }
  assert.ok(search(full, 'mobil money').some((r) => r.e.u.startsWith('patterns/take-a-payment.html')));
});

test('several words that no entry has together show the entries with most of them, and say so', { skip: !built && 'build the site first' }, () => {
  const res = search(full, 'error summary zzqq');
  assert.equal(res.partial, true);
  assert.equal(res[0].e.u, 'components/error-summary.html');
  assert.equal(partialNote(res), 'No page has every word. These have most of them. ');
  // Words that match nothing at all still find nothing, and one word is never partial.
  assert.equal(search(full, 'zzqq xxyy').length, 0);
  assert.equal(search(full, 'zzqqxx').length, 0);
  assert.equal(partialNote(search(full, 'error summary')), '');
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

test('the built index: the region sources are found by their region headings, without their citations', { skip: !built && 'build the site first' }, () => {
  const body = read('search-index.json').x;
  const sections = titles.pages.find((p) => p[1] === 'region-sources.html')[4];
  assert.equal(sections.length, 16, 'a heading for each region');
  assert.ok(full.filter((r) => r.e.u.startsWith('region-sources.html#')).every((r) => !r.e.x), 'no citation text in the second level');
  assert.equal(body.length, full.length);
  assert.equal(first(full, 'Ashanti'), 'region-sources.html#sources-ashanti');
});
