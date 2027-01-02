// "Prepare your first return": the rules that turn answers into a status and a plan, and reading the check's report.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RULES } from '../../packages/check/rules.mjs';
import { AREAS, QUESTIONS, actions, areaStatus, readReport } from '../../docs/first-return/questions.mjs';
import { exampleReport } from '../../docs/first-return/example-report.mjs';

const titles = Object.fromEntries(QUESTIONS.flatMap((q) => q.rules ?? []).map((id) => [id, RULES[id]?.title]));

test('every question has a known area, a clause and rules that exist', () => {
  assert.equal(new Set(QUESTIONS.map((q) => q.id)).size, QUESTIONS.length);
  for (const q of QUESTIONS) assert.ok(AREAS.includes(q.area) && q.clauses && q.why && q.have && q.action && q.risk && q.evidence && ['Immediate', 'High', 'Planned'].includes(q.priority), q.id)
  for (const a of AREAS) assert.ok(QUESTIONS.some((q) => q.area === a), a);
  for (const [id, t] of Object.entries(titles)) assert.ok(t, id);
});

test('an area is in place only when everything is, and a known gap always shows', () => {
  assert.equal(areaStatus(['yes', 'yes'])[0], 'Compliant');
  assert.equal(areaStatus(['yes', 'unsure'])[0], 'Not yet confirmed');
  assert.equal(areaStatus(['yes', undefined])[0], 'Not yet confirmed');
  assert.equal(areaStatus(['no', 'unsure'])[0], 'Non-Compliant');
  assert.equal(areaStatus(['na', 'na'])[0], 'Not Applicable');
  assert.equal(areaStatus(['na', 'yes'])[0], 'Compliant');
  assert.equal(areaStatus(['yes', 'no'])[0], 'Partially Compliant');
});

test('the plan has every gap, urgent ones first, and nothing already in place', () => {
  const answers = Object.fromEntries(QUESTIONS.map((q) => [q.id, 'yes']));
  Object.assign(answers, { owners: 'no', twostep: 'partly', pentest: 'unsure', national: 'na' });
  assert.deepEqual(actions(answers).map((a) => a.id), ['twostep', 'owners', 'pentest']);
});

test('the check\'s report answers its questions, and another file is refused', () => {
  const r = readReport(exampleReport(titles, { today: '2027-01-02', version: '0' }), titles);
  assert.deepEqual(r.found, { domain: 'yes', https: 'yes', pages: 'partly', rti: 'no', links: 'no' });
  assert.equal(readReport('# Something else', titles), null);
});

test('a valid certificate without the move from http:// is partly in place, not missing', () => {
  const titles = { 'web.https': 'Moves to https', 'web.tls': 'Certificate is valid' };
  const report = (https) => `# Website Review Submission and Compliance Checklist\n\n## Website Compliance Checklist\n\n| Hosting | x | ${https}: Moves to https<br>y<br>Pass: Certificate is valid<br>z | B1.7 |\n`;
  assert.equal(readReport(report('Fail'), titles).found.https, 'partly');
  assert.equal(readReport(report('Pass'), titles).found.https, 'yes');
});
