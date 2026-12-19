import React, { useMemo, useState } from 'react';
import { Calendar, Clock, Pencil, Plus, Trash2, Check, X } from 'lucide-react';
import type { TrackItem, TrackLogEntry } from '../types';
import { formatShortDate, getTodayKey, toDateKey } from '../utils/dateUtils';
import { soundEngine } from '../utils/soundEngine';

interface TrackPageProps {
  trackers: TrackItem[];
  onUpdateTrackers: (next: TrackItem[]) => void;
}

function formatNum(val: number): string {
  return val.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function addScheduleDays(startDateKey: string, daysToAdd: number, weekdaysOnly: boolean): string | null {
  if (!startDateKey || daysToAdd <= 0) return null;
  const [y, m, d] = startDateKey.split('-').map(Number);
  if (!y || !m || !d) return null;

  const cursor = new Date(y, m - 1, d);
  let remaining = Math.max(1, Math.round(daysToAdd)) - 1;

  // If starting on a weekend in weekdaysOnly mode, advance to Monday first
  if (weekdaysOnly) {
    while (cursor.getDay() === 0 || cursor.getDay() === 6) {
      cursor.setDate(cursor.getDate() + 1);
    }
  }

  while (remaining > 0) {
    cursor.setDate(cursor.getDate() + 1);
    if (weekdaysOnly && (cursor.getDay() === 0 || cursor.getDay() === 6)) {
      continue;
    }
    remaining--;
  }

  return toDateKey(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
}

export const TrackPage: React.FC<TrackPageProps> = ({ trackers, onUpdateTrackers }) => {
  const todayKey = useMemo(() => getTodayKey(), []);

  // Create new tracker form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newUnit, setNewUnit] = useState('hrs');
  const [newTargetTotal, setNewTargetTotal] = useState('500');
  const [newDailyTarget, setNewDailyTarget] = useState('8');
  const [newExpectedDays, setNewExpectedDays] = useState('');
  const [newStartDate, setNewStartDate] = useState(todayKey);
  const [newWeekdaysOnly, setNewWeekdaysOnly] = useState(true);
  const [newNote, setNewNote] = useState('');

  // Edit tracker state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editUnit, setEditUnit] = useState('hrs');
  const [editTargetTotal, setEditTargetTotal] = useState('');
  const [editDailyTarget, setEditDailyTarget] = useState('');
  const [editExpectedDays, setEditExpectedDays] = useState('');
  const [editStartDate, setEditStartDate] = useState('');
  const [editWeekdaysOnly, setEditWeekdaysOnly] = useState(true);
  const [editNote, setEditNote] = useState('');

  // Per-tracker log input state
  const [logDates, setLogDates] = useState<Record<string, string>>({});
  const [logAmounts, setLogAmounts] = useState<Record<string, string>>({});
  const [logNotes, setLogNotes] = useState<Record<string, string>>({});

  const handleCreateTracker = () => {
    const title = newTitle.trim();
    if (!title) return;

    const targetTotal = Math.max(0, parseFloat(newTargetTotal) || 0);
    const dailyTarget = Math.max(0, parseFloat(newDailyTarget) || 0);
    const parsedExpected = parseFloat(newExpectedDays);
    const autoDays =
      targetTotal > 0 && dailyTarget > 0 ? Math.ceil(targetTotal / dailyTarget) : undefined;
    const expectedDays =
      !Number.isNaN(parsedExpected) && parsedExpected > 0 ? Math.round(parsedExpected) : autoDays;

    soundEngine.playSave();
    const item: TrackItem = {
      id: `track-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      unit: newUnit.trim() || 'hrs',
      targetTotal,
      dailyTarget,
      expectedDays,
      startDate: newStartDate || undefined,
      weekdaysOnly: newWeekdaysOnly,
      note: newNote.trim() || undefined,
      logs: [],
      createdAt: Date.now(),
    };

    onUpdateTrackers([...trackers, item]);
    setNewTitle('');
    setNewUnit('hrs');
    setNewTargetTotal('500');
    setNewDailyTarget('8');
    setNewExpectedDays('');
    setNewStartDate(todayKey);
    setNewWeekdaysOnly(true);
    setNewNote('');
    setShowCreateForm(false);
  };

  const startEdit = (item: TrackItem) => {
    soundEngine.playClick();
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditUnit(item.unit);
    setEditTargetTotal(String(item.targetTotal));
    setEditDailyTarget(String(item.dailyTarget));
    setEditExpectedDays(item.expectedDays !== undefined ? String(item.expectedDays) : '');
    setEditStartDate(item.startDate ?? '');
    setEditWeekdaysOnly(item.weekdaysOnly ?? true);
    setEditNote(item.note ?? '');
  };

  const saveEdit = (id: string) => {
    const title = editTitle.trim();
    if (!title) return;

    const targetTotal = Math.max(0, parseFloat(editTargetTotal) || 0);
    const dailyTarget = Math.max(0, parseFloat(editDailyTarget) || 0);
    const parsedExpected = parseFloat(editExpectedDays);
    const autoDays =
      targetTotal > 0 && dailyTarget > 0 ? Math.ceil(targetTotal / dailyTarget) : undefined;
    const expectedDays =
      !Number.isNaN(parsedExpected) && parsedExpected > 0 ? Math.round(parsedExpected) : autoDays;

    soundEngine.playSave();
    onUpdateTrackers(
      trackers.map((t) =>
        t.id === id
          ? {
              ...t,
              title,
              unit: editUnit.trim() || 'hrs',
              targetTotal,
              dailyTarget,
              expectedDays,
              startDate: editStartDate || undefined,
              weekdaysOnly: editWeekdaysOnly,
              note: editNote.trim() || undefined,
            }
          : t
      )
    );
    setEditingId(null);
  };

  const handleDeleteTracker = (id: string) => {
    soundEngine.playClear();
    if (editingId === id) setEditingId(null);
    onUpdateTrackers(trackers.filter((t) => t.id !== id));
  };

  const handleAddLog = (tracker: TrackItem) => {
    const rawAmount = logAmounts[tracker.id] ?? String(tracker.dailyTarget || '');
    const amount = parseFloat(rawAmount);
    if (Number.isNaN(amount) || amount <= 0) return;

    const date = logDates[tracker.id] || todayKey;
    const note = (logNotes[tracker.id] ?? '').trim();

    soundEngine.playSave();
    const entry: TrackLogEntry = {
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date,
      amount,
      note: note || undefined,
      createdAt: Date.now(),
    };

    onUpdateTrackers(
      trackers.map((t) =>
        t.id === tracker.id ? { ...t, logs: [entry, ...t.logs] } : t
      )
    );

    setLogNotes((prev) => ({ ...prev, [tracker.id]: '' }));
  };

  const handleDeleteLog = (trackerId: string, logId: string) => {
    soundEngine.playClear();
    onUpdateTrackers(
      trackers.map((t) =>
        t.id === trackerId ? { ...t, logs: t.logs.filter((l) => l.id !== logId) } : t
      )
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Header Panel */}
      <section className="aero-panel" style={{ padding: '14px 16px' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: 19, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Clock size={19} />
              <span>Track</span>
            </h1>
            <p className="muted-label" style={{ margin: '3px 0 0', fontSize: 12.5 }}>
              Create custom trackers like OJT Hours, set daily pace, expected days, start date, and log daily progress.
            </p>
          </div>

          <button
            type="button"
            className={`aero-btn ${showCreateForm ? '' : 'aero-btn-primary'}`}
            onMouseEnter={() => soundEngine.playHover()}
            onClick={() => {
              soundEngine.playClick();
              setShowCreateForm((v) => !v);
            }}
          >
            {showCreateForm ? <X size={14} /> : <Plus size={14} />}
            <span>{showCreateForm ? 'Cancel' : 'New Tracker'}</span>
          </button>
        </div>

        {showCreateForm && (
          <div
            style={{
              marginTop: 14,
              paddingTop: 14,
              borderTop: '1px solid rgba(255,255,255,0.28)',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ flex: 2, minWidth: 190 }}>
                <label className="muted-label" style={{ display: 'block', fontSize: 11, marginBottom: 4 }}>
                  What are you tracking?
                </label>
                <input
                  type="text"
                  className="aero-input"
                  style={{ width: '100%', padding: '6px 9px', fontSize: 12.5 }}
                  placeholder="e.g. OJT Hours, Study Hours, Practice..."
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                />
              </div>

              <div style={{ width: 90 }}>
                <label className="muted-label" style={{ display: 'block', fontSize: 11, marginBottom: 4 }}>
                  Unit
                </label>
                <input
                  type="text"
                  className="aero-input"
                  style={{ width: '100%', padding: '6px 9px', fontSize: 12.5 }}
                  placeholder="hrs"
                  value={newUnit}
                  onChange={(e) => setNewUnit(e.target.value)}
                />
              </div>

              <div style={{ width: 120 }}>
                <label className="muted-label" style={{ display: 'block', fontSize: 11, marginBottom: 4 }}>
                  Total Needed
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  className="aero-input"
                  style={{ width: '100%', padding: '6px 9px', fontSize: 12.5 }}
                  placeholder="500"
                  value={newTargetTotal}
                  onChange={(e) => setNewTargetTotal(e.target.value)}
                />
              </div>

              <div style={{ width: 120 }}>
                <label className="muted-label" style={{ display: 'block', fontSize: 11, marginBottom: 4 }}>
                  Per Day
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  className="aero-input"
                  style={{ width: '100%', padding: '6px 9px', fontSize: 12.5 }}
                  placeholder="8"
                  value={newDailyTarget}
                  onChange={(e) => setNewDailyTarget(e.target.value)}
                />
              </div>

              <div style={{ width: 125 }}>
                <label className="muted-label" style={{ display: 'block', fontSize: 11, marginBottom: 4 }}>
                  Expected Days
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  className="aero-input"
                  style={{ width: '100%', padding: '6px 9px', fontSize: 12.5 }}
                  placeholder="Auto"
                  value={newExpectedDays}
                  onChange={(e) => setNewExpectedDays(e.target.value)}
                />
              </div>

              <div style={{ width: 145 }}>
                <label className="muted-label" style={{ display: 'block', fontSize: 11, marginBottom: 4 }}>
                  Start Date
                </label>
                <input
                  type="date"
                  className="aero-input"
                  style={{ width: '100%', padding: '5px 8px', fontSize: 12 }}
                  value={newStartDate}
                  onChange={(e) => setNewStartDate(e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
              <input
                type="text"
                className="aero-input"
                style={{ flex: 1, minWidth: 220, padding: '6px 9px', fontSize: 12 }}
                placeholder="Note (e.g. Company name, schedule, requirements...)"
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
              />

              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12,
                  cursor: 'pointer',
                  userSelect: 'none',
                }}
              >
                <input
                  type="checkbox"
                  checked={newWeekdaysOnly}
                  onChange={(e) => setNewWeekdaysOnly(e.target.checked)}
                />
                <span>Weekdays only (Mon–Fri)</span>
              </label>

              <button
                type="button"
                className="aero-btn aero-btn-primary"
                onMouseEnter={() => soundEngine.playHover()}
                onClick={handleCreateTracker}
              >
                <Plus size={14} />
                <span>Create Tracker</span>
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Tracker Cards */}
      {trackers.length === 0 ? (
        <section className="aero-panel" style={{ padding: 28, textAlign: 'center' }}>
          <p className="muted-label" style={{ margin: 0, fontSize: 13 }}>
            No trackers yet. Click <strong>New Tracker</strong> above to start tracking your OJT hours or anything else.
          </p>
        </section>
      ) : (
        trackers.map((tracker) => {
          const isEditing = editingId === tracker.id;
          const loggedTotal = tracker.logs.reduce((sum, l) => sum + l.amount, 0);
          const remaining = Math.max(0, tracker.targetTotal - loggedTotal);
          const pct =
            tracker.targetTotal > 0
              ? Math.min(100, Math.round((loggedTotal / tracker.targetTotal) * 1000) / 10)
              : 0;
          const computedExpectedDays =
            tracker.expectedDays ??
            (tracker.targetTotal > 0 && tracker.dailyTarget > 0
              ? Math.ceil(tracker.targetTotal / tracker.dailyTarget)
              : undefined);
          const daysLeft =
            tracker.dailyTarget > 0 && remaining > 0
              ? Math.ceil(remaining / tracker.dailyTarget)
              : 0;
          const estimatedEnd =
            tracker.startDate && computedExpectedDays
              ? addScheduleDays(
                  tracker.startDate,
                  computedExpectedDays,
                  tracker.weekdaysOnly ?? true
                )
              : null;

          const sortedLogs = [...tracker.logs].sort(
            (a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt
          );

          const currentLogDate = logDates[tracker.id] ?? todayKey;
          const currentLogAmount =
            logAmounts[tracker.id] ?? (tracker.dailyTarget > 0 ? String(tracker.dailyTarget) : '');
          const currentLogNote = logNotes[tracker.id] ?? '';

          return (
            <section
              key={tracker.id}
              className="aero-panel"
              style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}
            >
              {/* Card Header */}
              {isEditing ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    <div style={{ flex: 2, minWidth: 180 }}>
                      <label className="muted-label" style={{ display: 'block', fontSize: 11, marginBottom: 3 }}>
                        Tracker Name
                      </label>
                      <input
                        type="text"
                        className="aero-input"
                        style={{ width: '100%', padding: '5px 8px', fontSize: 12.5 }}
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                      />
                    </div>
                    <div style={{ width: 80 }}>
                      <label className="muted-label" style={{ display: 'block', fontSize: 11, marginBottom: 3 }}>
                        Unit
                      </label>
                      <input
                        type="text"
                        className="aero-input"
                        style={{ width: '100%', padding: '5px 8px', fontSize: 12.5 }}
                        value={editUnit}
                        onChange={(e) => setEditUnit(e.target.value)}
                      />
                    </div>
                    <div style={{ width: 110 }}>
                      <label className="muted-label" style={{ display: 'block', fontSize: 11, marginBottom: 3 }}>
                        Total Needed
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        className="aero-input"
                        style={{ width: '100%', padding: '5px 8px', fontSize: 12.5 }}
                        value={editTargetTotal}
                        onChange={(e) => setEditTargetTotal(e.target.value)}
                      />
                    </div>
                    <div style={{ width: 105 }}>
                      <label className="muted-label" style={{ display: 'block', fontSize: 11, marginBottom: 3 }}>
                        Per Day
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        className="aero-input"
                        style={{ width: '100%', padding: '5px 8px', fontSize: 12.5 }}
                        value={editDailyTarget}
                        onChange={(e) => setEditDailyTarget(e.target.value)}
                      />
                    </div>
                    <div style={{ width: 115 }}>
                      <label className="muted-label" style={{ display: 'block', fontSize: 11, marginBottom: 3 }}>
                        Expected Days
                      </label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        className="aero-input"
                        style={{ width: '100%', padding: '5px 8px', fontSize: 12.5 }}
                        placeholder="Auto"
                        value={editExpectedDays}
                        onChange={(e) => setEditExpectedDays(e.target.value)}
                      />
                    </div>
                    <div style={{ width: 140 }}>
                      <label className="muted-label" style={{ display: 'block', fontSize: 11, marginBottom: 3 }}>
                        Start Date
                      </label>
                      <input
                        type="date"
                        className="aero-input"
                        style={{ width: '100%', padding: '4px 8px', fontSize: 12 }}
                        value={editStartDate}
                        onChange={(e) => setEditStartDate(e.target.value)}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                    <input
                      type="text"
                      className="aero-input"
                      style={{ flex: 1, minWidth: 200, padding: '5px 8px', fontSize: 12 }}
                      placeholder="Note..."
                      value={editNote}
                      onChange={(e) => setEditNote(e.target.value)}
                    />
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={editWeekdaysOnly}
                        onChange={(e) => setEditWeekdaysOnly(e.target.checked)}
                      />
                      <span>Weekdays only</span>
                    </label>
                    <button
                      type="button"
                      className="aero-btn aero-btn-primary"
                      onMouseEnter={() => soundEngine.playHover()}
                      onClick={() => saveEdit(tracker.id)}
                    >
                      <Check size={14} /> Save
                    </button>
                    <button
                      type="button"
                      className="aero-btn"
                      onMouseEnter={() => soundEngine.playHover()}
                      onClick={() => {
                        soundEngine.playClick();
                        setEditingId(null);
                      }}
                    >
                      <X size={14} /> Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <h2 style={{ margin: 0, fontSize: 17 }}>{tracker.title}</h2>
                      <span
                        className="muted-label"
                        style={{
                          fontSize: 11,
                          padding: '2px 8px',
                          borderRadius: 999,
                          background: 'rgba(255,255,255,0.22)',
                          fontWeight: 600,
                        }}
                      >
                        {formatNum(loggedTotal)} / {formatNum(tracker.targetTotal)} {tracker.unit} ({pct}%)
                      </span>
                    </div>
                    {tracker.note && (
                      <p className="muted-label" style={{ margin: '4px 0 0', fontSize: 12.5 }}>
                        {tracker.note}
                      </p>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="aero-btn"
                      title="Edit tracker settings"
                      style={{ padding: '5px 8px' }}
                      onMouseEnter={() => soundEngine.playHover()}
                      onClick={() => startEdit(tracker)}
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      className="aero-btn"
                      title="Delete tracker"
                      style={{ padding: '5px 8px' }}
                      onMouseEnter={() => soundEngine.playHover()}
                      onClick={() => handleDeleteTracker(tracker.id)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              )}

              {/* Progress Bar */}
              <div
                style={{
                  height: 10,
                  borderRadius: 999,
                  background: 'rgba(255,255,255,0.2)',
                  overflow: 'hidden',
                  border: '1px solid rgba(255,255,255,0.28)',
                }}
              >
                <div
                  style={{
                    width: `${pct}%`,
                    height: '100%',
                    borderRadius: 999,
                    background:
                      pct >= 100
                        ? 'linear-gradient(90deg, #2ecc71, #00e676)'
                        : 'linear-gradient(90deg, #29b6f6, #00e5ff)',
                    transition: 'width 0.25s ease',
                  }}
                />
              </div>

              {/* Stats Grid */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
                  gap: 8,
                }}
              >
                <div
                  style={{
                    padding: '8px 10px',
                    borderRadius: 10,
                    background: 'rgba(255,255,255,0.14)',
                    border: '1px solid rgba(255,255,255,0.2)',
                  }}
                >
                  <div className="muted-label" style={{ fontSize: 11 }}>Remaining</div>
                  <div style={{ fontSize: 14, fontWeight: 700, marginTop: 2 }}>
                    {formatNum(remaining)} {tracker.unit}
                  </div>
                </div>

                <div
                  style={{
                    padding: '8px 10px',
                    borderRadius: 10,
                    background: 'rgba(255,255,255,0.14)',
                    border: '1px solid rgba(255,255,255,0.2)',
                  }}
                >
                  <div className="muted-label" style={{ fontSize: 11 }}>Daily Pace</div>
                  <div style={{ fontSize: 14, fontWeight: 700, marginTop: 2 }}>
                    {formatNum(tracker.dailyTarget)} {tracker.unit} / day
                  </div>
                </div>

                <div
                  style={{
                    padding: '8px 10px',
                    borderRadius: 10,
                    background: 'rgba(255,255,255,0.14)',
                    border: '1px solid rgba(255,255,255,0.2)',
                  }}
                >
                  <div className="muted-label" style={{ fontSize: 11 }}>Expected Days</div>
                  <div style={{ fontSize: 14, fontWeight: 700, marginTop: 2 }}>
                    {computedExpectedDays ? `${computedExpectedDays} days` : '—'}
                    {daysLeft > 0 && (
                      <span className="muted-label" style={{ fontSize: 11, fontWeight: 500, marginLeft: 5 }}>
                        ({daysLeft} left)
                      </span>
                    )}
                  </div>
                </div>

                <div
                  style={{
                    padding: '8px 10px',
                    borderRadius: 10,
                    background: 'rgba(255,255,255,0.14)',
                    border: '1px solid rgba(255,255,255,0.2)',
                  }}
                >
                  <div className="muted-label" style={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Calendar size={11} />
                    <span>Schedule</span>
                  </div>
                  <div style={{ fontSize: 12.5, fontWeight: 600, marginTop: 2 }}>
                    {tracker.startDate ? (
                      <>
                        {formatShortDate(tracker.startDate)}
                        {estimatedEnd ? ` → ${formatShortDate(estimatedEnd)}` : ''}
                      </>
                    ) : (
                      <span className="muted-label">Set start date</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Log Daily Progress Bar */}
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 8,
                  alignItems: 'center',
                  paddingTop: 6,
                  borderTop: '1px solid rgba(255,255,255,0.2)',
                }}
              >
                <input
                  type="date"
                  className="aero-input"
                  style={{ width: 140, padding: '5px 8px', fontSize: 12 }}
                  value={currentLogDate}
                  onChange={(e) =>
                    setLogDates((prev) => ({ ...prev, [tracker.id]: e.target.value }))
                  }
                />
                <input
                  type="number"
                  min="0.1"
                  step="any"
                  className="aero-input"
                  style={{ width: 95, padding: '5px 8px', fontSize: 12.5 }}
                  placeholder={tracker.unit}
                  value={currentLogAmount}
                  onChange={(e) =>
                    setLogAmounts((prev) => ({ ...prev, [tracker.id]: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddLog(tracker);
                    }
                  }}
                />
                <input
                  type="text"
                  className="aero-input"
                  style={{ flex: 1, minWidth: 180, padding: '5px 8px', fontSize: 12 }}
                  placeholder="Optional note for this session (e.g. Day 1 - Setup)..."
                  value={currentLogNote}
                  onChange={(e) =>
                    setLogNotes((prev) => ({ ...prev, [tracker.id]: e.target.value }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddLog(tracker);
                    }
                  }}
                />
                <button
                  type="button"
                  className="aero-btn aero-btn-primary"
                  onMouseEnter={() => soundEngine.playHover()}
                  onClick={() => handleAddLog(tracker)}
                >
                  <Plus size={14} />
                  <span>Log {tracker.unit}</span>
                </button>
              </div>

              {/* Logged Entries */}
              {sortedLogs.length > 0 && (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 5,
                    maxHeight: 220,
                    overflowY: 'auto',
                    paddingRight: 4,
                  }}
                >
                  {sortedLogs.map((log) => (
                    <div
                      key={log.id}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        padding: '6px 10px',
                        borderRadius: 8,
                        background: 'rgba(255,255,255,0.1)',
                        fontSize: 12.5,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 600 }}>{formatShortDate(log.date)}</span>
                        <span
                          style={{
                            padding: '1px 7px',
                            borderRadius: 999,
                            background: 'rgba(41, 182, 246, 0.25)',
                            fontWeight: 700,
                            fontSize: 11.5,
                          }}
                        >
                          +{formatNum(log.amount)} {tracker.unit}
                        </span>
                        {log.note && <span className="muted-label">{log.note}</span>}
                      </div>

                      <button
                        type="button"
                        className="aero-btn"
                        title="Remove log"
                        style={{ padding: '3px 6px' }}
                        onMouseEnter={() => soundEngine.playHover()}
                        onClick={() => handleDeleteLog(tracker.id, log.id)}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })
      )}
    </div>
  );
};
