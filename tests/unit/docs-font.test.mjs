// The documentation's font (docs/fonts/) has every letter GGDS's languages are written with, and the cedi sign, so
// no word on the docs site falls back to another font halfway through. Read straight from the WOFF2 file: Node's
// own Brotli opens it, and the character map (cmap) says which characters it has. No dependencies.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { brotliDecompressSync } from 'node:zlib';

const root = fileURLToPath(new URL('../../', import.meta.url));
const FONT = join(root, 'docs', 'fonts', 'noto-sans-ggds-docs.woff2');

/** The characters a WOFF2 font has (its cmap, formats 4 and 12). */
function characters(file) {
  const buf = readFileSync(file);
  assert.equal(buf.toString('latin1', 0, 4), 'wOF2', 'a WOFF2 file');
  const numTables = buf.readUInt16BE(12);
  const compressedLength = buf.readUInt32BE(20);
  const KNOWN = ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep', 'CFF ', 'VORG', 'EBDT', 'EBLC', 'gasp', 'hdmx', 'kern', 'LTSH', 'PCLT', 'VDMX', 'vhea', 'vmtx', 'BASE', 'GDEF', 'GPOS', 'GSUB', 'EBSC', 'JSTF', 'MATH', 'CBDT', 'CBLC', 'COLR', 'CPAL', 'SVG ', 'sbix', 'acnt', 'avar', 'bdat', 'bloc', 'bsln', 'cvar', 'fdsc', 'feat', 'fmtx', 'fvar', 'gvar', 'hsty', 'just', 'lcar', 'mort', 'morx', 'opbd', 'prop', 'trak', 'Zapf', 'Silf', 'Glat', 'Gloc', 'Feat', 'Sill'];
  let at = 48;
  const base128 = () => { let v = 0; for (let i = 0; i < 5; i++) { const b = buf[at++]; v = v * 128 + (b & 0x7f); if (!(b & 0x80)) return v; } throw new Error('bad UIntBase128'); };
  const tables = [];
  for (let i = 0; i < numTables; i++) {
    const flags = buf[at++];
    let tag;
    if ((flags & 0x3f) === 0x3f) { tag = buf.toString('latin1', at, at + 4); at += 4; } else tag = KNOWN[flags & 0x3f];
    const version = flags >> 6;
    const origLength = base128();
    // glyf and loca are transformed unless their version is 3; hmtx only with version 1; others never.
    const transformed = ['glyf', 'loca'].includes(tag) ? version !== 3 : tag === 'hmtx' ? version === 1 : false;
    const length = transformed ? base128() : origLength;
    tables.push({ tag, length });
  }
  const data = brotliDecompressSync(buf.subarray(at, at + compressedLength));
  let offset = 0;
  const where = {};
  for (const t of tables) { where[t.tag] = offset; offset += t.length; }
  const cmap = where.cmap;
  assert.notEqual(cmap, undefined, 'the font has a cmap');
  const chars = new Set();
  const n = data.readUInt16BE(cmap + 2);
  for (let i = 0; i < n; i++) {
    const sub = cmap + data.readUInt32BE(cmap + 4 + i * 8 + 4);
    const format = data.readUInt16BE(sub);
    if (format === 4) {
      const segs = data.readUInt16BE(sub + 6) / 2;
      for (let s = 0; s < segs; s++) {
        const end = data.readUInt16BE(sub + 14 + s * 2);
        const start = data.readUInt16BE(sub + 16 + segs * 2 + s * 2);
        for (let c = start; c <= end && c !== 0xffff; c++) chars.add(c);
      }
    } else if (format === 12) {
      const groups = data.readUInt32BE(sub + 12);
      for (let g = 0; g < groups; g++) {
        const start = data.readUInt32BE(sub + 16 + g * 12);
        const end = data.readUInt32BE(sub + 20 + g * 12);
        for (let c = start; c <= end; c++) chars.add(c);
      }
    }
  }
  return chars;
}

const has = characters(FONT);
const missing = (text) => [...new Set([...text.normalize('NFC')])].filter((c) => c.trim() && !has.has(c.codePointAt(0))).map((c) => `${c} U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`);

test('the docs font has every letter of the languages GGDS is written in, and every string GGDS has', () => {
  const dir = join(root, 'packages', 'html', 'strings');
  const languages = JSON.parse(readFileSync(join(dir, 'languages.json'), 'utf8')).languages;
  assert.deepEqual(missing(languages.map((l) => `${l.name} ${l.own}`).join(' ')), [], 'languages.json');
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.json') && statSync(join(dir, f)).isFile())) {
    assert.deepEqual(missing(readFileSync(join(dir, f), 'utf8')), [], f);
  }
});

test('the docs font has the cedi sign and every letter of Ghana\'s written languages', () => {
  assert.deepEqual(missing('₵ GH₵ 250'), []);
  // Akan, Ewe, Ga, Dagbani, Dagaare, Gonja, Kasem, Nzema, Hausa and others: the letters beyond the Latin alphabet.
  assert.deepEqual(missing('Ɓɓ Ɔɔ Ɖɖ Ɗɗ Ǝǝ ə Ɛɛ Ƒƒ Ɣɣ Ɩɩ Ƙƙ Ŋŋ Ʋʋ Ƴƴ Ʒʒ ʼ'), []);
  // Tones and nasals as one letter, and as combining marks on any letter.
  assert.deepEqual(missing('áàâǎãéèêěẽíìîǐĩóòôǒõúùûǔũńǹḿỹ ẹọụịṣ'), []);
  assert.deepEqual(missing('̣̀́̂̃̄̌'), []);
});

test('the docs font stays small: a once-only download under 50,000 bytes', () => {
  const size = statSync(FONT).size;
  assert.ok(size < 50_000, `${size} bytes`);
});
