// GGDS's own text after the rework: English is the source, French is complete, and the Ghanaian languages wait
// for a speaker to check them.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const strings = (name) => JSON.parse(readFileSync(new URL(`../../packages/html/strings/${name}.json`, import.meta.url), 'utf8'));
const keys = (file) => Object.keys(file).filter((key) => !key.startsWith('$'));
const placeholders = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

test('every English text has a French one with the same placeholders', () => {
  const en = strings('en');
  const fr = strings('fr');
  for (const key of keys(en)) {
    assert.ok(typeof fr[key] === 'string' && fr[key].trim(), `fr.json is missing ${key}`);
    assert.deepEqual(placeholders(fr[key]), placeholders(en[key]), `${key}: placeholders`);
  }
});

test('the new components have their text in en.json', () => {
  const en = keys(strings('en'));
  assert.ok(en.some((key) => key.startsWith('search.')), 'no key starting search.');
  assert.ok(en.some((key) => key.startsWith('toast.')), 'no key starting toast.');
});
