// The small HTML in a component's or pattern's guidance.html, as Markdown, for the agent-readable copies of those
// pages (docs/agents.mjs). It is deliberately strict: only the tags, attributes and classes the guidance uses today
// are understood, and anything else stops the build, so a new element in guidance cannot silently vanish from the
// Markdown. No dependencies.

/** Decodes the HTML entities the guidance uses. An unknown entity is an error, not text that leaks through. */
const ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  hellip: '…', mdash: '—', ndash: '–', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”',
  copy: '©', reg: '®', trade: '™',
};
const decode = (s) => s.replace(/&(#[xX][0-9a-fA-F]+|#\d+|[a-zA-Z][a-zA-Z0-9]*);/g, (whole, e) => {
  if (e[0] === '#') {
    const n = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return String.fromCodePoint(n);
  }
  if (!(e in ENTITIES)) throw new Error(`markdown: unknown HTML entity ${whole}`);
  return ENTITIES[e];
});
const collapse = (s) => s.replace(/\s+/g, ' ');
/** Characters that would otherwise be read as Markdown, in plain text (not code). */
const escapeMd = (s) => s.replace(/([\\`*_[\]<>~])/g, '\\$1');

const BLOCK = new Set(['p', 'h2', 'h3', 'ul', 'ol', 'div', 'pre']);
const INLINE = new Set(['code', 'a', 'strong', 'em']);
const CLASSES = {
  p: [undefined, 'ggds-lead'],
  div: ['docs-dodont', 'docs-dodont__do', 'docs-dodont__dont'],
};

function checkAttrs(tag, attrs, where) {
  const keys = Object.keys(attrs);
  const fail = (msg) => { throw new Error(`markdown: ${msg} (in ${where})`); };
  const allow = (...names) => { for (const k of keys) if (!names.includes(k)) fail(`<${tag}> has an attribute the converter does not know: ${k}`); };
  switch (tag) {
    case 'p':
      allow('class');
      if (!CLASSES.p.includes(attrs.class)) fail(`<p class="${attrs.class}"> is not a guidance class`);
      break;
    case 'h2': case 'h3':
      allow('id');
      break;
    case 'div':
      allow('class');
      if (!CLASSES.div.includes(attrs.class)) fail(`<div class="${attrs.class}"> is not a guidance class`);
      break;
    case 'a':
      allow('href');
      if (!attrs.href) fail('<a> has no href');
      break;
    case 'pre':
      allow('class', 'tabindex', 'aria-label');
      if (attrs.class && attrs.class !== 'docs-code') fail(`<pre class="${attrs.class}"> is not a guidance class`);
      break;
    case 'code': case 'ul': case 'ol': case 'li': case 'strong': case 'em':
      allow();
      break;
    default:
      fail(`<${tag}> is not a guidance element`);
  }
}

const text = (value) => ({ tag: '#text', text: decode(value) });

/** Parses guidance HTML into a small tree, checking every tag, attribute and nesting. */
function parse(html, where) {
  const root = { tag: 'root', attrs: {}, children: [] };
  const stack = [root];
  const open = /^<([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[a-zA-Z_:][-a-zA-Z0-9_:.]*(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*)\s*>/;
  const close = /^<\/([a-zA-Z][a-zA-Z0-9-]*)\s*>/;
  const attr = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  let i = 0;
  const parent = () => stack[stack.length - 1];
  while (i < html.length) {
    const lt = html.indexOf('<', i);
    if (lt === -1) {
      parent().children.push(text(html.slice(i)));
      break;
    }
    if (lt > i) parent().children.push(text(html.slice(i, lt)));
    if (html.startsWith('<!--', lt)) {
      const end = html.indexOf('-->', lt + 4);
      if (end === -1) throw new Error(`markdown: unclosed comment (in ${where})`);
      i = end + 3;
      continue;
    }
    if (html[lt + 1] === '/') {
      const m = html.slice(lt).match(close);
      if (!m) throw new Error(`markdown: cannot read a closing tag at "${html.slice(lt, lt + 40)}" (in ${where})`);
      if (stack.length === 1 || parent().tag !== m[1]) throw new Error(`markdown: unexpected </${m[1]}> (in ${where})`);
      stack.pop();
      i = lt + m[0].length;
      continue;
    }
    const m = html.slice(lt).match(open);
    if (!m) throw new Error(`markdown: cannot read a tag at "${html.slice(lt, lt + 60)}" (in ${where})`);
    const tag = m[1];
    if (!BLOCK.has(tag) && !INLINE.has(tag) && tag !== 'li') throw new Error(`markdown: unsupported tag <${tag}> (in ${where})`);
    const attrs = {};
    const raw = m[2].trim();
    if (raw) {
      attr.lastIndex = 0;
      let a;
      while ((a = attr.exec(raw))) {
        if (a[1] in attrs) throw new Error(`markdown: <${tag}> repeats ${a[1]} (in ${where})`);
        attrs[a[1]] = decode(a[2] ?? a[3] ?? a[4] ?? '');
      }
      if (raw.replace(attr, '').trim()) throw new Error(`markdown: cannot read the attributes of <${tag}> (in ${where})`);
    }
    checkAttrs(tag, attrs, where);
    const node = { tag, attrs, children: [] };
    parent().children.push(node);
    stack.push(node);
    i = lt + m[0].length;
  }
  if (stack.length !== 1) throw new Error(`markdown: <${parent().tag}> is not closed (in ${where})`);
  return root;
}

/** The text inside a code or pre element: text only, with no child elements. */
function rawText(node, where) {
  return node.children.map((c) => {
    if (c.tag !== '#text') throw new Error(`markdown: <${c.tag}> inside <${node.tag}> (in ${where})`);
    return c.text;
  }).join('');
}

function codeSpan(s, where) {
  const content = collapse(s).trim();
  const runs = content.match(/`+/g) ?? [];
  const fence = '`'.repeat(Math.max(0, ...runs.map((r) => r.length)) + 1);
  return content.startsWith('`') || content.endsWith('`') ? `${fence} ${content} ${fence}` : `${fence}${content}${fence}`;
}

function inline(nodes, ctx, where) {
  return nodes.map((n) => {
    if (n.tag === '#text') return escapeMd(collapse(n.text));
    switch (n.tag) {
      case 'code': return codeSpan(rawText(n, where), where);
      case 'strong': return `**${inline(n.children, ctx, where).trim()}**`;
      case 'em': return `*${inline(n.children, ctx, where).trim()}*`;
      case 'a': return `[${inline(n.children, ctx, where).trim()}](${ctx.href(n.attrs.href)})`;
      default: throw new Error(`markdown: <${n.tag}> cannot be inline (in ${where})`);
    }
  }).join('');
}

function fenceFor(content) {
  const runs = content.match(/`+/g) ?? [];
  return '`'.repeat(Math.max(3, ...runs.map((r) => r.length + 1)));
}

function pre(node, where) {
  let content;
  const elements = node.children.filter((c) => c.tag !== '#text');
  if (!elements.length) content = node.children.map((c) => c.text).join('');
  else if (elements.length === 1 && elements[0].tag === 'code' && !node.children.some((c) => c.tag === '#text' && c.text.trim())) content = rawText(elements[0], where);
  else throw new Error(`markdown: <pre> holds something other than code (in ${where})`);
  content = content.replace(/^\n/, '').replace(/\s+$/, '');
  const fence = fenceFor(content);
  return `${fence}\n${content}\n${fence}`;
}

function list(node, ctx, where) {
  const ordered = node.tag === 'ol';
  const items = [];
  let n = 0;
  for (const child of node.children) {
    if (child.tag === '#text') {
      if (child.text.trim()) throw new Error(`markdown: text directly inside <${node.tag}> (in ${where})`);
      continue;
    }
    if (child.tag !== 'li') throw new Error(`markdown: <${child.tag}> directly inside <${node.tag}> (in ${where})`);
    n += 1;
    const inlineNodes = [], lists = [];
    for (const c of child.children) {
      if (c.tag === '#text' || INLINE.has(c.tag)) inlineNodes.push(c);
      else if (c.tag === 'ul' || c.tag === 'ol') lists.push(c);
      else throw new Error(`markdown: <${c.tag}> inside <li> (in ${where})`);
    }
    const label = inline(inlineNodes, ctx, where).replace(/ +/g, ' ').trim();
    const marker = ordered ? `${n}. ` : '- ';
    let line = `${marker}${label}`;
    for (const nested of lists) line += `\n${list(nested, ctx, where).split('\n').map((l) => `    ${l}`).join('\n')}`;
    items.push(line);
  }
  return items.join('\n');
}

function blocks(nodes, ctx, where) {
  const out = [];
  for (const node of nodes) {
    if (node.tag === '#text') {
      if (node.text.trim()) throw new Error(`markdown: text outside a block: "${collapse(node.text).trim().slice(0, 40)}" (in ${where})`);
      continue;
    }
    switch (node.tag) {
      case 'p': out.push(inline(node.children, ctx, where).trim()); break;
      case 'h2': case 'h3': out.push(`${'#'.repeat(Number(node.tag[1]))} ${inline(node.children, ctx, where).trim()}`); break;
      case 'ul': case 'ol': out.push(list(node, ctx, where)); break;
      case 'div': out.push(blocks(node.children, ctx, where)); break;
      case 'pre': out.push(pre(node, where)); break;
      default: throw new Error(`markdown: <${node.tag}> cannot start a block (in ${where})`);
    }
  }
  return out.filter((x) => x.trim() !== '').join('\n\n');
}

/**
 * Converts guidance HTML to Markdown. resolveHref: maps an <a href> to the address to write in the Markdown
 * (default: unchanged). where: a name for error messages.
 */
export function htmlToMarkdown(html, { resolveHref = (href) => href, where = 'guidance' } = {}) {
  const tree = parse(html, where);
  const ctx = { href: (href) => resolveHref(href) ?? href };
  return `${blocks(tree.children, ctx, where).trim()}\n`;
}

/** A fenced code block, with a fence longer than any backticks inside the code. */
export function codeBlock(content, lang = '') {
  const fence = fenceFor(content);
  return `${fence}${lang}\n${content}\n${fence}`;
}
