import type { HTMLAttributes, ReactNode } from 'react';
import { Chips, Search, type Chip } from './search.js';
import { cx, t, type StringsProp } from './util.js';

/** A common task: a chip under the hero's search. */
export type Task = Chip;

export interface HeroProps extends HTMLAttributes<HTMLElement> {
  /** A question about the visitor's need, such as "What do you need to do?" */
  title: string;
  /** One sentence on what the institution does. */
  purpose?: string;
  /** A short paragraph under the title. */
  lede?: string;
  /** A search form; it works without JavaScript. */
  search?: { action: string; label?: string; placeholder?: string };
  /** Up to six common tasks. */
  tasks?: Task[];
  /** Default: "Common tasks:". */
  tasksLabel?: string;
  /** A ministry hero searching all its agencies; tag each task with its agency. */
  hub?: boolean;
  /** A drawing beside the text, on wide screens. */
  art?: ReactNode;
  /** Set to false if the drawing has links. Default: true. */
  artDecorative?: boolean;
  /** Anything after the tasks. */
  after?: ReactNode;
  /** GGDS's own text in another language: stringsFor('tw'). */
  strings?: StringsProp;
}

/** The top of a homepage, in the institution's colour: what people can do here, a search and the common tasks. */
export function Hero({ title, purpose, lede, search, tasks = [], tasksLabel, strings, hub = false, art, artDecorative = true, after, className, ...rest }: HeroProps) {
  return (
    <section className={cx('ggds-hero', hub && 'ggds-hero--hub', art != null && 'ggds-hero--art', className)} aria-labelledby="hero-title" {...rest}>
      <div className="ggds-hero__inner">
        <div className="ggds-hero__body">
          {purpose && <p className="ggds-hero__purpose">{purpose}</p>}
          <h1 className="ggds-hero__title" id="hero-title">{title}</h1>
          {lede && <p className="ggds-hero__lede">{lede}</p>}
          {search && <Search inverse id="hero-q" action={search.action} label={search.label} placeholder={search.placeholder} strings={strings} />}
          {tasks.length > 0 && <Chips inverse id="hero-tasks" label={tasksLabel ?? t(strings, 'hero.tasks')} items={tasks} />}
          {after}
        </div>
        {art != null && <div className="ggds-hero__art" aria-hidden={artDecorative ? true : undefined}>{art}</div>}
      </div>
    </section>
  );
}
