/**
 * "Show all" for a group of <details>: the step by step guide and the accordion. Each <details> opens and closes
 * without any script; this adds the one button that opens or closes them all, and keeps its aria-expanded true to
 * what is open, including after someone opens or closes a section by hand.
 *
 * The button ships with hidden, so where the script does not run, no button shows that would do nothing; each
 * <details> still opens on its own.
 *
 * The button's words either come from the markup (data-show-label and data-hide-label: the script swaps its text),
 * or are both inside it (the accordion's two spans: CSS shows the one that matches aria-expanded). Either way the
 * page's language decides them and no text lives in the script.
 *
 * Markup: a root with data-ggds-show-all (or the guide's data-ggds-steps) around the <details> and a
 * <button type="button" data-ggds-show-all-toggle> (or data-ggds-steps-toggle, or the accordion's
 * .ggds-accordion__show-all). A root with no <details> keeps its button hidden.
 */
const TOGGLE = '[data-ggds-show-all-toggle], [data-ggds-steps-toggle], .ggds-accordion__show-all';

export function initShowAll(root: HTMLElement): void {
  if (root.dataset['ggdsShowAllReady'] !== undefined) return;
  const button = root.querySelector<HTMLButtonElement>(TOGGLE);
  const details = (): HTMLDetailsElement[] => [...root.querySelectorAll<HTMLDetailsElement>('details')];
  if (!button || details().length === 0) return;

  const sync = (): void => {
    const all = details().every((d) => d.open);
    const label = all ? button.dataset['hideLabel'] : button.dataset['showLabel'];
    if (label) button.textContent = label;
    button.setAttribute('aria-expanded', all ? 'true' : 'false');
  };

  button.addEventListener('click', () => {
    const open = !details().every((d) => d.open);
    for (const d of details()) d.open = open;
    sync();
  });
  // toggle does not bubble, so listen in the capture phase.
  root.addEventListener('toggle', sync, true);
  button.hidden = false;
  sync();
  root.dataset['ggdsShowAllReady'] = '';
}
