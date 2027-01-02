#!/usr/bin/env node
// ggds-check: is a government website ready? Checks a live website, or a folder of its built pages, against the
// rules in rules.mjs, and names each rule's published source and the clauses of Volume III: Implementation Standards
// & Operational Manual (Office of the President, 2026) it gives evidence for. It is a readiness check: it finds what
// can be tested automatically, and is not a certificate of compliance. People must still do, and evidence, the
// institutional parts (--evidence lists them).
//
//   npx @ggds/check https://www.example.gov.gh        the live site: pages, server, email domain and speed
//   npx @ggds/check ./dist                            built pages in a folder (no server checks), e.g. in CI
//
//   --pages <n>     how many pages to check, following links from the homepage (default 10; a folder: all)
//   --json          the results as JSON, for other tools
//   --evidence      the results as a Markdown evidence report, shaped as Volume III's Website Review Submission
//                   Form (G4.1) and Website Compliance Checklist (G5.1), with a corrective action plan
//   --institution "<name>"   the institution's name, for the evidence report
//   --no-dns        skip the email domain checks
//   --strict        warnings fail too
//   --budget-kb <n> fail when the homepage downloads more than this many KB (otherwise its weight is information)
//
// It exits with 1 when a check fails, so a build or CI job can stop on it. The browser checks (axe-core on a computer
// and a phone, 320px, the first Tab, JavaScript off, how long pages take to load, and on a live site what the first
// visit loads) run when the site has @playwright/test (or playwright) and @axe-core/playwright installed; without them
// it says it did not run. Automated testing finds only some accessibility problems: test with people too.
// No dependencies (Node.js 20 or later).
import { existsSync, readFileSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { resolveCaa, resolveTxt } from 'node:dns/promises';
import { createRequire } from 'node:module';
import { extname, join, relative, resolve, sep } from 'node:path';
import { checkServerIdentity, connect } from 'node:tls';
import { inflateSync, constants as zlib } from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { AREAS, GROUPS, INSTITUTIONAL, RULES, SOURCES } from './rules.mjs';

const here = fileURLToPath(new URL('./', import.meta.url));
const { version: CHECKER_VERSION } = JSON.parse(readFileSync(join(here, 'package.json'), 'utf8'));
/** Sample text, example content and "unfinished" phrases, shared with GGDS Switch's Tidy up content. */
export const PLACEHOLDERS = JSON.parse(readFileSync(join(here, 'placeholders.json'), 'utf8'));
const TIMEOUT = 20000;
const UA = `ggds-check/${CHECKER_VERSION} (+https://github.com/ghana-gds/ggds)`;

// ---------------------------------------------------------------------------------------------------------------
// Reading HTML without a parser: enough for these checks. Comments, scripts and styles are removed first.

const clean = (html) => html.replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|template)\b[\s\S]*?<\/\1\s*>/gi, (m, t) => `<${t}></${t}>`);
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'))?.slice(1).find((v) => v !== undefined);
const hasAttr = (tag, name) => new RegExp(`\\s${name}(\\s*=|[\\s/>])`, 'i').test(tag);
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'gi'))].map((m) => m[0]);
const text = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
/** Lower case, without accents (written as letters or as HTML entities), to compare words. */
const plain = (s) => s.replace(/&([a-z])(?:acute|grave|circ|cedil|uml);/gi, '$1')
  .replace(/&#(x[\da-f]+|\d+);/gi, (m, n) => { const c = Number(n[0].toLowerCase() === 'x' ? `0${n}` : n); return c <= 0x10ffff ? String.fromCodePoint(c) : m; })
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** The links every footer has, and the words a page in French (<html lang="fr">) may use for each, without accents. */
const FOOTER_LINKS = {
  accessibility: ['accessibilite'],
  privacy: ['confidentialite', 'vie privee', 'donnees personnelles'],
  disclaimer: ['avertissement', 'non-responsabilite'],
};
const hasClass = (html, cls) => new RegExp(`class\\s*=\\s*["'][^"']*(?<![\\w-])${cls}(?![\\w-])`, 'i').test(html);
const links = (html) => [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)].map((m) => ({ tag: m[0], href: attr(`<a ${m[1]}>`, 'href'), text: text(m[2]) }));
/** The element with this class, from its opening tag to its matching closing tag. */
function element(html, cls, name) {
  const open = html.search(new RegExp(`<${name}\\b[^>]*class\\s*=\\s*["'][^"']*(?<![\\w-])${cls}(?![\\w-])`, 'i'));
  const start = open >= 0 ? open : html.search(new RegExp(`<${name}\\b`, 'i'));
  return start < 0 ? '' : span(html, start, name);
}
/** From the opening tag at start to its matching closing tag. */
function span(html, start, name) {
  let depth = 0;
  for (const m of html.slice(start).matchAll(new RegExp(`<(/?)${name}\\b[^>]*>`, 'gi'))) {
    depth += m[1] ? -1 : 1;
    if (depth === 0) return html.slice(start, start + m.index + m[0].length);
  }
  return html.slice(start);
}
/** "1 link", "2 links". */
const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** The first element, of any kind, whose attribute (id or class) has this value; '' when there is none. */
function elementWith(html, name, value) {
  const test = name === 'class' ? `[^"']*(?<![\\w-])${escape(value)}(?![\\w-])[^"']*` : escape(value);
  const m = html.match(new RegExp(`<([a-z][a-z0-9-]*)\\b[^>]*\\s${name}\\s*=\\s*["']?${test}["'\\s>]`, 'i'));
  return m ? span(html, m.index, m[1]) : '';
}

// ---------------------------------------------------------------------------------------------------------------
// Dates: <time datetime="2026-12-16">, and dates written out, such as "16 December 2026".

const DAY = 86400000;
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const isoDay = (s) => {
  const m = String(s ?? '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  const d = m && new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d && !Number.isNaN(+d) ? d : null;
};
const writtenDates = (s) => [...s.matchAll(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(january|february|march|april|may|june|july|august|september|october|november|december),?\s+(\d{4})\b/gi)]
  .map((m) => new Date(Date.UTC(+m[3], MONTHS.indexOf(m[2].toLowerCase()), +m[1])));
const times = (html) => tags(html, 'time').map((t) => isoDay(attr(t, 'datetime'))).filter(Boolean);
const newest = (dates) => (dates.length ? new Date(Math.max(...dates)) : null);
const day = (d) => d.toISOString().slice(0, 10);
const daysSince = (d, now) => Math.floor((+now - +d) / DAY);
const ago = (d, now) => `${day(d)}, ${daysSince(d, now)} days ago`;
const upTo = (now) => (d) => +d <= +now;

/** Where a page says when it was reviewed: "Page last reviewed", "Last updated" and the like. */
const REVIEWED = /last reviewed|last updated|page updated|reviewed on|updated on/i;
const reviewSnippets = (html) => [...html.matchAll(new RegExp(REVIEWED.source, 'gi'))].map((m) => html.slice(m.index, m.index + 400).split(/<\/(?:p|div|dd|li|section|footer)>/i)[0]);

/**
 * When a page says it was last reviewed: <meta name="dcterms.modified">, or a date next to "last reviewed" or "last
 * updated" (GGDS: <p class="ggds-page-meta">Page last reviewed: <time datetime>). The newest, or null.
 */
export function reviewDate(raw) {
  const html = clean(raw);
  const dates = tags(html, 'meta').filter((t) => ['dcterms.modified', 'dc.date.modified', 'article:modified_time'].includes((attr(t, 'name') ?? attr(t, 'property') ?? '').toLowerCase())).map((t) => isoDay(attr(t, 'content')));
  for (const s of [...reviewSnippets(html), elementWith(html, 'class', 'ggds-page-meta')]) dates.push(...times(s), ...writtenDates(text(s)));
  return newest(dates.filter(Boolean));
}

/** The dates of a page's dated items (news, notices, tenders): its <time datetime>s, without its review date. */
function itemDates(html) {
  let h = html.replace(elementWith(html, 'class', 'ggds-page-meta') || '\u0000', '');
  for (const s of reviewSnippets(h)) h = h.replace(s, '');
  return times(h);
}

/** Text as the placeholder phrases are written: lower case, plain apostrophes and spaces. */
const normalise = (s) => s.toLowerCase().replace(/[\u2018\u2019\u2032]/g, "'").replace(/[\u00a0\s]+/g, ' ').trim();

/**
 * The placeholder phrases in a piece of text (and, if given, a page's main heading), as
 * [{ text, kind, label, fix }], one per phrase found. `fix` is false for phrases a person should check, such as
 * "coming soon", which can be real.
 */
export function findPlaceholders(text, heading = '') {
  const t = normalise(text);
  const h = normalise(heading);
  const found = [
    ...PLACEHOLDERS.phrases.filter((p) => t.includes(p.text)),
    ...PLACEHOLDERS.titles.filter((p) => h === p.text),
    ...PLACEHOLDERS.titlePatterns.filter((p) => new RegExp(p.pattern, 'i').test(h)).map((p) => ({ ...p, text: h })),
  ];
  // "coming soon" is already said by "content coming soon".
  const kept = found.filter((p) => !found.some((q) => q !== p && q.text.includes(p.text)));
  return kept.map((p) => ({ ...p, ...PLACEHOLDERS.kinds[p.kind] }));
}

/** The content.placeholder result for what findPlaceholders found. */
function placeholderResult(found) {
  if (!found.length) return { status: 'pass', detail: '' };
  const byKind = new Map();
  for (const f of found) byKind.set(f.label, [...(byKind.get(f.label) ?? []), `"${f.text}"`]);
  return { status: found.some((f) => f.fix) ? 'fail' : 'warn', detail: [...byKind].map(([label, ts]) => `${label}: ${ts.join(', ')}`).join('; ') };
}

/** The checks on one page's HTML. Returns { id: { status, detail } }. */
export function checkPage(raw) {
  const html = clean(raw);
  const r = {};
  const set = (id, status, detail = '') => { r[id] = { status, detail }; };

  const lang = attr(tags(html, 'html')[0] ?? '', 'lang');
  set('page.lang', lang ? 'pass' : 'fail', lang ? `lang="${lang}"` : 'no lang on <html>');
  const title = text(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '');
  set('page.title', title ? 'pass' : 'fail', title ? `"${title.slice(0, 70)}"` : 'no <title>, or it is empty');

  const vp = tags(html, 'meta').find((t) => (attr(t, 'name') ?? '').toLowerCase() === 'viewport');
  const vpc = (vp && attr(vp, 'content') || '').toLowerCase().replace(/\s/g, '');
  const maxScale = Number(vpc.match(/maximum-scale=([\d.]+)/)?.[1] ?? Infinity);
  if (!vp) set('page.zoom', 'warn', 'no viewport meta: phones show the desktop layout, shrunk');
  else if (/user-scalable=(no|0)/.test(vpc) || maxScale < 2) set('page.zoom', 'fail', `the viewport stops zooming: "${attr(vp, 'content')}"`);
  else if (!vpc.includes('width=device-width')) set('page.zoom', 'warn', 'the viewport has no width=device-width');
  else set('page.zoom', 'pass');

  const imgs = tags(html, 'img');
  const noAlt = imgs.filter((t) => !hasAttr(t, 'alt'));
  set('page.alt', noAlt.length ? 'fail' : 'pass', noAlt.length ? `${noAlt.length} of ${imgs.length} images have no alt: ${noAlt.slice(0, 2).map((t) => attr(t, 'src')).join(', ')}` : `${imgs.length} images`);
  const noSize = imgs.filter((t) => !(hasAttr(t, 'width') && hasAttr(t, 'height')));
  set('page.image-size', noSize.length ? 'warn' : 'pass', noSize.length ? `${noSize.length} of ${imgs.length} images have no width and height` : `${imgs.length} images`);

  // The skip link: the first link in the body, to an element on the page.
  const body = html.slice(Math.max(0, html.search(/<body\b/i)));
  const first = links(body)[0];
  const target = first?.href?.startsWith('#') ? first.href.slice(1) : '';
  const targetExists = target && new RegExp(`\\sid\\s*=\\s*["']?${target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'\\s>]`).test(html);
  if (!first || !target) set('page.skip-link', 'fail', first ? `the first link goes to ${first.href}, not to the main content` : 'no links');
  else if (!targetExists) set('page.skip-link', 'fail', `the skip link goes to #${target}, which is not on the page`);
  else set('page.skip-link', 'pass', `"${first.text}" → #${target}`);

  set('page.banner', hasClass(html, 'ggds-banner') ? 'pass' : 'fail', hasClass(html, 'ggds-banner') ? '' : 'no ggds-banner');
  set('page.header', hasClass(html, 'ggds-header') ? 'pass' : 'fail', hasClass(html, 'ggds-header') ? '' : 'no ggds-header');
  const mains = tags(html, 'main').length + tags(html, '[a-z]+').filter((t) => /\srole\s*=\s*["']?main/i.test(t) && !/^<main/i.test(t)).length;
  set('page.main', mains === 1 ? 'pass' : 'fail', mains === 1 ? '' : mains ? `${mains} main landmarks` : 'no <main>');
  set('page.footer', hasClass(html, 'ggds-footer') ? 'pass' : 'fail', hasClass(html, 'ggds-footer') ? '' : 'no ggds-footer');
  set('page.tab-bar', hasClass(html, 'ggds-tab-bar') ? 'pass' : 'warn', hasClass(html, 'ggds-tab-bar') ? '' : 'no ggds-tab-bar for phones');

  const footer = element(html, 'ggds-footer', 'footer') || element(html, 'ggds-footer', 'div');
  const footerLinks = links(footer).map((l) => plain(l.text));
  const french = /^fr(-|$)/i.test(attr(tags(html, 'html')[0] ?? '', 'lang') ?? '');
  const missing = Object.entries(FOOTER_LINKS).filter(([en, fr]) => ![en, ...(french ? fr : [])].some((w) => footerLinks.some((t) => t.includes(w)))).map(([en]) => en);
  set('page.footer-links', !footer ? 'fail' : missing.length ? 'fail' : 'pass', !footer ? 'no footer' : missing.length ? `missing: ${missing.join(', ')}` : '');

  const h1 = text(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? '');
  r['content.placeholder'] = placeholderResult(findPlaceholders(text(body), h1));
  r['media.captions'] = captions(html);
  return r;
}

/** Videos need captions; embedded videos are checked by a person; audio needs a transcript. */
function captions(html) {
  const videos = [...html.matchAll(/<video\b[\s\S]*?<\/video>/gi)].map((m) => m[0]);
  const uncaptioned = videos.filter((v) => !tags(v, 'track').some((t) => /^(captions|subtitles)$/i.test(attr(t, 'kind') ?? '')));
  const embeds = tags(html, 'iframe').map((t) => attr(t, 'src') ?? '').filter((s) => /(youtube(-nocookie)?\.com|youtu\.be|vimeo\.com|facebook\.com)\//i.test(s));
  const audio = tags(html, 'audio').length;
  const transcript = links(html).some((l) => /transcript/i.test(l.text));
  if (uncaptioned.length) return { status: 'fail', detail: `${uncaptioned.length} of ${count(videos.length, 'video')} ${uncaptioned.length === 1 ? 'has' : 'have'} no captions (<track kind="captions">)` };
  const warn = [];
  if (embeds.length) warn.push(`${count(embeds.length, 'embedded video')} (${[...new Set(embeds.map((s) => s.replace(/^(https?:)?\/\//, '').split('/')[0]))].join(', ')}): check each has captions`);
  if (audio && !transcript) warn.push(`${count(audio, 'audio player')} and no link to a transcript: publish a transcript`);
  if (warn.length) return { status: 'warn', detail: warn.join('; ') };
  return { status: 'pass', detail: videos.length || audio ? `${count(videos.length, 'video')} with captions, ${count(audio, 'audio player')} with a transcript` : 'no video or audio' };
}

/** The GGDS stylesheets a page links, as absolute addresses. */
const stylesheets = (raw, base) => tags(clean(raw), 'link').filter((t) => /stylesheet/i.test(attr(t, 'rel') ?? '')).map((t) => attr(t, 'href')).filter(Boolean).map((h) => new URL(h, base).href);
const scripts = (raw, base) => tags(clean(raw).replace(/<script\b([^>]*)><\/script>/gi, '<script$1>'), 'script').map((t) => attr(t, 'src')).filter(Boolean).map((h) => new URL(h, base).href);
const images = (raw, base) => tags(clean(raw), 'img').map((t) => attr(t, 'src')).filter((s) => s && !s.startsWith('data:')).map((h) => new URL(h, base).href);

// ---------------------------------------------------------------------------------------------------------------
// The server

async function get(url, init = {}) {
  return fetch(url, { redirect: 'follow', ...init, headers: { 'user-agent': UA, 'accept-encoding': 'br, gzip', ...init.headers }, signal: AbortSignal.timeout(TIMEOUT) });
}

/** The checks on the homepage's response headers. */
export function checkHeaders(h) {
  const r = {};
  const set = (id, status, detail = '') => { r[id] = { status, detail }; };
  const hsts = h.get('strict-transport-security');
  const age = Number(hsts?.match(/max-age=(\d+)/i)?.[1] ?? 0);
  set('web.hsts', !hsts ? 'fail' : age < 31536000 ? 'warn' : 'pass', !hsts ? 'missing' : age < 31536000 ? `max-age=${age}: less than a year` : hsts);
  const csp = h.get('content-security-policy');
  const scriptSrc = csp?.match(/(?:^|;)\s*script-src\s+([^;]*)/i)?.[1] ?? csp?.match(/(?:^|;)\s*default-src\s+([^;]*)/i)?.[1] ?? '';
  set('web.csp', !csp ? 'fail' : /'unsafe-inline'/.test(scriptSrc) && !/'nonce-|'sha(256|384|512)-|'strict-dynamic'/.test(scriptSrc) ? 'warn' : 'pass', !csp ? 'missing' : /'unsafe-inline'/.test(scriptSrc) ? 'scripts allow \'unsafe-inline\'' : '');
  const frames = /frame-ancestors/i.test(csp ?? '') || /^(deny|sameorigin)$/i.test(h.get('x-frame-options') ?? '');
  set('web.frames', frames ? 'pass' : 'fail', frames ? '' : 'neither CSP frame-ancestors nor X-Frame-Options');
  set('web.nosniff', /^nosniff$/i.test(h.get('x-content-type-options') ?? '') ? 'pass' : 'fail', h.get('x-content-type-options') ?? 'missing');
  set('web.referrer', h.get('referrer-policy') ? 'pass' : 'fail', h.get('referrer-policy') ?? 'missing');
  set('web.permissions', h.get('permissions-policy') ? 'pass' : 'warn', h.get('permissions-policy') ? '' : 'missing');
  const announced = [h.get('server'), h.get('x-powered-by'), h.get('x-aspnet-version'), h.get('x-generator')].filter((v) => v && /\d/.test(v));
  set('web.server-version', announced.length ? 'warn' : 'pass', announced.join('; '));
  return r;
}

async function checkHttps(url) {
  const u = new URL(url);
  if (u.protocol !== 'https:') return { status: 'fail', detail: `${url} is not https` };
  try {
    const res = await fetch(`http://${u.host}/`, { redirect: 'manual', headers: { 'user-agent': UA }, signal: AbortSignal.timeout(TIMEOUT) });
    const to = res.headers.get('location') ?? '';
    if ([301, 302, 307, 308].includes(res.status) && to.startsWith('https://')) return { status: res.status === 301 || res.status === 308 ? 'pass' : 'warn', detail: `http:// → ${res.status} ${to}${res.status === 301 || res.status === 308 ? '' : ' (use a permanent 301 or 308)'}` };
    return { status: 'fail', detail: `http://${u.host}/ answers ${res.status}${to ? ` → ${to}` : ''}, without moving to https` };
  } catch {
    return { status: 'pass', detail: 'http:// does not answer: only https' };
  }
}

async function checkWpUsers(origin) {
  try {
    const res = await get(new URL('/wp-json/wp/v2/users', origin));
    const body = res.ok ? await res.text() : '';
    const users = (() => { try { return JSON.parse(body); } catch { return null; } })();
    if (Array.isArray(users) && users.length) return { status: 'fail', detail: `/wp-json/wp/v2/users lists ${users.length} user accounts` };
    return { status: 'pass', detail: res.status === 404 ? 'not WordPress, or the list is off' : `answers ${res.status}` };
  } catch {
    return { status: 'pass', detail: 'no answer' };
  }
}

/**
 * WordPress only: searches the whole website (its public search, /wp-json/wp/v2/search) for each sample-text and
 * example-content phrase, so pages that nothing links to are found too, then reads each page found to confirm it.
 */
export async function checkWpSample(origin) {
  const phrases = PLACEHOLDERS.phrases.filter((p) => PLACEHOLDERS.kinds[p.kind].fix);
  const search = async (p) => {
    const url = new URL('/wp-json/wp/v2/search', origin);
    url.searchParams.set('search', `"${p.text}"`); // in quotes: WordPress looks for the phrase, not each word
    url.searchParams.set('per_page', '10');
    try {
      const res = await get(url);
      const body = res.ok && /json/.test(res.headers.get('content-type') ?? '') ? JSON.parse(await res.text()) : null;
      return Array.isArray(body) ? body.filter((x) => typeof x?.url === 'string') : null;
    } catch { return null; }
  };
  const answers = await Promise.all(phrases.map(search));
  if (answers.every((a) => a === null)) return { status: 'skip', detail: 'not WordPress, or its search (wp-json) is off: only the pages checked were read' };
  const urls = [...new Set(answers.flatMap((a) => (a ?? []).map((x) => x.url)))]
    .filter((u) => { try { return new URL(u).origin === origin; } catch { return false; } }).slice(0, 20);
  const found = (await Promise.all(urls.map(async (url) => {
    try {
      const res = await get(url);
      if (!res.ok) return null;
      const html = clean(await res.text());
      const body = html.slice(Math.max(0, html.search(/<body\b/i)));
      const hits = findPlaceholders(text(body), text(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? '')).filter((f) => f.fix);
      return hits.length ? { path: new URL(res.url).pathname, hits } : null;
    } catch { return null; }
  }))).filter(Boolean);
  if (!found.length) return { status: 'pass', detail: `searched the whole website for ${phrases.length} phrases` };
  return {
    status: 'fail',
    detail: found.map((f) => `${f.path}: ${placeholderResult(f.hits).detail}`).join('\n'),
    pages: found.map((f) => f.path),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// The email domain

/** The registered domain to check: www.nca.gov.gh → nca.gov.gh. */
export const mailDomain = (host) => host.replace(/^www\./, '');

async function checkDns(domain) {
  const r = {};
  const txt = async (name) => { try { return (await resolveTxt(name)).map((parts) => parts.join('')); } catch { return []; } };
  const spf = (await txt(domain)).filter((t) => /^v=spf1\b/i.test(t));
  r['dns.spf'] = spf.length === 1
    ? { status: /[-~]all\b/.test(spf[0]) ? 'pass' : 'warn', detail: /[-~]all\b/.test(spf[0]) ? spf[0] : `${spf[0]} (end with -all or ~all)` }
    : { status: 'fail', detail: spf.length ? `${spf.length} SPF records: there must be one` : `no SPF record on ${domain}` };
  const dmarc = (await txt(`_dmarc.${domain}`)).find((t) => /^v=DMARC1\b/i.test(t));
  const policy = dmarc?.match(/;\s*p=(\w+)/i)?.[1]?.toLowerCase();
  r['dns.dmarc'] = !dmarc ? { status: 'fail', detail: `no DMARC record at _dmarc.${domain}` }
    : policy === 'none' ? { status: 'warn', detail: `p=none only reports forged email; move to quarantine or reject (${dmarc})` }
      : { status: 'pass', detail: dmarc };
  let caa = [];
  try { caa = await resolveCaa(domain); } catch { /* none */ }
  r['dns.caa'] = caa.length ? { status: 'pass', detail: caa.map((c) => `${Object.keys(c).find((k) => k !== 'critical')} ${Object.values(c).filter((v) => typeof v === 'string').join('')}`).join('; ') } : { status: 'fail', detail: `no CAA record on ${domain}` };
  return r;
}

// ---------------------------------------------------------------------------------------------------------------
// Accessibility, in a real browser, when the site has the tools

async function loadAxe() {
  const from = [join(process.cwd(), 'noop.js'), join(here, 'noop.js')];
  const load = async (names) => {
    for (const base of from) for (const n of names) {
      try { return await import(pathToFileURL(createRequire(base).resolve(n)).href); } catch { /* next */ }
    }
    return null;
  };
  const pw = await load(['@playwright/test', 'playwright']);
  const axe = await load(['@axe-core/playwright']);
  return pw && axe ? { chromium: pw.chromium ?? pw.default?.chromium, AxeBuilder: axe.default ?? axe.AxeBuilder } : null;
}

/** The rules that need a real browser: what each reports when the tools are missing. */
const BROWSER_RULES = ['a11y.axe', 'a11y.axe-phone', 'a11y.reflow', 'a11y.focus-start', 'a11y.no-javascript', 'fast.load'];
const PRIVACY_RULES = ['privacy.third-parties', 'privacy.cookies'];
const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const PHONE = { viewport: { width: 375, height: 800 }, isMobile: true, hasTouch: true };

const skipAll = (ids, detail) => Object.fromEntries(ids.map((id) => [id, { status: 'skip', detail }]));

/** Every axe failure across pages, in one result. */
function axeResult(found, n, short) {
  if (!found.size) return { status: 'pass', detail: `${n} pages: no automated failures (test with people too)` };
  const where = (pages) => { const p = [...pages].map(short); return `${p.slice(0, 3).join(', ')}${p.length > 3 ? ` and ${p.length - 3} more` : ''}`; };
  return {
    status: 'fail',
    detail: [...found].map(([id, f]) => `${id} (${f.impact}): ${f.help}, ${f.nodes} times on ${where(f.pages)}`).join('\n'),
    pages: [...new Set([...found.values()].flatMap((f) => [...f.pages].map(short)))],
  };
}

async function axeInto(found, tools, page, url) {
  const res = await new tools.AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  for (const v of res.violations) {
    const f = found.get(v.id) ?? { help: v.help, impact: v.impact, pages: new Set(), nodes: 0 };
    f.pages.add(url);
    f.nodes += v.nodes.length;
    found.set(v.id, f);
  }
}

/**
 * The checks in a real browser, for each page: axe on a computer and on a phone, sideways scrolling at 320px, where
 * the first Tab goes, the content with JavaScript off, and (live: a live site) what the first visit loads from other
 * websites, the cookies it sets and how long each page takes to load. Each reports 'skip' when the browser tools are
 * missing, never 'pass'.
 */
async function checkBrowser(urls, { live = false } = {}) {
  const tools = await loadAxe();
  const missing = 'not run: install @playwright/test and @axe-core/playwright (then npx playwright install chromium)';
  if (!tools) return { ...skipAll(BROWSER_RULES, missing), ...(live ? skipAll(PRIVACY_RULES, missing) : {}) };
  const short = (u) => (u.startsWith('file:') ? u.split('/').slice(-2).join('/') : new URL(u).pathname);
  let browser;
  try {
    browser = await tools.chromium.launch();
    const desktop = new Map();
    const phone = new Map();
    const wide = [];
    const badStart = [];
    const empty = [];
    const others = new Map(); // origin → pages
    const cookies = new Map(); // name → pages
    const unreachable = [];
    const loads = []; // [page, milliseconds]
    for (const url of urls) {
     try {
      // A computer: axe, the first Tab, and (live) what the first visit loads and sets.
      const context = await browser.newContext();
      const page = await context.newPage();
      const origin = /^https?:/.test(url) ? new URL(url).origin : null;
      page.on('request', (req) => {
        const o = /^https?:/.test(req.url()) ? new URL(req.url()).origin : null;
        if (origin && o && o !== origin) others.set(o, [...(others.get(o) ?? []), short(url)]);
      });
      await page.goto(url, { waitUntil: 'load', timeout: TIMEOUT });
      if (live) {
        // Navigation timing: from the request to the end of the load event.
        const loaded = () => performance.getEntriesByType('navigation')[0]?.loadEventEnd ?? 0;
        await page.waitForFunction(loaded, null, { timeout: 5000 }).catch(() => {});
        const ms = Math.round(await page.evaluate(loaded));
        if (ms) loads.push([short(url), ms]);
      }
      await axeInto(desktop, tools, page, url);
      await page.keyboard.press('Tab');
      const start = await page.evaluate(() => {
        const el = document.activeElement;
        const href = el?.getAttribute?.('href') ?? '';
        return el?.tagName === 'A' && href.startsWith('#') && !!document.getElementById(decodeURIComponent(href.slice(1)));
      });
      if (!start) badStart.push(short(url));
      if (live) for (const c of await context.cookies()) cookies.set(c.name, [...(cookies.get(c.name) ?? []), short(url)]);
      await context.close();

      // A phone: axe, then the narrowest screen GGDS supports.
      const small = await browser.newContext(PHONE);
      const p = await small.newPage();
      await p.goto(url, { waitUntil: 'load', timeout: TIMEOUT });
      await axeInto(phone, tools, p, url);
      await p.setViewportSize({ width: 320, height: 800 });
      const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (over > 0) wide.push(`${short(url)} (${over}px too wide)`);
      await small.close();

      // JavaScript off.
      const plain = await browser.newContext({ javaScriptEnabled: false });
      const q = await plain.newPage();
      await q.goto(url, { waitUntil: 'load', timeout: TIMEOUT });
      const chars = await q.evaluate(() => (document.querySelector('main')?.innerText ?? '').trim().length);
      if (!chars) empty.push(short(url));
      await plain.close();
     } catch (e) {
      // One page that does not load (moved, or being rebuilt) is reported; the other pages are still checked.
      unreachable.push(`${short(url)} (${e.message.split('\n')[0]})`);
     }
    }
    const reached = urls.length - unreachable.length;
    if (!reached) throw new Error(`no page could be loaded: ${unreachable.join('; ')}`);
    const n = reached;
    const note = unreachable.length ? `\nnot loaded, so not checked: ${unreachable.join('; ')}` : '';
    const list = (xs) => `${xs.slice(0, 4).join(', ')}${xs.length > 4 ? ` and ${xs.length - 4} more` : ''}`;
    const out = {
      'a11y.axe': axeResult(desktop, n, short),
      'a11y.axe-phone': axeResult(phone, n, short),
      'a11y.reflow': wide.length ? { status: 'fail', detail: `scrolls sideways at 320px: ${list(wide)}` } : { status: 'pass', detail: `${n} pages fit 320px` },
      'a11y.focus-start': badStart.length ? { status: 'fail', detail: `the first Tab does not go to a working skip link: ${list(badStart)}` } : { status: 'pass', detail: `${n} pages: the first Tab goes to the skip link` },
      'a11y.no-javascript': empty.length ? { status: 'fail', detail: `<main> is empty, or missing, without JavaScript: ${list(empty)}` } : { status: 'pass', detail: `${n} pages show their content without JavaScript` },
    };
    if (note) for (const r of Object.values(out)) r.detail = `${r.detail ?? ''}${note}`.trim();
    const slow = loads.filter(([, ms]) => ms > 3000).sort((a, b) => b[1] - a[1]);
    const slowest = [...loads].sort((a, b) => b[1] - a[1])[0];
    const secs = ([p, ms]) => `${p} (${(ms / 1000).toFixed(1)} s)`;
    const from = 'measured on a computer, from where this check ran';
    out['fast.load'] = !live ? { status: 'skip', detail: 'measured on a live site only' }
      : !loads.length ? { status: 'skip', detail: 'no load times could be read' }
        : slow.length ? { status: 'fail', detail: `${slow.length} of ${count(loads.length, 'page')} take more than three seconds to load: ${listed(slow.map(secs))} (${from})` }
          : { status: 'pass', detail: `the slowest of ${count(loads.length, 'page')}: ${secs(slowest)} (${from})` };
    if (live) {
      out['privacy.third-parties'] = others.size
        ? { status: 'warn', detail: `the first visit loads from ${list([...others.keys()].sort())}: check each is needed, and waits for people to agree if it is not` }
        : { status: 'pass', detail: 'everything came from the website itself' };
      out['privacy.cookies'] = cookies.size
        ? { status: 'warn', detail: `set on the first visit: ${list([...cookies.keys()].sort())}: only cookies the website needs to work may be set before people agree` }
        : { status: 'pass', detail: 'none set on the first visit' };
    }
    return out;
  } catch (e) {
    const detail = `not run: ${e.message.split('\n')[0]}`;
    return { ...skipAll(BROWSER_RULES, detail), ...(live ? skipAll(PRIVACY_RULES, detail) : {}) };
  } finally {
    await browser?.close();
  }
}

// ---------------------------------------------------------------------------------------------------------------
// GGDS and speed

async function checkGgds(sheets, readSheet) {
  const r = {};
  let version = null;
  for (const href of sheets) {
    const css = await readSheet(href).catch(() => '');
    const m = css.match(/\/\*!\s*GGDS\s+(\d+\.\d+\.\d+)/);
    if (m) { version = m[1]; break; }
    if (/\.ggds-banner\b/.test(css)) version ??= 'unknown';
  }
  r['ggds.css'] = version ? { status: 'pass', detail: version === 'unknown' ? 'GGDS styles found, version not stated' : `GGDS ${version}` } : { status: 'fail', detail: 'no GGDS stylesheet found' };
  if (version && version !== 'unknown') {
    const [a, b] = version.split('.').map(Number);
    const [x, y] = CHECKER_VERSION.split('.').map(Number);
    r['ggds.version'] = a < x || (a === x && b < y) ? { status: 'warn', detail: `GGDS ${version}; ${CHECKER_VERSION} is out (read What's new before you update)` } : { status: 'pass', detail: `GGDS ${version}` };
  } else r['ggds.version'] = { status: 'skip', detail: 'version not known' };
  return r;
}

async function checkSpeed(homeUrl, homeRes, homeHtml, budgetKb) {
  const resources = [...new Set([...stylesheets(homeHtml, homeUrl), ...scripts(homeHtml, homeUrl), ...images(homeHtml, homeUrl)])];
  const host = new URL(homeUrl).host;
  let total = Buffer.byteLength(homeHtml);
  const uncompressed = [];
  const uncached = [];
  const isText = (type) => /text\/|javascript|json|svg|xml/.test(type ?? '');
  if (isText(homeRes.headers.get('content-type')) && !homeRes.headers.get('content-encoding')) uncompressed.push('the page itself');
  await Promise.all(resources.map(async (url) => {
    try {
      const res = await get(url);
      const body = Buffer.from(await res.arrayBuffer());
      const sent = Number(res.headers.get('content-length')) || body.length;
      total += sent;
      if (isText(res.headers.get('content-type')) && !res.headers.get('content-encoding') && body.length > 1024) uncompressed.push(url);
      const cc = res.headers.get('cache-control') ?? '';
      const age = Number(cc.match(/max-age=(\d+)/)?.[1] ?? 0);
      if (new URL(url).host === host && (/no-store|no-cache/.test(cc) || age < 86400) && !res.headers.get('expires')) uncached.push(url);
    } catch { /* unreachable files are not this check's business */ }
  }));
  const short = (u) => (u.startsWith('the ') ? u : new URL(u).pathname);
  return {
    'fast.compression': uncompressed.length ? { status: 'warn', detail: `sent uncompressed: ${uncompressed.slice(0, 4).map(short).join(', ')}${uncompressed.length > 4 ? ` and ${uncompressed.length - 4} more` : ''}` } : { status: 'pass' },
    'fast.cache': uncached.length ? { status: 'warn', detail: `kept for less than a day: ${uncached.slice(0, 4).map(short).join(', ')}${uncached.length > 4 ? ` and ${uncached.length - 4} more` : ''}` } : { status: 'pass' },
    // No published budget exists, so the weight is information unless the site sets its own (--budget-kb).
    'fast.weight': !budgetKb ? { status: 'info', detail: `${Math.round(total / 1024)} KB in ${resources.length + 1} files` }
      : total / 1024 > budgetKb ? { status: 'fail', detail: `${Math.round(total / 1024)} KB in ${resources.length + 1} files, over the ${budgetKb} KB budget` }
        : { status: 'pass', detail: `${Math.round(total / 1024)} KB in ${resources.length + 1} files, within the ${budgetKb} KB budget` },
  };
}

// ---------------------------------------------------------------------------------------------------------------
// The certificate, and the WordPress doors

/** The web.tls result for a certificate (as node:tls gives it), for host, on the date now. */
export function certResult(cert, host, now = new Date()) {
  if (!cert?.valid_to) return { status: 'fail', detail: 'the server sent no certificate' };
  const until = new Date(cert.valid_to);
  const from = new Date(cert.valid_from ?? 0);
  if (+until < +now) return { status: 'fail', detail: `the certificate expired on ${day(until)}` };
  if (+from > +now) return { status: 'fail', detail: `the certificate is not valid until ${day(from)}` };
  if (checkServerIdentity(host, cert)) {
    const names = (cert.subjectaltname ?? '').split(/,\s*/).map((n) => n.replace(/^DNS:/, '')).filter(Boolean);
    return { status: 'fail', detail: `the certificate is not for ${host}: it is for ${names.join(', ') || cert.subject?.CN || 'another address'}` };
  }
  const left = Math.floor((+until - +now) / DAY);
  if (left < 30) return { status: 'warn', detail: `the certificate expires on ${day(until)}, in ${left} days: renew it now` };
  return { status: 'pass', detail: `valid until ${day(until)}${cert.issuer?.O ? `, from ${cert.issuer.O}` : ''}` };
}

function checkTls(url, now) {
  const u = new URL(url);
  return new Promise((done) => {
    const socket = connect({ host: u.hostname, port: Number(u.port) || 443, servername: u.hostname, rejectUnauthorized: false, timeout: TIMEOUT });
    const fail = (e) => { socket.destroy(); done({ status: 'skip', detail: `could not read the certificate: ${e.message ?? e}` }); };
    socket.once('timeout', () => fail(new Error('no answer')));
    socket.once('error', fail);
    socket.once('secureConnect', () => {
      const cert = socket.getPeerCertificate();
      const r = certResult(cert, u.hostname, now);
      const known = ['CERT_HAS_EXPIRED', 'CERT_NOT_YET_VALID', 'ERR_TLS_CERT_ALTNAME_INVALID'];
      const error = String(socket.authorizationError ?? '');
      socket.end();
      if (r.status !== 'fail' && !socket.authorized && !known.includes(error)) done({ status: 'fail', detail: `browsers do not trust the certificate (${error}): ${error === 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' ? 'the server does not send the intermediate certificate' : 'use one from a public authority'}` });
      else done(r);
    });
  });
}

/** WordPress's sign-in page and XML-RPC: open to everyone is a door left open. */
export async function checkAdmin(origin) {
  const probe = async (path, init) => {
    try {
      const res = await get(new URL(path, origin), init);
      const body = res.status === 200 || res.status === 405 ? (await res.text()).slice(0, 200000) : (await res.body?.cancel(), '');
      return { status: res.status, body, location: res.headers.get('location') ?? '' };
    } catch { return null; }
  };
  const [login, xmlrpc, admin] = await Promise.all([probe('/wp-login.php'), probe('/xmlrpc.php'), probe('/wp-admin/', { redirect: 'manual' })]);
  const found = [];
  if (login?.status === 200 && /id\s*=\s*["']?loginform|name\s*=\s*["']?log["'\s>]|user_login/i.test(login.body)) {
    found.push(`the WordPress sign-in page (/wp-login.php) is public: restrict it (by IP or VPN) and require two-step verification for every administrator${/wp-login\.php/.test(admin?.location ?? '') ? '; /wp-admin/ leads to it' : ''}`);
  }
  if (xmlrpc && (xmlrpc.status === 405 || (xmlrpc.status === 200 && /xml-?rpc/i.test(xmlrpc.body)))) {
    found.push(`XML-RPC is on (/xmlrpc.php answers ${xmlrpc.status}): turn it off`);
  }
  return found.length ? { status: 'warn', detail: found.join('\n') } : { status: 'pass', detail: 'not WordPress, or locked down' };
}

// ---------------------------------------------------------------------------------------------------------------
// The website as a whole: the pages it must have, how current they are, its links and its documents

/** The areas every government website must have (Volume I), as words in a link's text or address. */
const MUST_HAVE = [
  ['leadership', /leadership|management|board|our leaders/i],
  ['organisation structure', /organi[sz]ation(al)? (chart|structure)|structure|directorates|departments/i],
  ['contact details', /contact/i],
  ['publications', /publications|reports|documents|resources/i],
  ['news and notices', /news|press|media|notices|announcements/i],
  ['services', /services/i],
  ['service charter', /charter/i],
  ['right to information', /right to information|\brti\b/i],
  ['procurement', /procurement|tenders?/i],
  ['laws and regulations', /\blaws?\b|legal|legislation|regulations|\bacts?\b/i],
  ['archive', /archive/i],
];
const RTI = /right[\s_-]+to[\s_-]+information|\brti\b/i;
const SOCIAL = /(^|\.)(facebook\.com|fb\.com|x\.com|twitter\.com|linkedin\.com|tiktok\.com|youtube\.com|youtu\.be|instagram\.com|whatsapp\.com|threads\.net)$/i;
const SHARE = /sharer|\/share(\.php)?\b|\/intent\/|sharearticle|\/send\b|[?&](u|url|text)=/i;
const LANGUAGES = { en: 'English', ak: 'Akan', tw: 'Twi', fat: 'Fante', ee: 'Ewe', gaa: 'Ga', dag: 'Dagbani', ha: 'Hausa', nzi: 'Nzema', fr: 'French', ar: 'Arabic' };
const MAX_LINKS = 150;
const MAX_PDFS = 10;

/** A link's address, as words: /right-to-information/ → "right to information". */
const words = (href) => { try { return decodeURIComponent(href); } catch { return href; } };
const hrefWords = (href) => words(href).replace(/[-_/.]+/g, ' ');
const listed = (xs, n = 4) => `${xs.slice(0, n).join(', ')}${xs.length > n ? ` and ${xs.length - n} more` : ''}`;

/** Runs a rule; a rule that cannot finish says so ('skip'), and never stops the check. */
async function safely(fn) {
  try { return await fn(); } catch (e) { return { status: 'skip', detail: `not run: ${String(e?.message ?? e).split('\n')[0]}` }; }
}

/** Every page's links, resolved: [{ page, url, href, text }]. */
function siteLinks(pages, resolveLink) {
  return pages.flatMap((p) => links(p.html).filter((l) => l.href && !/^(#|mailto:|tel:|javascript:|data:)/i.test(l.href.trim()))
    .map((l) => ({ page: p, href: l.href, text: l.text, url: resolveLink(l.href.trim(), p.url) })).filter((l) => l.url));
}

/** A page: one already checked, or read now. null when it does not load. */
async function readPage(url, pages, reader) {
  const bare = url.split('#')[0];
  const known = pages.find((p) => p.url === bare);
  if (known) return known;
  const got = await reader.page(bare).catch(() => null);
  return got?.status === 200 && got.html ? { url: got.url ?? bare, name: reader.name(got.url ?? bare), html: clean(got.html) } : null;
}

/**
 * The rules about the website as a whole. pages: [{ url, name, html }] (html cleaned), the homepage first. reader
 * reads what the pages link to: page(url) → { status, url, html }, bytes(url) → Buffer, status(url) → number or an
 * error code, name(url) → a short name, and resolve(href, base) → an address, or null for one not to check.
 */
export async function checkSite(pages, { reader, now = new Date(), live = false }) {
  const r = {};
  const all = siteLinks(pages, reader.resolve);
  const home = pages[0];

  r['content.pages'] = await safely(() => {
    const haystack = [...all.map((l) => `${l.text} ${hrefWords(l.href)}`), ...pages.map((p) => hrefWords(p.name))].join('\n');
    const found = MUST_HAVE.filter(([, re]) => re.test(haystack)).map(([label]) => label);
    const missing = MUST_HAVE.map(([label]) => label).filter((l) => !found.includes(l));
    const where = live ? 'linked from the pages checked' : 'among or linked from the pages checked';
    if (!missing.length) return { status: 'pass', detail: `all found: ${found.join(', ')}` };
    return { status: missing.length >= 3 ? 'fail' : 'warn', detail: `not ${where}: ${missing.join(', ')}` };
  });

  r['content.reviewed'] = await safely(() => {
    const none = [];
    const old = [];
    for (const p of pages) {
      const d = reviewDate(p.html);
      if (!d) none.push(p.name);
      else if (daysSince(d, now) > 183) old.push(`${p.name} (${ago(d, now)})`);
    }
    const detail = [
      none.length && `no review date (<meta name="dcterms.modified"> or "Page last reviewed"): ${listed(none)}`,
      old.length && `last reviewed more than six months ago (review general information twice a year): ${listed(old)}`,
    ].filter(Boolean).join('\n');
    return detail ? { status: 'warn', detail, pages: [...none, ...old.map((o) => o.split(' (')[0])] } : { status: 'pass', detail: `${count(pages.length, 'page')} reviewed in the last six months` };
  });

  r['content.notices'] = await safely(() => {
    const d = newest(itemDates(home.html).filter(upTo(now)));
    if (!d) return { status: 'info', detail: 'the homepage has no dated items (<time datetime>), so how recent its notices are cannot be read' };
    if (daysSince(d, now) > 28) return { status: 'warn', detail: `the newest dated item on the homepage is from ${ago(d, now)}: publish a notice at least every four weeks` };
    return { status: 'pass', detail: `the newest dated item on the homepage is from ${day(d)}` };
  });

  r['content.rti-log'] = await safely(async () => {
    const heading = (p) => text(p.html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? '') + ' ' + text(p.html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '');
    let page = pages.find((p) => RTI.test(hrefWords(p.name)) || RTI.test(heading(p)));
    for (const l of all.filter((x) => RTI.test(x.text) || RTI.test(hrefWords(x.href)))) {
      if (page) break;
      page = await readPage(l.url, pages, reader);
    }
    if (!page) return { status: 'fail', detail: 'no Right to Information page: none of the pages checked is one, or links to one that loads' };
    const log = elementWith(page.html, 'id', 'disclosure-log');
    const d = newest(itemDates(log || page.html).filter(upTo(now)));
    if (!d) return { status: 'warn', detail: `${page.name} has no disclosure log with dated entries (id="disclosure-log", each entry with <time datetime>)` };
    if (daysSince(d, now) > 92) return { status: 'warn', detail: `${page.name}: the newest disclosure log entry is from ${ago(d, now)}: update the log every quarter` };
    return { status: 'pass', detail: `${page.name}: the newest disclosure log entry is from ${day(d)}` };
  });

  r['content.search'] = await safely(async () => {
    const forms = (html) => [...html.matchAll(/<form\b[^>]*>[\s\S]*?<\/form>/gi)].map((m) => m[0]);
    const isSearch = (f) => /\srole\s*=\s*["']?search/i.test(tags(f, 'form')[0]) || tags(f, 'input').some((t) => /^search$/i.test(attr(t, 'type') ?? ''));
    const filtered = (f) => /<select\b/i.test(f) || tags(f, 'input').some((t) => /^(checkbox|radio)$/i.test(attr(t, 'type') ?? ''));
    const found = pages.flatMap((p) => forms(p.html).filter(isSearch).map((f) => ({ page: p, form: f })));
    // None on the pages checked: follow a link named Search (in the header or footer of most websites).
    for (const l of all.filter((x) => /^search\b/i.test(x.text) || /(^|\/)search(\.html?|\/)?$/i.test(new URL(x.url).pathname)).slice(0, 3)) {
      if (found.length) break;
      const p = await readPage(l.url, pages, reader);
      if (p) found.push(...forms(p.html).filter(isSearch).map((f) => ({ page: p, form: f })));
    }
    if (!found.length) return { status: 'fail', detail: 'no search on the pages checked, or on a page they link to as Search (a <form role="search">, or a search box)' };
    const withFilters = found.find((f) => filtered(f.form));
    if (withFilters) return { status: 'pass', detail: `${withFilters.page.name}: a search with filters` };
    const targets = [...new Set(found.map((f) => reader.resolve(attr(tags(f.form, 'form')[0], 'action') || f.page.url, f.page.url)).filter(Boolean))];
    for (const url of targets.slice(0, 3)) {
      const p = await readPage(url, pages, reader);
      if (p && forms(p.html).some(filtered)) return { status: 'pass', detail: `${p.name}: the search results can be filtered` };
    }
    return { status: 'warn', detail: `there is a search (${found[0].page.name}), but no filters (such as a <select> or checkboxes for type or date) on it or its results page` };
  });

  r['content.languages'] = await safely(async () => {
    const codes = new Set();
    const alternates = new Map(); // url → language
    for (const p of pages) {
      const lang = attr(tags(p.html, 'html')[0] ?? '', 'lang');
      if (lang) codes.add(lang.toLowerCase());
      for (const t of tags(p.html, 'link').filter((t) => /alternate/i.test(attr(t, 'rel') ?? '') && attr(t, 'hreflang'))) {
        const hl = attr(t, 'hreflang').toLowerCase();
        if (hl === 'x-default') continue;
        codes.add(hl);
        const url = reader.resolve(attr(t, 'href') ?? '', p.url);
        if (url && !pages.some((q) => q.url === url)) alternates.set(url, hl);
      }
      for (const l of links(elementWith(p.html, 'class', 'ggds-language-switcher'))) {
        const hl = attr(l.tag, 'hreflang') ?? attr(l.tag, 'lang');
        codes.add(hl ? hl.toLowerCase() : l.text);
      }
    }
    const name = (c) => LANGUAGES[c.split('-')[0]] ?? c;
    const names = [...new Set([...codes].map(name))];
    const broken = [];
    for (const [url, hl] of [...alternates].slice(0, 10)) if (!(await readPage(url, pages, reader))) broken.push(`${name(hl)} (${reader.name(url)})`);
    if (broken.length) return { status: 'warn', detail: `offered in ${names.join(', ')}, but these versions do not load: ${listed(broken)}` };
    return { status: 'info', detail: names.length > 1 ? `offered in ${names.join(', ')}` : `${names[0] ?? 'English'} only` };
  });

  r['content.social'] = await safely(() => {
    const found = new Map(); // url → share?
    for (const p of pages) {
      const footer = element(p.html, 'ggds-footer', 'footer') || elementWith(p.html, 'class', 'ggds-footer');
      const inList = links(elementWith(p.html, 'class', 'ggds-footer__social')).map((l) => l.href);
      const social = links(footer).map((l) => l.href).filter((h) => { try { return SOCIAL.test(new URL(h, 'https://x.invalid').hostname); } catch { return false; } });
      for (const h of [...inList, ...social].filter(Boolean)) {
        const u = (() => { try { return new URL(h, 'https://x.invalid'); } catch { return null; } })();
        if (u) found.set(u.href, SHARE.test(u.pathname + u.search) || (/whatsapp\.com$/i.test(u.hostname) && !/^\/channel\//i.test(u.pathname)));
      }
    }
    const remind = 'link only verified official accounts, and record each in the Digital Platform & Social Media Register (Volume III G2.2)';
    if (!found.size) return { status: 'info', detail: `no social media accounts linked from the footer: if the institution has any, ${remind}` };
    const show = (u) => u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
    const share = [...found].filter(([, s]) => s).map(([u]) => show(u));
    const accounts = [...found].filter(([, s]) => !s).map(([u]) => show(u));
    if (share.length) return { status: 'warn', detail: `these footer links share a page rather than go to an account: ${listed(share)}; ${remind}` };
    return { status: 'info', detail: `${listed(accounts, 8)}: ${remind}` };
  });

  r['a11y.statement'] = await safely(async () => {
    const link = pages.flatMap((p) => links(element(p.html, 'ggds-footer', 'footer') || elementWith(p.html, 'class', 'ggds-footer') || '').map((l) => ({ ...l, page: p })))
      .find((l) => /accessibility/i.test(l.text) && l.href && reader.resolve(l.href, l.page.url));
    if (!link) return { status: 'fail', detail: 'the footer does not link to an accessibility statement' };
    const page = await readPage(reader.resolve(link.href, link.page.url), pages, reader);
    if (!page) return { status: 'fail', detail: `the accessibility statement (${link.href}) does not load` };
    const main = element(page.html, 'x', 'main') || page.html;
    const d = newest([...times(page.html), ...writtenDates(text(main)), reviewDate(page.html)].filter(Boolean).filter(upTo(now)));
    if (!d) return { status: 'warn', detail: `${page.name} has no date: say when the website was last audited, and publish the report` };
    if (daysSince(d, now) > 365) return { status: 'warn', detail: `${page.name} is dated ${ago(d, now)}: audit accessibility every year and publish the report` };
    return { status: 'pass', detail: `${page.name}, dated ${day(d)}` };
  });

  // Links: each address once, those on the website first, then other websites, up to MAX_LINKS.
  const known = new Set(pages.map((p) => p.url));
  const byUrl = new Map();
  for (const l of all) {
    const url = l.url.split('#')[0];
    if (!byUrl.has(url)) byUrl.set(url, new Set());
    byUrl.get(url).add(l.page.name);
  }
  r['links.broken'] = await safely(async () => {
    const own = (u) => { try { return new URL(u).origin === new URL(home.url).origin; } catch { return false; } };
    const ordered = [...byUrl.keys()].sort((a, b) => Number(own(b)) - Number(own(a)));
    const checking = ordered.slice(0, MAX_LINKS);
    const statuses = new Map();
    const queue = checking.filter((u) => !known.has(u));
    for (const u of checking.filter((x) => known.has(x))) statuses.set(u, 200);
    await Promise.all(Array.from({ length: 8 }, async () => {
      while (queue.length) { const u = queue.shift(); statuses.set(u, await reader.status(u).catch((e) => e?.code ?? 'no answer')); }
    }));
    const isBroken = (s) => s === 404 || s === 410 || (typeof s === 'number' && s >= 500) || s === 'ENOTFOUND' || s === 'ECONNREFUSED';
    const unsure = [...statuses].filter(([, s]) => !isBroken(s) && !(typeof s === 'number' && s < 400)).length;
    const broken = [...statuses].filter(([, s]) => isBroken(s));
    const notes = [
      unsure && `${count(unsure, 'link')} could not be confirmed (they need a sign-in, refuse checkers or did not answer in time)`,
      ordered.length > MAX_LINKS && `${ordered.length - MAX_LINKS} more not checked (the first ${MAX_LINKS} are)`,
      reader.skipped?.() && `${count(reader.skipped(), 'link')} to other websites ${reader.skipped() === 1 ? 'is' : 'are'} checked on the live site only`,
    ].filter(Boolean);
    if (!broken.length) return { status: 'pass', detail: [`${count(statuses.size, 'link')} checked, none broken`, ...notes].join('\n') };
    const share = broken.length / statuses.size;
    const show = (u) => (own(u) ? reader.name(u) : u);
    const lines = broken.slice(0, 5).map(([u, s]) => `${[...byUrl.get(u)][0]} → ${show(u)} (${typeof s === 'number' ? s : s === 'ENOTFOUND' ? 'no such address' : 'refused'})`);
    return {
      status: share > 0.01 ? 'fail' : 'warn',
      detail: [`${broken.length} of ${count(statuses.size, 'link')} broken (${(share * 100).toFixed(1)}%; the limit is 1%)`, ...lines, ...(broken.length > 5 ? [`and ${broken.length - 5} more`] : []), ...notes].join('\n'),
      pages: [...new Set(broken.flatMap(([u]) => [...byUrl.get(u)]))],
    };
  });

  r['files.documents'] = await safely(async () => {
    const pdfs = [...byUrl.keys()].filter((u) => /\.pdf$/i.test(u.split(/[?#]/)[0])).slice(0, MAX_PDFS);
    if (!pdfs.length) return { status: 'info', detail: 'no PDFs linked from the pages checked' };
    const problems = [];
    let read = 0;
    for (const url of pdfs) {
      const buf = await reader.bytes(url).catch(() => null);
      if (!buf) continue;
      const info = pdfInfo(buf);
      const name = decodeURIComponent(url.split(/[?#]/)[0].split('/').pop());
      read++;
      if (!info.pdf) { problems.push(`${name}: not a PDF`); continue; }
      const what = [!info.text && 'no text layer (it looks like a scanned image: publish a version people can read and search)', !info.title && 'no document title (set the title in the document’s properties)'].filter(Boolean);
      if (what.length) problems.push(`${name}: ${what.join('; ')}`);
    }
    if (!read) return { status: 'skip', detail: `${count(pdfs.length, 'PDF')} linked, none could be read` };
    if (problems.length) return { status: 'warn', detail: problems.join('\n') };
    return { status: 'pass', detail: `${count(read, 'PDF')} ${read === 1 ? 'has' : 'have'} a text layer and a title` };
  });

  return r;
}

/** What a PDF holds: { pdf, text (it has fonts, so real text), title (its document title, or null) }. */
export function pdfInfo(buf) {
  const raw = buf.toString('latin1');
  if (!raw.startsWith('%PDF')) return { pdf: false, text: false, title: null };
  // Object streams and XMP metadata are often compressed: the fonts and the title may be inside them.
  const objects = new Map(); // number → its dictionary, from inside object streams
  const parts = [raw];
  const re = /stream\r?\n/g;
  let m;
  let inflated = 0;
  while ((m = re.exec(raw)) && inflated < 50_000_000) {
    const start = m.index + m[0].length;
    const end = raw.indexOf('endstream', start);
    if (end < 0) break;
    re.lastIndex = end;
    const dict = raw.slice(raw.lastIndexOf('obj', m.index), m.index);
    if (!/FlateDecode/.test(dict) || !/\/(ObjStm|Metadata)\b/.test(dict)) continue;
    let s;
    try { s = inflateSync(buf.subarray(start, end), { finishFlush: zlib.Z_SYNC_FLUSH }).toString('latin1'); } catch { continue; }
    inflated += s.length;
    parts.push(s);
    const first = Number(dict.match(/\/First\s+(\d+)/)?.[1]);
    if (/\/ObjStm\b/.test(dict) && first) {
      const nums = s.slice(0, first).trim().split(/\s+/).map(Number);
      for (let i = 0; i < nums.length; i += 2) objects.set(nums[i], s.slice(first + nums[i + 1], i + 3 < nums.length ? first + nums[i + 3] : undefined));
    }
  }
  const all = parts.join('\n');
  const named = (dict) => {
    const t = dict.match(/\/Title\s*(\((?:\\.|[^\\)])*\)|<[0-9a-f\s]*>)/i)?.[1] ?? '';
    const inner = t.slice(1, -1).replace(/^\s+|\s+$/g, '');
    return /^(feff|fffe)?$/i.test(inner.replace(/\s/g, '')) || /^\\376\\377$|^þÿ$/.test(inner) ? null : inner;
  };
  const infoRef = [...raw.matchAll(/\/Info\s+(\d+)\s+\d+\s+R/g)].pop()?.[1];
  let title = null;
  if (infoRef) {
    const inline = raw.match(new RegExp(`(?:^|\\s)${infoRef}\\s+\\d+\\s+obj\\b([\\s\\S]*?)endobj`))?.[1];
    title = named(inline ?? objects.get(Number(infoRef)) ?? '');
  }
  title ??= all.match(/<dc:title>[\s\S]*?<rdf:li[^>]*>([^<]*[^<\s][^<]*)</)?.[1]?.trim() ?? null;
  return { pdf: true, text: /\/Font\b/.test(all), title };
}

// ---------------------------------------------------------------------------------------------------------------
// Pages

const SKIP_EXT = /\.(pdf|docx?|xlsx?|pptx?|zip|jpe?g|png|gif|webp|avif|svg|mp[34]|csv|json|xml|txt)$/i;

/** Same-site pages linked from a page, under scope (the folder the check started in). */
function pageLinks(html, base, scope) {
  const origin = new URL(base).origin;
  return links(clean(html)).map((l) => l.href).filter((h) => h && !/^(#|mailto:|tel:|javascript:)/i.test(h))
    .map((h) => { try { const u = new URL(h, base); u.hash = ''; return u; } catch { return null; } })
    .filter((u) => u && u.origin === origin && u.pathname.startsWith(scope) && !SKIP_EXT.test(u.pathname)).map((u) => u.href);
}

async function crawl(start, max) {
  const scope = new URL(start).pathname.replace(/[^/]*$/, ''); // https://x.gov.gh/en/index.html → /en/
  const pages = [];
  const seen = new Set([start]);
  const queue = [start];
  while (queue.length && pages.length < max) {
    const batch = queue.splice(0, Math.min(4, max - pages.length));
    const got = await Promise.all(batch.map(async (url) => {
      try {
        const res = await get(url);
        if (!res.ok || !/html/.test(res.headers.get('content-type') ?? '')) return null;
        return { url: res.url, res, html: await res.text() };
      } catch { return null; }
    }));
    for (const p of got.filter(Boolean)) {
      pages.push(p);
      for (const l of pageLinks(p.html, p.url, scope)) if (!seen.has(l)) { seen.add(l); queue.push(l); }
    }
  }
  return pages;
}

function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.name.startsWith('.') || e.name === 'node_modules') return [];
    const p = join(dir, e.name);
    return e.isDirectory() ? htmlFiles(p) : ['.html', '.htm'].includes(extname(e.name).toLowerCase()) ? [p] : [];
  }).sort();
}

/** Combines each page's result for a rule: the worst status, with the pages that had it. */
function combine(perPage) {
  const order = ['fail', 'warn', 'pass', 'info', 'skip'];
  const out = {};
  for (const [page, results] of perPage) {
    for (const [id, res] of Object.entries(results)) {
      const cur = out[id];
      if (!cur || order.indexOf(res.status) < order.indexOf(cur.status)) out[id] = { ...res, pages: [] };
      if (out[id].status === res.status && res.status !== 'pass') out[id].pages.push(page);
    }
  }
  for (const r of Object.values(out)) if (r.status === 'pass' && perPage.length > 1) r.detail = '';
  return out;
}

/** Reads what a live website's pages link to. */
function liveReader(origin) {
  return {
    resolve: (href, base) => { try { const u = new URL(href, base); return /^https?:$/.test(u.protocol) ? u.href : null; } catch { return null; } },
    name: (url) => { const u = new URL(url); return u.origin === origin ? u.pathname + u.search : u.href; },
    page: async (url) => {
      const res = await get(url);
      const html = /html/.test(res.headers.get('content-type') ?? '') ? await res.text() : (await res.body?.cancel(), '');
      return { status: res.status, url: res.url, html };
    },
    bytes: async (url) => {
      const res = await get(url);
      if (!res.ok || Number(res.headers.get('content-length')) > 30_000_000) { await res.body?.cancel(); return null; }
      return Buffer.from(await res.arrayBuffer());
    },
    // HEAD first; GET when HEAD is refused. A DNS failure or a refused connection is the error's code.
    status: async (url) => {
      const once = async (method) => {
        try {
          const res = await get(url, { method });
          await res.body?.cancel();
          return res.status;
        } catch (e) {
          const code = e?.cause?.code ?? e?.code;
          if (code === 'ENOTFOUND' || code === 'ECONNREFUSED') return code;
          return 'no answer';
        }
      };
      const head = await once('HEAD');
      return typeof head === 'number' && head < 400 ? head : head === 'ENOTFOUND' ? head : once('GET');
    },
  };
}

/** Pages in a folder have addresses under this one, so links that start with / resolve inside the folder. */
const FOLDER = 'http://folder.ggds-check.invalid/site/';

/** Reads what a folder's pages link to: files in the folder only (other websites are checked on the live site). */
function folderReader(root) {
  const external = new Set();
  const file = (url) => {
    if (!url.startsWith(FOLDER)) return null;
    let rel;
    try { rel = decodeURIComponent(new URL(url).pathname.slice(new URL(FOLDER).pathname.length)); } catch { return null; }
    const p = join(root, ...rel.split('/'));
    if (!p.startsWith(root)) return null;
    if (existsSync(p) && statSync(p).isDirectory()) return existsSync(join(p, 'index.html')) ? join(p, 'index.html') : null;
    if (existsSync(p)) return p;
    return !extname(p) && existsSync(`${p}.html`) ? `${p}.html` : null;
  };
  return {
    resolve: (href, base) => {
      if (/^(https?:)?\/\//i.test(href)) { external.add(href); return null; }
      if (/^[a-z][a-z0-9+.-]*:/i.test(href)) return null;
      try {
        const u = href.startsWith('/') ? new URL(href.slice(1), FOLDER) : new URL(href, base);
        u.search = '';
        return u.href.startsWith(FOLDER) ? u.href : null; // outside the folder: not this site's to check
      } catch { return null; }
    },
    name: (url) => { try { return url.startsWith(FOLDER) ? decodeURIComponent(url.slice(FOLDER.length)) || 'index.html' : url; } catch { return url; } },
    page: async (url) => { const f = file(url.split('#')[0]); return f ? { status: 200, url, html: /\.html?$/i.test(f) ? readFileSync(f, 'utf8') : '' } : { status: 404, url, html: '' }; },
    bytes: async (url) => { const f = file(url); return f ? readFileSync(f) : null; },
    status: async (url) => (file(url) ? 200 : 404),
    skipped: () => external.size,
  };
}

const isLocal = (host) => host === 'localhost' || /^[\d.]+$|^\[|\.(local|localhost|test|internal)$/.test(host);

/**
 * Checks a site: a URL (live) or a folder of built pages. Returns { target, kind, pages, results, summary }, where
 * results maps each rule id to { status: pass|fail|warn|info|skip, detail, pages }. `now` is the date the dates on
 * the website are measured from (the day of the check, unless given).
 */
export async function check(target, { pages: maxPages = 10, dns = true, a11y = true, budgetKb, now = new Date() } = {}) {
  const isUrl = /^https?:\/\//i.test(target);
  let results = {};
  let pageList = [];
  if (isUrl) {
    const pages = await crawl(target, maxPages);
    if (!pages.length) throw new Error(`${target} did not answer with a web page`);
    const home = pages[0];
    pageList = pages.map((p) => p.url);
    results = combine(pages.map((p) => [p.url, checkPage(p.html)]));
    const host = new URL(home.url).hostname;
    const origin = new URL(home.url).origin;
    results['web.domain'] = host.endsWith('.gov.gh') ? { status: 'pass', detail: host } : { status: 'warn', detail: `${host}: government websites use .gov.gh` };
    results['web.https'] = await checkHttps(home.url);
    const local = isLocal(host);
    results['web.tls'] = new URL(home.url).protocol !== 'https:' ? { status: 'skip', detail: 'not https' }
      : local ? { status: 'skip', detail: `${host} is not a public address` } : await checkTls(home.url, now);
    Object.assign(results, checkHeaders(home.res.headers));
    results['web.wp-users'] = await checkWpUsers(origin);
    results['web.admin'] = await safely(() => checkAdmin(origin));
    results['content.wp-sample'] = await checkWpSample(origin);
    if (dns && !local) Object.assign(results, await checkDns(mailDomain(host)));
    else for (const id of ['dns.spf', 'dns.dmarc', 'dns.caa']) results[id] = { status: 'skip', detail: dns ? `${host} is not a public domain` : 'skipped (--no-dns)' };
    const reader = liveReader(origin);
    Object.assign(results, await checkSite(pages.map((p) => ({ url: p.url, name: reader.name(p.url), html: clean(p.html) })), { reader, now, live: true }));
    Object.assign(results, await checkGgds(stylesheets(home.html, home.url), async (u) => (await get(u)).text()));
    Object.assign(results, await checkSpeed(home.url, home.res, home.html, budgetKb));
    Object.assign(results, a11y ? await checkBrowser(pageList, { live: true }) : skipAll([...BROWSER_RULES, ...PRIVACY_RULES], 'skipped'));
  } else {
    const dir = resolve(target);
    if (!existsSync(dir)) throw new Error(`${target}: no such folder or address`);
    const root = statSync(dir).isFile() ? resolve(dir, '..') : dir;
    const files = (statSync(dir).isFile() ? [dir] : htmlFiles(dir)).slice(0, maxPages);
    if (!files.length) throw new Error(`${target} has no .html files`);
    // The homepage first: index.html at the top of the folder.
    const index = files.find((f) => /^index\.html?$/i.test(relative(root, f))) ?? files.find((f) => /(^|[/\\])index\.html?$/i.test(f)) ?? files[0];
    files.sort((a, b) => Number(b === index) - Number(a === index));
    pageList = files.map((f) => relative(root, f));
    const html = files.map((f) => readFileSync(f, 'utf8'));
    results = combine(files.map((f, i) => [pageList[i], checkPage(html[i])]));
    const rel = (f) => relative(root, f).split(sep).join('/');
    Object.assign(results, await checkSite(files.map((f, i) => ({ url: FOLDER + rel(f).split('/').map(encodeURIComponent).join('/'), name: rel(f), html: clean(html[i]) })), { reader: folderReader(root), now }));
    Object.assign(results, await checkGgds(stylesheets(html[0], pathToFileURL(index).href).filter((u) => u.startsWith('file:')), async (u) => readFileSync(fileURLToPath(u.split(/[?#]/)[0]), 'utf8')));
    Object.assign(results, a11y ? await checkBrowser(files.map((f) => pathToFileURL(f).href)) : skipAll(BROWSER_RULES, 'skipped'));
  }
  const summary = { pass: 0, fail: 0, warn: 0, info: 0, skip: 0 };
  for (const r of Object.values(results)) summary[r.status]++;
  return { target, kind: isUrl ? 'site' : 'folder', checked: now.toISOString(), checker: CHECKER_VERSION, pages: pageList, results, summary };
}

// ---------------------------------------------------------------------------------------------------------------
// The report

const MARK = { pass: '✓ pass', fail: '✗ FAIL', warn: '! warn', info: '· info', skip: '- not run' };
const clauses = (rule) => (rule.clauses?.length ? `Volume III ${rule.clauses.join(', ')}` : '');

export function report(res) {
  const lines = [];
  lines.push(`GGDS readiness check ${res.checker}: ${res.target}`);
  lines.push(`${res.pages.length} ${res.pages.length === 1 ? 'page' : 'pages'} checked on ${res.checked.slice(0, 10)}.`);
  lines.push('Each line names its published sources, and the clauses of Volume III: Implementation Standards & Operational');
  lines.push('Manual (2026) it gives evidence for. It finds what can be tested automatically: it is not a certificate of');
  lines.push('compliance, and your institution must still do the institutional parts (--evidence lists them).');
  lines.push('Automated checks find only some problems: test with people too.');
  for (const group of GROUPS) {
    const ids = Object.keys(RULES).filter((id) => RULES[id].group === group && res.results[id]);
    if (!ids.length) continue;
    lines.push('', group);
    for (const id of ids) {
      const rule = RULES[id];
      const r = res.results[id];
      lines.push(`  ${MARK[r.status].padEnd(10)} ${rule.title}`);
      for (const d of (r.detail ?? '').split('\n').filter(Boolean)) lines.push(`             ${d}`);
      if (r.pages?.length && res.pages.length > 1) lines.push(`             on ${r.pages.length === res.pages.length ? 'every page' : r.pages.slice(0, 3).join(', ') + (r.pages.length > 3 ? ` and ${r.pages.length - 3} more` : '')}`);
      if (r.status === 'fail' || r.status === 'warn') {
        const sources = rule.sources.filter((s) => s !== 'vol3').map((s) => SOURCES[s].name + (s === 'wcag' && rule.ref ? ` ${rule.ref}` : ''));
        lines.push(`             ${[id, clauses(rule), sources.join('; ')].filter(Boolean).join(' · ')}`);
      }
    }
  }
  const s = res.summary;
  lines.push('', `${s.fail} failed, ${s.warn} warnings, ${s.pass} passed${s.skip ? `, ${s.skip} not run` : ''}.`);
  return `${lines.join('\n')}\n`;
}

const VERDICT = { fail: 'Non-Compliant', warn: 'Partial', pass: 'Compliant' };
const WORD = { pass: 'Pass', fail: 'Fail', warn: 'Warning', info: 'Information', skip: 'Not run' };
const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\s*\n\s*/g, '<br>');
const blank = '____';

/**
 * The results as a Markdown evidence report, shaped as Volume III's Website Review Submission Form (G4.1) and
 * Website Compliance Checklist (G5.1): each review area marked from its rules, a corrective action plan with a row
 * for each failure and warning, and what the institution must evidence itself.
 */
export function evidence(res, { institution } = {}) {
  const L = [];
  const area = (ids) => {
    const found = ids.filter((id) => res.results[id]);
    const worst = ['fail', 'warn', 'pass'].find((s) => found.some((id) => res.results[id].status === s));
    return { found, verdict: worst ? VERDICT[worst] : 'Not checked automatically' };
  };
  const clauseList = (ids) => [...new Set(ids.flatMap((id) => RULES[id].clauses ?? []))].join(', ');
  L.push('# Website Review Submission and Compliance Checklist', '');
  L.push('Volume III: Implementation Standards & Operational Manual (Office of the President, 2026): Website Review Submission Form (G4.1) and Website Compliance Checklist (G5.1).', '');
  L.push('| | |', '|---|---|');
  L.push(`| Institution | ${cell(institution || blank)} |`);
  L.push(`| Website | ${cell(res.target)} |`);
  L.push(`| Date of review | ${res.checked.slice(0, 10)} |`);
  L.push(`| Review type | Self-assessment: automated check with ggds-check ${res.checker} (${res.pages.length} ${res.pages.length === 1 ? 'page' : 'pages'}${res.kind === 'folder' ? ', built pages in a folder' : ''}), and the institution’s own evidence below |`);
  L.push(`| Prepared by (Website Administrator) | ${blank} |`);
  L.push(`| Approved by (Head of Institution, or delegate) | ${blank} |`);
  L.push('');
  L.push('The automated check finds what can be tested from outside: it is evidence for the clauses named, not a certificate of compliance. Automated checks find only some problems, accessibility ones especially: test with people too.', '');

  L.push('## Website Compliance Checklist', '');
  L.push('| Review area | Status | Evidence | Clauses |', '|---|---|---|---|');
  for (const [name, ids] of Object.entries(AREAS)) {
    const { found, verdict } = area(ids);
    const ev = found.map((id) => {
      const r = res.results[id];
      const first = (r.detail ?? '').split('\n')[0];
      return `${WORD[r.status]}: ${RULES[id].title}${first ? `\n${first}` : ''}`;
    });
    L.push(`| ${name} | ${verdict} | ${cell(ev.join('\n') || 'No rule ran for this area')} | ${clauseList(ids)} |`);
  }
  L.push('');

  L.push('## Corrective action', '');
  const actions = Object.keys(RULES).filter((id) => ['fail', 'warn'].includes(res.results[id]?.status));
  if (!actions.length) L.push('No failures or warnings from the automated check.', '');
  else {
    L.push('| # | Finding | Action required | Clauses | Responsible officer | Target date | Status |', '|---|---|---|---|---|---|---|');
    actions.forEach((id, i) => {
      const r = res.results[id];
      const finding = `${WORD[r.status]}: ${r.detail || RULES[id].title}${r.pages?.length && res.pages.length > 1 ? `\non ${r.pages.length === res.pages.length ? 'every page' : listed(r.pages, 3)}` : ''}`;
      L.push(`| ${i + 1} | ${cell(finding)} | ${cell(RULES[id].title)} | ${(RULES[id].clauses ?? []).join(', ')} | ${blank} | ${blank} | Open |`);
    });
    L.push('');
  }

  L.push('## Not tested automatically: your institution must evidence these', '');
  L.push('| Requirement | Clauses | Evidence (attach, or say where it is kept) | Status |', '|---|---|---|---|');
  for (const item of INSTITUTIONAL) L.push(`| ${cell(item.title)} | ${item.clauses.join(', ')} | ${blank} | ${blank} |`);
  L.push('');
  return `${L.join('\n')}\n`;
}

async function cli(argv) {
  const opts = { pages: undefined, dns: true, json: false, evidence: false, institution: undefined, strict: false, budgetKb: undefined };
  let target = null;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--pages') opts.pages = Number(argv[++i]);
    else if (a === '--json') opts.json = true;
    else if (a === '--evidence') opts.evidence = true;
    else if (a === '--institution') {
      opts.institution = argv[++i];
      if (!opts.institution || opts.institution.startsWith('-')) throw new Error('--institution needs the institution\u2019s name, in quotes');
    }
    else if (a === '--no-dns') opts.dns = false;
    else if (a === '--budget-kb') {
      opts.budgetKb = Number(argv[++i]);
      if (!(opts.budgetKb > 0)) throw new Error('--budget-kb needs a number of kilobytes');
    }
    else if (a === '--strict') opts.strict = true;
    else if (a === '--help' || a === '-h') {
      const lines = readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1);
      process.stdout.write(lines.slice(0, lines.findIndex((l) => !l.startsWith('//'))).map((l) => l.slice(3)).join('\n') + '\n');
      return 0;
    } else if (a.startsWith('-')) throw new Error(`unknown option ${a} (see --help)`);
    else target = a;
  }
  if (!target) throw new Error('give the website\u2019s address, or the folder of its built pages (see --help)');
  if (opts.pages !== undefined && !(opts.pages >= 1)) throw new Error('--pages needs a number, 1 or more');
  if (opts.json && opts.evidence) throw new Error('choose --json or --evidence, not both');
  const res = await check(target, { pages: opts.pages ?? (/^https?:/i.test(target) ? 10 : Infinity), dns: opts.dns, budgetKb: opts.budgetKb });
  process.stdout.write(opts.json ? `${JSON.stringify(res, null, 2)}\n` : opts.evidence ? evidence(res, { institution: opts.institution }) : report(res));
  return res.summary.fail || (opts.strict && res.summary.warn) ? 1 : 0;
}

// Run as a command (npx links bin files, so compare real paths).
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  cli(process.argv.slice(2)).then((code) => { process.exitCode = code; }, (e) => { process.stderr.write(`ggds-check: ${e.message}\n`); process.exitCode = 2; });
}
