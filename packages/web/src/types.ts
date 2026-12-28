export type ID = string;

export interface User {
  id: ID;
  username: string;
  athleteProfile?: boolean;
  coachProfile?: boolean;
  athleteEnabled?: boolean;
  coachEnabled?: boolean;
  isAdmin?: boolean;
  /** Password accepted; the session waits for the authenticator code (administrators). */
  mfaRequired?: boolean;
}

export interface AdminUser {
  id: ID;
  username: string;
  isAdmin: boolean;
  role?: 'user' | 'admin';
  deletedAt?: string | null;
  createdAt?: string;
  elementCount?: number;
  routineCount?: number;
  trainingCount?: number;
  pendingResetRequests?: number;
  twoStepEnabled?: boolean;
}

export interface AdminUserData {
  elements: Array<{ id: ID; code: string; name?: string | null; catalog?: 'trampoline' | 'tumbling'; deletedAt?: string | null }>;
  routines: Array<{ id: ID; name: string; deletedAt?: string | null }>;
  trainings: Array<{ id: ID; date: string }>;
}

export interface ElementItem {
  id: ID;
  code: string;
  name?: string | null;
  favorite: boolean;
  /** Notation of the element: trampoline/DMT or tumbling (missing = trampoline). */
  catalog?: 'trampoline' | 'tumbling';
}

/** "Na czym skaczę": a user-editable list. The element notation is fixed when the apparatus is added. */
export interface Apparatus {
  id: ID;
  name: string;
  sortOrder?: number;
  catalog: 'trampoline' | 'tumbling';
  tracksTime: boolean;
  hidden?: boolean;
}

export interface ExecutionType {
  id: ID;
  name: string;
  hidden?: boolean;
  sortOrder?: number;
  /** "Siatka" and "Ścieżka": elements before the last one in a routine or combo land there; they cannot be renamed or deleted. */
  fixed?: boolean;
}

export interface RoutineSlot {
  id?: ID;
  elementId: ID;
  position: number;
  code?: string;
  name?: string | null;
}

export interface Routine {
  id: ID;
  name: string;
  slots: RoutineSlot[];
  templateVersion?: number;
  updatedAt?: string;
  apparatusId?: ID;
  apparatusName?: string | null;
}

export interface ActivityElement {
  elementId?: ID;
  code: string;
  name?: string | null;
  executionTypeId?: ID;
  executionTypeName: string;
  /** Time of this element in milliseconds (only for a single execution). */
  timeMs?: number | null;
  /** This element did not work out (the position is then a single execution). */
  unfinished?: boolean;
}

/** 'combo' ("Połączenie"): elements joined in the editor, without a routine template. */
export type ActivityType = 'element' | 'routine' | 'combo';

export interface Activity {
  id?: ID;
  type: ActivityType;
  repetitions: number;
  executionTypeId?: ID;
  executionTypeName: string;
  elementId?: ID;
  elementCode?: string;
  elementName?: string | null;
  routineId?: ID;
  routineName?: string;
  sourceTemplateVersion?: number;
  matchedOriginalTemplate?: boolean;
  rangeStart?: number;
  rangeEnd?: number;
  isFullRoutine?: boolean;
  elements?: ActivityElement[];
  /** Time of a single execution in milliseconds: the element, or the whole routine/fragment. */
  timeMs?: number | null;
  /** A single element that did not work out (×1). Routine and combo elements carry their own flag. */
  unfinished?: boolean;
}

export interface TrainingEntry {
  id?: ID;
  defaultExecutionTypeId?: ID;
  defaultExecutionTypeName: string;
  /** The apparatus of this entry; its name is part of the saved snapshot. */
  apparatusId?: ID;
  apparatusName?: string;
  /** Read-only, from the API: one of the entry's elements did not work out. */
  unfinished?: boolean;
  activities: Activity[];
  /** Client-only key for list rendering and the collapsed state; never sent to the API. */
  clientKey?: string;
}

export interface Training {
  id: ID;
  /** Given by the athlete; empty means the default "Trening" (see trainingName). */
  name?: string | null;
  date: string;
  entries: TrainingEntry[];
  createdAt?: string;
  summary?: TrainingSummary;
  /** Private to the athlete (1-10); coaches and administrators never receive it. */
  rating?: number | null;
  comment?: string | null;
  /** Returned after saving: times that beat the athlete's earlier best. */
  newRecords?: TimeRecord[];
  /** Distinct apparatus names of the entries (training lists only). */
  apparatusNames?: string[];
}

export interface TimeRecord { key: string; kind: 'element' | 'routine' | 'combo'; label: string; apparatusName?: string | null; timeMs: number; previousMs: number }

export interface TimeStatsItem {
  key: string; kind: 'element' | 'routine' | 'combo'; label: string; count: number; apparatusId?: number | null; apparatusName?: string | null; elementId?: number | null; name?: string | null;
  bestMs: number; bestDate: string; avgMs: number; lastMs: number; lastDate: string;
  recentAvgMs: number | null; earlierAvgMs: number | null; trendMs: number | null;
  series: Array<{ trainingId: number; date: string; count: number; bestMs: number; worstMs: number; avgMs: number }>;
}

export interface TimeStats { recentDays: number; items: TimeStatsItem[] }

export interface TrainingSummary {
  entries: number;
  /** Entries marked unfinished (training lists); shown positively as "ukończone X z Y". */
  unfinished?: number;
  elements: number;
  fullRoutines: number;
  fragments: number;
  byCode: Array<{ code: string; count: number }>;
}

export interface StatsPoint {
  date: string;
  entries: number;
  elements: number;
}

/** One training in the statistics (of the chosen element, or of all of them). */
export interface TrainingPoint {
  trainingId: ID;
  date: string;
  name?: string | null;
  entries: number;
  elements: number;
  /** Part of `elements` that did not work out. */
  failed: number;
}

export interface TrainingRating { date: string; rating: number }

export interface StatsSummary {
  entries: number;
  /** Entries with an unfinished element (counted calmly, not as failures). */
  unfinishedEntries: number;
  elements: number;
  trainings: number;
  fullRoutines: number;
  fragments: number;
  /** Executions of combos ("Połączenie"). */
  combos: number;
  byCode: Array<{ code: string; count: number }>;
  /** `failed`: elements marked as unfinished (each one attempt that did not work out). */
  byElement: Array<{ key: string; elementId?: ID; code: string; name: string | null; count: number; failed: number; landings: LandingCount[] }>;
  timeline: StatsPoint[];
  /** Every training of the period, oldest first. */
  series: TrainingPoint[];
  /** Private: the server sends it only to the athlete, never to a coach. */
  ratings: TrainingRating[];
  byLanding: LandingCount[];
  landingByCode: Array<{ code: string; landings: LandingCount[] }>;
}

export interface LandingCount { name: string; count: number }

export interface CoachAthlete {
  id: ID;
  username: string;
  connectedAt?: string;
}

export interface CoachLink {
  id: ID;
  username: string;
  connectedAt?: string;
}

export interface CoachInvitation {
  id: ID;
  role: 'athlete' | 'coach';
  token?: string;
  shortCode?: string;
  path?: string;
  url?: string;
  qrDataUrl?: string;
  expiresAt: string;
  createdAt: string;
  status: 'pending' | 'accepted' | 'cancelled' | 'expired';
}

export interface ElementHistoryItem {
  trainingId: ID;
  date: string;
  count: number;
  landings?: LandingCount[];
}

export interface BugReportSummary {
  id: number;
  description: string;
  status: 'new' | 'resolved';
  createdAt: string;
  resolvedAt?: string | null;
}

export interface AdminBugReportSummary extends BugReportSummary {
  userId: number | null;
  username: string;
  page: string | null;
  appVersion: string | null;
  hasSnapshot: number | boolean;
}

export interface AdminBugReport extends Omit<AdminBugReportSummary, 'hasSnapshot'> {
  expected: string | null;
  userAgent: string | null;
  diagnostics: Record<string, unknown> | null;
  dataSnapshot: Record<string, unknown> | null;
}

export interface PasswordResetRequest {
  id: number;
  userId: number;
  username: string;
  requestNumber: string;
  message: string | null;
  status: 'pending' | 'approved' | 'done' | 'rejected' | 'cancelled' | 'expired';
  createdAt: string;
  handledAt: string | null;
  approvalExpiresAt: string | null;
  repeatCount: number;
}

/** State of this device's own "forgot password" request. */
export interface OwnPasswordReset {
  status: 'none' | PasswordResetRequest['status'];
  requestNumber?: string;
  username?: string;
}

export interface AdminSummary { pendingResets: number; newBugReports: number }

export interface TwoStepSetup { secret: string; uri: string; qrDataUrl: string }
