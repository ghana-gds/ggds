// Reading the DTCG token file: flatten groups, resolve {references}, name CSS custom properties, check contrast.
// No dependencies, so the build, the tests and any consumer's tooling can use it.
import { readFileSync } from 'node:fs';

export const PREFIX = 'ggds';

export function loadTokens(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

/** Every token as { path, type, value, description, extensions }, with $type inherited from its groups. */
export function flatten(tree, path = [], inheritedType) {
  const out = [];
  const type = tree.$type ?? inheritedType;
  if ('$value' in tree) {
    out.push({ path, type, value: tree.$value, description: tree.$description, extensions: tree.$extensions });
    return out;
  }
  for (const [key, child] of Object.entries(tree)) {
    if (key.startsWith('$') || child === null || typeof child !== 'object') continue;
    out.push(...flatten(child, [...path, key], type));
  }
  return out;
}

const REF = /^\{([^}]+)\}$/;

/** A map from dotted path to resolved token, following {a.b.c} references (cycles are an error). A token's dark
 * value ($extensions.ggds.dark) resolves through references too: `dark` is the raw value, `darkResolved` the final
 * one and `darkRef` the token it refers to, if any. */
export function resolveAll(tokens) {
  const byPath = new Map(tokens.map((t) => [t.path.join('.'), t]));
  const resolve = (value, label, seen = new Set()) => {
    const m = typeof value === 'string' && value.match(REF);
    if (!m) return value;
    const key = m[1];
    if (seen.has(key)) throw new Error(`Token reference cycle at ${key}`);
    const target = byPath.get(key);
    if (!target) throw new Error(`${label} refers to unknown token {${key}}`);
    return resolve(target.value, label, new Set([...seen, key]));
  };
  return new Map(tokens.map((t) => {
    const dark = t.extensions?.ggds?.dark;
    return [t.path.join('.'), {
      ...t,
      resolved: resolve(t.value, t.path.join('.')),
      ref: t.value.match?.(REF)?.[1],
      dark,
      darkResolved: dark === undefined ? undefined : resolve(dark, `${t.path.join('.')} (dark)`),
      darkRef: typeof dark === 'string' ? dark.match(REF)?.[1] : undefined,
    }];
  }));
}

/** CSS custom property name. A trailing "default" is dropped: color.text.default → --ggds-color-text. */
export function cssName(path) {
  const parts = path.at(-1) === 'default' ? path.slice(0, -1) : path;
  return `--${PREFIX}-${parts.join('-')}`;
}

/** A token value written as CSS. References become var() so overriding one token updates its dependants. */
export function cssValue(token, all) {
  if (token.ref) return `var(${cssName(all.get(token.ref).path)})`;
  const v = token.value;
  switch (token.type) {
    case 'fontFamily':
      return (Array.isArray(v) ? v : [v]).map((f) => (/[\s-]/.test(f) && !/^[a-z-]+$/.test(f) ? `"${f}"` : f)).join(', ');
    case 'cubicBezier':
      return `cubic-bezier(${v.join(', ')})`;
    default:
      return String(v);
  }
}

// Contrast: WCAG 2.2, in color.mjs (no imports, so it also runs in the browser).
export { contrast, luminance } from './color.mjs';
