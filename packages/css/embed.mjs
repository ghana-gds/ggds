// ggds-embed.css: GGDS parts on a website that is not built with GGDS, such as one made with a page builder or
// another theme. Made from the same sources as ggds.css, with three differences:
//
//   1. It never styles the website's own elements. base.css styles body, headings, links and tables everywhere;
//      here those rules reach only GGDS parts (an element with a ggds- class, and what is inside it).
//   2. It is not in cascade layers. A website's own CSS outside a layer beats every layer, so a builder's rule for
//      all links or headings would change GGDS's. Here every GGDS rule counts for two classes more than it is
//      written with, so it also beats rules such as .text a and .text a:hover. All by the same, so their own order
//      is unchanged. A plain element with one of the website's own classes keeps what that class gives it.
//   3. ggds-embed-10px.css is for websites that set html { font-size: 62.5% }, so that 1rem is 10px, as some page
//      builders do. Its sizes are multiplied by 1.6, so parts are their real size, and still grow with the text size
//      people choose in their browser. Media queries are not: they ignore a page's own font size.
//
// A website still changes GGDS the way it should: with the tokens (--ggds-color-institution) or a theme.
// tests/browser/embed.spec.ts checks that every example looks the same with these files as with ggds.css.

/** A GGDS part. Not <html> or <body>: @ggds/js puts ggds-js-enabled on <html>, which would make everything a part. */
const PART = ':is([class^="ggds-"], [class*=" ggds-"]):not(html, body)';
const INSIDE = `:where(${PART}, ${PART} *)`;
const WITHIN = `:where(${PART} *)`;
// Parts that sit in a line of the website's own text take their size and colour from it, as they do in ggds.css.
const INLINE = '.ggds-icon, .ggds-tag, .ggds-visually-hidden';
/** The outermost parts, which take what <body> gives every part in ggds.css: GGDS's font, size and colour. */
// :not(ggds-0) makes it count for as much as one element name, as a website's own p { } or a { } does.
const OUTER = `:where(${PART}:not(${PART} *, ${INLINE})):not(ggds-0)`;

// What a website's <body> may set and every part would inherit, which ggds.css never has to undo. Bold and italic
// stay on the elements that mean them (<strong class="ggds-…">).
const RESET = `${OUTER} {
  -webkit-text-size-adjust: 100%;
  text-size-adjust: 100%;
  letter-spacing: normal;
  word-spacing: normal;
  text-indent: 0;
  text-transform: none;
}
${OUTER}:where(:not(strong, b, em, i, th)) {
  font-weight: normal;
  font-style: normal;
  font-variant: normal;
}
${['p', 'ul', 'ol', 'li', 'dl', 'dt', 'dd', 'div', 'span', 'label', 'legend', 'address', 'blockquote', 'figcaption', 'td', 'summary'].map((e) => `${e}${WITHIN}`).join(',\n')} {
  font: inherit;
  color: inherit;
  letter-spacing: inherit;
  text-transform: inherit;
}
`;

const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, '');

/** One selector of base.css, for GGDS parts only. It counts for no more than an element name, so every class wins. */
export function scopeSelector(selector) {
  const s = selector.trim();
  if (/^\.ggds-/.test(s)) return s;
  if (s === 'html') return 'html:has(.ggds-header)'; // only its scroll padding: room for the sticky header
  if (s === 'body') return OUTER;
  // Their rule is font: inherit. The outermost would inherit the website's font, so it keeps what OUTER gives it.
  if (/^(input|select|textarea|button)$/.test(s)) return s + WITHIN;
  const [, element, rest, pseudo] = s.match(/^(\*|[a-z][a-z0-9]*)?((?::(?!:)[a-z-]+|\[[^\]]+\])*)(::[a-z-]+)?$/) ?? [];
  if (element === undefined && !rest) throw new Error(`embed.mjs cannot scope "${s}" in base.css: teach it, or give the rule a ggds- class`);
  return `${element && element !== '*' ? element : ''}${INSIDE}${rest ? `:where(${rest})` : ''}${pseudo ?? ''}`;
}

/** base.css with every rule scoped to GGDS parts. */
export function scopeBase(css) {
  // The page itself is the website's: no smooth scrolling, no margin, no background.
  const own = strip(css)
    .replace(/@media \(prefers-reduced-motion: no-preference\) \{\s*html \{[^}]*\}\s*\}/, '')
    .replace(/\n\s*(?:-webkit-)?text-size-adjust:[^;]*;/g, '') // in RESET: it is inherited, so parts can set it
    .replace(/(\nbody \{[^}]*?)\n\s*margin: 0;([^}]*?)\n\s*background:[^;]*;/, '$1$2');
  return RESET + own.replace(/(^|[{}])([^{}@]+)\{/g, (_, before, selectors) =>
    `${before}\n${selectors.split(',').map(scopeSelector).join(',\n')} {`).replace(/\n{3,}/g, '\n\n').trim();
}

/** A selector list as an array: split at its commas, but not at those inside :is(), :not() or [attr]. */
function selectorsOf(list) {
  const out = [''];
  let depth = 0;
  for (const c of list) {
    if (c === '(' || c === '[') depth++;
    if (c === ')' || c === ']') depth--;
    if (c === ',' && depth === 0) out.push('');
    else out[out.length - 1] += c;
  }
  return out.map((x) => x.trim());
}

/** A selector with more in it, before its pseudo-element if it has one. */
const plus = (selector, more) => selector.replace(/^((?:(?!::).)*)(::.*)?$/s, `$1${more}$2`);
const TWO = ':not(.ggds-0.ggds-0)'; // the weight of two classes; nothing has this one
// An element the website has not given a class of its own.
const PLAIN = ':where(:not([class]), [class^="ggds-"], [class*=" ggds-"])';

/**
 * Every selector with two classes more in its weight: .ggds-tag becomes .ggds-tag:not(.ggds-0.ggds-0). For base.css's
 * rules ({ plain: true }), which are for elements, only where the element has no class of the website's.
 */
export function strengthen(css, { plain = false } = {}) {
  if (/&/.test(strip(css))) throw new Error('embed.mjs: nested rules would count twice; write them out');
  return strip(css).replace(/(^|[{};])(\s*)([^{};@]+)\{/g, (all, before, space, list) => (/^\s*(from|to|[\d.]+%)/.test(list) ? all // a step in @keyframes
    : `${before}${space}${selectorsOf(list).flatMap((x) => (plain ? [x, plus(x, PLAIN + TWO)] : [plus(x, TWO)])).join(', ')} {`)).trim();
}

/** Every size in rem multiplied by 1.6, for a page whose root font size is 62.5%. Media queries keep theirs. */
export function for10px(css) {
  return strip(css).replace(/@media[^{]*|(?<![\w.#-])(-?(?:\d+\.?\d*|\.\d+))rem\b/g, (all, n) => (n === undefined ? all : `${+(n * 1.6).toFixed(5)}rem`));
}
