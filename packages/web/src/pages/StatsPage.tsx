import { useMemo, useState } from 'react';
import { api } from '../api';
import { today, useAsync } from '../hooks';
import { ErrorState, Icon, Loading, PageHeader } from '../components/ui';
import type { Apparatus, TimeStatsItem, TrainingPoint, TrainingRating } from '../types';
import { formatTime, formatTimeDelta } from '../time';
import { catalogOf, elementLabel } from '../elementFilters';
import { completedText, percent, successText } from '../completion';
import { BarChart } from '../components/BarChart';
import { averages, formatAverage, periodStart, plural, ratingSummary, trend, trendLength, type TrendUnit } from '../statistics';

const shortDate = (date: string) => new Intl.DateTimeFormat('pl-PL', { day: 'numeric', month: 'short' }).format(new Date(`${date}T12:00:00`));

const longDate = (date: string) => new Intl.DateTimeFormat('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${date}T12:00:00`));
const monthName = (date: string, month: 'short' | 'long') => new Intl.DateTimeFormat('pl-PL', month === 'long' ? { month, year: 'numeric' } : { month }).format(new Date(`${date}T12:00:00`));

/** "12 grudnia 2026: udane 5 z 7 (71%), nieudane 2". */
export function attemptsText(point: Pick<TrainingPoint, 'date' | 'name' | 'elements' | 'failed'>) {
  const title = `${longDate(point.date)}${point.name ? ` · ${point.name}` : ''}`;
  return `${title}: ${successText(point.elements, point.failed)}${point.failed ? `, nieudane ${point.failed}` : ''}`;
}

/** Average elements per entry in the last weeks or months; its own range, independent of the period chosen above. */
function EntryTrend({ coachAthleteId, apparatusId, finishedOnly, refreshKey }: { coachAthleteId?: string; apparatusId?: string; finishedOnly: boolean; refreshKey: number }) {
  const [unit, setUnit] = useState<TrendUnit>('week');
  const from = periodStart(today(), 'month', 1 - trendLength.month);
  const result = useAsync(() => coachAthleteId ? api.coachStats(coachAthleteId, from, today(), undefined, apparatusId, finishedOnly) : api.stats(from, today(), undefined, apparatusId, finishedOnly), [coachAthleteId, from, apparatusId, finishedOnly, refreshKey]);
  const buckets = trend(result.data?.series ?? [], unit, today());
  const title = (start: string, end: string) => unit === 'month' ? monthName(start, 'long') : `${shortDate(start)} – ${shortDate(end)}`;
  return <section className="chart-card"><header><div><span>Średnia · {unit === 'week' ? 'ostatnie 8 tygodni' : 'ostatnie 12 miesięcy'}</span><h2>Elementy na wejście</h2></div></header>
    <div className="segmented chart-unit" role="group" aria-label="Średnia w">{([['week', 'Tygodnie'], ['month', 'Miesiące']] as const).map(([key, label]) => <button key={key} className={unit === key ? 'active' : ''} aria-pressed={unit === key} onClick={() => setUnit(key)}>{label}</button>)}</div>
    {result.error ? <p className="chart-empty">{result.error}</p> : buckets.length ? <BarChart key={unit} label={`Średnia liczba elementów na wejście, ${unit === 'week' ? 'tygodniami' : 'miesiącami'}`} bars={buckets.map((bucket) => ({
      key: bucket.start, label: unit === 'week' ? shortDate(bucket.start) : monthName(bucket.start, 'short'), value: bucket.perEntry ?? 0, valueText: formatAverage(bucket.perEntry),
      detail: bucket.trainings ? `${title(bucket.start, bucket.end)}: średnio na wejście ${formatAverage(bucket.perEntry)}, na trening ${formatAverage(bucket.perTraining)} (${plural(bucket.trainings, 'trening', 'treningi', 'treningów')})` : `${title(bucket.start, bucket.end)}: bez treningu`,
    }))}/> : <p className="chart-empty">{result.loading ? 'Wczytuję…' : 'Brak treningów w tym czasie.'}</p>}
  </section>;
}

/** Only on the athlete's own screen: the server never sends ratings to a coach. */
function RatingStats({ ratings }: { ratings: TrainingRating[] }) {
  const summary = ratingSummary(ratings);
  return <section className="chart-card"><header><div><span>Widzisz je tylko Ty</span><h2>Oceny treningów</h2></div></header>
    <div className="rating-figures"><div><span>Średnia</span><strong>{formatAverage(summary.average)}</strong></div><div><span>Mediana</span><strong>{formatAverage(summary.median)}</strong></div><div><span>Ocenione</span><strong>{summary.count}</strong></div></div>
    <h3>Średnia ocena w dni tygodnia</h3>
    <BarChart max={10} label="Średnia ocena treningu w dni tygodnia" bars={summary.byWeekday.map((day) => ({
      key: day.name, label: day.short, value: day.average ?? 0, valueText: formatAverage(day.average),
      detail: day.count ? `${day.name}: średnia ${formatAverage(day.average)}, mediana ${formatAverage(day.median)} (${plural(day.count, 'ocena', 'oceny', 'ocen')})` : `${day.name}: brak ocen`,
    }))}/>
  </section>;
}

/** Records, averages and progress of measured times (longer = better). */
function TimeStatsSection({ items, recentDays, showApparatus }: { items: TimeStatsItem[]; recentDays: number; showApparatus: boolean }) {
  return <section className="time-stats"><header><div><span>Czasy wykonania</span><h2>Rekordy i postęp</h2></div><small>Dłuższy czas jest lepszy. Liczymy każdy pomiar osobno, także elementy w układach.</small></header>
    <div className="time-stat-list">{items.map((item) => {
      const series = item.series.slice(-12); const top = Math.max(...series.map((point) => point.bestMs)); const last = item.series[item.series.length - 1]!;
      return <article className="time-stat" key={item.key}>
        <header><strong>{item.label}{item.name && <small className="variant-name"> {item.name}</small>}{showApparatus && item.apparatusName && <small className="apparatus-tag">{item.apparatusName}</small>}</strong><span className={`activity-kind ${item.kind}`}>{item.kind === 'element' ? 'E' : item.kind === 'combo' ? 'P' : 'U'}</span><small>{item.count} {item.count === 1 ? 'pomiar' : item.count < 5 ? 'pomiary' : 'pomiarów'}</small></header>
        <div className="time-figures">
          <div className="record"><span>Rekord</span><strong>{formatTime(item.bestMs)}</strong><small>{shortDate(item.bestDate)}</small></div>
          <div><span>Średnia</span><strong>{formatTime(item.avgMs)}</strong></div>
          <div><span>Ostatni</span><strong>{formatTime(item.lastMs)}</strong><small>{shortDate(item.lastDate)}</small></div>
          {item.trendMs !== null && <div className={item.trendMs > 0 ? 'up' : item.trendMs < 0 ? 'down' : ''}><span>{recentDays} dni vs wcześniej</span><strong>{formatTimeDelta(item.trendMs)}</strong></div>}
        </div>
        {series.length > 1 && <div className="time-chart" role="img" aria-label={`Najlepszy czas ${item.label} w kolejnych treningach`}>{series.map((point) => <div key={point.trainingId} title={`${point.date}: najlepszy ${formatTime(point.bestMs)}, średnia ${formatTime(point.avgMs)}`}><i style={{ height: `${Math.max(8, point.bestMs / top * 100)}%` }} className={point.bestMs === item.bestMs ? 'best' : ''}/><small>{shortDate(point.date)}</small></div>)}</div>}
        {last.count > 1 && <p className="time-spread"><Icon name="clock"/> Ostatni trening: {last.count} pomiary, od {formatTime(last.worstMs)} do {formatTime(last.bestMs)} (rozrzut {formatTime(last.bestMs - last.worstMs)})</p>}
      </article>;
    })}</div>
  </section>;
}

type Period = 'week' | 'month' | 'all';
function range(period: Period) {
  if (period === 'all') return {};
  const end = new Date(`${today()}T12:00:00`); const start = new Date(end);
  if (period === 'week') start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  else start.setDate(1);
  return { from: start.toISOString().slice(0, 10), to: end.toISOString().slice(0, 10) };
}

const STORED_APPARATUS = 'acronote.stats.apparatus';
const readStored = () => { try { return localStorage.getItem(STORED_APPARATUS); } catch { return null; } };
const store = (value: string) => { try { localStorage.setItem(STORED_APPARATUS, value); } catch { /* private mode: not remembered */ } };

/** Which apparatus the statistics show: the remembered choice, else the default (first visible); "all" only on request. */
export function statsApparatusChoice(apparatus: Apparatus[], stored: string | null): string {
  const visible = apparatus.filter((item) => !item.hidden);
  if (visible.length <= 1) return 'all';
  if (stored === 'all' || visible.some((item) => item.id === stored)) return stored!;
  return visible[0].id;
}

export function StatsPage(props: { coachAthleteId?: string; embedded?: boolean; refreshKey?: number } = {}) {
  const apparatus = useAsync(() => (props.coachAthleteId ? api.coachApparatus(props.coachAthleteId) : api.apparatus()).catch(() => [] as Apparatus[]), [props.coachAthleteId]);
  if (apparatus.loading) return <Loading/>;
  return <StatsView {...props} apparatus={apparatus.data ?? []}/>;
}

function StatsView({ coachAthleteId, embedded = false, refreshKey = 0, apparatus }: { coachAthleteId?: string; embedded?: boolean; refreshKey?: number; apparatus: Apparatus[] }) {
  const [period, setPeriod] = useState<Period>('week');
  // The athlete's choice is remembered on this device; a coach starts from the athlete's default apparatus.
  const [shown, setShown] = useState(() => statsApparatusChoice(apparatus, coachAthleteId ? null : readStored()));
  const apparatusId = shown === 'all' ? undefined : shown;
  const choose = (value: string) => { setShown(value); if (!coachAthleteId) store(value); };
  const visibleApparatus = apparatus.filter((item) => !item.hidden);
  const [elementId, setElementId] = useState('');
  const [finishedOnly, setFinishedOnly] = useState(false);
  const dates = useMemo(() => range(period), [period]);
  const elements = useAsync(() => coachAthleteId ? api.coachElements(coachAthleteId) : api.elements(), [coachAthleteId, refreshKey]);
  const times = useAsync(() => coachAthleteId ? api.coachTimeStats(coachAthleteId, dates.from, dates.to, apparatusId, finishedOnly) : api.timeStats(dates.from, dates.to, apparatusId, finishedOnly), [coachAthleteId, dates.from, dates.to, apparatusId, finishedOnly, refreshKey]);
  const result = useAsync(() => coachAthleteId ? api.coachStats(coachAthleteId, dates.from, dates.to, elementId || undefined, apparatusId, finishedOnly) : api.stats(dates.from, dates.to, elementId || undefined, apparatusId, finishedOnly), [coachAthleteId, dates.from, dates.to, elementId, apparatusId, finishedOnly, refreshKey]);
  if (result.loading || elements.loading) return <Loading/>;
  if (result.error || elements.error || !result.data) return <ErrorState message={result.error || elements.error || 'Brak danych.'} retry={() => void Promise.all([result.reload(), elements.reload()])}/>;
  // With one apparatus chosen, only elements of its notation make sense in the element filter.
  const shownCatalog = apparatus.find((item) => item.id === shown)?.catalog;
  const shownElements = (elements.data ?? []).filter((item) => !shownCatalog || catalogOf(item) === shownCatalog);
  const selected = shownElements.find((item) => item.id === elementId);
  // Per element: a variant with the same code (e.g. 40o from the back) has its own landings, times and ranking row.
  const landingData = selected ? result.data.byElement.find((item) => item.elementId === selected.id)?.landings ?? result.data.landingByCode.find((item) => item.code === selected.code)?.landings ?? result.data.byLanding : result.data.byLanding;
  const landingTotal = landingData.reduce((sum, item) => sum + item.count, 0);
  const timeItems = (times.data?.items ?? []).filter((item) => !selected || (item.kind === 'element' && (item.elementId != null ? String(item.elementId) === selected.id : item.label === selected.code)));
  const selectedStats = selected ? result.data.byElement.find((item) => item.elementId === selected.id) : undefined;
  // With an element chosen the chart keeps only the trainings where it was done.
  const attempts = result.data.series.filter((point) => point.elements > 0);
  const average = averages(result.data.series);
  const ranking = result.data.byElement.length ? result.data.byElement : result.data.byCode.map((item) => ({ ...item, key: item.code, name: null }));
  return <div className="page">
    {!embedded && <PageHeader title="Statystyki" eyebrow="Twój postęp"/>}
    {visibleApparatus.length > 1 && <div className="filter-row apparatus-switch" role="group" aria-label="Sprzęt">{[...visibleApparatus, { id: 'all', name: 'Wszystkie sprzęty' }].map((item) => <button key={item.id} className={shown === item.id ? 'active' : ''} aria-pressed={shown === item.id} onClick={() => choose(item.id)}>{item.name}</button>)}</div>}
    <div className="filter-row period">{([['week', 'Ten tydzień'], ['month', 'Ten miesiąc'], ['all', 'Cały czas']] as const).map(([key, label]) => <button className={period === key ? 'active' : ''} onClick={() => setPeriod(key)} key={key}>{label}</button>)}</div>
    <div className="stats-element-filter"><label><span>Pokaż wyniki</span><select value={elementId} onChange={(e) => setElementId(e.target.value)}><option value="">Wszystkie elementy</option>{shownElements.map((item) => <option value={item.id} key={item.id}>{item.code} — {elementLabel(item)}</option>)}</select></label><label className="finished-only"><input type="checkbox" checked={finishedOnly} onChange={(e) => setFinishedOnly(e.target.checked)}/><span>Tylko ukończone wejścia</span></label></div>
    <section className="stats-grid"><article className="stat-card accent"><span>Wykonane elementy</span><strong>{result.data.elements.toLocaleString('pl-PL')}</strong><small>{selectedStats && selectedStats.failed > 0 ? successText(selectedStats.count, selectedStats.failed) : 'Łącznie w okresie'}</small></article>
      <article className="stat-card"><span>Średnio na trening</span><strong>{formatAverage(average.perTraining)}</strong><small>{selected ? `gdy ${selected.code} był w treningu` : 'elementów'}</small></article>
      {!selected && <article className="stat-card"><span>Średnio na wejście</span><strong>{formatAverage(average.perEntry)}</strong><small>elementów</small></article>}
      <article className="stat-card"><span>Wejścia</span><strong>{result.data.entries}</strong><small>w {plural(result.data.trainings, 'treningu', 'treningach', 'treningach')}{result.data.unfinishedEntries > 0 && <span className="unfinished-note">{completedText(result.data.entries, result.data.unfinishedEntries)} ({percent(result.data.entries - result.data.unfinishedEntries, result.data.entries)}%)</span>}</small></article><article className="stat-card"><span>Pełne układy</span><strong>{result.data.fullRoutines}</strong><small>+ {plural(result.data.fragments, 'fragment', 'fragmenty', 'fragmentów')}{result.data.combos > 0 && ` · ${plural(result.data.combos, 'połączenie', 'połączenia', 'połączeń')}`}</small></article></section>
    <section className="chart-card"><header><div><span>Udane i nieudane</span><h2>{selected ? `${selected.code} w kolejnych treningach` : 'Elementy w kolejnych treningach'}</h2></div><span className="chart-legend"><i/> udane <i className="failed"/> nieudane</span></header>{attempts.length ? <BarChart label={`Liczba wykonań${selected ? ` elementu ${selected.code}` : ''} w kolejnych treningach`} bars={attempts.map((point) => ({ key: point.trainingId, label: shortDate(point.date), value: point.elements, failed: point.failed, detail: attemptsText(point) }))}/> : <p className="chart-empty">W tym okresie nie ma jeszcze zapisanych wykonań.</p>}</section>
    {!selected && <EntryTrend coachAthleteId={coachAthleteId} apparatusId={apparatusId} finishedOnly={finishedOnly} refreshKey={refreshKey}/>}
    {!selected && result.data.ratings.length > 0 && <RatingStats ratings={result.data.ratings}/>}
    {!!timeItems.length && <TimeStatsSection items={timeItems} recentDays={times.data!.recentDays} showApparatus={shown === 'all' && visibleApparatus.length > 1}/>}
    <section className="chart-card"><header><div><span>Regularność</span><h2>Wejścia w czasie</h2></div></header>{result.data.timeline.length ? <BarChart label="Liczba wejść w kolejnych dniach" bars={result.data.timeline.map((point) => ({ key: point.date, label: shortDate(point.date), value: point.entries, detail: `${longDate(point.date)}: ${plural(point.entries, 'wejście', 'wejścia', 'wejść')}` }))}/> : <p className="chart-empty">W tym okresie nie ma jeszcze zapisanych wejść.</p>}</section>
    <section className="landing-stats"><header><div><span>Miejsca lądowania</span><h2>{selected ? `Gdzie lądował element ${selected.code}?` : 'Gdzie kończyły się elementy?'}</h2></div><small>W układach liczymy lądowanie każdego elementu osobno.</small></header>{landingData.length ? <div>{landingData.map((item) => <article key={item.name}><div><strong>{item.name}</strong><span>{item.count}× · {landingTotal ? Math.round(item.count / landingTotal * 100) : 0}%</span></div><i><b style={{ width: `${landingTotal ? item.count / landingTotal * 100 : 0}%` }}/></i></article>)}</div> : <p className="chart-empty">Brak informacji o miejscach lądowania w tym okresie.</p>}</section>
    <section className="ranking"><header><div><span>Najczęściej wykonywane</span><h2>Elementy</h2></div></header>{ranking.length ? ranking.slice(0, 12).map((item, index) => <div className="rank-row" key={item.key}><span>{index + 1}</span><strong>{item.code}{item.name && <small className="variant-name"> {item.name}</small>}</strong><div><i style={{ width: `${item.count / ranking[0].count * 100}%` }}/></div><b>{item.count}×</b></div>) : <p className="chart-empty">Brak wykonanych elementów.</p>}</section>
  </div>;
}
