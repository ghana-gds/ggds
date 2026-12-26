import type { ChangeEvent, DragEvent, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { Icon } from './Icon.js';
import { cx, describedBy, t, type StringsProp } from './util.js';

interface FieldBase {
  /** The input's id; the hint and error use it too (`<id>-hint`, `<id>-error`). */
  id: string;
  /** What to enter. Say it plainly: "Full name", not "Name of applicant". */
  label: ReactNode;
  /** Help that most people need, under the label. */
  hint?: ReactNode;
  /** What to do to fix the answer, such as "Enter your full name". Shows the field in its error state. */
  error?: ReactNode;
  /** The question is also the page's heading: the label goes in an <h1>. */
  labelIsPageHeading?: boolean;
  /** GGDS's own text in another language: stringsFor('tw'). */
  strings?: StringsProp;
}

/** The parts every field shares: the wrapper, label, hint and error message, in the GGDS order. */
function Field({ id, label, hint, error, labelIsPageHeading, strings, children }: FieldBase & { children: ReactNode }) {
  const labelEl = <label className={cx('ggds-label', labelIsPageHeading && 'ggds-label--page')} htmlFor={id}>{label}</label>;
  return (
    <div className={cx('ggds-field', error ? 'ggds-field--error' : undefined)}>
      {labelIsPageHeading ? <h1>{labelEl}</h1> : labelEl}
      {hint && <p className="ggds-hint" id={`${id}-hint`}>{hint}</p>}
      {error && <p className="ggds-error-message" id={`${id}-error`}><span className="ggds-visually-hidden">{t(strings, 'field.errorPrefix').trimEnd()}</span> {error}</p>}
      {children}
    </div>
  );
}

const WIDTH = { short: 'ggds-input--width-short', medium: 'ggds-input--width-medium', long: 'ggds-input--width-long' } as const;

export interface TextInputProps extends FieldBase, Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'prefix'> {
  /** Fit the box to the answer: short (a few characters), medium (a phone number), long (a name or email). */
  width?: keyof typeof WIDTH;
  /** A unit before the answer, such as "GH₵". Hidden from screen readers: say the unit in the label too. */
  prefix?: ReactNode;
  /** A unit after the answer, such as "kg". Hidden from screen readers: say the unit in the label too. */
  suffix?: ReactNode;
}

/** A text box with its label, hint and error message, wired up for screen readers. */
export function TextInput({ id, label, hint, error, labelIsPageHeading, strings, width, prefix, suffix, className, type = 'text', ...input }: TextInputProps) {
  const control = (
    <input className={cx('ggds-input', width && WIDTH[width], className)} id={id} type={type}
      {...input} aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, hint, error, input['aria-describedby'])} />
  );
  return (
    <Field id={id} label={label} hint={hint} error={error} labelIsPageHeading={labelIsPageHeading} strings={strings}>
      {prefix || suffix ? (
        <div className="ggds-input-wrapper" data-g-field>
          {prefix && <span className="ggds-input__prefix" aria-hidden="true">{prefix}</span>}
          {control}
          {suffix && <span className="ggds-input__suffix" aria-hidden="true">{suffix}</span>}
        </div>
      ) : control}
    </Field>
  );
}

export type CodeInputProps = Omit<TextInputProps, 'type' | 'inputMode' | 'autoComplete' | 'width' | 'prefix' | 'suffix'>;

/**
 * One box for a code sent by SMS or email, which phones can fill in: text, not a number, so leading zeros stay.
 * Remove spaces and dashes before you check it.
 */
export function CodeInput({ className, ...props }: CodeInputProps) {
  return <TextInput {...props} className={cx('ggds-input--code', className)} inputMode="numeric" autoComplete="one-time-code" spellCheck={false} />;
}

export interface TextareaProps extends FieldBase, Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {}

/** A box for a longer answer, with its label, hint and error message. */
export function Textarea({ id, label, hint, error, labelIsPageHeading, strings, className, rows = 5, ...textarea }: TextareaProps) {
  return (
    <Field id={id} label={label} hint={hint} error={error} labelIsPageHeading={labelIsPageHeading} strings={strings}>
      <textarea className={cx('ggds-textarea', className)} id={id} rows={rows}
        {...textarea} aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, hint, error, textarea['aria-describedby'])} />
    </Field>
  );
}

export interface SelectProps extends FieldBase, Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  options: { value: string; label: string }[];
}

/** A list to choose one answer from, with its label, hint and error message. Prefer radios for up to 7 answers. */
export function Select({ id, label, hint, error, labelIsPageHeading, strings, className, options, ...select }: SelectProps) {
  return (
    <Field id={id} label={label} hint={hint} error={error} labelIsPageHeading={labelIsPageHeading} strings={strings}>
      <span className="ggds-select-wrap">
        <select className={cx('ggds-select', className)} id={id}
          {...select} aria-invalid={error ? true : undefined} aria-describedby={describedBy(id, hint, error, select['aria-describedby'])}>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </span>
    </Field>
  );
}

export interface Choice {
  value: string;
  label: ReactNode;
  /** A short note under this choice. */
  hint?: ReactNode;
  /** Default: `<name>-<value>`. */
  id?: string;
}

export interface ChoicesProps {
  /** The inputs' name; each input's id is `<name>-<value>` unless the choice gives one. */
  name: string;
  /** The question. */
  legend: ReactNode;
  items: Choice[];
  hint?: ReactNode;
  /** What to do to fix the answer, such as "Select how we should reply". */
  error?: ReactNode;
  /** Side by side, for two short answers such as Yes and No. */
  inline?: boolean;
  /** The selected value(s), for a controlled form. */
  value?: string | string[];
  /** The value(s) selected at first, for an uncontrolled form. */
  defaultValue?: string | string[];
  onChange?: InputHTMLAttributes<HTMLInputElement>['onChange'];
  /** The question is also the page's heading. */
  legendIsPageHeading?: boolean;
  /** GGDS's own text in another language: stringsFor('tw'). */
  strings?: StringsProp;
}

function Choices({ type, name, legend, items, hint, error, inline, value, defaultValue, onChange, legendIsPageHeading, strings }: ChoicesProps & { type: 'radio' | 'checkbox' }) {
  const has = (v: string | string[] | undefined, x: string) => (Array.isArray(v) ? v.includes(x) : v === x);
  const fid = name; // the fieldset's hint and error ids start with the name
  return (
    <div className={cx('ggds-field', error ? 'ggds-field--error' : undefined)}>
      <fieldset className="ggds-fieldset" aria-describedby={describedBy(fid, hint, error)}>
        <legend className={cx('ggds-fieldset__legend', legendIsPageHeading && 'ggds-fieldset__legend--page')}>{legendIsPageHeading ? <h1>{legend}</h1> : legend}</legend>
        {hint && <p className="ggds-hint" id={`${fid}-hint`}>{hint}</p>}
        {error && <p className="ggds-error-message" id={`${fid}-error`}><span className="ggds-visually-hidden">{t(strings, 'field.errorPrefix').trimEnd()}</span> {error}</p>}
        <div className={cx('ggds-choices', inline && 'ggds-choices--inline')}>
          {items.map((c) => {
            const id = c.id ?? `${name}-${c.value}`;
            return (
              <div className="ggds-choice" key={c.value}>
                <span className="ggds-choice__box">
                  <input className="ggds-choice__input" id={id} name={name} type={type} value={c.value}
                    aria-describedby={c.hint ? `${id}-hint` : undefined}
                    {...(value !== undefined ? { checked: has(value, c.value), onChange } : { defaultChecked: has(defaultValue, c.value), onChange })} />
                </span>
                <label className="ggds-choice__label" htmlFor={id}>{c.label}{c.hint && <> <span className="ggds-choice__hint" id={`${id}-hint`}>{c.hint}</span></>}</label>
              </div>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}

/** One answer from a short list. The error summary should link to the first radio: `#<name>-<first value>`. */
export function Radios(props: ChoicesProps) {
  return <Choices type="radio" {...props} />;
}

/** Any number of answers from a short list. */
export function Checkboxes(props: ChoicesProps) {
  return <Choices type="checkbox" {...props} />;
}

/** One file in a FileUpload's list, with how far its upload has gone, or why it was rejected. */
export interface UploadedFile {
  name: string;
  /** In bytes. */
  size: number;
  /** How much of the upload is done, 0 to 100. */
  progress?: number;
  /** Why the file was rejected. The row shows this instead of a progress bar. */
  error?: string;
}

export interface FileUploadProps {
  /** The input's id; the drop zone's label points at it. */
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  /** The file types the input takes, as the native accept attribute: ".pdf,image/*". */
  accept?: string;
  multiple?: boolean;
  /** The files chosen so far, as the site keeps them. Without it the native input is the whole control. */
  files?: UploadedFile[];
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  onDrop?: (event: DragEvent<HTMLDivElement>) => void;
  onRemove?: (file: UploadedFile) => void;
  /** GGDS's own text in another language: stringsFor('fr'). */
  strings?: StringsProp;
}


/** A file size in words, in the page's language: "1.2 MB". */
function formatSize(bytes: number): string {
  const lang = typeof document === 'undefined' ? 'en' : document.documentElement.lang || 'en';
  const units: [number, string][] = [[1e9, 'gigabyte'], [1e6, 'megabyte'], [1e3, 'kilobyte']];
  const found = units.find(([size]) => bytes >= size);
  if (!found) return new Intl.NumberFormat(lang, { style: 'unit', unit: 'byte', unitDisplay: 'short' }).format(bytes);
  const [size, unit] = found;
  const value = bytes / size;
  return new Intl.NumberFormat(lang, {
    style: 'unit', unit, unitDisplay: 'short', maximumFractionDigits: value < 10 ? 1 : 0,
  }).format(value);
}

const fill = (template: string, values: Record<string, string>) => template.replace(/\{(\w+)\}/g, (m, k: string) => values[k] ?? m);

/**
 * A file input with a drop zone and a list of files, each with its size, a progress bar and a Remove button that
 * names it. It sends nothing: the site handles the files (onChange, onDrop) and keeps their progress. Without
 * `files` it is the native input in a dashed zone.
 */
export function FileUpload({ id, label, hint, error, accept, multiple, files, onChange, onDrop, onRemove, strings }: FileUploadProps) {
  const word = (key: 'dropZone' | 'choose' | 'progress' | 'remove', values: Record<string, string> = {}) => fill(t(strings, `fileUpload.${key}`), values);
  const described = [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ') || undefined;
  const enhanced = files !== undefined;
  return (
    <div className={cx('ggds-field', error ? 'ggds-field--error' : undefined, 'ggds-file-upload', enhanced && 'ggds-file-upload--enhanced')}>
      <label className="ggds-label" htmlFor={id}>{label}</label>
      {hint && <p className="ggds-hint" id={`${id}-hint`}>{hint}</p>}
      {error && <p className="ggds-error-message" id={`${id}-error`}><span className="ggds-visually-hidden">{t(strings, 'field.errorPrefix').trimEnd()}</span> {error}</p>}
      <div className="ggds-file-upload__zone"
        onDragOver={onDrop ? (event) => event.preventDefault() : undefined}
        onDrop={onDrop}>
        <Icon name="upload" className="ggds-file-upload__icon" size={24} />
        <span className="ggds-file-upload__prompt">{word('dropZone')} <label className="ggds-file-upload__choose" htmlFor={id}>{word('choose')}</label></span>
        <input className="ggds-file-upload__input" id={id} type="file" accept={accept} multiple={multiple}
          onChange={onChange} aria-describedby={described} aria-invalid={error ? true : undefined} />
      </div>
      {files && files.length > 0 && (
        <ul className="ggds-file-upload__list">
          {files.map((file) => (
            <li className={cx('ggds-file-upload__row', file.error && 'ggds-file-upload__row--error')} key={`${file.name}-${file.size}`}>
              <span className="ggds-file-upload__name">{file.name}</span>
              <span className="ggds-file-upload__size">{formatSize(file.size)}</span>
              {file.error
                ? <p className="ggds-error-message ggds-file-upload__error">{file.error}</p>
                : <progress className="ggds-file-upload__progress" max={100} value={file.progress ?? 0} aria-label={word('progress', { name: file.name })} />}
              {onRemove && (
                <button className="ggds-button ggds-button--quiet ggds-button--small ggds-file-upload__remove" type="button" onClick={() => onRemove(file)}>
                  {word('remove')}<span className="ggds-visually-hidden"> {file.name}</span>
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
