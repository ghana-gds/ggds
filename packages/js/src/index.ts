/**
 * @ggds/js: optional progressive enhancement for GGDS components. Every component works without it.
 * Load as a module (`<script type="module" src="ggds.js">`): no inline script is needed, so it runs under a
 * strict Content Security Policy.
 */
import { initCharacterCount } from './character-count.js';
import { closeDialog, initDialog, initDialogOpener, openDialog } from './dialog.js';
import { initErrorSummary } from './error-summary.js';
import { initFileUpload } from './file-upload.js';
import { initLanguageSwitcher } from './language-switcher.js';
import { initHeader, initMenu } from './menu.js';
import { initPasswordInput } from './password-input.js';
import { initSearch, type SearchOptions, type SearchSuggestion } from './search.js';
import { setButtonState, type ButtonState } from './button.js';
import { initShowAll } from './show-all.js';
import { initSteps } from './steps.js';
import { initStackedTable } from './table.js';
import { initTimeoutWarning } from './timeout-warning.js';
import { ggds, toast, type ToastAction, type ToastHandle, type ToastOptions, type ToastTone } from './toast.js';

export { closeDialog, ggds, initCharacterCount, initDialog, initDialogOpener, initErrorSummary, initFileUpload, initHeader, initLanguageSwitcher, initMenu, initPasswordInput, initSearch, initShowAll, initStackedTable, initSteps, initTimeoutWarning, openDialog, setButtonState, toast };
export type { ButtonState, SearchOptions, SearchSuggestion, ToastAction, ToastHandle, ToastOptions, ToastTone };

/** Enhance every GGDS component inside `root` (default: the whole document). Safe to call more than once. */
export function initAll(root: ParentNode = document): void {
  document.documentElement.classList.add('ggds-js-enabled');
  root.querySelectorAll<HTMLButtonElement>('.ggds-header__menu-button[aria-controls]').forEach(initMenu);
  // Every header, with a menu button or not (a service header has none): mega menu, search panel, scrolled edge.
  root.querySelectorAll<HTMLElement>('.ggds-header').forEach(initHeader);
  root.querySelectorAll<HTMLButtonElement>('.ggds-language-switcher__button[aria-controls]').forEach(initLanguageSwitcher);
  root.querySelectorAll<HTMLElement>('[data-ggds-module="error-summary"]').forEach(initErrorSummary);
  root.querySelectorAll<HTMLElement>('[data-ggds-module="character-count"]').forEach(initCharacterCount);
  root.querySelectorAll<HTMLElement>('[data-ggds-module="password-input"]').forEach(initPasswordInput);
  root.querySelectorAll<HTMLElement>('[data-ggds-module="file-upload"]').forEach(initFileUpload);
  root.querySelectorAll<HTMLElement>('[data-ggds-dialog]').forEach(initDialogOpener);
  root.querySelectorAll<HTMLDialogElement>('dialog.ggds-dialog').forEach(initDialog);
  root.querySelectorAll<HTMLElement>('[data-ggds-module="timeout-warning"]').forEach(initTimeoutWarning);
  root.querySelectorAll<HTMLTableElement>('table.ggds-table--stack').forEach(initStackedTable);
  root.querySelectorAll<HTMLElement>('[data-ggds-steps], [data-ggds-show-all], .ggds-accordion').forEach(initShowAll);
}
