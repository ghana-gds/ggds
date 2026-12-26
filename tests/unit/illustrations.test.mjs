// The illustration rules from docs/illustrations/ILLUSTRATION_BRIEF.md, checked on every drawing, so an illustrator's
// pull request gets the same answer a reviewer would give: grid, line style, the one gold accent, size, and nothing
// that breaks the draw-on animation, forced colours or a strict Content Security Policy.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const dir = process.env.GGDS_ILLUSTRATIONS ?? join(import.meta.dirname, '..', '..', 'docs', 'illustrations');
const KINDS = {
  spots: { viewBox: '0 0 96 96', budget: 3 * 1024 },
  regions: { viewBox: '0 0 160 120', budget: 700 },
  scenes: { viewBox: '0 0 360 240', budget: 8 * 1024 },
};
const ACCENT = '#fcd116';
// illus, illus-region and illus-scene on the root; fill classes illus-a (accent), -t (tint), -g (ground), -h (hair),
// -s, -s1, -s2, -s3 (skin); illus-l and illus-l-* mark the line groups of a scene, in drawing order.
const CLASS = /^illus(-region|-scene|-[atgh]|-s[123]?|-l(-[atghs][123]?)?)?$/;
const ELEMENTS = new Set(['svg', 'g', 'path']);
const ROOT = { fill: 'none', stroke: 'currentColor', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };

const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([a-zA-Z:-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
const drawings = Object.keys(KINDS).flatMap((kind) => {
  const d = join(dir, kind);
  return existsSync(d) ? readdirSync(d).filter((f) => f.endsWith('.svg')).sort().map((f) => ({ kind, file: f, svg: readFileSync(join(d, f), 'utf8') })) : [];
});

test('the illustrations folder holds drawings', { skip: !existsSync(dir) && 'no docs/illustrations yet' }, () => {
  assert.ok(drawings.length > 0, `no SVG files under ${dir}/{spots,regions,scenes}`);
});

for (const { kind, file, svg } of drawings) {
  const name = `${kind}/${file}`;
  test(`${name} follows the illustration brief`, () => {
    assert.match(file, /^[a-z0-9]+(-[a-z0-9]+)*\.svg$/, 'file names are lower case and hyphenated');

    const tags = [...svg.matchAll(/<([a-zA-Z]+)([^>]*)>/g)].map((m) => ({ el: m[1], a: attrs(m[2]) }));
    for (const { el } of tags) assert.ok(ELEMENTS.has(el), `<${el}> is not allowed: use only <svg>, <g> and <path> (no text, images, filters, masks, gradients or scripts)`);
    assert.doesNotMatch(svg, /\bstyle=|\bon[a-z]+=|href=|<!DOCTYPE|<\?xml|<!--/i, 'no style attributes, event handlers, links, doctype or editor comments');

    const root = tags[0];
    assert.equal(root.el, 'svg', 'the file starts with <svg>');
    assert.equal(root.a.xmlns, 'http://www.w3.org/2000/svg');
    assert.equal(root.a.viewBox, KINDS[kind].viewBox, `${kind} are drawn on the ${KINDS[kind].viewBox} grid`);
    for (const [k, v] of Object.entries(ROOT)) assert.equal(root.a[k], v, `the root sets ${k}="${v}"`);
    assert.ok((root.a.class ?? '').split(' ').includes('illus'), 'the root has class "illus"');

    let accents = 0;
    for (const { el, a } of tags) {
      for (const c of (a.class ?? '').split(' ').filter(Boolean)) assert.match(c, CLASS, `unknown class "${c}": see the brief's list of fill classes`);
      if (el !== 'path') continue;
      assert.ok(a.d, 'every path has a d attribute');
      assert.ok(!a.transform, 'no transforms: bake them into the path');
      const filled = a.stroke === 'none';
      const limb = /\billus-l-[atghs]/.test(a.class ?? '');
      if (limb) {
        // A scene's thick coloured stroke (an arm in a skin tone, a ground knockout): shape, not line work, so it is
        // shown at once rather than drawn on, and keeps its own fallback colour.
        assert.ok(a.stroke && a.stroke !== 'currentColor', 'a coloured stroke (illus-l-*) carries its fallback colour');
      } else if (filled) {
        assert.ok(a.class && /\billus-[atghls]/.test(a.class), 'a filled shape names its fill class (illus-a, illus-t, illus-g, illus-h or a skin tone)');
        assert.ok(a.fill && a.fill !== 'none', 'a filled shape carries its fallback colour, so it works as an <img>');
      } else {
        assert.equal(a.pathLength, '1', 'every stroked path has pathLength="1", for the draw-on animation');
        assert.ok(!a.stroke || a.stroke === 'currentColor', 'lines use currentColor, so they follow the text colour and forced colours');
      }
      if ((a.class ?? '').split(' ').includes('illus-a')) {
        accents += 1;
        assert.equal(a.fill?.toLowerCase(), ACCENT, `the accent is Ghana gold ${ACCENT}`);
        assert.equal(a.stroke, 'none', 'the accent is a fill with no stroke');
      }
    }
    assert.equal(accents, 1, 'exactly one gold accent per drawing');
    const accentAt = svg.indexOf('illus-a'), firstLine = svg.indexOf('pathLength');
    assert.ok(accentAt < firstLine, 'the accent comes first, so the lines draw over it');

    const gz = gzipSync(svg, { level: 9 }).length;
    assert.ok(gz <= KINDS[kind].budget, `${gz} B gzipped, over the ${KINDS[kind].budget} B budget for ${kind}`);
  });
}
