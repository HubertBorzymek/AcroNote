import { useMemo, useState, type FormEvent } from 'react';
import { api } from '../api';
import { useAsync } from '../hooks';
import type { Training } from '../types';
import { EmptyState, ErrorState, Icon, Loading, PageHeader, Toast } from '../components/ui';
import { useLongPress } from '../components/sortable';
import { TrainingEditor } from './TrainingEditor';
import { completedText } from '../completion';

function summarize(training: Training) {
  let elements = 0;
  for (const entry of training.entries) for (const activity of entry.activities) {
    elements += activity.type === 'element' ? activity.repetitions : (activity.elements?.length ?? 0) * activity.repetitions;
  }
  return { entries: training.entries.length, elements, unfinished: training.entries.filter((entry) => entry.unfinished).length };
}

/** "Trening" unless the athlete gave it a name. */
export const trainingName = (training: Pick<Training, 'name'>) => training.name?.trim() || 'Trening';

const renamedMessage = 'Nazwa treningu została zmieniona.';

/** Only one training can be renamed at a time. */
export const renameBlocked = (selected: number) => selected > 1 ? 'Zaznaczono kilka treningów — nazwę można zmienić tylko jednemu.' : null;

function RenameDialog({ training, onClose, onRenamed }: { training: Training; onClose: () => void; onRenamed: (name: string | null) => void }) {
  const [name, setName] = useState(training.name ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent) {
    event.preventDefault(); setSaving(true); setError('');
    try { onRenamed((await api.renameTraining(training.id, name)).name); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Nie udało się zmienić nazwy.'); setSaving(false); }
  }
  return <div className="modal-backdrop top" onMouseDown={(event) => event.target === event.currentTarget && onClose()}><form className="confirm-dialog two" role="dialog" aria-modal="true" aria-labelledby="rename-title" onSubmit={submit}>
    <h2 id="rename-title">Nazwa treningu</h2>
    <label className="rename-field"><span className="sr-only">Nazwa treningu</span><input autoFocus maxLength={60} placeholder="Trening" value={name} onChange={(event) => setName(event.target.value)} onFocus={(event) => event.target.select()}/><small>Puste pole przywraca nazwę „Trening”.</small></label>
    {error && <p className="form-error">{error}</p>}
    <div><button type="button" className="button secondary" onClick={onClose}>Anuluj</button><button className="button primary" disabled={saving}>{saving ? 'Zapisuję…' : 'Zapisz'}</button></div>
  </form></div>;
}

export function TrainingsPage({ setDirty }: { setDirty: (dirty: boolean) => void }) {
  const result = useAsync(api.trainings, []);
  // Apparatus names on the cards only matter when the athlete jumps on more than one apparatus.
  const apparatus = useAsync(() => api.apparatus().catch(() => []), []);
  const showApparatus = (apparatus.data ?? []).filter((item) => !item.hidden).length > 1;
  const [editing, setEditing] = useState<Training | 'new' | null>(null);
  const [message, setMessage] = useState('');
  // Selection mode (long press on a card), as for entries in the editor.
  const [selection, setSelection] = useState<Set<string> | null>(null);
  const [renaming, setRenaming] = useState<Training | null>(null);
  const longPress = useLongPress((id) => setSelection((current) => new Set(current ?? []).add(id)));
  function toggleSelected(id: string) {
    setSelection((current) => { const next = new Set(current ?? []); if (next.has(id)) next.delete(id); else next.add(id); return next.size ? next : null; });
  }
  function open(training: Training) {
    void api.training(training.id).then(setEditing).catch((reason) => setMessage(reason instanceof Error ? reason.message : 'Nie udało się pobrać treningu.'));
  }
  const grouped = useMemo(() => Object.entries((result.data ?? []).reduce<Record<string, Training[]>>((all, training) => {
    (all[training.date] ??= []).push(training); return all;
  }, {})).sort(([a], [b]) => b.localeCompare(a)), [result.data]);

  if (editing) return <TrainingEditor initial={editing === 'new' ? undefined : editing} onBack={() => { setEditing(null); void result.reload(); }} onSaved={async (savedMessage) => { await result.reload(); setEditing(null); setMessage(savedMessage ?? 'Trening został zapisany.'); }} setGlobalDirty={setDirty}/>;
  if (result.loading) return <Loading/>;
  if (result.error) return <ErrorState message={result.error} retry={result.reload}/>;
  const blocked = renameBlocked(selection?.size ?? 0);
  // One way to add a training: the "Nowy" button (top right; pinned above the bottom bar on phones).
  return <div className="page trainings-page">
    <PageHeader title="Treningi" eyebrow="Twój dziennik" action={selection ? undefined : <button className="button primary compact new-training" onClick={() => setEditing('new')}><Icon name="plus"/> Nowy</button>}/>
    {!grouped.length ? <EmptyState icon="journal" title="Zacznij prowadzić dziennik" description="Dotknij „Nowy”, a każde wejście i wykonany element trafią do Twojej historii."/>
      : <section className="timeline"><div className="timeline-heading"><h2>Historia treningów</h2><small>przytrzymaj trening, aby zmienić nazwę</small></div>{grouped.map(([date, trainings]) => <div className="day-group" key={date}>
        <div className="day-heading"><time>{new Intl.DateTimeFormat('pl-PL', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(`${date}T12:00:00`))}</time><span>{trainings.length} {trainings.length === 1 ? 'trening' : 'treningi'}</span></div>
        {trainings.map((training) => { const summary = training.summary ?? summarize(training); const picked = !!selection?.has(training.id); return <button className={`training-card ${picked ? 'selected' : ''}`} key={training.id} aria-pressed={selection ? picked : undefined} {...longPress.handlers(training.id)} onClick={() => { if (longPress.consumed()) return; if (selection) toggleSelected(training.id); else open(training); }}><span className="training-index">{selection ? (picked ? <Icon name="check"/> : '') : summary.entries}</span><div><strong>{trainingName(training)}</strong><small>{summary.entries} wejść · {summary.elements} wykonań elementów{completedText(summary.entries, summary.unfinished ?? 0) ? ` · ${completedText(summary.entries, summary.unfinished ?? 0)}` : ''}{showApparatus && training.apparatusNames?.length ? ` · ${training.apparatusNames.join(', ')}` : ''}</small></div>{training.rating != null && <span className="rating-badge" aria-label={`Ocena ${training.rating} na 10`}>{training.rating}/10</span>}<span className="chevron">›</span></button>; })}
      </div>)}</section>}
    {selection && <div className="sticky-save selection-bar training-selection"><span><strong>{selection.size}</strong> {selection.size === 1 ? 'zaznaczony' : 'zaznaczone'}{blocked && <small id="rename-blocked" role="status">{blocked}</small>}</span><div>
      <button className="button secondary" onClick={() => setSelection(null)}>Anuluj</button>
      <button className="button primary" disabled={!!blocked} aria-describedby={blocked ? 'rename-blocked' : undefined} onClick={() => setRenaming(result.data?.find((item) => selection.has(item.id)) ?? null)}>Zmień nazwę</button>
    </div></div>}
    {renaming && <RenameDialog training={renaming} onClose={() => setRenaming(null)} onRenamed={(name) => { result.setData((result.data ?? []).map((item) => item.id === renaming.id ? { ...item, name } : item)); setRenaming(null); setSelection(null); setMessage(renamedMessage); }}/>}
    {message && <Toast message={message} autoHideMs={message === renamedMessage ? 3000 : undefined} onClose={() => setMessage('')}/>}
  </div>;
}
