// The roadmap to 1.0 (docs/roadmap.mjs): every piece of work has a known state and owner, and versions are in order.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ROADMAP, STATES, WHO } from '../../docs/roadmap.mjs';

const versions = ROADMAP.map((v) => ({ ...v, work: v.work({ components: 1, patterns: 1, clauses: 1 }) }));

test('every piece of work has a known state, someone who does it, and an explanation', () => {
  for (const v of versions) {
    assert.ok(v.when && v.goal && v.about, v.version);
    assert.equal(v.slug, `v${v.version.replaceAll('.', '-')}`);
    for (const [title, state, who, how] of v.work) {
      assert.ok(STATES[state], `${title}: ${state}`);
      assert.ok(who.length && who.every((w) => WHO[w]), `${title}: who`);
      assert.ok(how, `${title}: how`);
    }
  }
});

test('a released version has nothing left to do, released versions come first, and the last is 1.0', () => {
  for (const v of versions.filter((x) => x.released)) assert.ok(v.work.every(([, s]) => s === 'done'), v.version);
  const first = versions.findIndex((v) => !v.released);
  assert.ok(first > 0 && versions.slice(first).every((v) => !v.released));
  assert.equal(versions.at(-1).version, '1.0');
});

test('the version of the packages is marked as released on the roadmap', () => {
  const { version } = JSON.parse(readFileSync(new URL('../../packages/css/package.json', import.meta.url), 'utf8'));
  assert.ok(versions.some((v) => v.released && v.version === version), `${version} is out: mark it released in docs/roadmap.mjs`);
});
