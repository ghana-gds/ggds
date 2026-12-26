// Small live previews of GGDS components for the documentation's index pages (0.6.2): the real markup of a component's
// first example, shown at a small scale on its card. docs/catalogue.js puts each one in its card when the card comes
// near the screen. They are kept out of the pages' HTML (no fragments under site/): each index page has one JSON bundle,
// one request, written to assets/previews/.
//
// A preview is a picture, never a second copy of the component to use. So the markup is made safe here, at build time,
// as well as by the inert and aria-hidden box it is shown in:
// - ids, names and every reference to them get a prefix (pv-<name>-), so nothing clashes with the page or another preview;
// - links lose their address (an <a> without href is not a link and cannot take focus, and keeps GGDS's look),
//   and every control and summary gets tabindex="-1";
// - nothing is required, autofocused or live (no role="alert", role="status" or aria-live), and no script or style
//   attribute comes along (the site's Content Security Policy refuses them);
// - a closed <dialog> is shown open, as a picture of the dialog, and <main> becomes a <div>, as the page has its own.
// Controls keep their GGDS look: disabled would grey them out, so they are left enabled behind the inert box.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** GGDS example markup made safe to show small, many times on one page. p: the prefix for ids and names. */
export function mini(html, p) {
  return html
    .replace(/^<!--[\s\S]*?-->\n?/, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[\s\S]*?<\/script>/gi, '')
    .replace(/\sstyle="[^"]*"/g, '')
    .replace(/\s(id|for|name|list|form)="([^"]+)"/g, (m, a, v) => ` ${a}="${p}${v}"`)
    .replace(/\s(aria-(?:describedby|labelledby|controls|errormessage|owns|details|activedescendant|flowto)|headers)="([^"]+)"/g,
      (m, a, v) => ` ${a}="${v.split(/\s+/).map((x) => p + x).join(' ')}"`)
    .replace(/\s(?:role="(?:alert|status|log|timer)"|aria-live="[^"]*")/g, '')
    .replace(/\s(href|action|formaction|src|srcset)="[^"]*"/g, (m, a) => (a === 'src' || a === 'srcset' ? m : ''))
    .replace(/\s(autofocus|required)(?=[\s>])/g, '')
    .replace(/\stabindex="[^"]*"/g, '')
    .replace(/<(button|input|select|textarea|summary|iframe)\b/g, '<$1 tabindex="-1"')
    .replace(/<dialog\b(?![^>]*\sopen\b)/g, '<dialog open')
    .replace(/<main\b/g, '<div').replace(/<\/main>/g, '</div>')
    .trim();
}

/** Every reference a preview makes to an id: for, aria-* references and headers. Used by the build to check that each
    one is to an id inside the same preview. */
function references(html) {
  const refs = [];
  for (const [, a, v] of html.matchAll(/\s(for|aria-(?:describedby|labelledby|controls|errormessage|owns|details|activedescendant|flowto)|headers|list|form)="([^"]+)"/g)) {
    refs.push(...(a === 'for' || a === 'list' || a === 'form' ? [v] : v.split(/\s+/)));
  }
  return refs;
}

/** A preview, once the build has checked that it repeats no id and refers to no id it does not have. */
function checked(name, html) {
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  if (ids.size !== [...html.matchAll(/\sid="/g)].length) throw new Error(`previews: ${name} repeats an id`);
  const broken = references(html).filter((r) => !ids.has(r));
  if (broken.length) throw new Error(`previews: ${name} refers to ids it does not have: ${broken.join(', ')}`);
  return html;
}

/** The first example (sorted) of each component, as a preview, keyed by the component's slug. */
export function componentPreviews(componentsDir, slugs) {
  const out = {};
  for (const slug of slugs) {
    const dir = join(componentsDir, slug, 'examples');
    const first = readdirSync(dir).filter((f) => f.endsWith('.html')).sort()[0];
    if (!first) throw new Error(`previews: ${slug} has no example`);
    out[slug] = checked(slug, mini(readFileSync(join(dir, first), 'utf8'), `pv-${slug}-`));
  }
  return out;
}

/** Every step (example) of a pattern, as a preview, keyed by the example's slug, for the pattern page's strip. Steps
    laid out in the page's main area get GGDS's container, as on their own example page. */
export function patternPreviews(patternsDir, slug) {
  const dir = join(patternsDir, slug, 'examples');
  const out = {};
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.html')).sort()) {
    const raw = readFileSync(join(dir, f), 'utf8');
    const bare = /^<!--[^>]*\blayout:\s*bare\b/.test(raw);
    const body = raw.replace(/^<!--[\s\S]*?-->\n?/, '');
    const key = f.replace(/\.html$/, '');
    out[key] = checked(`${slug}/${key}`, mini(bare ? body : `<div class="ggds-container">\n${body}\n</div>`, `pv-${slug}-${key}-`));
  }
  return out;
}

/**
 * "Where it's used" on a component page: the step of each pattern that shows the component, with the first element
 * that has its block class outlined (docs-outline, docs/css/component.css), keyed by the pattern's slug.
 * steps: [{ key, body, bare }], the step's example markup and whether it is a whole page.
 */
export function usedInPreviews(slug, block, steps) {
  const out = {};
  const first = block && new RegExp(`class="((?:[^"]*\\s)?${block.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=[\\s"])[^"]*)"`);
  for (const { key, body, bare } of steps) {
    const marked = block ? body.replace(first, 'class="$1 docs-outline"') : body;
    out[key] = checked(`${slug} in ${key}`, mini(bare ? marked : `<div class="ggds-container">\n${marked}\n</div>`, `pv-${slug}-${key}-`));
  }
  return out;
}
