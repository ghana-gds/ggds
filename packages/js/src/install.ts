/**
 * Install card ("Add to your home screen"). It starts hidden. When the browser offers to install the site (the
 * beforeinstallprompt event, in Chromium browsers), the card shows; Add asks the browser, which shows its own
 * prompt; Not now hides it and is remembered on this device, so it never asks again. In a browser that never offers
 * (Safari, Firefox), or once the site is installed, it stays hidden.
 *
 * Markup: `<section class="ggds-install" data-ggds-module="install" hidden>` with buttons `data-ggds-install="add"`
 * and `data-ggds-install="dismiss"`.
 */
interface InstallPrompt extends Event { prompt(): Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

const KEY = 'ggds-install-dismissed';

function remembered(): boolean {
  try { return window.localStorage.getItem(KEY) === '1'; } catch { return false; }
}

function remember(): void {
  try { window.localStorage.setItem(KEY, '1'); } catch { /* private browsing: it asks again next visit */ }
}

/** After the card goes, focus the next heading, so focus is never lost on the page. */
function hide(card: HTMLElement): void {
  const hadFocus = card.contains(document.activeElement);
  card.hidden = true;
  if (!hadFocus) return;
  let next = card.nextElementSibling;
  while (next && !next.matches('h1, h2, h3, h4') && !next.querySelector('h1, h2, h3, h4')) next = next.nextElementSibling;
  const heading = next?.matches('h1, h2, h3, h4') ? next as HTMLElement : next?.querySelector<HTMLElement>('h1, h2, h3, h4');
  if (heading) { heading.tabIndex = -1; heading.focus(); }
}

export function initInstall(card: HTMLElement): void {
  if (card.dataset['ggdsReady']) return;
  card.dataset['ggdsReady'] = 'true';
  if (remembered() || window.matchMedia('(display-mode: standalone)').matches) return;
  let offer: InstallPrompt | null = null;
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault(); // GGDS's card asks instead of the browser's own bar
    offer = event as InstallPrompt;
    card.hidden = false;
  });
  window.addEventListener('appinstalled', () => { card.hidden = true; });
  card.querySelector('[data-ggds-install="add"]')?.addEventListener('click', async () => {
    if (!offer) return;
    const asked = offer;
    offer = null;
    await asked.prompt();
    const { outcome } = await asked.userChoice;
    if (outcome === 'dismissed') remember();
    hide(card);
  });
  card.querySelector('[data-ggds-install="dismiss"]')?.addEventListener('click', () => { remember(); hide(card); });
}
