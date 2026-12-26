/**
 * Busy and done buttons. A button with `data-ggds-states` holds its labels stacked (button.css):
 * `<button class="ggds-button" data-ggds-states><span class="ggds-button__label">Pay</span>
 * <span class="ggds-button__label" data-state="busy">Waiting for approval</span>
 * <span class="ggds-button__label" data-state="done">Paid</span></button>`.
 *
 * `setButtonState` shows one label, sets `aria-disabled` (not `disabled`, so the button keeps focus), and
 * announces the visible label in one polite live region per page.
 */
export type ButtonState = 'idle' | 'busy' | 'done';

const REGION_ID = 'ggds-button-status';

function statusRegion(): HTMLElement {
  const existing = document.getElementById(REGION_ID);
  if (existing) return existing;
  const region = document.createElement('div');
  region.id = REGION_ID;
  region.className = 'ggds-visually-hidden';
  region.setAttribute('role', 'status');
  region.setAttribute('aria-live', 'polite');
  region.setAttribute('aria-atomic', 'true');
  document.body.append(region);
  return region;
}

function visibleLabel(button: HTMLButtonElement, state: ButtonState): string {
  const selector = state === 'idle' ? '.ggds-button__label:not([data-state])' : `.ggds-button__label[data-state="${state}"]`;
  return button.querySelector<HTMLElement>(selector)?.textContent?.trim() ?? '';
}

export function setButtonState(button: HTMLButtonElement, state: ButtonState): void {
  if (state === 'idle') {
    delete button.dataset['state'];
    button.removeAttribute('aria-disabled');
  } else {
    button.dataset['state'] = state;
    button.setAttribute('aria-disabled', 'true');
  }
  const label = visibleLabel(button, state);
  if (label) statusRegion().textContent = label;
}
