// Motion and icon cards, as designed: what may move, for how long, and what an icon card shows. Written from the
// design rather than the code.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8');
const builtSite = { skip: !existsSync(join(root, 'site', 'index.html')) && 'run pnpm run build' };
const src = new URL('../../packages/css/src/', import.meta.url);
const sources = readdirSync(src, { recursive: true }).filter((file) => file.endsWith('.css'))
  .map((file) => [file, readFileSync(new URL(file, src), 'utf8')]);
const components = sources.filter(([file]) => file.startsWith('components/'));
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');
/** Every rule as { selector, body }, including the rules inside @media blocks. */
const rules = (css) => [...strip(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .map(([, selector, body]) => ({ selector: selector.trim().replace(/\s+/g, ' '), body }));
const declarations = (body, property) => [...body.matchAll(new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]+)`, 'gi'))]
  .map((match) => match[1].trim());
const declaration = (body, property) => declarations(body, property)[0];
const { homeCss } = await import('../../docs/home.mjs');
const docsHomeCss = homeCss([{ slug: 'a', shortName: 'A', accent: '#005f8f', deep: '#004466' }]);

/** Bodies of exactly matching media queries, retaining their nested rules. */
function mediaBlocks(css, query) {
  const source = strip(css);
  const blocks = [];
  for (const match of source.matchAll(/@media\s*\(([^)]+)\)\s*\{/g)) {
    if (match[1].trim().replace(/\s+/g, ' ') !== query) continue;
    const start = match.index + match[0].length;
    let depth = 1;
    let end = start;
    for (; end < source.length && depth; end++) {
      if (source[end] === '{') depth++;
      else if (source[end] === '}') depth--;
    }
    blocks.push(source.slice(start, end - 1));
  }
  return blocks;
}

// The motion group is exactly this table, with only the named deprecated aliases.
test('the motion token group matches the approved table and has no deleted names', () => {
  const tokens = JSON.parse(read('packages/tokens/tokens.json'));
  const durations = tokens.motion.duration;
  const easings = tokens.motion.easing;
  assert.deepEqual(Object.keys(durations).filter((key) => !key.startsWith('$')).sort(), ['base', 'fast', 'none', 'slow', 'stagger']);
  assert.deepEqual(Object.keys(easings).filter((key) => !key.startsWith('$')).sort(), ['enter', 'exit', 'spring', 'standard']);
  assert.deepEqual(Object.fromEntries(Object.entries(durations).filter(([key]) => !key.startsWith('$')).map(([key, token]) => [key, token.$value])), {
    fast: '120ms', base: '200ms', slow: '300ms', none: '0ms', stagger: '40ms',
  });
  for (const name of ['enter', 'standard', 'spring']) assert.deepEqual(easings[name].$value, [0.2, 0, 0, 1], name);
  assert.deepEqual(easings.exit.$value, [0.3, 0, 1, 1]);
  for (const name of ['stagger', 'standard', 'spring']) {
    const token = name === 'stagger' ? durations[name] : easings[name];
    assert.equal(token.$extensions?.ggds?.status, 'deprecated', `${name} is a deprecated alias`);
  }
  const deletedDurations = ['press', 'release', 'hover', 'change', 'enter-small', 'exit-small', 'enter', 'close', 'exit', 'ceremony'];
  const deletedEasings = ['brand', 'tray'];
  for (const name of deletedDurations) assert.ok(!Object.hasOwn(durations, name), `motion.duration.${name} is gone`);
  for (const name of deletedEasings) assert.ok(!Object.hasOwn(easings, name), `motion.easing.${name} is gone`);
});

// Deleted motion tokens are absent from component and documentation CSS.
test('no source CSS uses a deleted motion token', () => {
  const deleted = /--ggds-motion-(?:duration-(?:press|release|hover|change|enter-small|exit-small|enter|close|exit|ceremony)|easing-(?:brand|tray))\b/;
  for (const [file, css] of [...sources, ...readdirSync(join(root, 'docs', 'css')).map((file) => [`docs/css/${file}`, read(`docs/css/${file}`)]), ['docs/home.mjs homeCss()', docsHomeCss]]) {
    assert.doesNotMatch(css, deleted, file);
  }
});

// Component transition and animation durations come only from the approved tokens.
test('component durations use motion tokens, except visibility zero delays and the busy spinner', () => {
  const problems = [];
  for (const [file, css] of components) {
    for (const { selector, body } of rules(css)) {
      for (const match of body.matchAll(/(?:^|;)\s*(transition|animation)(?:-duration)?\s*:\s*([^;]+)/gi)) {
        const [, property, value] = match;
        for (const duration of value.match(/\b\d*\.?\d+m?s\b/g) ?? []) {
          const visibilityDelay = property.toLowerCase() === 'transition' && duration === '0s' && /\bvisibility\b/.test(value);
          const spinner = file === 'components/button.css' && duration === '900ms' && value.includes('ggds-button-spin');
          if (!visibilityDelay && !spinner) problems.push(`${file}: ${selector}: ${property}: ${duration}`);
        }
      }
    }
  }
  assert.deepEqual(problems, []);
});

// Pressing a component changes colour only, never its transform.
test('no active rule sets a transform', () => {
  const problems = [];
  for (const [file, css] of components) {
    for (const { selector, body } of rules(css)) {
      if (selector.includes(':active') && declaration(body, 'transform') !== undefined) problems.push(`${file}: ${selector}`);
    }
  }
  assert.deepEqual(problems, []);
});

// Scroll scenes and hero art are still, and only the busy spinner keeps its keyframes.
test('scroll effects and hero art have no load or scroll animation, and the done tick has no scale-in', () => {
  const motion = read('packages/css/src/components/motion.css');
  const hero = read('packages/css/src/components/hero.css');
  const button = read('packages/css/src/components/button.css');
  assert.doesNotMatch(motion, /@keyframes|animation-timeline|view-timeline/);
  assert.doesNotMatch(motion, /@media\s*\(prefers-reduced-motion:\s*no-preference\)/);
  assert.doesNotMatch(motion, /(?:^|;)\s*animation\s*:/m);
  assert.doesNotMatch(hero, /@keyframes/);
  assert.ok(!button.includes('ggds-button-check'), 'the done tick scale-in is gone');
  assert.ok(button.includes('ggds-button-spin'), 'the busy spinner stays');
});

// Disclosures, dialogs, toasts and the header each define their leaving easing.
test('disclosure, dialog, toast and header CSS use the exit easing', () => {
  for (const name of ['disclosure', 'dialog', 'toast', 'header']) {
    assert.match(read(`packages/css/src/components/${name}.css`), /var\(--ggds-motion-easing-exit\)/, name);
  }
});

// Accordion summaries take the link colour on hover without a background fill.
test('accordion summary hover is link-coloured with no background other than transparent', () => {
  const disclosure = read('packages/css/src/components/disclosure.css');
  const hover = rules(disclosure).find((rule) => rule.selector.includes('.ggds-accordion .ggds-disclosure__summary:hover'));
  assert.ok(hover, 'the accordion summary hover rule exists');
  assert.equal(declaration(hover.body, 'color'), 'var(--ggds-color-link)');
  for (const value of declarations(hover.body, 'background(?:-color)?')) assert.match(value, /^transparent(?:\s*!important)?$/);
});

// Icon cards have their arrow and watermark, with touch and forced-colour fallbacks.
test('icon card CSS has the arrow and the watermark, and what touch screens and forced colours get', () => {
  const card = read('packages/css/src/components/card.css');
  const cardRules = rules(card);
  assert.ok(cardRules.some((rule) => rule.selector.includes('.ggds-card__arrow')), 'arrow rule');
  assert.ok(cardRules.some((rule) => rule.selector.includes('.ggds-card__mark')), 'watermark rule');
  const touch = mediaBlocks(card, 'hover: none').flatMap(rules);
  const touchArrow = touch.find((rule) => rule.selector.includes('.ggds-card__arrow'));
  const touchMark = touch.find((rule) => rule.selector.includes('.ggds-card__mark'));
  assert.equal(touchArrow && declaration(touchArrow.body, 'opacity'), '1');
  assert.equal(touchMark && declaration(touchMark.body, 'display'), 'none');
  const forced = mediaBlocks(card, 'forced-colors: active').flatMap(rules);
  const forcedMark = forced.find((rule) => rule.selector.includes('.ggds-card__mark'));
  assert.equal(forcedMark && declaration(forcedMark.body, 'display'), 'none');
});

// Every built icon card has one hidden arrow and one hidden watermark span.
test('every icon card in the example has exactly one arrow and one watermark', builtSite, () => {
  const html = read('site/examples/card/3-icons.html');
  const cards = (html.match(/<li\b[^>]*>[\s\S]*?<\/li>/g) ?? [])
    .filter((card) => /<li\b[^>]*class=["'][^"']*\bggds-card--icon\b/.test(card));
  assert.ok(cards.length > 0, 'the example has icon cards');
  for (const [index, card] of cards.entries()) {
    assert.equal((card.match(/\bggds-card__arrow\b/g) ?? []).length, 1, `card ${index + 1}: one arrow`);
    assert.equal((card.match(/<svg\b(?=[^>]*class=["'][^"']*\bggds-card__arrow\b)(?=[^>]*aria-hidden=["']true["'])[^>]*>/g) ?? []).length, 1, `card ${index + 1}: hidden arrow`);
    assert.equal((card.match(/\bggds-card__mark\b/g) ?? []).length, 1, `card ${index + 1}: one watermark`);
    assert.equal((card.match(/<span\b(?=[^>]*class=["'][^"']*\bggds-card__mark\b)(?=[^>]*aria-hidden=["']true["'])[^>]*>/g) ?? []).length, 1, `card ${index + 1}: hidden watermark span`);
  }
});

// Scroll effects guidance says its compatibility classes no longer move anything.
test('Scroll effects guidance describes the still compatibility classes', () => {
  const guidance = read('packages/html/components/motion/guidance.html');
  const text = guidance.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(text, /once moved things as people scrolled/);
  assert.match(text, /still work and show everything in place/);
});
