/** Toasts: short feedback that does not interrupt the current task. One polite status region is shared per page;
 * danger messages use role="alert" and stay until dismissed. Other messages pause their timeout while hovered or
 * focused. A timeout of 0 also keeps a non-danger toast until dismissed.
 */
export type ToastTone = 'success' | 'info' | 'warning' | 'danger';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  message: string;
  tone?: ToastTone;
  action?: ToastAction;
  /** Milliseconds before dismissal. Defaults to 6000, or 8000 with an action. Danger and 0 never auto-dismiss. */
  timeout?: number;
  /** Accessible name for the close button. React supplies the page's translated string. */
  closeLabel?: string;
}

export interface ToastHandle {
  dismiss: () => void;
}

type ToastRecord = {
  element: HTMLDivElement;
  returnFocus: HTMLElement | null;
  timer: ReturnType<typeof setTimeout> | null;
  exitTimer: ReturnType<typeof setTimeout> | null;
  remaining: number;
  started: number;
  hovered: boolean;
  focused: boolean;
  dismissed: boolean;
  autoDismiss: boolean;
};

const regions = new WeakMap<Document, HTMLElement>();
const recordsByDocument = new WeakMap<Document, ToastRecord[]>();
const EXIT_MS = 180;
const MAX_VISIBLE = 3;

const reducedMotion = (): boolean => typeof window.matchMedia === 'function'
  && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function regionFor(doc: Document): HTMLElement {
  const remembered = regions.get(doc);
  if (remembered?.isConnected) return remembered;
  const existing = doc.querySelector<HTMLElement>('.ggds-toast-region');
  if (existing) {
    existing.setAttribute('role', 'status');
    existing.setAttribute('aria-live', 'polite');
    existing.setAttribute('aria-relevant', 'additions text');
    regions.set(doc, existing);
    return existing;
  }
  const region = doc.createElement('div');
  region.className = 'ggds-toast-region';
  region.setAttribute('role', 'status');
  region.setAttribute('aria-live', 'polite');
  region.setAttribute('aria-relevant', 'additions text');
  doc.body.append(region);
  regions.set(doc, region);
  return region;
}

function recordsFor(doc: Document): ToastRecord[] {
  const existing = recordsByDocument.get(doc);
  if (existing) return existing;
  const records: ToastRecord[] = [];
  recordsByDocument.set(doc, records);
  return records;
}

function removeRecord(record: ToastRecord): void {
  record.dismissed = true;
  if (record.timer) clearTimeout(record.timer);
  if (record.exitTimer) clearTimeout(record.exitTimer);
  const doc = record.element.ownerDocument;
  const hadFocus = record.element.contains(doc.activeElement);
  record.element.remove();
  const records = recordsFor(doc);
  const index = records.indexOf(record);
  if (index !== -1) records.splice(index, 1);
  if (hadFocus && record.returnFocus?.isConnected) record.returnFocus.focus();
}

function dismissRecord(record: ToastRecord, immediate = false): void {
  if (record.dismissed) return;
  record.dismissed = true;
  if (record.timer) clearTimeout(record.timer);
  record.timer = null;
  if (immediate || reducedMotion()) {
    removeRecord(record);
    return;
  }
  record.element.classList.remove('ggds-toast--entering');
  record.element.classList.add('ggds-toast--leaving');
  record.element.setAttribute('aria-hidden', 'true');
  record.exitTimer = setTimeout(() => removeRecord(record), EXIT_MS);
}

function resume(record: ToastRecord): void {
  if (record.dismissed || record.hovered || record.focused || !record.autoDismiss || record.timer) return;
  if (record.remaining <= 0) {
    dismissRecord(record);
    return;
  }
  record.started = Date.now();
  record.timer = setTimeout(() => dismissRecord(record), record.remaining);
}

function pause(record: ToastRecord): void {
  if (!record.timer) return;
  clearTimeout(record.timer);
  record.timer = null;
  record.remaining = Math.max(0, record.remaining - (Date.now() - record.started));
}

/** Show a toast and return its dismiss control. At most three JavaScript-created toasts are visible at once. */
export function toast(options: ToastOptions): ToastHandle {
  const doc = document;
  const region = regionFor(doc);
  const records = recordsFor(doc);
  while (records.length >= MAX_VISIBLE) {
    const oldest = records[0];
    if (!oldest) break;
    removeRecord(oldest);
  }

  const tone = options.tone ?? 'info';
  const element = doc.createElement('div');
  element.className = `ggds-toast ggds-toast--${tone} ggds-toast--entering`;
  if (tone === 'danger') {
    element.setAttribute('role', 'alert');
    element.setAttribute('aria-atomic', 'true');
  }

  const icon = doc.createElement('span');
  icon.className = 'ggds-toast__icon';
  icon.setAttribute('aria-hidden', 'true');
  const message = doc.createElement('span');
  message.className = 'ggds-toast__message';
  message.textContent = options.message;
  element.append(icon, message);

  const active = doc.activeElement;
  const record: ToastRecord = {
    element,
    returnFocus: active instanceof HTMLElement ? active : null,
    timer: null,
    exitTimer: null,
    remaining: 0,
    started: 0,
    hovered: false,
    focused: false,
    dismissed: false,
    autoDismiss: false,
  };

  if (options.action) {
    const action = doc.createElement('button');
    action.className = 'ggds-button ggds-button--quiet ggds-button--small ggds-toast__action';
    action.type = 'button';
    action.textContent = options.action.label;
    action.addEventListener('click', () => {
      try { options.action?.onClick(); } finally { dismissRecord(record); }
    });
    element.append(action);
  }

  const close = doc.createElement('button');
  close.className = 'ggds-button ggds-button--icon ggds-toast__close';
  close.type = 'button';
  close.setAttribute('aria-label', options.closeLabel ?? 'Close');
  close.addEventListener('click', () => dismissRecord(record));
  element.append(close);

  element.addEventListener('mouseenter', () => {
    record.hovered = true;
    pause(record);
  });
  element.addEventListener('mouseleave', () => {
    record.hovered = false;
    resume(record);
  });
  element.addEventListener('focusin', () => {
    record.focused = true;
    pause(record);
  });
  element.addEventListener('focusout', (event) => {
    const next = (event as FocusEvent).relatedTarget;
    if (next instanceof Node && element.contains(next)) return;
    record.focused = false;
    resume(record);
  });

  records.push(record);
  region.append(element);

  if (tone !== 'danger') {
    const fallback = options.action ? 8000 : 6000;
    const requested = options.timeout ?? fallback;
    record.remaining = Number.isFinite(requested) ? Math.max(0, requested) : fallback;
    record.autoDismiss = record.remaining > 0;
    resume(record);
  }

  return { dismiss: () => dismissRecord(record) };
}

/** Namespace export for the documented ggds.toast(…) form. */
export const ggds = Object.freeze({ toast });
