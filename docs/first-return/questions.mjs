// "Prepare your first return": the questions, and what each answer leads to. Written from Volume III of the Government
// Digital Presence Governance Framework (Implementation Standards & Operational Manual, version 1.0, the copy dated 25
// September 2026). clauses: where each comes from. rules: the GGDS check's rules that answer it, when its report is
// added. evidence: the record the manual names. na: the words for "does not apply", where that is possible.
// priority: GGDS's suggestion from A7.4 and F5.3 (what to fix first), in the improvement plan's words (H2.2 B).

/** The rows of the Implementation Status Reporting Form (G4.5), in its order and words. */
export const AREAS = ['Governance', 'Website', 'Social Media/Digital Presence', 'Accessibility', 'Cyber Security', 'Interoperability', 'Incident Readiness', 'Reporting/Records'];

export const ANSWERS = { yes: 'Yes', partly: 'Partly', no: 'No', unsure: 'Not sure' };
/** The words for an answer. */
export const answerText = (q, a) => (a === 'na' ? `Does not apply: ${q.na}` : ANSWERS[a] ?? '');

export const QUESTIONS = [
  { id: 'coordinator', area: 'Governance', clauses: 'A6.2', priority: 'High', q: 'Has someone been named to coordinate this work across your institution?',
    why: 'They keep the schedule, follow up actions and send the returns. It can be someone you already have.',
    have: 'An implementation coordinator is named', action: 'Name an implementation coordinator',
    risk: 'Nobody follows up the work or sends the returns', evidence: 'Letter or memo naming the coordinator' },
  { id: 'record', area: 'Governance', clauses: 'A6.3', priority: 'Planned', q: 'Is there a written record of who is responsible for each digital job?',
    why: 'The Digital Governance Responsibility Record lists each job, such as website, social media, security, RTI and data protection, and who does it.',
    have: 'A Digital Governance Responsibility Record is kept', action: 'Write the Digital Governance Responsibility Record',
    risk: 'Jobs are missed, or lost when someone leaves', evidence: 'Digital Governance Responsibility Record' },
  { id: 'owners', area: 'Governance', clauses: 'B3.3, G2.5', priority: 'Planned', q: 'Does every main part of your website have a named owner?',
    why: 'Someone must keep each part true and up to date.',
    have: 'Every main part of the website has a named owner', action: 'Name an owner for each part of the website, in the Content Ownership Register',
    risk: 'Out-of-date information stays online', evidence: 'Content Ownership Register' },
  { id: 'capacity', area: 'Governance', clauses: 'F6.4, H4.1', priority: 'Planned', q: 'Do the people responsible have the skills, time and tools they need?',
    why: 'The return asks about gaps in capacity, so that support can be planned.',
    have: 'Responsible officers have the skills, time and tools they need', action: 'Agree the training, time and tools the responsible officers need',
    risk: 'The work starts but cannot be kept up', evidence: 'Training records, Institutional Readiness Tracker' },
  { id: 'register', area: 'Website', clauses: 'G2.1', priority: 'Planned', q: 'Do you keep a list of every website you run?',
    why: 'The Official Website Register records each website, who runs it and where it is hosted. You review it every quarter.',
    have: 'Every website is in the Official Website Register', action: 'List every website in the Official Website Register',
    risk: 'Forgotten websites stay online, out of date and unprotected', evidence: 'Official Website Register' },
  { id: 'domain', area: 'Website', clauses: 'B1.2', priority: 'High', q: 'Is your website on a .gov.gh address that belongs to your institution?',
    why: 'It must be approved by NITA and registered to the institution, not to a person or a supplier.',
    have: 'The website is on a .gov.gh address that belongs to the institution', action: 'Get a .gov.gh address approved by NITA, in the institution’s name',
    risk: 'People cannot tell the website is official, and the institution can lose control of it', evidence: 'Domain approval and registration record', rules: ['web.domain'] },
  { id: 'https', area: 'Website', clauses: 'B1.7', priority: 'Immediate', q: 'Does your website open with https:// and no security warning?',
    why: 'It keeps what people type private. The certificate must be renewed before it runs out.',
    have: 'The website opens securely over HTTPS', action: 'Turn on HTTPS with a valid certificate, send http:// visitors to it, and record when the certificate runs out',
    risk: 'What people type can be read or changed by others', evidence: 'Certificate and renewal record', rules: ['web.https', 'web.tls'] },
  { id: 'pages', area: 'Website', clauses: 'B2.2', priority: 'High', q: 'Does your website have all the pages the manual asks for?',
    why: 'They include leadership, an organisational chart, contacts, services, forms, a Client Service Charter, Right to Information, procurement, laws and an archive.',
    have: 'The website has the pages the manual asks for', action: 'Add the missing pages the manual asks for',
    risk: 'People cannot find information the institution must publish', evidence: 'Website Compliance Checklist', rules: ['content.pages'] },
  { id: 'notices', area: 'Website', clauses: 'B3.5', priority: 'Planned', q: 'Are the notices on your homepage checked at least every 4 weeks?',
    why: 'Old notices make the whole website look out of date.',
    have: 'Homepage notices are checked every 4 weeks', action: 'Check the homepage notices every 4 weeks',
    risk: 'People act on old information', evidence: 'Website Content Review Checklist', rules: ['content.notices'] },
  { id: 'reviewed', area: 'Website', clauses: 'B3.8', priority: 'Planned', q: 'Is the rest of your website reviewed on time?',
    why: 'Every quarter for the pages people use most, and twice a year for the others.',
    have: 'Website content is reviewed on time', action: 'Review the most-used pages every quarter and the others twice a year',
    risk: 'Wrong information stays online', evidence: 'Content Ownership Register with review dates', rules: ['content.reviewed'] },
  { id: 'rti', area: 'Website', clauses: 'B3.6', priority: 'High', q: 'Has your Right to Information disclosure log been updated in the last three months?',
    why: 'The log lists what you have released to the public.',
    have: 'The Right to Information disclosure log is up to date', action: 'Publish or update the Right to Information disclosure log',
    risk: 'The institution does not meet its disclosure duties', evidence: 'RTI publication records', rules: ['content.rti-log'] },
  { id: 'links', area: 'Website', clauses: 'B3.11', priority: 'Planned', q: 'Do almost all the links on your website work?',
    why: 'No more than 1 in 100 should be broken. The manual asks you to check every week.',
    have: 'No more than 1% of links are broken', action: 'Fix the broken links, and check for them every week',
    risk: 'People cannot reach services and documents', evidence: 'Weekly website review record', rules: ['links.broken'] },
  { id: 'backup', area: 'Website', clauses: 'B1.8', priority: 'High', q: 'In the last six months, have you tested that your website can be restored from a backup?',
    why: 'A backup only counts if it has been shown to work. The manual asks for a test twice a year.',
    have: 'Restoring from a backup was tested in the last six months', action: 'Test restoring the website from a backup, and record the result',
    risk: 'The website could be lost after a fault or an attack', evidence: 'Restoration Test Record' },
  { id: 'accounts', area: 'Social Media/Digital Presence', clauses: 'D1.3, G2.2', priority: 'High', q: 'Do you keep a list of every official social media account?',
    why: 'The register records each account, who owns it and who can post. You review it every quarter.',
    have: 'Every official account is in the Digital Platform & Social Media Register', action: 'List every official account in the Digital Platform & Social Media Register',
    risk: 'The institution can lose track of, or control over, its accounts', evidence: 'Digital Platform & Social Media Register', na: 'We have no official accounts' },
  { id: 'email', area: 'Social Media/Digital Presence', clauses: 'D1.5', priority: 'High', q: 'Is every official account linked to an institutional email, not a personal one?',
    why: 'Otherwise the account can leave with the person.',
    have: 'Every official account uses an institutional email', action: 'Move every official account to an institutional email address',
    risk: 'The institution loses the account when a person leaves', evidence: 'Digital Platform & Social Media Register', na: 'We have no official accounts' },
  { id: 'admins', area: 'Social Media/Digital Presence', clauses: 'D2.2', priority: 'High', q: 'Does each official account have three administrators or fewer, each with their own sign-in?',
    why: 'More than three needs written approval from the Office of the President. Shared passwords are not allowed.',
    have: 'Each account has three administrators or fewer, with no shared passwords', action: 'Reduce each account to three administrators, each with their own sign-in',
    risk: 'Nobody can tell who posted, and passwords leak', evidence: 'Administrative Access Register', na: 'We have no official accounts' },
  { id: 'socialmfa', area: 'Social Media/Digital Presence', clauses: 'D5.2', priority: 'Immediate', q: 'Does everyone who runs an official account use two-step verification?',
    why: 'Use an authenticator app, a security key or a passkey. Codes by SMS are only for emergencies.',
    have: 'Everyone who runs an official account uses two-step verification', action: 'Turn on two-step verification for everyone who runs an official account',
    risk: 'An account can be taken over with one stolen password', evidence: 'Administrative Access Register, showing MFA status', na: 'We have no official accounts' },
  { id: 'archive', area: 'Social Media/Digital Presence', clauses: 'D3.4', priority: 'Planned', q: 'Do you archive your official posts every quarter?',
    why: 'Keep posts, edited and deleted posts, media and important messages in a secure place.',
    have: 'Official posts are archived every quarter', action: 'Archive official posts every quarter in a secure store',
    risk: 'The official record is lost', evidence: 'Archive record', na: 'We have no official accounts' },
  { id: 'people', area: 'Accessibility', clauses: 'E3.1', priority: 'High', q: 'Has a person tested your website with a keyboard and a screen reader?',
    why: 'The manual says testing must not rely on software alone.',
    have: 'The website was tested by a person with a keyboard and a screen reader', action: 'Test the website with a keyboard and a screen reader, with disabled people if you can',
    risk: 'Disabled people cannot use the website, and nobody knows', evidence: 'Accessibility Test Record' },
  { id: 'audit', area: 'Accessibility', clauses: 'E3.2', priority: 'High', q: 'Has your website had an accessibility audit in the last year?',
    why: 'Every official website needs one each year, with a published report.',
    have: 'The website had an accessibility audit in the last year', action: 'Arrange the yearly accessibility audit and publish the report',
    risk: 'Barriers stay in place, and the yearly report cannot be published', evidence: 'Accessibility Review Report' },
  { id: 'documents', area: 'Accessibility', clauses: 'E2.5', priority: 'Planned', q: 'Can people read and search the text in the documents you publish?',
    why: 'Scanned pictures of pages cannot be read by a screen reader.',
    have: 'Published documents have real, searchable text', action: 'Replace scanned documents with accessible ones, and review documents every year',
    risk: 'Some people cannot read your documents', evidence: 'Yearly document review', rules: ['files.documents'] },
  { id: 'access', area: 'Cyber Security', clauses: 'F2.1, G2.3', priority: 'High', q: 'Do you keep a list of everyone with administrator access to your website and systems?',
    why: 'Never write passwords in it.',
    have: 'Everyone with administrator access is in the Administrative Access Register', action: 'List everyone with administrator access in the Administrative Access Register',
    risk: 'People keep access they should not have', evidence: 'Administrative Access Register' },
  { id: 'leavers', area: 'Cyber Security', clauses: 'D2.5, F2.2', priority: 'Immediate', q: 'When someone leaves or changes job, is their access removed straight away?',
    why: 'For official social media accounts, it must be removed within 24 hours of them leaving.',
    have: 'Access is removed as soon as someone leaves', action: 'Remove former staff and suppliers now, and do it straight away from now on',
    risk: 'Former staff or suppliers can still get in', evidence: 'Administrative Access Transfer Forms' },
  { id: 'twostep', area: 'Cyber Security', clauses: 'B2.1, F2.4', priority: 'Immediate', q: 'Does every website administrator use two-step verification?',
    why: 'A stolen password is then not enough to get in.',
    have: 'Every website administrator uses two-step verification', action: 'Turn on two-step verification for every website administrator',
    risk: 'The website can be taken over with one stolen password', evidence: 'Administrative Access Register, showing MFA status' },
  { id: 'settings', area: 'Cyber Security', clauses: 'F3.3', priority: 'High', q: 'Were your security settings reviewed in the last three months?',
    why: 'This includes updates, unsupported software, old accounts and logging.',
    have: 'Security settings were reviewed in the last three months', action: 'Review the security settings, and repeat every quarter',
    risk: 'Known weaknesses stay open', evidence: 'Security Administration Checklist' },
  { id: 'risks', area: 'Cyber Security', clauses: 'F3.2', priority: 'Planned', q: 'Were your digital risks assessed in the last three months?',
    why: 'Include relying on one person or one supplier.',
    have: 'Digital risks were assessed in the last three months', action: 'Assess digital risks, and repeat every quarter',
    risk: 'Management does not see problems coming', evidence: 'Risk assessment' },
  { id: 'pentest', area: 'Cyber Security', clauses: 'B2.9', priority: 'High', q: 'In the last year, has an authorised tester checked your website’s security?',
    why: 'Every official website needs a vulnerability assessment and penetration test each year.',
    have: 'The website’s security was tested in the last year', action: 'Arrange a vulnerability assessment and penetration test',
    risk: 'Weaknesses are found by attackers first', evidence: 'Assessment and remediation record. Do not attach the findings to the return' },
  { id: 'national', area: 'Interoperability', clauses: 'C2.1', priority: 'Planned', q: 'Are your online services connected to Ghana.gov, or another national platform, where this is required?',
    why: 'If you are not sure whether it is required, ask NITA.',
    have: 'Online services are connected to national platforms where required', action: 'Find out which services must connect to Ghana.gov or another national platform, and plan it',
    risk: 'People repeat the same steps on different websites', evidence: 'Integration records', na: 'We have no online services that need this' },
  { id: 'integrations', area: 'Interoperability', clauses: 'C4.4', priority: 'Planned', q: 'Do you keep a list of the systems your website or services connect to?',
    why: 'Such as payments, identity checks or another institution’s system.',
    have: 'Every connection is in the Integration Register', action: 'List every connection in an Integration Register',
    risk: 'Nobody knows what breaks when a system changes', evidence: 'Integration Register', na: 'We have no connected systems' },
  { id: 'pathway', area: 'Incident Readiness', clauses: 'F4.3', priority: 'High', q: 'If you were hacked today, is it written down who to call?',
    why: 'Include stand-ins, and the Cyber Security Authority. Incidents on official social media accounts must be reported to it within 24 hours.',
    have: 'A written incident-escalation pathway exists', action: 'Write down who to call in an incident, with stand-ins and outside authorities',
    risk: 'Time is lost while an incident gets worse', evidence: 'Incident-escalation pathway' },
  { id: 'incidents', area: 'Incident Readiness', clauses: 'F4.4, G2.4', priority: 'Planned', q: 'Do you keep a record of security and other digital incidents?',
    why: 'Each serious incident goes in the Digital Incident Register, with what was done about it.',
    have: 'A Digital Incident Register is kept', action: 'Start a Digital Incident Register',
    risk: 'The same problems happen again', evidence: 'Digital Incident Register' },
  { id: 'crisis', area: 'Incident Readiness', clauses: 'D6.1', priority: 'Planned', q: 'Do you have a plan for what to say, and who says it, in a digital crisis?',
    why: 'The Crisis Escalation Matrix covers false information, fake accounts and leaks. The manual asks for a public response within 3 hours of confirming what happened.',
    have: 'A Crisis Escalation Matrix exists', action: 'Write a Crisis Escalation Matrix, and review it twice a year',
    risk: 'False information spreads before the institution answers', evidence: 'Crisis Escalation Matrix' },
  { id: 'reporting', area: 'Reporting/Records', clauses: 'A8.3', priority: 'Planned', q: 'Do the responsible officers report progress to your head of institution?',
    why: 'Progress goes to the coordinator, then to the head of institution or management.',
    have: 'Officers report progress to the head of institution', action: 'Agree how and when officers report progress to the head of institution',
    risk: 'Management signs returns it cannot check', evidence: 'Reports to management' },
  { id: 'tracker', area: 'Reporting/Records', clauses: 'F5.3, G6.2', priority: 'High', q: 'Do you track problems until someone has checked they are fixed?',
    why: 'An action is closed only after someone has seen the evidence.',
    have: 'Problems are tracked until the fix is checked', action: 'Use the Corrective Action Tracker, and close an action only when the evidence is checked',
    risk: 'Problems are reported as fixed when they are not', evidence: 'Corrective Action Tracker' },
  { id: 'yearly', area: 'Reporting/Records', clauses: 'F5.2', priority: 'Planned', q: 'Do you have a date for your yearly internal review?',
    why: 'Each institution reviews its own work on the framework every year.',
    have: 'A yearly internal compliance review is planned', action: 'Set a date for the yearly internal compliance review',
    risk: 'Gaps build up unseen', evidence: 'Compliance report' },
];

/**
 * An area's status from its answers: [the manual's words (Matrix 8), tag modifier]. A known gap always shows, even
 * beside answers still to find out; "Not yet confirmed" is ours, for an area nobody has checked.
 */
export function areaStatus(all) {
  const answers = all.filter((a) => a !== 'na');
  if (!answers.length) return ['Not Applicable', ''];
  if (answers.every((a) => a === 'yes')) return ['Compliant', 'success'];
  if (!answers.some((a) => a === 'no' || a === 'partly')) return ['Not yet confirmed', ''];
  return answers.some((a) => a === 'yes' || a === 'partly') ? ['Partially Compliant', 'warning'] : ['Non-Compliant', 'danger'];
}

const ORDER = ['Immediate', 'High', 'Planned'];
/** What to do, most important first: known gaps by priority, then what to find out. */
export function actions(answers) {
  const gap = (q) => ['no', 'partly'].includes(answers[q.id]);
  const rank = (q) => (gap(q) ? 0 : 10) + ORDER.indexOf(q.priority);
  return QUESTIONS.filter((q) => !['yes', 'na'].includes(answers[q.id])).sort((a, b) => rank(a) - rank(b))
    .map((q) => ({ ...q, gap: gap(q), first: gap(q) && q.priority === 'Immediate', text: gap(q) ? q.action : `Find out: ${q.q}` }));
}

/**
 * Reads the GGDS check's evidence report (npx @ggds/check --evidence), as the file's text. titles: { rule id: its title }. Returns
 * { institution, website, date, found: { question id: 'yes' | 'partly' | 'no' } }, or null when it is another file.
 */
export function readReport(file, titles) {
  const text = file.replace(/\r\n?/g, '\n');
  if (!/^# Website Review Submission and Compliance Checklist/m.test(text)) return null;
  const row = (k) => { const v = text.match(new RegExp(`^\\| ${k} \\| (.*?) \\|$`, 'm'))?.[1] ?? ''; return /^_+$/.test(v) ? '' : v; };
  const table = text.split('## Website Compliance Checklist')[1]?.split('\n## ')[0] ?? '';
  const lines = table.split(/<br>|\n| \| /).map((l) => l.trim());
  const found = {};
  for (const q of QUESTIONS) {
    const got = (q.rules ?? []).flatMap((id) => lines.map((l) => l.match(/^(Pass|Warning|Fail): (.*)$/)).filter((m) => m && m[2] === titles[id]).map((m) => m[1]));
    if (got.length) found[q.id] = got.includes('Fail') ? (got.includes('Pass') ? 'partly' : 'no') : got.includes('Warning') ? 'partly' : 'yes';
  }
  return { institution: row('Institution'), website: row('Website'), date: row('Date of review'), found };
}
