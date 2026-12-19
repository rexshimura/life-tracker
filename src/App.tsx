import { useCallback, useEffect, useState } from 'react';
import { AeroWindowFrame } from './components/AeroWindowFrame';
import { DashboardPage } from './components/DashboardPage';
import { DayEditorModal } from './components/DayEditorModal';
import { GoalsPage } from './components/GoalsPage';
import { SettingsPage } from './components/SettingsPage';
import { TasksPage } from './components/TasksPage';
import { TrackPage } from './components/TrackPage';
import { UpdateConfirmModal } from './components/UpdateConfirmModal';
import { YearGridPage } from './components/YearGridPage';
import {
  clearAllLocalData,
  firebaseSync,
  getPendingCount,
  loadLocalEntries,
  loadLocalGoals,
  loadLocalMoods,
  loadLocalSettings,
  loadLocalTasks,
  loadLocalTrackers,
  saveLocalEntries,
  saveLocalGoals,
  saveLocalMoods,
  saveLocalSettings,
  saveLocalTasks,
  saveLocalTrackers,
} from './services/storageService';
import {
  DEFAULT_GOALS,
  DEFAULT_MOODS,
  DEFAULT_SETTINGS,
  DEFAULT_TRACKERS,
  type AppSettings,
  type DayEntry,
  type GoalItem,
  type MoodDefinition,
  type PageTab,
  type SyncState,
  type TaskItem,
  type TrackItem,
} from './types';
import {
  checkForGitHubUpdate,
  downloadAndInstallUpdate,
  type UpdateCheckResult,
} from './services/updateService';
import { soundEngine } from './utils/soundEngine';

export function App() {
  const [activeTab, setActiveTab] = useState<PageTab>('grid');
  const [year, setYear] = useState<number>(() => new Date().getFullYear());
  const [entries, setEntries] = useState<Record<string, DayEntry>>(() => loadLocalEntries());
  const [moods, setMoods] = useState<MoodDefinition[]>(() => loadLocalMoods());
  const [tasks, setTasks] = useState<TaskItem[]>(() => loadLocalTasks());
  const [goals, setGoals] = useState<GoalItem[]>(() => loadLocalGoals());
  const [trackers, setTrackers] = useState<TrackItem[]>(() => loadLocalTrackers());
  const [settings, setSettings] = useState<AppSettings>(() => loadLocalSettings());

  const [editingDateKey, setEditingDateKey] = useState<string | null>(null);
  const [syncState, setSyncState] = useState<SyncState>(() =>
    navigator.onLine ? 'local-only' : 'offline'
  );
  const [syncMessage, setSyncMessage] = useState<string>('Local offline storage active');
  const [pendingCount, setPendingCount] = useState<number>(() => getPendingCount());
  const [updateInfo, setUpdateInfo] = useState<UpdateCheckResult | null>(null);
  const [checkingUpdate, setCheckingUpdate] = useState<boolean>(false);
  const [previewUpdateBtn, setPreviewUpdateBtn] = useState<boolean>(false);
  const [showUpdateModal, setShowUpdateModal] = useState<boolean>(false);
  const [installingUpdate, setInstallingUpdate] = useState<boolean>(false);
  const [updateProgress, setUpdateProgress] = useState<{ status: string; percent: number }>({
    status: 'downloading',
    percent: 0,
  });
  const [updateError, setUpdateError] = useState<string | null>(null);

  const handleCheckUpdate = useCallback(async () => {
    setCheckingUpdate(true);
    const result = await checkForGitHubUpdate();
    setUpdateInfo(result);
    setCheckingUpdate(false);
  }, []);

  const handleOpenUpdateModal = () => {
    setUpdateError(null);
    setUpdateProgress({ status: 'downloading', percent: 0 });
    setShowUpdateModal(true);
  };

  const handleConfirmInstallUpdate = async () => {
    setUpdateError(null);
    setInstallingUpdate(true);
    const res = await downloadAndInstallUpdate(updateInfo?.downloadExeUrl);
    if (!res.ok) {
      setInstallingUpdate(false);
      setUpdateError(res.error ?? 'Failed to download update.');
    }
  };

  useEffect(() => {
    if (!window.electronWindow?.onUpdateProgress) return;
    return window.electronWindow.onUpdateProgress(setUpdateProgress);
  }, []);

  useEffect(() => {
    handleCheckUpdate();
  }, [handleCheckUpdate]);

  // Sync sound engine settings
  useEffect(() => {
    soundEngine.hoverEnabled = settings.hoverSfx;
    soundEngine.clickEnabled = settings.clickSfx;
    soundEngine.volume = settings.sfxVolume;
  }, [settings.hoverSfx, settings.clickSfx, settings.sfxVolume]);

  // Connect to Firebase when config or syncKey changes
  const connectFirebase = useCallback(async () => {
    await firebaseSync.connect(
      settings.firebaseConfig,
      settings.syncKey,
      (mergedEntries) => {
        setEntries(mergedEntries);
        setPendingCount(getPendingCount());
      },
      (remoteMoods) => {
        setMoods(remoteMoods);
      },
      (state, message) => {
        setSyncState(state);
        if (message) setSyncMessage(message);
        setPendingCount(getPendingCount());
      }
    );
  }, [settings.firebaseConfig, settings.syncKey]);

  useEffect(() => {
    connectFirebase();
  }, [connectFirebase]);

  // Auto-flush offline queue when internet returns
  useEffect(() => {
    const handleOnline = async () => {
      if (!firebaseSync.isConfigured()) {
        setSyncState('local-only');
        setSyncMessage('Local offline storage active');
        return;
      }
      setSyncState('syncing');
      setSyncMessage('Back online — syncing...');
      await firebaseSync.flushPending();
      setPendingCount(getPendingCount());
      setSyncState('synced');
      setSyncMessage('Synced with Firebase');
    };

    const handleOffline = () => {
      setSyncState('offline');
      setSyncMessage('Offline — changes saved locally');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleSaveDay = async (entry: DayEntry) => {
    const next = { ...entries, [entry.date]: entry };
    setEntries(next);
    saveLocalEntries(next);

    await firebaseSync.upsertEntry(entry);
    setPendingCount(getPendingCount());
  };

  const handleClearDay = async (dateKey: string) => {
    const next = { ...entries };
    delete next[dateKey];
    setEntries(next);
    saveLocalEntries(next);

    await firebaseSync.deleteEntry(dateKey);
    setPendingCount(getPendingCount());
  };

  const handleUpdateMoods = async (nextMoods: MoodDefinition[]) => {
    setMoods(nextMoods);
    saveLocalMoods(nextMoods);
    await firebaseSync.saveMoods(nextMoods);
  };

  const handleUpdateTasks = async (nextTasks: TaskItem[]) => {
    setTasks(nextTasks);
    saveLocalTasks(nextTasks);
    await firebaseSync.saveTasks(nextTasks);
  };

  const handleUpdateGoals = async (nextGoals: GoalItem[]) => {
    setGoals(nextGoals);
    saveLocalGoals(nextGoals);
    await firebaseSync.saveGoals(nextGoals);
  };

  const handleUpdateTrackers = async (nextTrackers: TrackItem[]) => {
    setTrackers(nextTrackers);
    saveLocalTrackers(nextTrackers);
    await firebaseSync.saveTrackers(nextTrackers);
  };

  const handleUpdateSettings = (nextSettings: AppSettings) => {
    setSettings(nextSettings);
    saveLocalSettings(nextSettings);
  };

  const handleImportEntries = async (imported: Record<string, DayEntry>) => {
    const merged = { ...entries, ...imported };
    setEntries(merged);
    saveLocalEntries(merged);
    for (const entry of Object.values(imported)) {
      await firebaseSync.upsertEntry(entry);
    }
    setPendingCount(getPendingCount());
  };

  const handleSyncNow = async () => {
    if (!firebaseSync.isConfigured()) {
      setSyncState('local-only');
      setSyncMessage('Add Firebase config in Settings to sync');
      return;
    }
    if (!navigator.onLine) {
      setSyncState('offline');
      setSyncMessage('No internet — saved locally');
      return;
    }
    setSyncState('syncing');
    setSyncMessage('Syncing...');
    await firebaseSync.flushPending();
    setPendingCount(getPendingCount());
    setSyncState('synced');
    setSyncMessage('Synced with Firebase');
  };

  const handleFullReset = async () => {
    soundEngine.playClear();
    await firebaseSync.disconnect();
    clearAllLocalData();
    setEntries({});
    setMoods(DEFAULT_MOODS);
    setTasks([]);
    setGoals(DEFAULT_GOALS);
    setTrackers(DEFAULT_TRACKERS);
    setSettings(DEFAULT_SETTINGS);
    setPendingCount(0);
    setSyncState(navigator.onLine ? 'local-only' : 'offline');
    setSyncMessage('Local offline storage active');
  };

  const sfxMuted = !settings.hoverSfx && !settings.clickSfx;
  const handleToggleMute = () => {
    const nextMuted = !sfxMuted;
    handleUpdateSettings({
      ...settings,
      hoverSfx: !nextMuted,
      clickSfx: !nextMuted,
    });
  };

  return (
    <AeroWindowFrame
      activeTab={activeTab}
      onTabChange={setActiveTab}
      displayMode={settings.displayMode}
      wallpaper={settings.wallpaper}
      syncState={syncState}
      syncMessage={syncMessage}
      pendingCount={pendingCount}
      totalLogged={Object.keys(entries).length}
      sfxMuted={sfxMuted}
      onToggleMute={handleToggleMute}
      appVersion={__APP_VERSION__}
      hasUpdate={Boolean(updateInfo?.hasUpdate) || previewUpdateBtn}
      onOpenUpdate={handleOpenUpdateModal}
    >
      {activeTab === 'grid' && (
        <YearGridPage
          year={year}
          onYearChange={setYear}
          entries={entries}
          moods={moods}
          showNumbers={settings.showGridNumbers}
          onToggleNumbers={() =>
            handleUpdateSettings({ ...settings, showGridNumbers: !settings.showGridNumbers })
          }
          onSelectDay={setEditingDateKey}
        />
      )}

      {activeTab === 'tasks' && (
        <TasksPage
          tasks={tasks}
          onUpdateTasks={handleUpdateTasks}
        />
      )}

      {activeTab === 'track' && (
        <TrackPage
          trackers={trackers}
          onUpdateTrackers={handleUpdateTrackers}
        />
      )}

      {activeTab === 'goals' && (
        <GoalsPage
          goals={goals}
          onUpdateGoals={handleUpdateGoals}
        />
      )}

      {activeTab === 'dashboard' && (
        <DashboardPage
          year={year}
          entries={entries}
          moods={moods}
          onSelectDay={setEditingDateKey}
        />
      )}

      {activeTab === 'settings' && (
        <SettingsPage
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          moods={moods}
          onUpdateMoods={handleUpdateMoods}
          entries={entries}
          onImportEntries={handleImportEntries}
          syncState={syncState}
          syncMessage={syncMessage}
          onSyncNow={handleSyncNow}
          onFullReset={handleFullReset}
          updateInfo={updateInfo}
          checkingUpdate={checkingUpdate}
          onCheckUpdate={handleCheckUpdate}
          onOpenUpdate={handleOpenUpdateModal}
          previewUpdateBtn={previewUpdateBtn}
          onTogglePreviewUpdate={() => setPreviewUpdateBtn((v) => !v)}
        />
      )}

      {editingDateKey && (
        <DayEditorModal
          dateKey={editingDateKey}
          entry={entries[editingDateKey]}
          entries={entries}
          moods={moods}
          displayMode={settings.displayMode}
          onSave={handleSaveDay}
          onClear={handleClearDay}
          onClose={() => setEditingDateKey(null)}
        />
      )}

      {showUpdateModal && (
        <UpdateConfirmModal
          updateInfo={updateInfo}
          installing={installingUpdate}
          progressPercent={updateProgress.percent}
          progressStatus={updateProgress.status}
          errorMsg={updateError}
          onConfirm={handleConfirmInstallUpdate}
          onClose={() => setShowUpdateModal(false)}
        />
      )}
    </AeroWindowFrame>
  );
}

export default App;
