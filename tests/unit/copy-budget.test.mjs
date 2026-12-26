// Each pattern says what it is in few words: at most 20 on its card on the patterns page, and one sentence of at most
// 30 at the top of its own page. Measured on the built site, as people read it.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const site = fileURLToPath(new URL('../../site/', import.meta.url));
const built = { skip: !existsSync(`${site}index.html`) && 'run pnpm run build' };
const read = (page) => readFileSync(`${site}${page}`, 'utf8');
const pages = () => readdirSync(`${site}patterns`).filter((f) => f.endsWith('.html') && f !== 'index.html');

const words = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&(?:nbsp|#160);/g, ' ').trim().split(/\s+/).filter(Boolean);
const over = (list, most) => list.filter(({ text }) => words(text).length > most).map(({ name, text }) => `${name}: ${words(text).length} words (at most ${most})`);

test('a pattern’s card says what it is in at most 20 words', built, () => {
  const cards = [...read('patterns/index.html').matchAll(/<p class="docs-card__summary">([\s\S]*?)<\/p>/g)].map(([, text], i) => ({ name: `card ${i + 1}`, text }));
  assert.equal(cards.length, pages().length, 'one card for each pattern');
  assert.deepEqual(over(cards, 20), []);
});

test('a pattern’s page opens with one sentence of at most 30 words', built, () => {
  const leads = pages().map((name) => {
    const lead = read(`patterns/${name}`).match(/<\/h1>\s*<p class="ggds-lead[^"]*">([\s\S]*?)<\/p>/);
    assert.ok(lead, `${name} opens with a sentence`);
    return { name, text: lead[1] };
  });
  assert.deepEqual(over(leads, 30), []);
  assert.deepEqual(leads.filter(({ text }) => /[.!?]\s+\S/.test(text.replace(/<[^>]+>/g, ''))).map(({ name }) => name), [], 'more than one sentence');
});
