/**
 * Language switcher disclosure. Markup: a `.ggds-language-switcher__button` (rendered with `hidden`) whose
 * `aria-controls` names the `.ggds-language-switcher__list`. Without this script the button stays hidden and the
 * list of links shows; with it, the button opens the list.
 *
 * The open list sits over the page, so it closes the way a menu does: Escape (from the button or the list) closes
 * it and returns focus to the button; a click elsewhere, or focus moving out of the switcher, closes it in place.
 */

export function initLanguageSwitcher(button: HTMLButtonElement): void {
  const listId = button.getAttribute('aria-controls');
  const list = listId ? document.getElementById(listId) : null;
  if (!list || button.dataset['ggdsReady']) return;
  button.dataset['ggdsReady'] = 'true';
  const root = button.closest<HTMLElement>('.ggds-language-switcher') ?? button.parentElement ?? button;

  const isOpen = (): boolean => button.getAttribute('aria-expanded') === 'true';
  const setOpen = (open: boolean): void => {
    button.setAttribute('aria-expanded', String(open));
    list.hidden = !open;
  };

  button.hidden = false;
  setOpen(false);

  button.addEventListener('click', () => setOpen(!isOpen()));

  root.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !isOpen()) return;
    event.preventDefault();
    setOpen(false);
    button.focus();
  });

  root.addEventListener('focusout', (event) => {
    const next = event.relatedTarget;
    if (isOpen() && next instanceof Node && !root.contains(next)) setOpen(false);
  });

  document.addEventListener('click', (event) => {
    if (isOpen() && event.target instanceof Node && !root.contains(event.target)) setOpen(false);
  });
}
