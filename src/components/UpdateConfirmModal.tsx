import React from 'react';
import { ArrowUpCircle, X } from 'lucide-react';
import type { UpdateCheckResult } from '../services/updateService';
import { soundEngine } from '../utils/soundEngine';

interface UpdateConfirmModalProps {
  updateInfo: UpdateCheckResult | null;
  installing: boolean;
  progressPercent: number;
  progressStatus: string;
  errorMsg: string | null;
  onConfirm: () => void;
  onClose: () => void;
}

export const UpdateConfirmModal: React.FC<UpdateConfirmModalProps> = ({
  updateInfo,
  installing,
  progressPercent,
  progressStatus,
  errorMsg,
  onConfirm,
  onClose,
}) => {
  const currentVersion = updateInfo?.currentVersion ?? __APP_VERSION__;
  const latestVersion = updateInfo?.latestVersion ?? __APP_VERSION__;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 90,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        background: 'rgba(6, 18, 34, 0.55)',
        backdropFilter: 'blur(6px)',
      }}
      onClick={() => {
        if (!installing) onClose();
      }}
    >
      <div
        className="aero-panel"
        style={{
          width: 'min(440px, 100%)',
          padding: '18px 20px',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <h2 style={{ margin: 0, fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}>
            <ArrowUpCircle size={18} />
            <span>Update Life Tracker</span>
          </h2>
          {!installing && (
            <button
              type="button"
              className="aero-btn"
              style={{ padding: '4px 7px' }}
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <p style={{ margin: 0, fontSize: 13.5, lineHeight: 1.5 }}>
          A new update is ready (<strong>v{currentVersion}</strong> → <strong>v{latestVersion}</strong>).
          Do you want to download the update and restart the application?
        </p>

        {updateInfo?.latestCommitMessage && (
          <div
            className="muted-label"
            style={{
              fontSize: 12,
              padding: '7px 10px',
              borderRadius: 8,
              background: 'rgba(255,255,255,0.12)',
            }}
          >
            Latest change: {updateInfo.latestCommitMessage}
          </div>
        )}

        <p className="muted-label" style={{ margin: 0, fontSize: 12 }}>
          Your saved days, tasks, goals, and trackers will remain safe.
        </p>

        {installing && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600 }}>
              <span>
                {progressStatus === 'restarting'
                  ? 'Installing & restarting...'
                  : 'Downloading update...'}
              </span>
              <span>{progressPercent}%</span>
            </div>
            <div
              style={{
                height: 8,
                borderRadius: 999,
                background: 'rgba(255,255,255,0.18)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${progressPercent}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #29b6f6, #00e5ff)',
                  transition: 'width 0.15s ease',
                }}
              />
            </div>
          </div>
        )}

        {errorMsg && (
          <div style={{ fontSize: 12.5, color: '#ef5350', fontWeight: 600 }}>
            {errorMsg}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
          {!installing && (
            <button
              type="button"
              className="aero-btn"
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            className="aero-btn aero-btn-primary"
            disabled={installing}
            onMouseEnter={() => soundEngine.playHover()}
            onClick={() => {
              soundEngine.playClick();
              onConfirm();
            }}
          >
            <ArrowUpCircle size={14} />
            <span>{installing ? 'Updating...' : 'Download & Restart'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
