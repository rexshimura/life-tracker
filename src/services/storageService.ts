import { initializeApp, deleteApp, type FirebaseApp } from 'firebase/app';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  doc,
  setDoc,
  deleteDoc,
  collection,
  onSnapshot,
  getDocs,
  type Firestore,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  DEFAULT_GOALS,
  DEFAULT_MOODS,
  DEFAULT_SETTINGS,
  DEFAULT_TRACKERS,
  type AppSettings,
  type DayEntry,
  type FirebaseWebConfig,
  type GoalItem,
  type MoodDefinition,
  type SyncState,
  type TaskItem,
  type TrackItem,
} from '../types';

const ENTRIES_KEY = 'life_tracker_entries_v1';
const MOODS_KEY = 'life_tracker_moods_v1';
const SETTINGS_KEY = 'life_tracker_settings_v1';
const TASKS_KEY = 'life_tracker_tasks_v1';
const GOALS_KEY = 'life_tracker_goals_v1';
const TRACKERS_KEY = 'life_tracker_trackers_v1';
const PENDING_KEY = 'life_tracker_pending_sync_v1';

interface PendingOp {
  type: 'upsert' | 'delete';
  date: string;
  entry?: DayEntry;
}

export function loadLocalEntries(): Record<string, DayEntry> {
  try {
    const raw = localStorage.getItem(ENTRIES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, DayEntry>) : {};
  } catch {
    return {};
  }
}

export function saveLocalEntries(entries: Record<string, DayEntry>): void {
  localStorage.setItem(ENTRIES_KEY, JSON.stringify(entries));
}

export function loadLocalMoods(): MoodDefinition[] {
  try {
    const raw = localStorage.getItem(MOODS_KEY);
    if (!raw) return DEFAULT_MOODS;
    const parsed = JSON.parse(raw) as MoodDefinition[];
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_MOODS;

    // Upgrade legacy 6-mood default set to the new 9-color spectrum
    const isLegacySix =
      parsed.length === 6 &&
      parsed.every((m) => ['great', 'good', 'okay', 'tired', 'stressed', 'sad'].includes(m.id));
    if (isLegacySix) {
      saveLocalMoods(DEFAULT_MOODS);
      return DEFAULT_MOODS;
    }

    return parsed.map((m) => {
      const fallback = DEFAULT_MOODS.find((d) => d.id === m.id);
      return {
        ...m,
        tags: Array.isArray(m.tags) && m.tags.length > 0 ? m.tags : (fallback?.tags ?? []),
      };
    });
  } catch {
    return DEFAULT_MOODS;
  }
}

export function saveLocalMoods(moods: MoodDefinition[]): void {
  localStorage.setItem(MOODS_KEY, JSON.stringify(moods));
}

const VALID_WALLPAPERS = new Set(['aero-sky', 'aqua-bubbles', 'emerald-aurora', 'vista-night']);

export function loadLocalSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings> & { themeMode?: AppSettings['displayMode'] };
    const wallpaper = parsed.wallpaper && VALID_WALLPAPERS.has(parsed.wallpaper)
      ? parsed.wallpaper
      : DEFAULT_SETTINGS.wallpaper;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      wallpaper,
      displayMode: parsed.displayMode ?? parsed.themeMode ?? DEFAULT_SETTINGS.displayMode,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveLocalSettings(settings: AppSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function loadPendingOps(): Record<string, PendingOp> {
  try {
    const raw = localStorage.getItem(PENDING_KEY);
    return raw ? (JSON.parse(raw) as Record<string, PendingOp>) : {};
  } catch {
    return {};
  }
}

function savePendingOps(ops: Record<string, PendingOp>): void {
  localStorage.setItem(PENDING_KEY, JSON.stringify(ops));
}

export function getPendingCount(): number {
  return Object.keys(loadPendingOps()).length;
}

export function loadLocalTasks(): TaskItem[] {
  try {
    const raw = localStorage.getItem(TASKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as TaskItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalTasks(tasks: TaskItem[]): void {
  localStorage.setItem(TASKS_KEY, JSON.stringify(tasks));
}

export function loadLocalGoals(): GoalItem[] {
  try {
    const raw = localStorage.getItem(GOALS_KEY);
    if (!raw) return DEFAULT_GOALS;
    const parsed = JSON.parse(raw) as GoalItem[];
    if (!Array.isArray(parsed)) return DEFAULT_GOALS;
    return parsed.map((g) => {
      const def = DEFAULT_GOALS.find((d) => d.id === g.id);
      if (!def) return g;
      return {
        ...def,
        ...g,
        steps: g.steps && g.steps.length > 0 ? g.steps : def.steps,
        statusLabel: g.statusLabel ?? def.statusLabel,
        currentValue: g.currentValue ?? def.currentValue,
        targetValue: g.targetValue ?? def.targetValue,
        unit: g.unit ?? def.unit,
      };
    });
  } catch {
    return DEFAULT_GOALS;
  }
}

export function saveLocalGoals(goals: GoalItem[]): void {
  localStorage.setItem(GOALS_KEY, JSON.stringify(goals));
}

export function loadLocalTrackers(): TrackItem[] {
  try {
    const raw = localStorage.getItem(TRACKERS_KEY);
    if (!raw) return DEFAULT_TRACKERS;
    const parsed = JSON.parse(raw) as TrackItem[];
    return Array.isArray(parsed) ? parsed : DEFAULT_TRACKERS;
  } catch {
    return DEFAULT_TRACKERS;
  }
}

export function saveLocalTrackers(trackers: TrackItem[]): void {
  localStorage.setItem(TRACKERS_KEY, JSON.stringify(trackers));
}

export function clearAllLocalData(): void {
  localStorage.removeItem(ENTRIES_KEY);
  localStorage.removeItem(MOODS_KEY);
  localStorage.removeItem(SETTINGS_KEY);
  localStorage.removeItem(TASKS_KEY);
  localStorage.removeItem(GOALS_KEY);
  localStorage.removeItem(TRACKERS_KEY);
  localStorage.removeItem(PENDING_KEY);
}

class FirebaseSyncManager {
  private app: FirebaseApp | null = null;
  private db: Firestore | null = null;
  private unsubscribe: Unsubscribe | null = null;
  private syncKey = 'my-life-tracker';
  private activeConfigKey = '';

  public isConfigured(): boolean {
    return this.db !== null;
  }

  public async connect(
    config: FirebaseWebConfig | null,
    syncKey: string,
    onRemoteEntries: (entries: Record<string, DayEntry>) => void,
    onRemoteMoods: (moods: MoodDefinition[]) => void,
    onStateChange: (state: SyncState, message?: string) => void
  ): Promise<void> {
    this.syncKey = (syncKey || 'my-life-tracker').trim().replace(/[^a-zA-Z0-9_-]/g, '_');

    if (!config || !config.apiKey || !config.projectId) {
      await this.disconnect();
      onStateChange(navigator.onLine ? 'local-only' : 'offline', 'Local offline storage active');
      return;
    }

    const configFingerprint = `${config.projectId}:${config.apiKey}:${this.syncKey}`;
    if (this.db && this.activeConfigKey === configFingerprint) {
      return;
    }

    await this.disconnect();

    try {
      onStateChange('syncing', 'Connecting to Firebase...');
      this.app = initializeApp(config, `life-tracker-${Date.now()}`);
      this.db = initializeFirestore(this.app, {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      });
      this.activeConfigKey = configFingerprint;

      // Flush any offline edits made before connecting
      await this.flushPending();

      const entriesCol = collection(this.db, 'trackers', this.syncKey, 'entries');
      this.unsubscribe = onSnapshot(
        entriesCol,
        { includeMetadataChanges: true },
        (snapshot) => {
          const merged = { ...loadLocalEntries() };
          snapshot.docChanges().forEach((change) => {
            if (change.type === 'removed') {
              delete merged[change.doc.id];
            } else {
              const data = change.doc.data() as DayEntry;
              const existing = merged[change.doc.id];
              // Last-write-wins merge so offline local edits aren't clobbered by older remote docs
              if (!existing || data.updatedAt >= existing.updatedAt) {
                merged[change.doc.id] = {
                  date: change.doc.id,
                  moodId: data.moodId ?? null,
                  note: data.note ?? '',
                  updatedAt: data.updatedAt ?? Date.now(),
                };
              }
            }
          });
          saveLocalEntries(merged);
          onRemoteEntries(merged);

          if (!navigator.onLine) {
            onStateChange('offline', 'Offline — changes saved locally');
          } else if (snapshot.metadata.hasPendingWrites) {
            onStateChange('syncing', 'Syncing pending changes...');
          } else {
            onStateChange('synced', 'Synced with Firebase');
          }
        },
        (err) => {
          console.error('Firestore snapshot error:', err);
          onStateChange(navigator.onLine ? 'error' : 'offline', err.message);
        }
      );

      // Load custom moods if stored remotely
      const moodsSnap = await getDocs(collection(this.db, 'trackers', this.syncKey, 'meta'));
      moodsSnap.forEach((d) => {
        if (d.id === 'moods') {
          const data = d.data() as { list?: MoodDefinition[] };
          if (Array.isArray(data.list) && data.list.length > 0) {
            saveLocalMoods(data.list);
            onRemoteMoods(data.list);
          }
        }
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Firebase connection failed';
      onStateChange('error', msg);
    }
  }

  public async disconnect(): Promise<void> {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
    if (this.app) {
      try {
        await deleteApp(this.app);
      } catch {
        // ignore cleanup error
      }
      this.app = null;
      this.db = null;
      this.activeConfigKey = '';
    }
  }

  public async upsertEntry(entry: DayEntry): Promise<void> {
    if (!this.db || !navigator.onLine) {
      const pending = loadPendingOps();
      pending[entry.date] = { type: 'upsert', date: entry.date, entry };
      savePendingOps(pending);
      if (!this.db) return;
    }

    try {
      await setDoc(doc(this.db, 'trackers', this.syncKey, 'entries', entry.date), entry);
      const pending = loadPendingOps();
      delete pending[entry.date];
      savePendingOps(pending);
    } catch {
      const pending = loadPendingOps();
      pending[entry.date] = { type: 'upsert', date: entry.date, entry };
      savePendingOps(pending);
    }
  }

  public async deleteEntry(date: string): Promise<void> {
    if (!this.db || !navigator.onLine) {
      const pending = loadPendingOps();
      pending[date] = { type: 'delete', date };
      savePendingOps(pending);
      if (!this.db) return;
    }

    try {
      await deleteDoc(doc(this.db, 'trackers', this.syncKey, 'entries', date));
      const pending = loadPendingOps();
      delete pending[date];
      savePendingOps(pending);
    } catch {
      const pending = loadPendingOps();
      pending[date] = { type: 'delete', date };
      savePendingOps(pending);
    }
  }

  public async saveMoods(moods: MoodDefinition[]): Promise<void> {
    if (!this.db) return;
    try {
      await setDoc(doc(this.db, 'trackers', this.syncKey, 'meta', 'moods'), { list: moods });
    } catch {
      // Offline persistence or next sync will handle
    }
  }

  public async saveTasks(tasks: TaskItem[]): Promise<void> {
    if (!this.db) return;
    try {
      await setDoc(doc(this.db, 'trackers', this.syncKey, 'meta', 'tasks'), { list: tasks });
    } catch {
      // Offline persistence or next sync will handle
    }
  }

  public async saveGoals(goals: GoalItem[]): Promise<void> {
    if (!this.db) return;
    try {
      await setDoc(doc(this.db, 'trackers', this.syncKey, 'meta', 'goals'), { list: goals });
    } catch {
      // Offline persistence or next sync will handle
    }
  }

  public async saveTrackers(trackers: TrackItem[]): Promise<void> {
    if (!this.db) return;
    try {
      await setDoc(doc(this.db, 'trackers', this.syncKey, 'meta', 'customTrackers'), { list: trackers });
    } catch {
      // Offline persistence or next sync will handle
    }
  }

  public async flushPending(): Promise<number> {
    if (!this.db || !navigator.onLine) return 0;
    const pending = loadPendingOps();
    const keys = Object.keys(pending);
    if (keys.length === 0) return 0;

    let synced = 0;
    for (const key of keys) {
      const op = pending[key];
      try {
        const ref = doc(this.db, 'trackers', this.syncKey, 'entries', op.date);
        if (op.type === 'delete') {
          await deleteDoc(ref);
        } else if (op.entry) {
          await setDoc(ref, op.entry);
        }
        delete pending[key];
        synced++;
      } catch {
        // Keep in queue for next retry
      }
    }
    savePendingOps(pending);
    return synced;
  }
}

export const firebaseSync = new FirebaseSyncManager();
