/**
 * Dialog. The opener is a link to a confirmation page, so it works without JavaScript; with it, the link opens a
 * <dialog class="ggds-dialog"> as a modal instead. The browser keeps focus inside it and makes the page behind it
 * unavailable. Escape and data-ggds-dialog-close close with the close motion, then focus returns to the opener.
 *
 * Markup: `<a href="/confirm/" data-ggds-dialog="the-dialog-id">` and `<dialog class="ggds-dialog" id="the-dialog-id"
 * aria-labelledby="…">`. Add ggds-dialog--sheet for the phone bottom-sheet presentation.
 */
const openers = new WeakMap<HTMLDialogElement, HTMLElement>();
const closeCleanups = new WeakMap<HTMLDialogElement, () => void>();
const CLOSE_MS = 300;

const reducedMotion = (): boolean => typeof window.matchMedia === 'function'
  && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Open a modal and move focus to the safe choice: the supplied control, else one marked `autofocus`, else the
 * dialog's own Cancel (the close control in its actions), else its first control. A confirm dialog therefore starts
 * on Cancel in every stack without extra markup. Reopening cancels a pending close.
 */
export function openDialog(dialog: HTMLDialogElement, opener?: HTMLElement, firstControl?: HTMLElement): void {
  initDialog(dialog);
  closeCleanups.get(dialog)?.();
  dialog.classList.remove('ggds-dialog--closing');
  const active = document.activeElement;
  const returnTo = opener ?? (active instanceof HTMLElement ? active : null);
  if (returnTo && !dialog.open) openers.set(dialog, returnTo);
  else if (opener) openers.set(dialog, opener);
  if (!dialog.open) dialog.showModal();
  const first = firstControl
    ?? dialog.querySelector<HTMLElement>('[autofocus]')
    ?? dialog.querySelector<HTMLElement>('.ggds-dialog__actions [data-ggds-dialog-close]')
    ?? dialog.querySelector<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
  first?.focus();
}

/** Close after the 300 ms tray transition. Reduced motion closes immediately. Safe to call more than once. */
export function closeDialog(dialog: HTMLDialogElement, returnValue?: string): void {
  if (!dialog.open || dialog.classList.contains('ggds-dialog--closing')) return;
  initDialog(dialog);
  if (reducedMotion()) {
    dialog.close(returnValue);
    return;
  }

  let timer: ReturnType<typeof setTimeout>;
  const cleanup = () => {
    clearTimeout(timer);
    closeCleanups.delete(dialog);
    dialog.removeEventListener('transitionend', onTransitionEnd);
  };
  const finish = () => {
    cleanup();
    if (dialog.open) dialog.close(returnValue);
    dialog.classList.remove('ggds-dialog--closing');
  };
  const onTransitionEnd = (event: TransitionEvent) => {
    if (event.target === dialog && event.propertyName === 'opacity') finish();
  };

  closeCleanups.set(dialog, cleanup);
  dialog.classList.add('ggds-dialog--closing');
  dialog.addEventListener('transitionend', onTransitionEnd);
  // A browser can skip transitionend (for example when a tab is hidden), so never leave the modal stuck open.
  timer = setTimeout(finish, CLOSE_MS + 40);
}

export function initDialogOpener(opener: HTMLElement): void {
  if (opener.dataset['ggdsReady']) return;
  const id = opener.dataset['ggdsDialog'];
  const dialog = id ? document.getElementById(id) : null;
  if (!(dialog instanceof HTMLDialogElement) || typeof dialog.showModal !== 'function') return;
  opener.dataset['ggdsReady'] = 'true';
  initDialog(dialog);
  opener.setAttribute('aria-haspopup', 'dialog');
  opener.addEventListener('click', (event) => {
    event.preventDefault();
    openDialog(dialog, opener);
  });
}

/** The close buttons, Escape behaviour and focus return for a dialog. */
export function initDialog(dialog: HTMLDialogElement): void {
  // Its own flag: the same <dialog> may also be a timeout warning, which has its own set-up.
  if (dialog.dataset['ggdsDialogReady']) return;
  dialog.dataset['ggdsDialogReady'] = 'true';
  dialog.querySelectorAll<HTMLElement>('[data-ggds-dialog-close]').forEach((button) => {
    button.addEventListener('click', () => closeDialog(dialog));
  });
  dialog.addEventListener('cancel', (event) => {
    // The timeout warning's own cancel handler extends the session instead of just dismissing its warning.
    if (dialog.classList.contains('ggds-timeout-warning')) return;
    event.preventDefault();
    closeDialog(dialog);
  });
  dialog.addEventListener('close', () => {
    closeCleanups.get(dialog)?.();
    dialog.classList.remove('ggds-dialog--closing');
    const opener = openers.get(dialog);
    openers.delete(dialog);
    if (opener?.isConnected) opener.focus();
  });
}
