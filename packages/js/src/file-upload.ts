/**
 * File upload. Without JavaScript the native file input is the whole control. With it, the field becomes a drop
 * zone and a list of files: each file's name, its size, a progress bar and a Remove button that names it, and an
 * error line for a file that is not accepted. It sends nothing itself: the site listens for the ggds:file-upload
 * event and does the upload, then reports progress with ggds:file-upload-progress (detail: name, value 0 to 100).
 *
 * Markup: `<div class="ggds-file-upload" data-ggds-module="file-upload" data-ggds-max-size="5242880">` around the
 * label, hint, `<div class="ggds-file-upload__zone">` (with the icon, the prompt and the native input) and
 * `<ul class="ggds-file-upload__list">`. The native input's accept attribute is the list of file types allowed.
 * Words can be translated with data-ggds-wrong-type, -too-large, -progress, -remove, -remove-file, -chosen and
 * -removed, with {name}, {names}, {accept} and {max} for the values. A polite status line says which files were
 * chosen, refused or removed, so screen reader users hear what sighted people see appear in the list.
 */
const TEXT = {
  wrongType: '{name} is not a file we can use. Choose {accept}.',
  tooLarge: '{name} is too large. The largest is {max}.',
  progress: 'Upload progress for {name}',
  remove: 'Remove',
  removeFile: 'Remove {name}',
  chosen: 'Chosen: {names}',
  removed: '{name} removed',
};

type Words = typeof TEXT;

interface RowError {
  file: File;
  message: string;
}

function words(root: HTMLElement): Words {
  const d = root.dataset;
  return {
    wrongType: d['ggdsWrongType'] ?? TEXT.wrongType,
    tooLarge: d['ggdsTooLarge'] ?? TEXT.tooLarge,
    progress: d['ggdsProgress'] ?? TEXT.progress,
    remove: d['ggdsRemove'] ?? TEXT.remove,
    removeFile: d['ggdsRemoveFile'] ?? TEXT.removeFile,
    chosen: d['ggdsChosen'] ?? TEXT.chosen,
    removed: d['ggdsRemoved'] ?? TEXT.removed,
  };
}

const fill = (template: string, values: Record<string, string>) => template.replace(/\{(\w+)\}/g, (m, k: string) => values[k] ?? m);

/** A size in words, in the page's language: "1.2 MB". */
function formatSize(bytes: number): string {
  const lang = document.documentElement.lang || 'en';
  const units: [number, string][] = [[1e9, 'gigabyte'], [1e6, 'megabyte'], [1e3, 'kilobyte']];
  const found = units.find(([size]) => bytes >= size);
  if (!found) return new Intl.NumberFormat(lang, { style: 'unit', unit: 'byte', unitDisplay: 'short' }).format(bytes);
  const [size, unit] = found;
  const value = bytes / size;
  return new Intl.NumberFormat(lang, {
    style: 'unit', unit, unitDisplay: 'short', maximumFractionDigits: value < 10 ? 1 : 0,
  }).format(value);
}

/** Does the file match one of the accept entries (.pdf, image/png, image/*)? An empty accept takes anything. */
function accepted(file: File, accept: string): boolean {
  const list = accept.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (!list.length) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return list.some((part) => {
    if (part.startsWith('.')) return name.endsWith(part);
    if (part.endsWith('/*')) return type.startsWith(part.slice(0, -1));
    return type === part;
  });
}

const key = (file: File) => `${file.name}|${file.size}|${file.lastModified}`;

export function initFileUpload(root: HTMLElement): void {
  if (root.dataset['ggdsReady']) return;
  const zone = root.querySelector<HTMLElement>('.ggds-file-upload__zone');
  const input = root.querySelector<HTMLInputElement>('input[type="file"]');
  // Without DataTransfer the list cannot be rebuilt, so leave the native input alone.
  if (!zone || !input || typeof DataTransfer === 'undefined') return;
  root.dataset['ggdsReady'] = 'true';
  root.classList.add('ggds-file-upload--enhanced');

  const list = root.querySelector<HTMLElement>('.ggds-file-upload__list') ?? (() => {
    const ul = document.createElement('ul');
    ul.className = 'ggds-file-upload__list';
    root.append(ul);
    return ul;
  })();
  const max = Number(root.dataset['ggdsMaxSize']) || 0;
  const w = words(root);
  const errors: RowError[] = [];
  const status = document.createElement('p');
  status.className = 'ggds-visually-hidden';
  status.setAttribute('role', 'status');
  root.append(status);
  const say = (text: string) => { status.textContent = text; };
  /** After a row goes, focus the Remove button now in its place (or the one before), else the file input. */
  const refocus = (index: number) => {
    const buttons = list.querySelectorAll<HTMLButtonElement>('.ggds-file-upload__remove');
    (buttons[index] ?? buttons[index - 1] ?? input).focus();
  };

  const announce = (files: File[]) => {
    root.dispatchEvent(new CustomEvent('ggds:file-upload', { bubbles: true, detail: { files, input, root } }));
  };

  const removeButton = (name: string) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ggds-button ggds-button--quiet ggds-button--small ggds-file-upload__remove';
    button.append(w.remove);
    const hidden = document.createElement('span');
    hidden.className = 'ggds-visually-hidden';
    hidden.textContent = ` ${name}`;
    button.append(hidden);
    button.setAttribute('aria-label', fill(w.removeFile, { name }));
    return button;
  };

  const render = () => {
    list.replaceChildren();
    for (const file of Array.from(input.files ?? [])) {
      const row = document.createElement('li');
      row.className = 'ggds-file-upload__row';
      row.dataset['file'] = key(file);

      const name = document.createElement('span');
      name.className = 'ggds-file-upload__name';
      name.textContent = file.name;

      const size = document.createElement('span');
      size.className = 'ggds-file-upload__size';
      size.textContent = formatSize(file.size);

      const progress = document.createElement('progress');
      progress.className = 'ggds-file-upload__progress';
      progress.max = 100;
      progress.value = 0;
      progress.setAttribute('aria-label', fill(w.progress, { name: file.name }));

      const remove = removeButton(file.name);
      remove.addEventListener('click', () => {
        const dt = new DataTransfer();
        for (const other of Array.from(input.files ?? [])) if (key(other) !== key(file)) dt.items.add(other);
        input.files = dt.files;
        root.dispatchEvent(new CustomEvent('ggds:file-upload-remove', { bubbles: true, detail: { file, input, root } }));
        const at = [...list.querySelectorAll('.ggds-file-upload__remove')].indexOf(remove);
        render();
        say(fill(w.removed, { name: file.name }));
        refocus(at);
      });

      row.append(name, size, progress, remove);
      list.append(row);
    }
    errors.forEach((error, index) => {
      const row = document.createElement('li');
      row.className = 'ggds-file-upload__row ggds-file-upload__row--error';

      const name = document.createElement('span');
      name.className = 'ggds-file-upload__name';
      name.textContent = error.file.name;

      const message = document.createElement('p');
      message.className = 'ggds-error-message ggds-file-upload__error';
      message.textContent = error.message;

      const remove = removeButton(error.file.name);
      remove.addEventListener('click', () => {
        const at = [...list.querySelectorAll('.ggds-file-upload__remove')].indexOf(remove);
        errors.splice(index, 1);
        render();
        say(fill(w.removed, { name: error.file.name }));
        refocus(at);
      });

      row.append(name, message, remove);
      list.append(row);
    });
  };

  /* Keep the files that pass, and say why the others did not. */
  const check = () => {
    const dt = new DataTransfer();
    const kept: File[] = [];
    errors.length = 0;
    for (const file of Array.from(input.files ?? [])) {
      if (!accepted(file, input.accept)) {
        errors.push({ file, message: fill(w.wrongType, { name: file.name, accept: input.accept.replace(/[.,]/g, ' ').trim() }) });
      } else if (max && file.size > max) {
        errors.push({ file, message: fill(w.tooLarge, { name: file.name, max: formatSize(max) }) });
      } else {
        dt.items.add(file);
        kept.push(file);
      }
    }
    input.files = dt.files;
    render();
    const names = Array.from(input.files ?? []).map((file) => file.name).join(', ');
    say([names ? fill(w.chosen, { names }) : '', ...errors.map((error) => error.message)].filter(Boolean).join(' '));
    if (kept.length) announce(kept);
  };

  input.addEventListener('change', check);

  zone.addEventListener('dragover', (event) => {
    event.preventDefault();
    zone.classList.add('ggds-file-upload__zone--over');
  });
  zone.addEventListener('dragleave', () => zone.classList.remove('ggds-file-upload__zone--over'));
  zone.addEventListener('drop', (event) => {
    event.preventDefault();
    zone.classList.remove('ggds-file-upload__zone--over');
    if (!event.dataTransfer) return;
    const dt = new DataTransfer();
    for (const file of Array.from(input.files ?? [])) dt.items.add(file);
    for (const file of Array.from(event.dataTransfer.files)) dt.items.add(file);
    input.files = dt.files;
    check();
  });

  // The zone is the target; the real label inside it opens the picker, so a click anywhere else does too.
  zone.addEventListener('click', (event) => {
    if ((event.target as Element).closest('label, button, input')) return;
    input.click();
  });

  // A site reports how far its upload has gone.
  root.addEventListener('ggds:file-upload-progress', (event) => {
    const { name, value } = (event as CustomEvent<{ name: string; value: number }>).detail ?? {};
    list.querySelectorAll<HTMLProgressElement>('.ggds-file-upload__progress').forEach((bar, index) => {
      const file = Array.from(input.files ?? [])[index];
      if (file && (!name || file.name === name)) bar.value = value;
    });
  });

  render();
}
