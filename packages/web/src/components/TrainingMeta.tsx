import { completedText } from '../completion';
import { entriesText, performedText, plural } from '../statistics';

/** The line under a training's name. A part that does not fit moves to the next line as a whole. */
export function TrainingMeta({ entries, elements, unfinished = 0, apparatus = [] }: { entries: number; elements: number; unfinished?: number; apparatus?: string[] }) {
  const parts = [entriesText(entries), performedText(elements), completedText(entries, unfinished), apparatus.join(', ')].filter(Boolean);
  return <small className="training-meta">{parts.map((part, index) => <span key={index}>{part}{index < parts.length - 1 ? ' ·' : ''}</span>)}</small>;
}

/** "2 treningi" next to the date; nothing when there was only one that day. */
export function DayCount({ count }: { count: number }) {
  return count > 1 ? <span>{plural(count, 'trening', 'treningi', 'treningów')}</span> : null;
}
