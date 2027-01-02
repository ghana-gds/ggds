// A made-up check report, in the real report's format, so people can see what adding one does.
export const exampleReport = (titles, { today, version }) => {
  const line = (word, id, detail) => `${word}: ${titles[id]}<br>${detail}`;
  return `# Website Review Submission and Compliance Checklist

| | |
|---|---|
| Institution | Example Agency |
| Website | https://www.example.gov.gh/ |
| Date of review | ${today} |
| Review type | Self-assessment: automated check with ggds-check ${version} (10 pages) |

## Website Compliance Checklist

| Review area | Status | Evidence | Clauses |
|---|---|---|---|
| Domain | Compliant | ${line('Pass', 'web.domain', 'www.example.gov.gh')} | B1.2 |
| Hosting | Compliant | ${line('Pass', 'web.https', 'moves to https')}<br>${line('Pass', 'web.tls', 'valid')} | B1.7 |
| RTI/Disclosure | Non-Compliant | ${line('Fail', 'content.rti-log', 'no disclosure log found')} | B3.6 |
| Broken Links | Non-Compliant | ${line('Fail', 'links.broken', '14 of 210 links are broken')} | B3.11 |
| Services/Forms | Partial | ${line('Warning', 'content.pages', 'not found: procurement, archive')} | B2.2 |

## Corrective action
`;
};
