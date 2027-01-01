// GGDS parts a page builder adds after the page has loaded (a filter, "load more", a pop-up) start working by
// themselves: this tells GGDS's script (auto.js) that they are there. It leaves parts that already work as they are.
const isPart = (node) => node instanceof Element && (node.matches('[class*="ggds-"]') || node.querySelector('[class*="ggds-"]') !== null);
let waiting = false;

new MutationObserver((changes) => {
  if (waiting || !changes.some((c) => [...c.addedNodes].some(isPart))) return;
  waiting = true;
  // Once for everything added together.
  setTimeout(() => {
    waiting = false;
    document.dispatchEvent(new CustomEvent('ggds:init'));
  });
}).observe(document.body, { childList: true, subtree: true });
