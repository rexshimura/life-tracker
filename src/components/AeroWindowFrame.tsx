import React, { useEffect, useState } from 'react';
import {
  Grid3X3,
  CheckSquare,
  Clock,
  Target,
  BarChart3,
  Settings,
  Minus,
  Square,
  Copy,
  X,
  Volume2,
  VolumeX,
  ArrowUpCircle,
} from 'lucide-react';
import type { AeroWallpaper, DisplayMode, PageTab, SyncState } from '../types';
import { soundEngine } from '../utils/soundEngine';

declare global {
  interface Window {
    electronWindow?: {
      isElectron: boolean;
      minimize: () => void;
      maximize: () => void;
      close: () => void;
      openExternal?: (url: string) => void;
      installUpdate?: (downloadUrl: string) => Promise<{ ok: boolean; error?: string }>;
      onUpdateProgress?: (cb: (data: { status: string; percent: number }) => void) => () => void;
      onMaximizeChange: (cb: (isMax: boolean) => void) => () => void;
    };
  }
}

interface AeroWindowFrameProps {
  activeTab: PageTab;
  onTabChange: (tab: PageTab) => void;
  displayMode: DisplayMode;
  wallpaper: AeroWallpaper;
  syncState: SyncState;
  syncMessage: string;
  pendingCount: number;
  totalLogged: number;
  sfxMuted: boolean;
  onToggleMute: () => void;
  appVersion: string;
  hasUpdate: boolean;
  onOpenUpdate: () => void;
  children: React.ReactNode;
}

export const AeroWindowFrame: React.FC<AeroWindowFrameProps> = ({
  activeTab,
  onTabChange,
  displayMode,
  wallpaper,
  syncState,
  syncMessage,
  pendingCount,
  totalLogged,
  sfxMuted,
  onToggleMute,
  appVersion,
  hasUpdate,
  onOpenUpdate,
  children,
}) => {
  const [isMaximized, setIsMaximized] = useState(false);
  const isElectron = Boolean(window.electronWindow?.isElectron);

  useEffect(() => {
    if (!window.electronWindow?.onMaximizeChange) return;
    return window.electronWindow.onMaximizeChange(setIsMaximized);
  }, []);

  const navItems: { id: PageTab; label: string; icon: React.ReactNode }[] = [
    { id: 'grid', label: 'Life Grid', icon: <Grid3X3 size={15} /> },
    { id: 'tasks', label: 'Tasks', icon: <CheckSquare size={15} /> },
    { id: 'track', label: 'Track', icon: <Clock size={15} /> },
    { id: 'goals', label: 'Goals', icon: <Target size={15} /> },
    { id: 'dashboard', label: 'Dashboard', icon: <BarChart3 size={15} /> },
    { id: 'settings', label: 'Settings', icon: <Settings size={15} /> },
  ];

  return (
    <div className={`aero-shell theme-${displayMode} wallpaper-${wallpaper}`}>
      {/* Windows 7 / Vista Aero Titlebar */}
      <header className="aero-titlebar">
        <div className="aero-brand">
          <img
            src="./app-icon.png"
            alt="Life Tracker"
            width={34}
            height={34}
            draggable={false}
            style={{ width: 34, height: 34, objectFit: 'contain', display: 'block' }}
          />
          <span>Life Tracker</span>
        </div>

        <nav className="aero-nav-tabs">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`aero-tab-btn ${activeTab === item.id ? 'active' : ''}`}
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playClick();
                onTabChange(item.id);
              }}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="aero-win-controls">
          {isElectron && (
            <>
              <button
                type="button"
                className="aero-win-btn"
                title="Minimize"
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick();
                  window.electronWindow?.minimize();
                }}
              >
                <Minus size={13} />
              </button>
              <button
                type="button"
                className="aero-win-btn"
                title={isMaximized ? 'Restore' : 'Maximize'}
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick();
                  window.electronWindow?.maximize();
                }}
              >
                {isMaximized ? <Copy size={12} /> : <Square size={12} />}
              </button>
              <button
                type="button"
                className="aero-win-btn close"
                title="Close"
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick();
                  window.electronWindow?.close();
                }}
              >
                <X size={14} />
              </button>
            </>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="aero-main">{children}</main>

      {/* Aero Status Bar */}
      <footer className="aero-statusbar">
        <div className="status-pill">
          <span className={`status-dot ${syncState}`} />
          <span>{syncMessage}</span>
          {pendingCount > 0 && (
            <span style={{ opacity: 0.78 }}>({pendingCount} pending upload)</span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {hasUpdate && (
            <button
              type="button"
              className="aero-btn aero-btn-primary"
              style={{ padding: '2px 10px', fontSize: 11.5 }}
              title="A new update is available on GitHub"
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playClick();
                onOpenUpdate();
              }}
            >
              <ArrowUpCircle size={13} />
              <span>Update Available</span>
            </button>
          )}
          <span style={{ opacity: 0.78, fontSize: 11.5, fontWeight: 600 }}>v{appVersion}</span>
          <span style={{ fontWeight: 600 }}>{totalLogged} days logged</span>
          <button
            type="button"
            className="aero-btn"
            style={{ padding: '2px 9px', fontSize: 11.5 }}
            onMouseEnter={() => soundEngine.playHover()}
            onClick={() => {
              onToggleMute();
              if (sfxMuted) soundEngine.playClick();
            }}
          >
            {sfxMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
            <span>{sfxMuted ? 'SFX Off' : 'SFX On'}</span>
          </button>
        </div>
      </footer>
    </div>
  );
};
