import React, { useState } from 'react';
import { ArrowUpCircle, Cloud, Download, RefreshCw, RotateCcw, Trash2, Upload } from 'lucide-react';
import type { UpdateCheckResult } from '../services/updateService';
import {
  DEFAULT_MOODS,
  type AeroWallpaper,
  type AppSettings,
  type DayEntry,
  type DisplayMode,
  type FirebaseWebConfig,
  type MoodDefinition,
  type SyncState,
} from '../types';
import { soundEngine } from '../utils/soundEngine';
import { MoodIcon } from './MoodIcon';

interface SettingsPageProps {
  settings: AppSettings;
  onUpdateSettings: (next: AppSettings) => void;
  moods: MoodDefinition[];
  onUpdateMoods: (next: MoodDefinition[]) => void;
  entries: Record<string, DayEntry>;
  onImportEntries: (imported: Record<string, DayEntry>) => void;
  syncState: SyncState;
  syncMessage: string;
  onSyncNow: () => void;
  onFullReset: () => void;
  updateInfo: UpdateCheckResult | null;
  checkingUpdate: boolean;
  onCheckUpdate: () => void;
  onOpenUpdate: () => void;
  previewUpdateBtn: boolean;
  onTogglePreviewUpdate: () => void;
}

const DISPLAY_MODES: { id: DisplayMode; label: string }[] = [
  { id: 'light', label: 'Light' },
  { id: 'default', label: 'Default' },
  { id: 'dark', label: 'Dark' },
];

const AERO_WALLPAPERS: { id: AeroWallpaper; label: string }[] = [
  { id: 'aero-sky', label: 'Windows 7 Sky' },
  { id: 'aqua-bubbles', label: 'Aqua Bubbles' },
  { id: 'emerald-aurora', label: 'Emerald Aurora' },
  { id: 'vista-night', label: 'Vista Deep Blue' },
];

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  onUpdateSettings,
  moods,
  onUpdateMoods,
  entries,
  onImportEntries,
  syncState,
  syncMessage,
  onSyncNow,
  onFullReset,
  updateInfo,
  checkingUpdate,
  onCheckUpdate,
  onOpenUpdate,
  previewUpdateBtn,
  onTogglePreviewUpdate,
}) => {
  const [configText, setConfigText] = useState<string>(() =>
    settings.firebaseConfig ? JSON.stringify(settings.firebaseConfig, null, 2) : ''
  );
  const [configError, setConfigError] = useState<string>('');
  const [savedBanner, setSavedBanner] = useState<string>('');
  const [confirmReset, setConfirmReset] = useState<boolean>(false);

  const handleSaveFirebase = () => {
    setConfigError('');
    setSavedBanner('');
    if (!configText.trim()) {
      soundEngine.playSave();
      onUpdateSettings({ ...settings, firebaseConfig: null });
      setSavedBanner('Switched to Local-Only Offline mode.');
      return;
    }

    try {
      // Allow pasting either raw JSON or JS object snippet from Firebase Console
      const cleaned = configText
        .replace(/const\s+\w+\s*=\s*/, '')
        .replace(/;$/, '')
        .replace(/([{,]\s*)([a-zA-Z0-9_]+)\s*:/g, '$1"$2":')
        .replace(/'/g, '"');
      const parsed = JSON.parse(cleaned) as FirebaseWebConfig;
      if (!parsed.apiKey || !parsed.projectId) {
        setConfigError('Config must include at least apiKey and projectId.');
        return;
      }
      soundEngine.playSave();
      onUpdateSettings({ ...settings, firebaseConfig: parsed });
      setConfigText(JSON.stringify(parsed, null, 2));
      setSavedBanner('Firebase config saved! Connecting...');
    } catch {
      setConfigError('Could not parse Firebase config. Paste the JSON object from Firebase Console.');
    }
  };

  const handleExport = () => {
    soundEngine.playClick();
    const payload = JSON.stringify({ moods, entries }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `life-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as {
          entries?: Record<string, DayEntry>;
          moods?: MoodDefinition[];
        };
        if (parsed.entries) onImportEntries(parsed.entries);
        if (Array.isArray(parsed.moods) && parsed.moods.length > 0) onUpdateMoods(parsed.moods);
        soundEngine.playSave();
        setSavedBanner('Backup imported successfully!');
      } catch {
        setConfigError('Invalid backup JSON file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 12 }}>
      {/* Frutiger Aero Theme, Display, Wallpaper & SFX */}
      <section className="aero-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ fontWeight: 700, fontSize: 15 }}>Frutiger Aero & Sound Effects</div>

        <div>
          <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>Display</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
            {DISPLAY_MODES.map((mode) => (
              <button
                key={mode.id}
                type="button"
                className={`aero-btn ${settings.displayMode === mode.id ? 'aero-btn-primary' : ''}`}
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick();
                  onUpdateSettings({ ...settings, displayMode: mode.id });
                }}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>Aero Wallpaper</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            {AERO_WALLPAPERS.map((wp) => (
              <button
                key={wp.id}
                type="button"
                className={`aero-btn ${settings.wallpaper === wp.id ? 'aero-btn-primary' : ''}`}
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick();
                  onUpdateSettings({ ...settings, wallpaper: wp.id });
                }}
              >
                {wp.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={settings.hoverSfx}
              onChange={(e) => {
                onUpdateSettings({ ...settings, hoverSfx: e.target.checked });
              }}
            />
            Hover Tick SFX
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={settings.clickSfx}
              onChange={(e) => {
                onUpdateSettings({ ...settings, clickSfx: e.target.checked });
              }}
            />
            Click & Save SFX
          </label>
        </div>

        <div>
          <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 4 }}>
            SFX Volume: {Math.round(settings.sfxVolume * 100)}%
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.sfxVolume}
            onChange={(e) => onUpdateSettings({ ...settings, sfxVolume: Number(e.target.value) })}
            style={{ width: '100%' }}
          />
        </div>

        {/* Mood Palette Editor */}
        <div style={{ borderTop: '1px solid rgba(30,80,125,0.2)', paddingTop: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontWeight: 700, fontSize: 14 }}>Mood Colors & Labels</span>
            <button
              type="button"
              className="aero-btn"
              style={{ padding: '3px 9px', fontSize: 11.5 }}
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playClick();
                onUpdateMoods(DEFAULT_MOODS);
              }}
            >
              <RotateCcw size={12} /> Reset
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {moods.map((m, idx) => (
              <div key={m.id} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <MoodIcon mood={m} size={26} />
                  <input
                    type="color"
                    value={m.color}
                    onChange={(e) => {
                      const next = [...moods];
                      next[idx] = { ...m, color: e.target.value };
                      onUpdateMoods(next);
                    }}
                    style={{ width: 34, height: 28, border: 'none', background: 'transparent', cursor: 'pointer' }}
                  />
                  <input
                    type="text"
                    className="aero-input"
                    value={m.label}
                    onChange={(e) => {
                      const next = [...moods];
                      next[idx] = { ...m, label: e.target.value };
                      onUpdateMoods(next);
                    }}
                  />
                </div>
                <input
                  type="text"
                  className="aero-input"
                  style={{ fontSize: 11.5, padding: '5px 8px' }}
                  placeholder="Emotion tags (comma-separated)..."
                  value={(m.tags ?? []).join(', ')}
                  onChange={(e) => {
                    const next = [...moods];
                    next[idx] = {
                      ...m,
                      tags: e.target.value
                        .split(',')
                        .map((t) => t.trim())
                        .filter(Boolean),
                    };
                    onUpdateMoods(next);
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Firebase Sync & Backup */}
      <section className="aero-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: 15 }}>
            <Cloud size={17} color="#1982d8" />
            <span>Firebase Cloud Sync</span>
          </div>
          <span className="status-pill" style={{ fontSize: 12 }}>
            <span className={`status-dot ${syncState}`} />
            {syncMessage}
          </span>
        </div>

        <div style={{ fontSize: 12.5, color: 'var(--aero-text-muted)', lineHeight: 1.45 }}>
          Your days & notes always save locally so you can work <strong>100% offline</strong>. Add your Firebase Web App config below to automatically sync to Firestore whenever you have internet.
        </div>

        <div>
          <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 4 }}>Tracker Sync ID (Collection Key)</div>
          <input
            type="text"
            className="aero-input"
            value={settings.syncKey}
            onChange={(e) => onUpdateSettings({ ...settings, syncKey: e.target.value })}
            placeholder="my-life-tracker"
          />
        </div>

        <div>
          <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 4 }}>
            Firebase Web Config (JSON from Firebase Console)
          </div>
          <textarea
            className="aero-textarea"
            rows={7}
            placeholder={'{\n  "apiKey": "...",\n  "authDomain": "...",\n  "projectId": "...",\n  "appId": "..."\n}'}
            value={configText}
            onChange={(e) => setConfigText(e.target.value)}
          />
        </div>

        {configError && (
          <div style={{ color: '#e53935', fontSize: 12.5, fontWeight: 700 }}>{configError}</div>
        )}
        {savedBanner && (
          <div style={{ color: '#2e9e5b', fontSize: 12.5, fontWeight: 700 }}>{savedBanner}</div>
        )}

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="aero-btn aero-btn-primary"
            onMouseEnter={() => soundEngine.playHover()}
            onClick={handleSaveFirebase}
          >
            Save & Connect
          </button>
          <button
            type="button"
            className="aero-btn"
            onMouseEnter={() => soundEngine.playHover()}
            onClick={() => {
              soundEngine.playClick();
              onSyncNow();
            }}
          >
            <RefreshCw size={14} /> Sync Now
          </button>
        </div>

        <div style={{ borderTop: '1px solid rgba(30,80,125,0.2)', paddingTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="aero-btn"
            onMouseEnter={() => soundEngine.playHover()}
            onClick={handleExport}
          >
            <Download size={14} /> Export JSON Backup
          </button>
          <label
            className="aero-btn"
            style={{ cursor: 'pointer' }}
            onMouseEnter={() => soundEngine.playHover()}
          >
            <Upload size={14} /> Import Backup
            <input type="file" accept=".json" onChange={handleImport} style={{ display: 'none' }} />
          </label>
        </div>

        {/* Full Clean Reset */}
        <div
          style={{
            borderTop: '1px solid rgba(229, 57, 53, 0.25)',
            paddingTop: 10,
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
          }}
        >
          {!confirmReset ? (
            <button
              type="button"
              className="aero-btn aero-btn-danger"
              style={{ alignSelf: 'flex-start' }}
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playClick();
                setConfirmReset(true);
              }}
            >
              <Trash2 size={14} /> Full Clean Reset
            </button>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#ef5350' }}>
                This will wipe all logged days, notes, spending, custom moods, and settings locally. Are you sure?
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="aero-btn aero-btn-danger"
                  onMouseEnter={() => soundEngine.playHover()}
                  onClick={() => {
                    onFullReset();
                    setConfigText('');
                    setConfirmReset(false);
                    setSavedBanner('All local data and settings have been wiped clean.');
                  }}
                >
                  <Trash2 size={14} /> Confirm Full Reset
                </button>
                <button
                  type="button"
                  className="aero-btn"
                  onMouseEnter={() => soundEngine.playHover()}
                  onClick={() => {
                    soundEngine.playClick();
                    setConfirmReset(false);
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* App Version & GitHub Updates */}
      <section className="aero-panel" style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 16 }}>Life Tracker Version &amp; Updates</h2>
            <p className="muted-label" style={{ margin: '3px 0 0', fontSize: 12.5 }}>
              Current version: <strong>v{__APP_VERSION__}</strong>
              {__BUILD_COMMIT__ ? ` (${__BUILD_COMMIT__.slice(0, 7)})` : ''}
              {' • '}
              {checkingUpdate
                ? 'Checking GitHub main...'
                : updateInfo?.error
                  ? `Could not check (${updateInfo.error})`
                  : updateInfo?.hasUpdate
                    ? `Update available on GitHub (v${updateInfo.latestVersion})`
                    : 'Up to date with GitHub main'}
            </p>
            {updateInfo?.hasUpdate && updateInfo.latestCommitMessage && (
              <p className="muted-label" style={{ margin: '3px 0 0', fontSize: 12 }}>
                Latest change: {updateInfo.latestCommitMessage}
              </p>
            )}
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              className="aero-btn"
              disabled={checkingUpdate}
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playClick();
                onCheckUpdate();
              }}
            >
              <RefreshCw size={14} />
              <span>{checkingUpdate ? 'Checking...' : 'Check for Updates'}</span>
            </button>

            {(updateInfo?.hasUpdate || previewUpdateBtn) && (
              <button
                type="button"
                className="aero-btn aero-btn-primary"
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick();
                  onOpenUpdate();
                }}
              >
                <ArrowUpCircle size={14} />
                <span>Download Update</span>
              </button>
            )}
          </div>
        </div>

        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12, cursor: 'pointer', opacity: 0.85 }}>
          <input
            type="checkbox"
            checked={previewUpdateBtn}
            onChange={() => {
              soundEngine.playClick();
              onTogglePreviewUpdate();
            }}
          />
          <span>Preview "Update Available" button in bottom bar (normally hidden unless GitHub main has a new update)</span>
        </label>
      </section>
    </div>
  );
};
