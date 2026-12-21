// The four approved boards (DESIGN-FIDELITY.md sections 8 to 13), written from the design rather than the old code.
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

// DESIGN-FIDELITY.md 9: the motion group is exactly the approved table, with only the named deprecated aliases.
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

// DESIGN-FIDELITY.md 9: deleted motion tokens are absent from component and documentation CSS.
test('no source CSS uses a deleted motion token', () => {
  const deleted = /--ggds-motion-(?:duration-(?:press|release|hover|change|enter-small|exit-small|enter|close|exit|ceremony)|easing-(?:brand|tray))\b/;
  for (const [file, css] of [...sources, ['docs/docs.css', read('docs/docs.css')], ['docs/home.mjs homeCss()', docsHomeCss]]) {
    assert.doesNotMatch(css, deleted, file);
  }
});

// DESIGN-FIDELITY.md 9: component transition and animation durations come only from the approved tokens.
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

// DESIGN-FIDELITY.md 9: pressing a component changes colour only, never its transform.
test('no active rule sets a transform', () => {
  const problems = [];
  for (const [file, css] of components) {
    for (const { selector, body } of rules(css)) {
      if (selector.includes(':active') && declaration(body, 'transform') !== undefined) problems.push(`${file}: ${selector}`);
    }
  }
  assert.deepEqual(problems, []);
});

// DESIGN-FIDELITY.md 9: scroll scenes and hero art are still, and only the busy spinner keeps its keyframes.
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

// DESIGN-FIDELITY.md 9: disclosures, dialogs, toasts and the header each define their leaving easing.
test('disclosure, dialog, toast and header CSS use the exit easing', () => {
  for (const name of ['disclosure', 'dialog', 'toast', 'header']) {
    assert.match(read(`packages/css/src/components/${name}.css`), /var\(--ggds-motion-easing-exit\)/, name);
  }
});

// DESIGN-FIDELITY.md 12: accordion summaries take the link colour on hover without a background fill.
test('accordion summary hover is link-coloured with no background other than transparent', () => {
  const disclosure = read('packages/css/src/components/disclosure.css');
  const hover = rules(disclosure).find((rule) => rule.selector.includes('.ggds-accordion .ggds-disclosure__summary:hover'));
  assert.ok(hover, 'the accordion summary hover rule exists');
  assert.equal(declaration(hover.body, 'color'), 'var(--ggds-color-link)');
  for (const value of declarations(hover.body, 'background(?:-color)?')) assert.match(value, /^transparent(?:\s*!important)?$/);
});

// DESIGN-FIDELITY.md 10: icon cards have their arrow and watermark, with touch and forced-colour fallbacks.
test('icon card CSS and built pattern markup implement option A', () => {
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

// DESIGN-FIDELITY.md 10: every built icon card has one hidden arrow and one hidden watermark span.
test('every built patterns-index icon card has exactly one arrow and one watermark', builtSite, () => {
  const html = read('site/patterns/index.html');
  const cards = (html.match(/<li\b[^>]*>[\s\S]*?<\/li>/g) ?? [])
    .filter((card) => /<li\b[^>]*class=["'][^"']*\bggds-card--icon\b/.test(card));
  assert.ok(cards.length > 0, 'the patterns index has icon cards');
  for (const [index, card] of cards.entries()) {
    assert.equal((card.match(/\bggds-card__arrow\b/g) ?? []).length, 1, `card ${index + 1}: one arrow`);
    assert.equal((card.match(/<svg\b(?=[^>]*class=["'][^"']*\bggds-card__arrow\b)(?=[^>]*aria-hidden=["']true["'])[^>]*>/g) ?? []).length, 1, `card ${index + 1}: hidden arrow`);
    assert.equal((card.match(/\bggds-card__mark\b/g) ?? []).length, 1, `card ${index + 1}: one watermark`);
    assert.equal((card.match(/<span\b(?=[^>]*class=["'][^"']*\bggds-card__mark\b)(?=[^>]*aria-hidden=["']true["'])[^>]*>/g) ?? []).length, 1, `card ${index + 1}: hidden watermark span`);
  }
});

// DESIGN-FIDELITY.md 12: the built homepage has four native disclosures, only the first open, and no Show all.
test('the homepage What is GGDS section is the approved accordion', builtSite, () => {
  const html = read('site/index.html');
  const section = /<section\b(?=[^>]*aria-labelledby=["']what-h["'])[^>]*>([\s\S]*?)<\/section>/.exec(html)?.[1];
  assert.ok(section, 'the What is GGDS section exists');
  assert.equal((section.match(/<div\b[^>]*class=["'][^"']*\bggds-accordion\b/g) ?? []).length, 1);
  const details = [...section.matchAll(/<details\b([^>]*)>/g)];
  assert.equal(details.length, 4);
  assert.deepEqual(details.map((match) => /\bopen(?:\s|=|$)/.test(match[1])), [true, false, false, false]);
  assert.ok(!html.includes('ggds-accordion__show-all'), 'there is no Show all button');
  assert.equal((section.match(/<span\b(?=[^>]*class=["'][^"']*\bhome-what__more\b)[^>]*>/g) ?? []).length, 1);
  assert.ok(!html.includes('docs-facts--home') && !docsHomeCss.includes('docs-facts--home'), 'the old homepage facts are gone');
});

// DESIGN-FIDELITY.md 9: Foundations states the 120–300 ms rule and no longer links to Scroll effects as a feature.
test('the Foundations motion section has the new durations and no Scroll effects link', builtSite, () => {
  const path = ['site/foundations.html', 'site/foundations/index.html'].find((file) => existsSync(join(root, file)));
  assert.ok(path, 'the built Foundations page exists');
  const html = read(path);
  const heading = /<h2\b[^>]*>\s*Motion\s*<\/h2>/i.exec(html);
  assert.ok(heading, 'the Motion h2 exists');
  const start = heading.index;
  const next = html.indexOf('<h2', start + heading[0].length);
  const end = next > 0 ? next : html.length;
  const section = html.slice(start, end);
  assert.doesNotMatch(section, /href=["'][^"']*components\/motion\.html/);
  assert.match(section, /\b120\b/);
  assert.match(section, /\b300\b/);
});

// DESIGN-FIDELITY.md 9: Scroll effects guidance says its compatibility classes no longer move anything.
test('Scroll effects guidance describes the still compatibility classes', () => {
  const guidance = read('packages/html/components/motion/guidance.html');
  const text = guidance.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  assert.match(text, /GGDS no longer (animates|moves)[^.]*scroll/i);
  assert.match(text, /classes[^.]*show everything in place/i);
});
