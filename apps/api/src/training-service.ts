import { defaultApparatus, type Db } from './db.js';

type SnapshotElement = { sourceElementId?: number | null; code: string; name?: string | null; executionTypeId?: number | null; executionTypeName?: string; position?: number; timeMs?: number | null; unfinished?: boolean };
/** 'combo' ("Połączenie"): elements joined in the editor, without a routine template; elements as in a routine. */
type Activity = {
  kind: 'element' | 'routine' | 'combo'; repetitions: number; executionTypeId?: number | null; executionTypeName?: string;
  /** A single element that did not work out in each of its executions (×N = N failed attempts). In a routine or combo the elements carry the flag. */
  unfinished?: boolean;
  sourceElementId?: number | null; code?: string; name?: string | null;
  sourceRoutineId?: number | null; sourceRoutineName?: string; sourceTemplateVersion?: number;
  rangeStart?: number; rangeEnd?: number; isFullRange?: boolean; elements?: SnapshotElement[];
  /** Time of a single execution in milliseconds: the element, or the whole routine/fragment. */
  timeMs?: number | null;
};
export type TrainingInput = {
  /** An entry is unfinished when one of its elements is; any `unfinished` sent for the entry itself is ignored. */
  date: string; entries: { defaultExecutionTypeId?: number | null; defaultExecutionTypeName?: string; apparatusId?: number | null; apparatusName?: string; activities: Activity[] }[];
  /** Private to the athlete: never returned to coaches or administrators. Omitted = keep the stored value. */
  rating?: number | null; comment?: string | null;
};
export type TrainingAccess = { includePrivate?: boolean };

/** Longest accepted time of one execution (10 min); times are stored as whole milliseconds. */
export const MAX_TIME_MS = 600_000;
const ONE_EXECUTION_ONLY = 'Czas można wpisać tylko dla pojedynczego wykonania (×1). Rozdziel powtórzenia na osobne pozycje.';
const KINDS = new Set(['element', 'routine', 'combo']);

function timeValue(value: unknown): number | null {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > MAX_TIME_MS) throw new Error('Czas musi być dodatni, w tysięcznych sekundy, i nie dłuższy niż 10 minut.');
  return value;
}

function ratingValue(value: unknown): number | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 10) throw new Error('Ocena treningu musi być liczbą od 1 do 10.');
  return value;
}

function commentValue(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') throw new Error('Komentarz jest nieprawidłowy.');
  const trimmed = value.trim();
  if (trimmed.length > 2000) throw new Error('Komentarz może mieć najwyżej 2000 znaków.');
  return trimmed || null;
}

function requiredText(value: unknown, label: string): string {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`${label} jest wymagane.`);
  return value.trim();
}

function isCalendarDate(value: string): boolean {
  const time = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}

/** `includePrivate` (only the athlete) allows changing the rating and comment; otherwise they stay untouched. */
export function saveTraining(db: Db, userId: number, input: TrainingInput, trainingId?: number, access: TrainingAccess = {}): number {
  if (typeof input?.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(input.date) || !isCalendarDate(input.date)) throw new Error('Nieprawidłowa data treningu.');
  if (!Array.isArray(input.entries) || input.entries.some(entry => !Array.isArray(entry?.activities))) throw new Error('Nieprawidłowa struktura treningu.');
  const setPrivate = Boolean(access.includePrivate) && ('rating' in input || 'comment' in input);
  const rating = setPrivate ? ratingValue(input.rating) : null;
  const comment = setPrivate ? commentValue(input.comment) : null;
  const transaction = db.transaction(() => {
    let id = trainingId;
    if (id) {
      const owned = db.prepare('SELECT id FROM trainings WHERE id=? AND user_id=?').get(id, userId);
      if (!owned) throw new Error('Nie znaleziono treningu.');
      db.prepare("UPDATE trainings SET training_date=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").run(input.date, id);
      if (setPrivate) db.prepare('UPDATE trainings SET rating=?,comment=? WHERE id=?').run(rating, comment, id);
      db.prepare('DELETE FROM training_entries WHERE training_id=?').run(id);
    } else {
      id = Number(db.prepare('INSERT INTO trainings(user_id,training_date,rating,comment) VALUES(?,?,?,?)').run(userId, input.date, rating, comment).lastInsertRowid);
    }
    const addEntry = db.prepare('INSERT INTO training_entries(training_id,position,default_execution_type_id,default_execution_type_name,apparatus_id,apparatus_name,unfinished) VALUES(?,?,?,?,?,?,?)');
    const ownApparatus = db.prepare('SELECT id,name,catalog FROM apparatus WHERE id=? AND user_id=?');
    const ownElementCatalog = db.prepare('SELECT catalog FROM elements WHERE id=? AND user_id=?');
    // An element from the user's catalog must be written in the notation of the entry's apparatus.
    const checkCatalog = (elementId: number | null | undefined, catalog: string) => {
      if (elementId == null) return;
      const element = ownElementCatalog.get(elementId, userId) as { catalog: string } | undefined;
      if (element && element.catalog !== catalog) throw new Error(catalog === 'tumbling' ? 'Wejście na sprzęcie ze ścieżkowym zapisem może zawierać tylko elementy ścieżkowe.' : 'Wejście na sprzęcie z trampolinowym zapisem może zawierać tylko elementy trampolinowe.');
    };
    const addActivity = db.prepare(`INSERT INTO activities(entry_id,position,kind,repetitions,execution_type_id,execution_type_name,
      source_element_id,code_snapshot,name_snapshot,source_routine_id,source_routine_name,source_template_version,
      range_start,range_end,is_full_range,matched_original_template,time_ms,unfinished) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
    const addElement = db.prepare(`INSERT INTO activity_elements(activity_id,position,source_element_id,code_snapshot,name_snapshot,
      execution_type_id,execution_type_name,time_ms,unfinished) VALUES(?,?,?,?,?,?,?,?,?)`);
    const markEntryUnfinished = db.prepare('UPDATE training_entries SET unfinished=1 WHERE id=?');
    input.entries.forEach((entry, entryIndex) => {
      const defaultName = requiredText(entry.defaultExecutionTypeName ?? 'Siatka', 'Miejsce lądowania');
      // The apparatus must belong to this user; its name is kept in the entry snapshot (like the landing place).
      let apparatus = defaultApparatus(db, userId);
      if (entry.apparatusId != null) {
        const owned = ownApparatus.get(entry.apparatusId, userId) as { id: number; name: string; catalog: 'trampoline' | 'tumbling' } | undefined;
        if (!owned) throw new Error('Wybrany sprzęt nie istnieje.');
        apparatus = owned;
      }
      const apparatusName = typeof entry.apparatusName === 'string' && entry.apparatusName.trim() && entry.apparatusId != null ? entry.apparatusName.trim() : apparatus.name;
      const entryId = Number(addEntry.run(id, entryIndex, entry.defaultExecutionTypeId ?? null, defaultName, apparatus.id, apparatusName, 0).lastInsertRowid);
      let entryUnfinished = false;
      entry.activities.forEach((activity, activityIndex) => {
        if (!KINDS.has(activity?.kind)) throw new Error('Nieznany rodzaj czynności.');
        if (!Number.isInteger(activity.repetitions) || activity.repetitions < 1) throw new Error('Liczba powtórzeń musi być dodatnią liczbą całkowitą.');
        const activityTime = timeValue(activity.timeMs);
        const nested = activity.kind !== 'element';
        if (!nested) checkCatalog(activity.sourceElementId, apparatus.catalog);
        else for (const element of activity.elements ?? []) checkCatalog(element.sourceElementId, apparatus.catalog);
        const elementTimes = nested ? (activity.elements ?? []).map(element => timeValue(element.timeMs)) : [];
        if (activity.repetitions !== 1 && (activityTime !== null || elementTimes.some(time => time !== null))) throw new Error(ONE_EXECUTION_ONLY);
        const unfinished = !nested && activity.unfinished === true;
        const elementsUnfinished = nested ? (activity.elements ?? []).map(element => element?.unfinished === true) : [];
        if (unfinished || elementsUnfinished.includes(true)) entryUnfinished = true;
        const executionName = requiredText(activity.executionTypeName ?? defaultName, 'Miejsce lądowania');
        let matched = activity.kind === 'element';
        let templateVersion: number | null = null;
        if (nested && !activity.elements?.length) throw new Error(activity.kind === 'combo' ? 'Połączenie musi zawierać elementy.' : 'Wykonanie układu musi zawierać elementy.');
        if (activity.kind === 'routine') {
          if (activity.sourceRoutineId) {
            const routine = db.prepare('SELECT template_version FROM routines WHERE id=? AND user_id=?').get(activity.sourceRoutineId, userId) as { template_version: number } | undefined;
            templateVersion = activity.sourceTemplateVersion ?? routine?.template_version ?? null;
          }
          matched = Boolean(activity.isFullRange) && matchesCurrentSnapshot(db, userId, activity);
        }
        const routine = activity.kind === 'routine';
        const result = addActivity.run(entryId, activityIndex, activity.kind, activity.repetitions,
          activity.executionTypeId ?? entry.defaultExecutionTypeId ?? null, executionName,
          nested ? null : activity.sourceElementId ?? null,
          nested ? null : requiredText(activity.code, 'Kod elementu'),
          nested ? null : activity.name ?? null,
          routine ? activity.sourceRoutineId ?? null : null,
          routine ? requiredText(activity.sourceRoutineName, 'Nazwa układu') : null,
          templateVersion, routine ? activity.rangeStart ?? 1 : null,
          routine ? activity.rangeEnd ?? activity.elements!.length : null,
          routine && activity.isFullRange ? 1 : 0, matched ? 1 : 0, activityTime, unfinished ? 1 : 0);
        const activityId = Number(result.lastInsertRowid);
        if (nested) activity.elements!.forEach((element, elementIndex) => {
          addElement.run(activityId, routine ? element.position ?? elementIndex + 1 : elementIndex + 1, element.sourceElementId ?? null,
            requiredText(element.code, 'Kod elementu'), element.name ?? null,
            element.executionTypeId ?? activity.executionTypeId ?? entry.defaultExecutionTypeId ?? null,
            requiredText(element.executionTypeName ?? executionName, 'Miejsce lądowania'), elementTimes[elementIndex] ?? null, elementsUnfinished[elementIndex] ? 1 : 0);
        });
      });
      if (entryUnfinished) markEntryUnfinished.run(entryId);
    });
    return id;
  });
  return transaction();
}

/** Longest accepted training name. */
export const MAX_TRAINING_NAME = 60;

/** Sets the name of the user's own training; an empty name brings back the default ("Trening", stored as NULL). */
export function renameTraining(db: Db, userId: number, id: number, value: unknown): string | null {
  if (value !== null && typeof value !== 'string') throw new Error('Nieprawidłowa nazwa treningu.');
  const name = (value ?? '').normalize('NFC').replace(/\s+/g, ' ').trim() || null;
  if (name && name.length > MAX_TRAINING_NAME) throw new Error(`Nazwa treningu może mieć najwyżej ${MAX_TRAINING_NAME} znaków.`);
  const info = db.prepare('UPDATE trainings SET name=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND user_id=?').run(name, id, userId);
  if (!info.changes) throw new Error('Nie znaleziono treningu.');
  return name;
}

function matchesCurrentSnapshot(db: Db, userId: number, activity: Activity): boolean {
  if (!activity.sourceRoutineId || !activity.elements) return false;
  const items = db.prepare(`SELECT ri.position,COALESCE(e.code,ri.code_snapshot) code,COALESCE(e.name,ri.name_snapshot) name
    FROM routines r JOIN routine_items ri ON ri.routine_id=r.id LEFT JOIN elements e ON e.id=ri.element_id AND e.user_id=r.user_id
    WHERE r.id=? AND r.user_id=? ORDER BY ri.position`).all(activity.sourceRoutineId, userId) as { position:number; code:string; name:string|null }[];
  return items.length === activity.elements.length && items.every((item, index) => item.code === activity.elements![index]?.code && (item.name ?? null) === (activity.elements![index]?.name ?? null));
}

/** Coaches, administrators and bug-report snapshots read without `includePrivate`, so they never see the rating or comment. */
export function getTraining(db: Db, userId: number, id: number, access: TrainingAccess = {}) {
  const training = db.prepare(`SELECT id,name,training_date date,created_at createdAt,updated_at updatedAt${access.includePrivate ? ',rating,comment' : ''} FROM trainings WHERE id=? AND user_id=?`).get(id, userId) as any;
  if (!training) return null;
  training.entries = db.prepare('SELECT id,position,default_execution_type_id defaultExecutionTypeId,default_execution_type_name defaultExecutionTypeName,apparatus_id apparatusId,apparatus_name apparatusName,unfinished FROM training_entries WHERE training_id=? ORDER BY position').all(id) as any[];
  for (const entry of training.entries) entry.unfinished = Boolean(entry.unfinished);
  for (const entry of training.entries) {
    entry.activities = db.prepare(`SELECT id,position,kind,repetitions,execution_type_id executionTypeId,execution_type_name executionTypeName,
      source_element_id sourceElementId,code_snapshot code,name_snapshot name,source_routine_id sourceRoutineId,
      source_routine_name sourceRoutineName,source_template_version sourceTemplateVersion,range_start rangeStart,range_end rangeEnd,
      is_full_range isFullRange,matched_original_template matchedOriginalTemplate,time_ms timeMs,unfinished FROM activities WHERE entry_id=? ORDER BY position`).all(entry.id) as any[];
    for (const activity of entry.activities) {
      activity.unfinished = Boolean(activity.unfinished);
      if (activity.kind === 'element') continue;
      activity.elements = db.prepare(`SELECT position,source_element_id sourceElementId,
        code_snapshot code,name_snapshot name,execution_type_id executionTypeId,execution_type_name executionTypeName,time_ms timeMs,unfinished
        FROM activity_elements WHERE activity_id=? ORDER BY position`).all(activity.id) as any[];
      for (const element of activity.elements) element.unfinished = Boolean(element.unfinished);
    }
  }
  return training;
}

/** `apparatusId` limits everything to entries on that apparatus (statistics are kept per apparatus). */
/** `finishedOnly` leaves out entries marked unfinished. */
export function trainingSummary(db: Db, userId: number, from?: string, to?: string, elementId?: number, apparatusId?: number, finishedOnly = false) {
  const conditions = ['t.user_id=?']; const values: unknown[] = [userId];
  if (from) { conditions.push('t.training_date>=?'); values.push(from); }
  if (to) { conditions.push('t.training_date<=?'); values.push(to); }
  const where = conditions.join(' AND ');
  // Entry filter used by every query below (all of them alias the entries as `te`).
  const onApparatus = (apparatusId === undefined ? '' : ' AND te.apparatus_id=?') + (finishedOnly ? ' AND te.unfinished=0' : '');
  const apparatusValues = apparatusId === undefined ? [] : [apparatusId];
  const trainings = db.prepare(!onApparatus
    ? `SELECT t.id,t.name,t.training_date date,COUNT(DISTINCT te.id) entries FROM trainings t LEFT JOIN training_entries te ON te.training_id=t.id WHERE ${where} GROUP BY t.id ORDER BY t.training_date,t.id`
    : `SELECT t.id,t.name,t.training_date date,COUNT(DISTINCT te.id) entries FROM trainings t JOIN training_entries te ON te.training_id=t.id WHERE ${where}${onApparatus} GROUP BY t.id ORDER BY t.training_date,t.id`).all(...values, ...apparatusValues) as any[];
  const activityRows = db.prepare(`SELECT a.id,t.id training_id,a.kind,a.repetitions,a.is_full_range,a.matched_original_template,a.source_routine_name,
    a.source_element_id,a.code_snapshot,a.name_snapshot,a.execution_type_name,a.unfinished FROM trainings t JOIN training_entries te ON te.training_id=t.id JOIN activities a ON a.entry_id=te.id WHERE ${where}${onApparatus}`).all(...values, ...apparatusValues) as any[];
  const ids = activityRows.map(row => row.id);
  const snapshotRows = ids.length ? db.prepare(`SELECT ae.activity_id,ae.source_element_id,ae.code_snapshot code,ae.name_snapshot name,ae.execution_type_name,ae.unfinished,a.repetitions,te.training_id FROM activity_elements ae JOIN activities a ON a.id=ae.activity_id JOIN training_entries te ON te.id=a.entry_id WHERE ae.activity_id IN (${ids.map(()=>'?').join(',')})`).all(...ids) as any[] : [];
  const byCode: Record<string, number> = {};
  // Per element (its id), so variants with the same code (e.g. 40o from the back) stay apart; snapshots without an id: per code.
  const byElement = new Map<string, { key: string; elementId: number | null; code: string; name: string | null; count: number; failed: number; landings: Map<string, number> }>();
  // An unfinished element failed in every execution of its position (×3 = three failed attempts); shown positively as "udane X z Y".
  const addElement = (sourceId: number | null, code: string, name: string | null, landing: string, repetitions: number, unfinished: boolean) => {
    const key = sourceId != null ? `e${sourceId}` : `c${code}`;
    const item = byElement.get(key) ?? { key, elementId: sourceId ?? null, code, name, count: 0, failed: 0, landings: new Map<string, number>() };
    item.count += repetitions; item.landings.set(landing, (item.landings.get(landing) ?? 0) + repetitions);
    if (unfinished) item.failed += repetitions;
    byElement.set(key, item);
  };
  // Attempts per training (of the chosen element, or of all), split into done and failed for the chart.
  const byTraining = new Map<number, { totalElements: number; failed: number }>();
  const addToTraining = (trainingId: number, sourceId: number | null, repetitions: number, unfinished: boolean) => {
    if (elementId !== undefined && sourceId !== elementId) return;
    const item = byTraining.get(trainingId) ?? { totalElements: 0, failed: 0 };
    item.totalElements += repetitions;
    if (unfinished) item.failed += repetitions;
    byTraining.set(trainingId, item);
  };
  const landingTotals = new Map<string, number>();
  const landingCodes = new Map<string, Map<string, number>>();
  const addLanding = (code: string, name: string, repetitions: number) => {
    landingTotals.set(name, (landingTotals.get(name) ?? 0) + repetitions);
    const codeLandings = landingCodes.get(code) ?? new Map<string, number>();
    codeLandings.set(name, (codeLandings.get(name) ?? 0) + repetitions);
    landingCodes.set(code, codeLandings);
  };
  for (const row of activityRows) if (row.kind === 'element') {
    byCode[row.code_snapshot] = (byCode[row.code_snapshot] ?? 0) + row.repetitions;
    addElement(row.source_element_id, row.code_snapshot, row.name_snapshot, row.execution_type_name, row.repetitions, Boolean(row.unfinished));
    addToTraining(row.training_id, row.source_element_id, row.repetitions, Boolean(row.unfinished));
    if(elementId===undefined||row.source_element_id===elementId)addLanding(row.code_snapshot, row.execution_type_name, row.repetitions);
  }
  for (const row of snapshotRows) {
    byCode[row.code] = (byCode[row.code] ?? 0) + row.repetitions;
    addElement(row.source_element_id, row.code, row.name, row.execution_type_name, row.repetitions, Boolean(row.unfinished));
    addToTraining(row.training_id, row.source_element_id, row.repetitions, Boolean(row.unfinished));
    if(elementId===undefined||row.source_element_id===elementId)addLanding(row.code, row.execution_type_name, row.repetitions);
  }
  let totalElements = Object.values(byCode).reduce((sum, count) => sum + count, 0);
  for (const training of trainings) Object.assign(training, byTraining.get(training.id) ?? { totalElements: 0, failed: 0 });
  if(elementId!==undefined){
    totalElements=trainings.reduce((sum,row)=>sum+row.totalElements,0);
    const element=db.prepare('SELECT code FROM elements WHERE id=? AND user_id=?').get(elementId,userId) as {code:string}|undefined;
    for(const code of Object.keys(byCode))delete byCode[code];
    if(element)byCode[element.code]=totalElements;
    for(const key of [...byElement.keys()])if(key!==`e${elementId}`)byElement.delete(key);
    const only=byElement.get(`e${elementId}`); if(only)only.count=totalElements;
  }
  // Current names for elements that still exist (a renamed element keeps one row); the snapshot name otherwise.
  const currentNames = new Map((db.prepare('SELECT id,code,name FROM elements WHERE user_id=?').all(userId) as { id: number; code: string; name: string | null }[]).map(row => [row.id, row]));
  for (const item of byElement.values()) if (item.elementId != null && currentNames.has(item.elementId)) { const current = currentNames.get(item.elementId)!; item.code = current.code; item.name = current.name; }
  const unfinishedEntries = Number((db.prepare(`SELECT COUNT(*) n FROM trainings t JOIN training_entries te ON te.training_id=t.id WHERE ${where}${onApparatus} AND te.unfinished=1`).get(...values, ...apparatusValues) as { n: number }).n);
  const timelineByDate = new Map<string, { date: string; entries: number; totalElements: number }>();
  for (const training of trainings) {
    const point = timelineByDate.get(training.date) ?? { date: training.date, entries: 0, totalElements: 0 };
    point.entries += Number(training.entries);
    point.totalElements += Number(training.totalElements);
    timelineByDate.set(training.date, point);
  }
  return {
    trainings: trainings.length, entries: trainings.reduce((sum,row)=>sum+row.entries,0), unfinishedEntries, totalElements, byCode,
    byElement: [...byElement.values()].sort((a,b)=>b.count-a.count||a.code.localeCompare(b.code)).map(({landings,...item})=>({...item,landings:[...landings.entries()].map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name,'pl'))})),
    byLanding: [...landingTotals.entries()].map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name,'pl')),
    landingByCode: [...landingCodes.entries()].map(([code,landings])=>({code,landings:[...landings.entries()].map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name,'pl'))})).sort((a,b)=>a.code.localeCompare(b.code)),
    fullRoutines: activityRows.filter(row=>row.kind==='routine' && row.is_full_range).reduce((sum,row)=>sum+row.repetitions,0),
    matchingFullRoutines: activityRows.filter(row=>row.kind==='routine' && row.is_full_range && row.matched_original_template).reduce((sum,row)=>sum+row.repetitions,0),
    fragments: activityRows.filter(row=>row.kind==='routine' && !row.is_full_range).reduce((sum,row)=>sum+row.repetitions,0),
    combos: activityRows.filter(row=>row.kind==='combo').reduce((sum,row)=>sum+row.repetitions,0),
    timeline: [...timelineByDate.values()],
    series: trainings.map(row => ({ trainingId: row.id, date: row.date, name: row.name, entries: row.entries, totalElements: row.totalElements, failed: row.failed }))
  };
}

/** Private training ratings for the athlete's own statistics. Never call it for a coach or an administrator. */
export function trainingRatings(db: Db, userId: number, from?: string, to?: string, apparatusId?: number) {
  const conditions = ['t.user_id=?', 't.rating IS NOT NULL']; const values: unknown[] = [userId];
  if (from) { conditions.push('t.training_date>=?'); values.push(from); }
  if (to) { conditions.push('t.training_date<=?'); values.push(to); }
  if (apparatusId !== undefined) { conditions.push('EXISTS(SELECT 1 FROM training_entries te WHERE te.training_id=t.id AND te.apparatus_id=?)'); values.push(apparatusId); }
  return db.prepare(`SELECT t.training_date date,t.rating FROM trainings t WHERE ${conditions.join(' AND ')} ORDER BY t.training_date,t.id`).all(...values) as { date: string; rating: number }[];
}
