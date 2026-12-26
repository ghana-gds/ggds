// The options that make each header example (packages/html/components/header/examples), so the tests can compare the
// headers of React, Astro and Django with the HTML, menus and panels included.
const NAV = [
  { label: 'Services', href: '/services/' },
  { label: 'Guidance', href: '/guidance/' },
  { label: 'News', href: '/news/' },
  { label: 'About', href: '/about/' },
];

const LANGUAGES = { en: 'English', tw: 'Twi', gaa: 'Gã', ee: 'Eʋegbe', dag: 'Dagbanli', ha: 'Hausa' };
const languages = (...codes) => ({
  current: 'English',
  items: codes.map((code) => ({ code, name: LANGUAGES[code], href: code === 'en' ? '/' : `/${code}/`, current: code === 'en' })),
});

/** A panel from its columns: [heading, [text, href, hint?], …]. */
const panel = (columns, allLink) => ({
  columns: columns.map(([heading, ...links]) => ({ heading, links: links.map(([text, href, hint]) => ({ text, href, ...(hint && { hint }) })) })),
  ...(allLink && { allLink }),
});

export const HEADERS = {
  '1-default': {
    name: 'Ministry of Transport', nav: NAV, current: '/services/', languages: languages('en', 'tw', 'gaa', 'ee', 'dag', 'ha'),
  },
  '2-signed-in': {
    name: 'Ministry of Transport', nav: NAV, current: '/services/', navId: 'signed-in-nav',
    account: {
      name: 'Kwame Asante', initials: 'KA', meta: 'Ghana Card GHA-7•••••••-3',
      links: [{ text: 'Your applications', href: '/account/applications/' }, { text: 'Payments', href: '/account/payments/' }, { text: 'Settings', href: '/account/settings/' }],
      signOut: { href: '/sign-out/' },
    },
  },
  '3-mega-menu': {
    name: 'Government of Ghana services', navId: 'mega-nav', search: { href: '/search/', label: 'Search government services' },
    nav: [
      { label: 'Services', href: '/services/', panel: panel([
        ['Identity and travel', ['Passports', '/passports/', 'First passport, renewal or replacement'], ['Ghana Card', '/ghana-card/'], ['Birth certificates', '/birth-certificates/'], ['Visas and permits', '/visas/']],
        ['Business and tax', ['Register a business', '/business-registration/'], ['File a tax return', '/tax-returns/'], ['Customs and import duty', '/customs/'], ['Business permits', '/permits/']],
        ['Transport', ['Driving licence', '/driving-licence/'], ['Vehicle registration', '/vehicle-registration/'], ['Roadworthy certificate', '/roadworthy/']],
      ], { text: 'All services', href: '/services/' }) },
      { label: 'Guidance', href: '/guidance/', panel: panel([
        ['Money', ['Fees and payments', '/fees/'], ['Paying with mobile money', '/mobile-money/'], ['Refunds', '/refunds/']],
        ['Help and rights', ['Find an office', '/offices/'], ['Complaints', '/complaints/'], ['Right to information', '/rti/']],
      ]) },
      { label: 'About', href: '/about/', panel: panel([
        ['Who we are', ['Our work', '/our-work/'], ['Leadership', '/leadership/'], ['Jobs', '/jobs/']],
        ['Publications', ['Reports', '/reports/'], ['Statistics', '/statistics/']],
      ]) },
      { label: 'News', href: '/news/' },
    ],
  },
  '4-institution': {
    name: 'Ministry of Transport', variant: 'institution', nav: NAV, current: '/services/', navId: 'inst-nav', languages: languages('en', 'tw', 'gaa'),
  },
  '5-service': {
    name: 'Renew a passport', variant: 'service', home: '/passport/', signOut: { href: '/sign-out/' },
    progress: { id: 'passport-renewal-progress', current: 1, total: 4, label: 'Question 1 of 4' },
    back: { href: '/passport/before-you-start/' }, stepText: 'Step 1 of 4',
  },
};

/** The words of some HTML, without its tags. */
export const words = (html) => html.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
