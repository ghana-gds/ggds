// "Prepare your first return": one screen at a time. Nothing is sent. The answers are kept in this tab only
// (sessionStorage), so a refresh does not lose them, and go when the tab is closed.
import { ANSWERS, AREAS, QUESTIONS, actions, answerText, areaStatus, readReport } from './questions.mjs';
import { REGISTERS } from './registers.mjs';
import { excel, heading, para, table, title, word } from './office.mjs';

const app = document.getElementById('app');
const TITLES = JSON.parse(app.dataset.titles);
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const blank = () => ({ about: { institution: '', website: '', coordinator: '', officer: '' }, answers: {}, from: {}, checked: '', evidence: {}, plan: {}, more: { risks: '', management: '', capacity: '', depends: '', support: '' } });
let s = blank();
let screen = 'start';
let changing = false; // answering one question again from the results
let dirty = false;

const field = (id, label, hint, value, extra = '') => `<div class="ggds-field" data-field="${id}"><label class="ggds-label" for="${id}">${label}</label>${hint ? `<p class="ggds-hint" id="${id}-hint">${hint}</p>` : ''}<input class="ggds-input ggds-input--width-long" id="${id}" name="${id}" value="${esc(value)}"${hint ? ` aria-describedby="${id}-hint"` : ''}${extra}></div>`;
const area = (id, label, hint) => `<div class="ggds-field"><label class="ggds-label" for="m-${id}">${label}</label>${hint ? `<p class="ggds-hint" id="m-${id}-hint">${hint}</p>` : ''}<textarea class="ggds-textarea" id="m-${id}" rows="3"${hint ? ` aria-describedby="m-${id}-hint"` : ''}>${esc(s.more[id])}</textarea></div>`;
const back = (to) => `<p><a class="ggds-back-link" href="#${to}" data-go="${to}">Back</a></p>`;
const steps = (n) => `<p class="fr-step">Step ${n} of 7</p>`;
const tag = (words, kind) => `<strong class="ggds-tag${kind ? ` ggds-tag--${kind}` : ''}">${words}</strong>`;
const nice = (iso) => { const d = new Date(`${iso}T12:00:00`); return iso && !Number.isNaN(+d) ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : ''; };
const byArea = () => AREAS.map((a) => { const qs = QUESTIONS.filter((q) => q.area === a); return { a, qs, status: areaStatus(qs.map((q) => s.answers[q.id])) }; });
const todo = () => QUESTIONS.findIndex((q) => !s.answers[q.id]);

const SCREENS = {
  start: () => `<h1>Prepare your first return</h1>
<p class="docs-lead">Answer ${QUESTIONS.length} questions. You get your institution’s first progress return, ready to review and sign, a plan for what to fix, and the registers you must keep.</p>
<p>The return is due by <strong>31 March 2027</strong>, under the Government Digital Presence Governance Framework. It goes to the Office of the President.</p>
${s.about.institution ? `<div class="ggds-notice"><p class="ggds-notice__title"><span class="ggds-visually-hidden">Information:</span> You have answers for ${esc(s.about.institution)}</p><p>They are still in this tab.</p><button class="ggds-button" type="button" data-resume>Carry on</button></div>` : ''}
<h2>Before you start</h2>
<ul><li>It takes about 20 minutes. You can save your answers and come back.</li><li>You do not need to know everything. Choose “Not sure”, and it goes on a list of things to find out.</li><li>If someone has run the GGDS check on your website, have the report ready. It answers some questions for you.</li></ul>
<div class="ggds-notice"><p class="ggds-notice__title"><span class="ggds-visually-hidden">Information:</span> Your answers stay on this computer</p><p>Nothing you type is sent to anyone. Save your answers before you close this tab, because they go when it closes.</p></div>
<p class="fr-small">The questions and forms follow Volume III, the Operational Manual, version 1.0 (September 2026). If your institution has been given a later version, follow that one. See <a href="framework.html">what the framework asks for</a>.</p>
<div class="ggds-button-group"><button class="ggds-button" type="button" data-go="about">Start now</button><label class="ggds-button ggds-button--secondary fr-file"><input class="ggds-visually-hidden" type="file" accept=".json" data-load>Continue with saved answers</label></div><p class="fr-msg" role="status"></p>`,

  about: () => `${back('start')}${steps(1)}<h1>About your institution</h1><form novalidate data-form="about">
${field('institution', 'Name of your institution', '', s.about.institution, ' autocomplete="organization"')}
${field('website', 'Website address', 'For example, www.example.gov.gh', s.about.website, ' inputmode="url" spellcheck="false"')}
${field('coordinator', 'Who coordinates this work in your institution?', 'Name and position. Leave it empty if nobody has been named yet', s.about.coordinator)}
${field('officer', 'Who is preparing this return?', 'Name and position', s.about.officer)}
<button class="ggds-button" type="submit">Continue</button></form>`,

  check: () => `${back('about')}${steps(2)}<h1>Add your website check</h1>
<p>The GGDS check tests your website and writes a report. Add the report here and it answers up to ${QUESTIONS.filter((q) => q.rules).length} questions for you. You can change any of them.</p>
${s.checked ? `<div class="ggds-notice ggds-notice--success"><p class="ggds-notice__title"><span class="ggds-visually-hidden">Success:</span> Report added</p><p>${esc(s.checked)}</p></div>` : ''}
<div class="ggds-button-group"><label class="ggds-button ggds-button--secondary fr-file"><input class="ggds-visually-hidden" type="file" accept=".md,.txt" data-report>${s.checked ? 'Choose another report' : 'Choose the report file'}</label>${s.checked ? '' : '<button class="ggds-button ggds-button--secondary" type="button" data-example>Try it with an example report</button>'}</div><p class="fr-msg" role="status"></p>
<details class="ggds-disclosure"><summary class="ggds-disclosure__summary">I do not have a report</summary><div class="ggds-disclosure__content"><p>You can carry on without one and answer the questions yourself. To get one, ask the person who looks after your website to run this, with your own address:</p><p><code>npx @ggds/check https://www.example.gov.gh --evidence &gt; report.md</code></p></div></details>
<button class="ggds-button" type="button" data-questions>${s.checked ? 'Continue' : 'Continue without a report'}</button>`,

  question: (i) => {
    const q = QUESTIONS[i];
    const now = s.answers[q.id];
    return `${back(changing ? 'results' : i ? `question-${i - 1}` : 'check')}<div class="ggds-progress"><label class="ggds-progress__label" for="p">Question ${i + 1} of ${QUESTIONS.length}: ${esc(q.area)}</label><progress class="ggds-progress__bar" id="p" value="${i + 1}" max="${QUESTIONS.length}"></progress></div>
<form novalidate data-form="question" data-i="${i}"><div class="ggds-field" data-field="a-yes"><fieldset class="ggds-fieldset" aria-describedby="why"><legend class="ggds-fieldset__legend"><h1 class="fr-q">${esc(q.q)}</h1></legend><p class="ggds-hint" id="why">${esc(q.why)}</p>
${s.from[q.id] ? '<div class="ggds-notice"><p class="ggds-notice__title"><span class="ggds-visually-hidden">Information:</span> Answered by your website check</p><p>Change it if it is wrong.</p></div>' : ''}
<div class="ggds-choices">${Object.entries({ ...ANSWERS, ...(q.na ? { na: q.na } : {}) }).map(([k, label]) => `<div class="ggds-choice"><input class="ggds-choice__input" type="radio" name="a" id="a-${k}" value="${k}"${now === k ? ' checked' : ''}><label class="ggds-choice__label" for="a-${k}">${label}</label></div>`).join('')}</div></fieldset></div>
<button class="ggds-button" type="submit">Continue</button></form>
<p class="fr-small">Volume III, clause ${esc(q.clauses)}. Record to keep: ${esc(q.evidence)}.</p>`;
  },

  results: () => {
    const n = (k) => QUESTIONS.filter((q) => s.answers[q.id] === k).length;
    const gaps = n('no') + n('partly');
    return `${back(`question-${QUESTIONS.length - 1}`)}${steps(4)}<h1>Where ${esc(s.about.institution)} stands</h1>
<dl class="fr-totals"><div><dt>In place</dt><dd>${n('yes')}</dd></div><div><dt>To fix</dt><dd>${gaps}</dd></div><div><dt>To find out</dt><dd>${n('unsure')}</dd></div></dl>
${byArea().map(({ a, qs, status }) => `<section class="fr-area"><h2>${esc(a)} ${tag(...status)}</h2><dl class="ggds-summary-list">${qs.map((q) => `<div class="ggds-summary-list__row"><dt class="ggds-summary-list__key">${esc(q.q)}</dt><dd class="ggds-summary-list__value">${esc(answerText(q, s.answers[q.id]))}${s.from[q.id] ? '<br><span class="fr-small">From your website check</span>' : ''}</dd><dd class="ggds-summary-list__actions"><a href="#question-${QUESTIONS.indexOf(q)}" data-change="${QUESTIONS.indexOf(q)}">Change<span class="ggds-visually-hidden">: ${esc(q.q)}</span></a></dd></div>`).join('')}</dl></section>`).join('')}
<button class="ggds-button" type="button" data-go="evidence">Continue</button>`;
  },

  evidence: () => {
    const list = QUESTIONS.filter((q) => s.answers[q.id] === 'yes');
    return `${back('results')}${steps(5)}<h1>Your evidence</h1><p>The manual says nothing counts as done without evidence. For each “Yes”, say what you could show and where it is kept. You can leave some empty and add them later.</p>${list.length ? `<form novalidate data-form="evidence"><ol class="fr-plan">${list.map((q) => `<li><h2>${esc(q.have)}</h2>${field(`ev-${q.id}`, `What could you show?<span class="ggds-visually-hidden"> ${esc(q.have)}</span>`, `For example: ${esc(q.evidence)}`, s.evidence[q.id])}</li>`).join('')}</ol><button class="ggds-button" type="submit">Continue</button></form>` : '<p>You have not answered “Yes” to anything yet, so there is nothing to show.</p><button class="ggds-button" type="button" data-go="plan">Continue</button>'}`;
  },

  plan: () => {
    const list = actions(s.answers);
    return `${back('evidence')}${steps(6)}<h1>Your action plan</h1>${list.length ? `<p>The most important come first, in the order we suggest from the manual’s rules. Say who will do each one, and by when. You can leave these empty and fill them in later.</p><form novalidate data-form="plan"><ol class="fr-plan">${list.map((q) => `<li><h2>${esc(q.text)}</h2><p>${q.first ? `${tag('Fix first', 'danger')} ` : ''}<span class="fr-small">${esc(q.area)}, clause ${esc(q.clauses)}</span></p><div class="fr-pair">${field(`who-${q.id}`, `Who will do it?<span class="ggds-visually-hidden"> ${esc(q.text)}</span>`, '', s.plan[q.id]?.who)}${field(`by-${q.id}`, `By when?<span class="ggds-visually-hidden"> ${esc(q.text)}</span>`, '', s.plan[q.id]?.by, ' type="date"')}</div>${field(`help-${q.id}`, `What help do you need, if any?<span class="ggds-visually-hidden"> ${esc(q.text)}</span>`, '', s.plan[q.id]?.help)}<div class="ggds-choice"><input class="ggds-choice__input" type="checkbox" id="go-${q.id}"${s.plan[q.id]?.go ? ' checked' : ''}><label class="ggds-choice__label" for="go-${q.id}">Work has started<span class="ggds-visually-hidden">: ${esc(q.text)}</span></label></div></li>`).join('')}</ol><button class="ggds-button" type="submit">Continue</button></form>` : '<p>Everything you were asked about is in place, so there is nothing to fix.</p><button class="ggds-button" type="button" data-go="more">Continue</button>'}`;
  },

  more: () => `${back('plan')}${steps(7)}<h1>What else should the return say?</h1><p>The form has a place for each of these. Leave any empty that do not apply.</p><form novalidate data-form="more">
${area('risks', 'What are your biggest risks?', 'For example, one person holds every password')}
${area('management', 'What must your management decide or do?', 'For example, approve the budget for a security test')}
${area('capacity', 'What skills, people or money are you short of?', '')}
${area('depends', 'What are you waiting for others to do?', 'For example, NITA to approve your domain')}
${area('support', 'What support do you need from outside your institution?', '')}
<button class="ggds-button" type="submit">Continue</button></form>`,

  done: () => `${back('more')}<h1>Your return is ready to review</h1>
<p class="docs-lead">Download the files, check them, and have your head of institution approve the return.</p>
${unfinished()}<ul class="fr-files"><li><h2>Progress return</h2><p>Word. The manual’s Implementation Status Reporting Form, filled in from your answers, with places to sign.</p><button class="ggds-button" type="button" data-word>Download the return</button></li><li><h2>Improvement plan</h2><p>Excel. Your plan, the corrective action tracker, the readiness tracker and your answers with their evidence.</p><button class="ggds-button" type="button" data-excel>Download the plan</button></li><li><h2>Registers</h2><p>Excel. The registers the manual asks you to keep, ready to fill in. Never write passwords in them.</p><button class="ggds-button" type="button" data-registers>Download the registers</button></li></ul>
<h2>What happens next</h2><ol><li>Check every line. This is your own assessment, not a certificate.</li><li>Start the actions marked “Fix first” now. They do not wait for the return.</li><li>Get the return reviewed and approved.</li><li>Send it to the Office of the President through the approved reporting arrangements by 31 March 2027. This tool does not send it for you.</li></ol>
<p class="fr-msg" role="status"></p>
<div class="ggds-button-group"><button class="ggds-button ggds-button--secondary" type="button" data-save>Save my answers</button><button class="ggds-button ggds-button--secondary" type="button" data-again>Start again</button></div>`,
};

// What the return still leaves empty, said before it is downloaded.
function unfinished() {
  const plan = actions(s.answers);
  const count = (n, one, many) => (n ? `<li>${n} ${n === 1 ? one : many}</li>` : '');
  const list = [
    s.about.coordinator ? '' : '<li>No coordinator is named</li>',
    count(plan.filter((p) => !s.plan[p.id]?.who?.trim() || !s.plan[p.id]?.by).length, 'action has no person or no date', 'actions have no person or no date'),
    count(QUESTIONS.filter((q) => s.answers[q.id] === 'yes' && !shown(q)).length, '“Yes” has no evidence noted', '“Yes” answers have no evidence noted'),
    count(plan.filter((p) => !p.gap).length, 'thing is still to find out', 'things are still to find out'),
  ].join('');
  return list && `<div class="ggds-notice ggds-notice--warning"><p class="ggds-notice__title"><span class="ggds-visually-hidden">Warning:</span> Still to fill in</p><ul>${list}</ul><p>You can go back and add these, or write them in the files.</p></div>`;
}

const KEY = 'ggds-first-return';
const keep = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ tool: KEY, screen, ...s })); } catch { /* No storage here: the tool still works, without surviving a refresh. */ } };
/** A screen that can be opened now: the ones after the questions need every question answered. */
const open = (to) => {
  const q = to.match(/^question-(\d+)$/);
  if (to === 'start' || to === 'about') return true;
  if (!s.about.institution || !s.about.website) return false;
  return q ? Number(q[1]) < QUESTIONS.length : Object.hasOwn(SCREENS, to) && (to === 'check' || (to !== 'question' && todo() < 0));
};

// past: the browser's Back or Forward opened it, so its history has the entry already.
function go(to, { focus = true, past = false } = {}) {
  if (!past && to !== screen) history.pushState(null, '', `#${to}`);
  screen = to;
  if (dirty) keep();
  const q = to.match(/^question-(\d+)$/);
  app.innerHTML = q ? SCREENS.question(Number(q[1])) : SCREENS[to]();
  document.getElementById('bar').hidden = ['start', 'done'].includes(to) || !dirty;
  const h = app.querySelector('h1');
  document.title = `${h.textContent} | Prepare your first return | GGDS`;
  if (focus) { h.tabIndex = -1; h.focus({ preventScroll: true }); scrollTo(0, 0); }
}
const nextQuestion = (from) => {
  if (changing) { changing = false; return go('results'); }
  return from + 1 < QUESTIONS.length ? go(`question-${from + 1}`) : go(todo() < 0 ? 'results' : `question-${todo()}`);
};
function problems(list) {
  app.querySelector('.ggds-error-summary')?.remove();
  for (const e of app.querySelectorAll('.ggds-error-message')) e.remove();
  for (const f of app.querySelectorAll('.ggds-field--error')) f.classList.remove('ggds-field--error');
  if (!list.length) return false;
  for (const [id, text] of list) {
    const f = app.querySelector(`[data-field="${id}"]`);
    f.classList.add('ggds-field--error');
    const at = f.querySelector('.ggds-choices, .ggds-input');
    at.insertAdjacentHTML('beforebegin', `<p class="ggds-error-message" id="${id}-error"><span class="ggds-visually-hidden">Error:</span> ${text}</p>`);
    const described = f.querySelector('fieldset') ?? at;
    described.setAttribute('aria-describedby', [...new Set([...(described.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean), `${id}-error`])].join(' '));
  }
  app.insertAdjacentHTML('afterbegin', `<div class="ggds-error-summary" role="alert" aria-labelledby="es" tabindex="-1"><h2 class="ggds-error-summary__title" id="es">There is a problem</h2><ul class="ggds-error-summary__list">${list.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join('')}</ul></div>`);
  app.querySelector('.ggds-error-summary').focus();
  return true;
}
const say = (t) => { const m = app.querySelector('.fr-msg'); if (m) m.textContent = t; };
const fileName = (end) => `${(s.about.institution || 'institution').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'institution'}-${end}`;
function download(data, name, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  say(`Downloaded ${name}`);
}

function addReport(text, example) {
  const r = readReport(text, TITLES);
  if (!r) return say('That file is not a GGDS check report. Choose the file made with --evidence.');
  // A new report replaces the last one's answers, and leaves the ones people gave.
  for (const id of Object.keys(s.from)) delete s.answers[id];
  s.from = {};
  for (const [id, a] of Object.entries(r.found)) if (!s.answers[id]) { s.answers[id] = a; s.from[id] = true; }
  const n = Object.keys(s.from).length;
  s.checked = `${example ? 'This is a made-up example. ' : ''}${r.website ? `${r.website}, checked ${nice(r.date) || r.date}. ` : ''}It answered ${n} ${n === 1 ? 'question' : 'questions'}.`;
  dirty = true;
  return go('check');
}

const started = (p) => (s.plan[p.id]?.go ? 'In Progress' : 'Not Started');
const shown = (q) => s.evidence[q.id]?.trim() || '';
function makeWord() {
  const plan = actions(s.answers);
  const join = (l) => [...new Set(l.filter(Boolean))].join('; ');
  const rows = byArea().map(({ a, qs, status }) => {
    const mine = plan.filter((p) => p.area === a);
    return [a, status[0], join(qs.filter((q) => s.answers[q.id] === 'yes').map((q) => q.have)), join(mine.map((p) => p.text)), join(mine.map((p) => s.plan[p.id]?.who)), join(mine.map((p) => nice(s.plan[p.id]?.by))), join(mine.map((p) => s.plan[p.id]?.help))];
  });
  const gaps = plan.filter((p) => p.gap);
  const list = (l) => join(l) || 'None identified';
  const missing = QUESTIONS.filter((q) => s.answers[q.id] === 'yes' && !shown(q));
  return word([
    title('Implementation Status Reporting Form'),
    para('For review and approval. First institutional implementation progress return, due by 31 March 2027 (Volume III, G4.5 and H2.2 E). Made from the institution’s own answers: it is not a certificate of compliance.'),
    table(null, [['Institution', s.about.institution], ['Website', s.about.website], ['Reporting Period', 'January to March 2027 (first return)'], ['Responsible Coordinator', s.about.coordinator]], [3500, 10458]),
    heading('Status of each area'),
    table(['Implementation Area', 'Status', 'Key Action Completed', 'Outstanding Gap', 'Responsible Function', 'Target Date', 'Support Required'], rows, [1800, 1400, 3100, 3358, 1500, 1400, 1400]),
    heading('Summary'),
    table(null, [
      ['Major Risks', s.more.risks],
      ['Corrective Actions Overdue', ''],
      ['Management Action Required', s.more.management],
      ['External/National Support Required', s.more.support],
      ['High-risk deficiencies', list(gaps.filter((p) => p.first).map((p) => p.text))],
      ['Corrective actions started', list(plan.filter((p) => s.plan[p.id]?.go).map((p) => p.text))],
      ['Waiting for others', s.more.depends],
      ['Capacity gaps', s.more.capacity],
      ['Still to confirm', list(plan.filter((p) => !p.gap).map((p) => p.q))],
      ['Reported as done, with no evidence noted yet', missing.length ? join(missing.map((q) => q.have)) : 'None'],
    ], [4000, 9958]),
    heading('Actions'),
    plan.length ? table(['No.', 'Action', 'Priority', 'Clause', 'Responsible', 'Target date', 'Status'], plan.map((p, i) => [i + 1, p.text, p.priority, p.clauses, s.plan[p.id]?.who, nice(s.plan[p.id]?.by), started(p)]), [700, 5558, 1300, 1400, 2200, 1500, 1300]) : para('No actions.'),
    heading('Approval'),
    table(['', 'Name and position', 'Signature', 'Date'], [['Prepared by', s.about.officer, '', ''], ['Reviewed by', '', '', ''], ['Approved by', '', '', '']], [2500, 5458, 3500, 2500]),
  ]);
}
// The readiness tracker's areas (G6.4), and the return's area each is taken from. Staffing, capacity and resources are
// for the institution to judge.
const READY = [['Governance', 'Governance'], ['Staffing/Functions'], ['Website', 'Website'], ['Digital Presence', 'Social Media/Digital Presence'], ['Accessibility', 'Accessibility'], ['Cyber Security', 'Cyber Security'], ['Interoperability', 'Interoperability'], ['Incident Readiness', 'Incident Readiness'], ['Records/Reporting', 'Reporting/Records'], ['Capacity'], ['Resources']];
const READINESS = { Compliant: 'Ready', 'Partially Compliant': 'Partially Ready', 'Non-Compliant': 'Not Ready' };
function makeExcel() {
  const plan = actions(s.answers);
  const areas = byArea();
  const gapOf = (p) => (p.gap ? `${s.answers[p.id] === 'partly' ? 'Only partly in place' : 'Not in place'}: ${p.have}` : `Not yet known: ${p.have}`);
  return excel([
    { name: 'Improvement plan', widths: [6, 46, 14, 38, 46, 12, 24, 18, 28, 36, 14], rows: [['Ref.', 'Gap', 'Basis', 'Risk/Impact', 'Action', 'Priority', 'Responsible function', 'Target date', 'Dependency', 'Evidence', 'Status'], ...plan.map((p, i) => [i + 1, gapOf(p), p.clauses, p.risk, p.text, p.priority, s.plan[p.id]?.who, nice(s.plan[p.id]?.by), s.plan[p.id]?.help, p.evidence, started(p)])] },
    { name: 'Corrective action tracker', widths: [6, 46, 20, 38, 46, 24, 18, 36, 18, 12], rows: [['Ref.', 'Finding/Deficiency', 'Source', 'Risk/Impact', 'Corrective action', 'Responsible officer', 'Target date', 'Evidence', 'Verification', 'Status'], ...plan.filter((p) => p.first).map((p, i) => [i + 1, gapOf(p), s.from[p.id] ? 'Website check' : 'Baseline assessment', p.risk, p.text, s.plan[p.id]?.who, nice(s.plan[p.id]?.by), '', '', 'Open'])] },
    { name: 'Readiness tracker', widths: [22, 18, 50, 50, 24, 18, 28], rows: [['Readiness area', 'Ready / Partially Ready / Not Ready', 'Gap identified', 'Required action', 'Responsible function', 'Target date', 'Support/Dependency'], ...READY.map(([name, from]) => {
      const mine = plan.filter((p) => from && p.area === from);
      return [name, READINESS[areas.find((x) => x.a === from)?.status[0]] ?? '', mine.map(gapOf).join('\n'), mine.map((p) => p.text).join('\n'), '', '', ''];
    })] },
    { name: 'Answers and evidence', widths: [28, 66, 26, 16, 40, 24], rows: [['Area', 'Question', 'Answer', 'Clause', 'Evidence, and where it is kept', 'Where the answer came from'], ...QUESTIONS.map((q) => [q.area, q.q, answerText(q, s.answers[q.id]), q.clauses, s.answers[q.id] === 'yes' ? shown(q) : '', s.from[q.id] ? 'Website check' : 'Your institution'])] },
  ]);
}
const makeRegisters = () => excel(REGISTERS.map(([name, head, first = []]) => ({
  name,
  widths: head.map(() => 22),
  rows: [head, ...first.map((f) => [f, ...head.slice(1).map(() => '')]), ...(name === 'Website register' ? [[s.about.institution, '', s.about.website]] : [])],
})));

app.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const f = ev.target;
  const v = (id) => f.elements[id].value.trim();
  if (f.dataset.form === 'about') {
    s.about = { institution: v('institution'), website: v('website'), coordinator: v('coordinator'), officer: v('officer') };
    dirty = true;
    if (!problems([...(s.about.institution ? [] : [['institution', 'Enter the name of your institution']]), ...(s.about.website ? [] : [['website', 'Enter your website address']])])) go('check');
  } else if (f.dataset.form === 'question') {
    const i = Number(f.dataset.i);
    const a = f.elements.a.value;
    if (problems(a ? [] : [['a-yes', 'Choose an answer. If you do not know, choose Not sure']])) return;
    const { id } = QUESTIONS[i];
    if (s.answers[id] !== a) delete s.from[id];
    s.answers[id] = a;
    nextQuestion(i);
  } else go({ evidence: 'plan', plan: 'more', more: 'done' }[f.dataset.form]);
});
app.addEventListener('input', (ev) => {
  const m = ev.target.id?.match(/^(who|by|help|go|ev|m)-(.+)$/);
  if (!m) return;
  if (m[1] === 'ev') s.evidence[m[2]] = ev.target.value;
  else if (m[1] === 'm') s.more[m[2]] = ev.target.value;
  else (s.plan[m[2]] ??= {})[m[1]] = m[1] === 'go' ? ev.target.checked : ev.target.value;
  keep();
});
app.addEventListener('change', async (ev) => {
  const t = ev.target;
  if (t.type !== 'file' || !t.files[0]) return;
  const text = readText(await t.files[0].arrayBuffer());
  t.value = '';
  if ('report' in t.dataset) { addReport(text, false); return; }
  try { load(JSON.parse(text)); } catch { say('That file does not have saved answers from this tool.'); return; }
  resume();
});
/** A file's text. Windows PowerShell saves a command's output as UTF-16, and says so in the first two bytes. */
function readText(data) {
  const [a, b] = new Uint8Array(data);
  return new TextDecoder(a === 0xff && b === 0xfe ? 'utf-16le' : a === 0xfe && b === 0xff ? 'utf-16be' : 'utf-8').decode(data);
}
function load(o) {
  if (o?.tool !== KEY) throw new Error('another file');
  const b = blank();
  for (const k of Object.keys(b.about)) b.about[k] = String(o.about?.[k] ?? '');
  for (const q of QUESTIONS) {
    if (Object.hasOwn(ANSWERS, o.answers?.[q.id] ?? '') || (q.na && o.answers?.[q.id] === 'na')) { b.answers[q.id] = o.answers[q.id]; if (o.from?.[q.id]) b.from[q.id] = true; }
    if (o.plan?.[q.id]) b.plan[q.id] = { who: String(o.plan[q.id].who ?? ''), by: String(o.plan[q.id].by ?? ''), help: String(o.plan[q.id].help ?? ''), go: o.plan[q.id].go === true };
    if (o.evidence?.[q.id]) b.evidence[q.id] = String(o.evidence[q.id]);
  }
  for (const k of Object.keys(b.more)) b.more[k] = String(o.more?.[k] ?? '');
  b.checked = String(o.checked ?? '');
  s = b; dirty = true;
}
const resume = () => go(!s.about.institution || !s.about.website ? 'about' : todo() < 0 ? 'results' : todo() ? `question-${todo()}` : 'check');
const save = () => download(JSON.stringify({ tool: KEY, ...s }, null, 2), fileName('answers.json'), 'application/json');
document.getElementById('save').addEventListener('click', save);
app.addEventListener('click', async (ev) => {
  const t = ev.target.closest('[data-go],[data-change],[data-questions],[data-example],[data-word],[data-excel],[data-registers],[data-save],[data-resume],[data-again]');
  if (!t) return;
  ev.preventDefault();
  const d = t.dataset;
  if (d.go) { changing = false; go(d.go); }
  else if (d.change) { changing = true; go(`question-${d.change}`); }
  else if ('questions' in d) go('question-0');
  else if ('example' in d) {
    const text = await fetch(app.dataset.exampleSrc).then((r) => (r.ok ? r.text() : null)).catch(() => null);
    if (text === null) say('The example did not load. Check your connection and try again, or continue without a report.');
    else addReport(text, true);
  }
  else if ('word' in d) download(makeWord(), fileName('first-return.docx'), 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
  else if ('excel' in d) download(makeExcel(), fileName('improvement-plan.xlsx'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  else if ('registers' in d) download(makeRegisters(), fileName('registers.xlsx'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  else if ('save' in d) save();
  else if ('resume' in d) resume();
  else if (confirm('Start again? Your answers will be cleared.')) { s = blank(); dirty = false; changing = false; try { sessionStorage.removeItem(KEY); } catch { /* nothing kept */ } go('start'); }
});
addEventListener('beforeunload', (ev) => { if (dirty) ev.preventDefault(); });
addEventListener('popstate', () => {
  const to = location.hash.slice(1) || 'start';
  // Other links in the page (an error, "Back to top") change the address too: leave those alone.
  if (to !== screen && (Object.hasOwn(SCREENS, to) || /^question-\d+$/.test(to)) && open(to)) { changing = false; go(to, { past: true }); }
});
let kept = null;
try { kept = JSON.parse(sessionStorage.getItem(KEY)); if (kept) load(kept); } catch { kept = null; }
const first = location.hash.slice(1);
go(kept && first && open(first) ? first : 'start', { focus: false, past: true });
