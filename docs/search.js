// Documentation search (0.6.2). Loaded only when it is needed: by docs.js the first time someone puts the cursor in
// the masthead's search field, and by the search page. It finds pages as people type, in two steps:
// assets/search-titles.json (every page's title, sections and first line) loads first; the whole text,
// assets/search-index.json, loads on the search page, or when the titles alone find nothing that has every word.
// Both are written by the build (docs/search-index.mjs).
//
// It forgives what people type: case and accents, the Ghanaian letters (ɛ finds e, ɔ finds o, ʋ finds v, so
// "Evegbe" finds Eʋegbe and "Ga" finds Gã), a misspelt word ("buton" shows the results for "button"), and the
// little words of a question ("how do I start"). Without JavaScript, the masthead's field opens the search page,
// which lists every page.

// ---- Matching (no page needed: tests/unit/search.test.mjs runs these in Node) --------------------------------
const FOLD = { ɛ: 'e', ɔ: 'o', ŋ: 'n', ɖ: 'd', ƒ: 'f', ɣ: 'g', ʋ: 'v', ʒ: 'z', ɓ: 'b', ɗ: 'd', ƙ: 'k', ƴ: 'y', '₵': 'c' };
/** Lower case, without marks, Ghanaian letters as their Latin neighbours; map[i] is where folded character i came from. */
export function fold(s) {
  let f = '';
  const map = [];
  for (let i = 0; i < s.length; i++) {
    const ch = s[i].toLowerCase();
    const out = FOLD[ch] ?? ch.normalize('NFD').replace(/[̀-ͯ]/g, '');
    for (const c of out) { f += c; map.push(i); }
  }
  return { f, map };
}
const WORD = /[0-9a-z]/;
/** Where a word starts with term, or -1. */
const findWord = (hay, term) => {
  for (let at = hay.indexOf(term); at !== -1; at = hay.indexOf(term, at + 1)) if (at === 0 || !WORD.test(hay[at - 1])) return at;
  return -1;
};
/** A single letter counts only where it stands alone, as in a list of letters. */
const alone = (hay, ch) => {
  const edge = (c) => !c || /[\s,.;:()]/.test(c);
  for (let at = hay.indexOf(ch); at !== -1; at = hay.indexOf(ch, at + 1)) if (edge(hay[at - 1]) && edge(hay[at + 1])) return at;
  return -1;
};
/** Edit distance (insert, delete, change or swap a letter), stopping once it is over k. */
function editDist(a, b, k) {
  if (Math.abs(a.length - b.length) > k) return k + 1;
  let prev2 = null, prev = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let low = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (prev2 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur[j] = v;
      low = Math.min(low, v);
    }
    if (low > k) return k + 1;
    prev2 = prev; prev = cur;
  }
  return prev[b.length];
}
/** Words of 4 to 7 letters may be one edit away, longer words two; shorter words must be right. */
const allowed = (t) => (t.length >= 8 ? 2 : t.length >= 4 ? 1 : 0);
/** How close a word is: a longer word that starts with something close also counts ("componet": components). */
function closeness(term, word) {
  const k = allowed(term);
  if (word === term) return 0;
  if (!k) return 1;
  let d = editDist(term, word, k);
  if (d > k && word.length > term.length) d = editDist(term, word.slice(0, term.length), k) + 0.5;
  return d;
}

/** Turns the first level (and, once loaded, the second) into the list search() reads. */
export function prepare(titles, body) {
  const list = [];
  for (const [p, u, c, x, sections] of titles.pages) {
    list.push({ p, s: '', u, c, x });
    for (const [id, s] of sections) list.push({ p, s, u: `${u}#${id}`, c, x: '' });
  }
  if (body && body.v === titles.v) list.forEach((e, i) => { e.x = body.x[i] ?? e.x; });
  const items = list.map((e) => {
    const head = `${e.p} ${e.s}`;
    return { e, head: fold(head).f, own: fold(e.s || e.p).f, body: fold(e.x), exactHead: head.toLowerCase(), exactBody: e.x.toLowerCase() };
  });
  items.syn = { stop: [], words: {}, phrases: {}, ...titles.syn };
  return items;
}
const matchesAnything = (items, ft) => items.some((it) => findWord(it.head, ft) !== -1 || findWord(it.body.f, ft) !== -1);
const wordCounts = new WeakMap();
/** A term that matches nothing becomes the closest word in the index, if one is close enough. */
// Of two words as close, the one in a title or heading wins, and more so the one found beside the query's other words
// ("mobile mony": money, which is in headings and beside "mobile", not many). All of these together stay under the half
// step between distances, so a closer word always wins.
const IN_HEADING = 0.15, IN_CONTEXT = 0.25, LEFT_OUT = 0.05;
/** Whether every letter of a is in b, in order. */
const subsequence = (a, b) => { let i = 0; for (const c of b) if (c === a[i]) i++; return i === a.length; };
function correct(items, term, others = []) {
  const ft = fold(term).f;
  if (ft.length < 4 || matchesAnything(items, ft)) return null;
  let counts = wordCounts.get(items);
  if (!counts) {
    counts = { all: new Map(), head: new Set() };
    for (const it of items) {
      for (const w of `${it.head} ${it.body.f}`.split(/[^0-9a-z]+/)) if (w.length > 2) counts.all.set(w, (counts.all.get(w) ?? 0) + 1);
      for (const w of it.head.split(/[^0-9a-z]+/)) counts.head.add(w);
    }
    wordCounts.set(items, counts);
  }
  const near = others.map((o) => fold(o).f).filter((o) => o.length > 1);
  const beside = (w) => near.length > 0 && items.some((it) => {
    const has = (x) => findWord(it.head, x) !== -1 || findWord(it.body.f, x) !== -1;
    return has(w) && near.some(has);
  });
  let best = null, bestD = 99, bestN = 0;
  for (const [w, n] of counts.all) {
    let d = closeness(ft, w);
    if (d > allowed(ft) + 0.5) continue;
    if (w[0] !== ft[0]) d += 0.25; // of two as close, the one with the same first letter ("tabel": table, not label)
    if (counts.head.has(w)) d -= IN_HEADING;
    if (w.length > ft.length && subsequence(ft, w)) d -= LEFT_OUT; // a letter left out is the commonest slip ("mony")
    if (d - IN_CONTEXT < bestD && beside(w)) d -= IN_CONTEXT; // only worked out for words that could win
    if (d < bestD || (d === bestD && n > bestN)) { best = w; bestD = d; bestN = n; }
  }
  return best;
}

/** The results for a query, best first. results.corrected lists [typed, used] for each corrected word. */
export function search(items, q) {
  const { syn } = items;
  let norm = q.trim().toLowerCase().replace(/[?!.,]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (syn.phrases[norm]) norm = syn.phrases[norm]; // whole questions people ask ("how do I start") mean a page
  let terms = norm.split(' ').filter(Boolean);
  const results = [];
  results.corrected = [];
  if (!terms.length) return results;
  const kept = terms.filter((t) => !syn.stop.includes(t)); // "how do I" is left out when there are other words
  if (kept.length) terms = kept;
  const altsOf = (t) => [t, ...(syn.words[t] ?? [])];
  terms = terms.map((t, i) => {
    if (t.length < 2 || altsOf(t).some((a) => matchesAnything(items, fold(a).f))) return t;
    const c = correct(items, t, terms.filter((_, j) => j !== i));
    if (c) results.corrected.push([t, c]);
    return c ?? t;
  });
  // Every word must match. If no entry has them all, a query of several words shows the entries with most of them,
  // the most first (results.partial), instead of nothing.
  const some = [];
  for (const it of items) {
    let score = 0, at = -1, headAll = true, miss = false, found = 0;
    for (const term of terms) {
      if (term.length === 1) { // one letter (such as ɔ) must stand alone, or every page would match
        const h = alone(it.exactHead, term), b = alone(it.exactBody, term);
        if (h === -1 && b === -1) { miss = true; headAll = false; continue; }
        found++;
        score += h !== -1 ? 6 : 3;
        if (h === -1) headAll = false;
        if (b !== -1 && at === -1) at = b;
        continue;
      }
      let h = -1, o = -1, b = -1;
      for (const a of altsOf(term)) {
        const fa = fold(a).f;
        if (h === -1) h = findWord(it.head, fa);
        if (o === -1) o = findWord(it.own, fa);
        if (b === -1) b = findWord(it.body.f, fa);
      }
      if (h === -1 && b === -1) { miss = true; headAll = false; continue; }
      found++;
      if (h === -1) headAll = false;
      score += o !== -1 ? 10 : h !== -1 ? 6 : 2; // in its own title, in its page's title, in the text
      if (it.exactHead.includes(term) || it.exactBody.includes(term)) score += 3; // the exact spelling first
      if (b !== -1 && at === -1) at = it.body.map[b];
    }
    if (miss) {
      if (found && terms.length > 1) some.push({ e: it.e, score: found * 100 + score + (it.e.s ? 0 : 1), at, terms, headAll: false });
      continue;
    }
    if (terms.length > 1) { const phrase = fold(terms.join(' ')).f; if (it.head.includes(phrase) || it.body.f.includes(phrase)) score += 20; }
    if (!it.e.s) score += 1; // a page before one of its sections
    results.push({ e: it.e, score, at, terms, headAll });
  }
  if (!results.length && some.length) {
    const most = Math.max(...some.map((r) => Math.floor(r.score / 100)));
    // With three words or more, only entries with all but one of the most matched; with two, either word.
    results.push(...some.filter((r) => terms.length < 3 || Math.floor(r.score / 100) >= most - 1));
    results.partial = true;
  }
  results.sort((a, b) => b.score - a.score);
  return results;
}

/** "No page has every word. These have most of them. ", when the results match only some of the words. */
export const partialNote = (res) => (res.partial && res.length ? 'No page has every word. These have most of them. ' : '');

/** "Nothing found for ‘buton’. Showing results for ‘button’. ", when a word was corrected. */
export function correctedNote(res, q) {
  if (!res.corrected.length || !res.length) return '';
  const used = q.trim().toLowerCase().split(/\s+/).map((t) => res.corrected.find(([typed]) => typed === t)?.[1] ?? t).join(' ');
  return `Nothing found for ‘${q.trim()}’. Showing results for ‘${used}’. `;
}

// ---- Loading the index ------------------------------------------------------------------------------------------
const here = typeof document === 'undefined' ? null : document;
const asset = (f) => new URL(f, import.meta.url);
const root = new URL('../', import.meta.url);
let titles = null, body = null, items = null, withBody = false;
// A file that fails to load (offline, a slow network) is asked for again at the next search.
const load = (f) => fetch(asset(f)).then((r) => { if (!r.ok) throw new Error(`${f}: ${r.status}`); return r.json(); });
const getTitles = () => (titles ??= load('search-titles.json').then((t) => { items = prepare(t); return t; }, (e) => { titles = null; throw e; }));
const getBody = () => (body ??= Promise.all([getTitles(), load('search-index.json')]).then(([t, b]) => { items = prepare(t, b); withBody = true; return b; }, (e) => { body = null; throw e; }));

/**
 * Searches, loading the whole text first when full is true, or when the titles find no result that has every word
 * in its title, or a word had to be corrected. Calls back with null if the index could not be loaded.
 */
async function find(q, full) {
  try {
    await (full ? getBody() : getTitles());
    let res = search(items, q);
    if (!withBody && (!res.some((r) => r.headAll) || res.corrected.length)) {
      try { await getBody(); res = search(items, q); } catch { /* the titles' results stand */ }
    }
    return res;
  } catch {
    return null;
  }
}

// ---- Results ----------------------------------------------------------------------------------------------------
/** A short piece of the text around the first match, every matching word marked. */
function snippet(r) {
  const x = r.e.x;
  const start = r.at > 60 ? x.lastIndexOf(' ', r.at - 50) + 1 : 0;
  const text = `${start > 0 ? '… ' : ''}${x.slice(start, start + 180)}${x.length > start + 180 ? ' …' : ''}`;
  const fx = fold(text), marks = [];
  for (const term of r.terms) {
    const one = term.length === 1, t = one ? term : fold(term).f, hay = one ? text.toLowerCase() : fx.f;
    for (let at = hay.indexOf(t); at !== -1; at = hay.indexOf(t, at + t.length)) {
      marks.push(one ? [at, at + 1] : [fx.map[at], fx.map[at + t.length - 1] + 1]);
    }
  }
  marks.sort((a, b) => a[0] - b[0]);
  const span = here.createElement('span');
  span.className = 'docs-results__text';
  let pos = 0;
  for (const [s, e] of marks) {
    if (s < pos) continue;
    const m = here.createElement('mark');
    m.textContent = text.slice(s, e);
    span.append(text.slice(pos, s), m);
    pos = e;
  }
  span.append(text.slice(pos));
  return span;
}
/** One result: the section (or page) as a link, where it is, and the words around the match. */
function item(r) {
  const li = here.createElement('li');
  const a = here.createElement('a');
  a.href = new URL(r.e.u, root).href;
  a.textContent = r.e.s || r.e.p;
  const where = here.createElement('span');
  where.className = 'docs-results__where';
  where.textContent = r.e.s ? `${r.e.p} · ${r.e.c}` : r.e.c;
  li.append(a, where);
  if (r.e.x) li.append(snippet(r));
  return li;
}
const count = (n) => `${n} ${n === 1 ? 'result' : 'results'}`;

// ---- The masthead's field: the top results under it while someone types ----------------------------------------
// The list shows only while the field (or a result) has focus, never over the open menu, and Escape closes it with
// the cursor staying in the field. A status line, made once, says how many results there are half a second after
// typing stops, so a screen reader hears it once.
function masthead(input) {
  const form = input.form;
  const menu = here.querySelector('.docs-menu');
  const preview = here.createElement('div');
  preview.className = 'docs-sitesearch__preview';
  preview.id = 'docs-preview';
  preview.hidden = true;
  preview.tabIndex = -1; // it scrolls, but is not a stop of its own (Firefox would make it one)
  const heard = here.createElement('p');
  heard.className = 'ggds-visually-hidden';
  heard.setAttribute('role', 'status');
  form.append(preview, heard);
  input.setAttribute('aria-controls', 'docs-preview');
  let timer = 0;
  const hide = () => { preview.hidden = true; };
  const render = async () => {
    const q = input.value;
    clearTimeout(timer);
    if (!q.trim() || menu?.open) { hide(); heard.textContent = ''; return; }
    const res = await find(q, false);
    if (input.value !== q || here.activeElement === null || !form.contains(here.activeElement)) return;
    const note = here.createElement('p');
    note.className = 'docs-sitesearch__note';
    if (res === null) note.textContent = 'Search could not load. Press Enter to search on the search page.';
    else note.textContent = res.length ? `${correctedNote(res, q)}${partialNote(res)}${count(res.length)}. Press Tab to go through them, or Enter to see them all.` : `Nothing found for ‘${q.trim()}’. Try fewer or shorter words.`;
    const all = here.createElement('p');
    all.className = 'docs-sitesearch__all';
    const link = here.createElement('a');
    link.href = new URL(`search.html?q=${encodeURIComponent(q.trim())}`, root).href;
    link.textContent = 'See all results';
    all.append(link);
    const list = here.createElement('ol');
    list.className = 'docs-results';
    // The top five, at most two from one page while other pages have results, so the list shows more than one page.
    const perPage = new Map(), first = [], rest = [];
    for (const r of res ?? []) {
      const u = r.e.u.split('#')[0], n = perPage.get(u) ?? 0;
      perPage.set(u, n + 1);
      (n < 2 ? first : rest).push(r);
    }
    const top = [...first, ...rest].slice(0, 5);
    list.append(...top.map(item));
    preview.replaceChildren(note, ...(list.children.length ? [list] : []), all);
    preview.hidden = false;
    timer = setTimeout(() => { heard.textContent = note.textContent; }, 500);
  };
  input.addEventListener('input', render);
  // Escape from a result puts the cursor back in the field: that focus must not open the list again.
  let quiet = false;
  input.addEventListener('focus', () => { if (!quiet && input.value.trim()) render(); });
  form.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && !preview.hidden) { ev.preventDefault(); hide(); quiet = true; input.focus(); quiet = false; }
  });
  form.addEventListener('focusout', (ev) => { if (ev.relatedTarget && !form.contains(ev.relatedTarget)) hide(); });
  here.addEventListener('pointerdown', (ev) => { if (!form.contains(ev.target)) hide(); });
  menu?.addEventListener('toggle', () => { if (menu.open) hide(); });
  getTitles().catch(() => {});
  if (input.value.trim() && here.activeElement === input) render();
}

// ---- The search page --------------------------------------------------------------------------------------------
// Results as people type, the search kept in the address so it can be shared. Every page, A to Z, stays below: it is
// what the page shows without JavaScript.
function page(input) {
  const status = here.getElementById('search-status');
  const heading = here.getElementById('results');
  const list = here.getElementById('search-results');
  const settled = () => here.documentElement.classList.add('docs-searched');
  let timer = 0, said = 0;
  const run = async (query, announce) => {
    const q = query.trim();
    const url = new URL(location.href);
    if (q) url.searchParams.set('q', q); else url.searchParams.delete('q');
    history.replaceState(null, '', url);
    clearTimeout(said);
    if (!q) { list.replaceChildren(); list.hidden = heading.hidden = true; status.textContent = ''; settled(); return; }
    const res = await find(q, true);
    if (input.value.trim() !== q) return;
    const text = res === null ? 'Search could not load. Try again, or choose from every page below.'
      : res.length ? `${correctedNote(res, q)}${partialNote(res)}${count(res.length)}${res.corrected.length || res.partial ? '.' : ` for ‘${q}’`}`
        : `Nothing found for ‘${q}’. Check the spelling, or try fewer or shorter words.`;
    list.replaceChildren(...(res ?? []).map(item));
    list.hidden = heading.hidden = !res?.length;
    if (announce) said = setTimeout(() => { status.textContent = text; }, 500); else status.textContent = text;
    settled();
  };
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => run(input.value, true), 150); });
  input.form.addEventListener('submit', (ev) => { ev.preventDefault(); run(input.value, false); });
  const initial = new URLSearchParams(location.search).get('q') ?? '';
  input.value = initial;
  run(initial, false);
}

if (here) {
  const field = here.getElementById('docs-q');
  if (field) masthead(field);
  const own = here.getElementById('search-q');
  if (own) page(own);
}
