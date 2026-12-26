// Agent-readable documentation: a Markdown copy of every component and pattern page, llms.txt (llmstxt.org) and
// ggds-reference.json. Everything is made from the same objects the documentation pages are made from
// (docs/build.mjs), so the words, classes and example HTML cannot drift from the site. No dependencies.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { codeBlock, htmlToMarkdown } from './markdown.mjs';

export const SITE_URL = 'https://ghana-gds.github.io/ggds/';
const REPO_URL = 'https://github.com/ghana-gds/ggds';
const abs = (path = '') => new URL(path.replace(/^\/+/, ''), SITE_URL).href;

/** Whether a component's component.json says its script is needed (the rule the components index uses). */
const needsJs = (c) => c.ref.javascript != null && !/^Optional/.test(c.ref.javascript);
const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
/** Text in a Markdown table cell. */
const cell = (s) => clean(s).replace(/\|/g, '\\|');
const codeCell = (s) => `\`${clean(s).replace(/`/g, '')}\``;
/** A title in a Markdown link. */
const linkText = (s) => clean(s).replace(/([\\[\]])/g, '\\$1');

/** The HTML of an example, exactly as the documentation's code block shows it (the docs build uses this too). */
export const exampleHtmlForCode = (e) => (e.states ? e.body.replace(/ docs-state-focus/g, '').replace(/<p class="docs-state-label">[^<]*<\/p>\n/g, '') : e.body);
const exampleHtml = exampleHtmlForCode;

const stripLead = (html) => html.replace(/^\s*<p class="ggds-lead">[\s\S]*?<\/p>\s*/, '');

/**
 * Address for a link inside a component's or pattern's guidance. Links to other components and patterns point at
 * their Markdown copies; links with a fragment, other documentation pages and outside addresses are left as they are.
 */
function guidanceLink(kind, href, components, patterns) {
  if (/^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(href)) return href;
  if (href.includes('#')) return href;
  let m;
  if ((m = href.match(/^([a-z0-9-]+)\.html$/))) {
    if (kind === 'components' && components.has(m[1])) return `${m[1]}.md`;
    if (kind === 'patterns' && patterns.has(m[1])) return `${m[1]}.md`;
    return href;
  }
  if ((m = href.match(/^(?:\.\.\/)?components\/([a-z0-9-]+)\.html$/)) && components.has(m[1])) return `../components/${m[1]}.md`;
  if ((m = href.match(/^(?:\.\.\/)?patterns\/([a-z0-9-]+)\.html$/)) && patterns.has(m[1])) return `${kind === 'patterns' ? '' : '../patterns/'}${m[1]}.md`;
  return href;
}

function guidanceMarkdown(kind, html, components, patterns, name) {
  return htmlToMarkdown(stripLead(html), {
    resolveHref: (href) => guidanceLink(kind, href, components, patterns),
    where: `${kind}/${name}`,
  }).trim();
}

function componentMarkdown(c, ctx) {
  const { components, patterns } = ctx;
  const out = [`# ${c.name}`, ''];
  if (c.summary) out.push(`> ${c.summary}`, '');
  out.push(
    `- **Group:** ${c.group}`,
    `- **Status:** ${c.status}`,
    `- **JavaScript:** ${c.ref.javascript ?? 'Not needed'}`,
  );
  if (c.related.length) out.push(`- **Related:** ${c.related.map((r) => `[${linkText(ctx.componentName(r))}](${r}.md)`).join(', ')}`);
  out.push('', `Documentation (HTML): ${abs(`components/${c.slug}.html`)}`, '');
  const guidance = guidanceMarkdown('components', c.guidance, components, patterns, c.slug);
  if (guidance) out.push(guidance, '');
  if (c.ref.classes.length) {
    out.push('## Classes', '', '| Class | What it does |', '| --- | --- |');
    for (const [name, description] of c.ref.classes) out.push(`| ${codeCell(name)} | ${cell(description)} |`);
    out.push('');
  }
  if (c.ref.states.length) {
    out.push('## States', '', '| State | What it does |', '| --- | --- |');
    for (const [name, description] of c.ref.states) out.push(`| ${codeCell(name)} | ${cell(description)} |`);
    out.push('');
  }
  out.push('## Examples', '');
  for (const e of c.examples) out.push(`### ${e.title}`, '', codeBlock(exampleHtml(e), 'html'), '');
  return `${out.join('\n').replace(/\n+$/, '')}\n`;
}

function patternMarkdown(p, ctx) {
  const { components, patterns, patternNeedsJs } = ctx;
  const out = [`# ${p.name}`, ''];
  if (p.summary) out.push(`> ${p.summary}`, '');
  out.push(
    `- **Components:** ${p.uses.map((u) => `[${linkText(ctx.componentName(u))}](../components/${u}.md)`).join(', ')}`,
    `- **JavaScript:** ${patternNeedsJs(p) ? `Needed for ${p.uses.filter((u) => needsJs(ctx.component(u))).map((u) => ctx.componentName(u).toLowerCase()).join(', ')}` : 'Not needed'}`,
    `- **Examples:** ${p.examples.length}`,
    '',
    `Documentation (HTML): ${abs(`patterns/${p.slug}.html`)}`,
    '',
  );
  const guidance = guidanceMarkdown('patterns', p.guidance, components, patterns, p.slug);
  if (guidance) out.push(guidance, '');
  out.push('## Examples', '');
  for (const e of p.examples) out.push(`### ${e.title}`, '', codeBlock(exampleHtml(e), 'html'), '');
  return `${out.join('\n').replace(/\n+$/, '')}\n`;
}

const pair = ([name, description]) => ({ name, description: clean(description) });

function referenceJson({ version, components, patterns, ctx }) {
  return {
    name: 'GGDS',
    fullName: 'Ghana Government Design System',
    description: 'Shared components, design tokens and guidance for Government of Ghana websites and services: plain HTML and CSS, optional JavaScript, works without JavaScript and under a strict Content Security Policy.',
    version,
    url: SITE_URL,
    repository: REPO_URL,
    llms: abs('llms.txt'),
    markdown: 'Every component and pattern page has this Markdown copy at the same address with .md in place of .html.',
    commands: {
      create: 'npx @ggds/create [--from ggds-site.json] [--stack html|next|astro|django]',
      check: 'npx @ggds/check <address or folder> [--json]',
    },
    docs: {
      getStarted: abs('get-started.html'),
      developers: abs('get-started/developers.html'),
      designers: abs('get-started/designers.html'),
      content: abs('get-started/content.html'),
      tutorial: abs('get-started/tutorial.html'),
      foundations: abs('foundations.html'),
      themes: abs('themes.html'),
      icons: abs('icons.html'),
      components: abs('components/index.html'),
      patterns: abs('patterns/index.html'),
    },
    files: {
      websiteSettingsSchema: abs('ggds-site.schema.json'),
    },
    components: components.map((c) => ({
      slug: c.slug,
      name: c.name,
      summary: c.summary,
      group: c.group,
      status: c.status,
      javascript: c.ref.javascript,
      needsJavaScript: needsJs(c),
      classes: c.ref.classes.map(pair),
      states: c.ref.states.map(pair),
      related: c.related,
      frameworks: { astro: c.ref.astro, django: c.ref.django },
      documentation: abs(`components/${c.slug}.html`),
      markdown: abs(`components/${c.slug}.md`),
      examples: c.examples.map((e) => ({ slug: e.slug, title: e.title, html: exampleHtml(e) })),
    })),
    patterns: patterns.map((p) => ({
      slug: p.slug,
      name: p.name,
      summary: p.summary,
      components: p.uses,
      needsJavaScript: ctx.patternNeedsJs(p),
      documentation: abs(`patterns/${p.slug}.html`),
      markdown: abs(`patterns/${p.slug}.md`),
      examples: p.examples.map((e) => ({ slug: e.slug, title: e.title, html: exampleHtml(e) })),
    })),
  };
}

function llmsTxt({ version, components, patterns, pages }) {
  const item = (title, url, note) => `- [${linkText(title)}](${url})${note ? `: ${clean(note)}` : ''}`;
  const lines = [
    '# GGDS: Ghana Government Design System',
    '',
    '> GGDS is the shared way to build Government of Ghana websites and services: accessible HTML, CSS, design tokens and optional JavaScript for plain HTML or any framework. Every component works without JavaScript, under a strict Content Security Policy, and is tested to WCAG 2.2 AA.',
    '',
    `Version ${version}. Documentation: ${SITE_URL} · Source: ${REPO_URL}`,
    '',
    'Every component and pattern below links to its Markdown page: the guidance, the classes, and the HTML of every example to copy. Each Markdown page also links to its live HTML page. The same information is in `ggds-reference.json`, as JSON.',
    '',
    '## Start here',
    '',
    item('Get started', abs('get-started.html'), 'load GGDS on a page in one minute, or install it'),
    item('For developers', abs('get-started/developers.html'), 'HTML, React and Next.js, Astro, Django, WordPress and other setups'),
    item('Tutorial', abs('get-started/tutorial.html'), 'build a page and a sign-in form, step by step'),
    item('For AI agents', abs('agents.html'), 'the files to read, how to make and check a website, and the rules to keep'),
    item('Components', abs('components/index.html'), `all ${components.length} components, with live examples`),
    item('Patterns', abs('patterns/index.html'), `all ${patterns.length} tasks put together from components`),
    item('Make your website', abs('builder.html'), 'make a complete government website from your institution’s details'),
    item('Check a website', 'https://www.npmjs.com/package/@ggds/check', '`npx @ggds/check <address or folder> --json` checks a website before it goes live'),
    '',
    '## Components',
    '',
    ...components.map((c) => item(c.name, abs(`components/${c.slug}.md`), c.summary)),
    '',
    '## Patterns',
    '',
    ...patterns.map((p) => item(p.name, abs(`patterns/${p.slug}.md`), p.summary)),
    '',
    '## Guidance and standards',
    '',
  ];
  const listed = new Set(['index.html', 'components/index.html', 'patterns/index.html']);
  const other = pages
    .filter((p) => !['Components', 'Patterns'].includes(p.c) && !listed.has(p.url) && !/^agencies\/(?!index\.html$)/.test(p.url))
    .sort((a, b) => a.title.localeCompare(b.title) || a.url.localeCompare(b.url));
  for (const p of other) lines.push(item(p.title, abs(p.url)));
  lines.push(
    '',
    '## Machine-readable',
    '',
    item('GGDS reference JSON', abs('ggds-reference.json'), 'every component and pattern with its classes, states, guidance link and example HTML, plus links to tokens, themes, icons and the starter'),
    item('Website settings schema', abs('ggds-site.schema.json'), 'JSON Schema for ggds-site.json, the settings `npx @ggds/create --from` builds a website from'),
    item('Search index', abs('assets/search-index.json'), 'the full text of every documentation page and section, for search'),
    item('Icons catalogue', abs('icons.html'), 'every icon, its name and where to find it; see also `@ggds/icons`'),
    '',
  );
  return `${lines.join('\n').replace(/\n+$/, '')}\n`;
}

/** Writes the Markdown pages, llms.txt and ggds-reference.json into the built site. */
export function writeAgentFiles({ site, version, components, patterns, pages }) {
  const bySlug = new Map(components.map((c) => [c.slug, c]));
  const patternSlugs = new Set(patterns.map((p) => p.slug));
  const ctx = {
    components: new Set(bySlug.keys()),
    patterns: patternSlugs,
    component: (slug) => bySlug.get(slug),
    componentName: (slug) => bySlug.get(slug)?.name ?? slug,
    patternNeedsJs: (p) => p.uses.some((u) => needsJs(bySlug.get(u))),
  };
  mkdirSync(join(site, 'components'), { recursive: true });
  mkdirSync(join(site, 'patterns'), { recursive: true });
  for (const c of components) writeFileSync(join(site, 'components', `${c.slug}.md`), componentMarkdown(c, ctx));
  for (const p of patterns) writeFileSync(join(site, 'patterns', `${p.slug}.md`), patternMarkdown(p, ctx));
  writeFileSync(join(site, 'ggds-reference.json'), `${JSON.stringify(referenceJson({ version, components, patterns, ctx }), null, 2)}\n`);
  writeFileSync(join(site, 'llms.txt'), llmsTxt({ version, components, patterns, pages }));
}
