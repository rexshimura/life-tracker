import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Flag,
  Plus,
  Trash2,
} from 'lucide-react';
import type { TaskItem } from '../types';
import {
  MONTH_NAMES,
  WEEKDAY_NAMES,
  formatReadableDate,
  getTodayKey,
  getWeekDates,
  toDateKey,
} from '../utils/dateUtils';
import { soundEngine } from '../utils/soundEngine';

interface TasksPageProps {
  tasks: TaskItem[];
  onUpdateTasks: (next: TaskItem[]) => void;
}

type TaskScope = 'today' | 'week';

interface ProgressRingProps {
  percent: number;
  done: number;
  total: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  label?: string;
}

const ProgressRing: React.FC<ProgressRingProps> = ({
  percent,
  done,
  total,
  size = 94,
  strokeWidth = 10,
  color = '#29b6f6',
  label,
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke="rgba(125, 165, 205, 0.2)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={percent === 100 && total > 0 ? '#2ecc71' : color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{
              transition: 'stroke-dashoffset 0.35s cubic-bezier(0.22, 1, 0.36, 1), stroke 0.25s ease',
              filter: `drop-shadow(0 0 6px ${percent === 100 && total > 0 ? 'rgba(46, 204, 113, 0.5)' : 'rgba(41, 182, 246, 0.45)'})`,
            }}
          />
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            lineHeight: 1.1,
          }}
        >
          <span style={{ fontSize: size > 120 ? 28 : 16, fontWeight: 800, color: 'var(--aero-text)' }}>
            {percent}%
          </span>
          <span style={{ fontSize: size > 120 ? 12 : 10, fontWeight: 600, color: 'var(--aero-text-muted)' }}>
            {done}/{total}
          </span>
        </div>
      </div>
      {label && (
        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--aero-text)' }}>{label}</span>
      )}
    </div>
  );
};

export const TasksPage: React.FC<TasksPageProps> = ({ tasks, onUpdateTasks }) => {
  const [scope, setScope] = useState<TaskScope>('today');
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  const [newTitle, setNewTitle] = useState<string>('');
  const [weekInputs, setWeekInputs] = useState<Record<string, string>>({});
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverDate, setDragOverDate] = useState<string | null>(null);
  const weekGridRef = useRef<HTMLDivElement | null>(null);
  const todayColRef = useRef<HTMLElement | null>(null);

  const todayKey = getTodayKey();
  const weekDates = useMemo(() => getWeekDates(anchorDate), [anchorDate]);

  useEffect(() => {
    if (scope === 'week' && todayColRef.current && weekGridRef.current) {
      todayColRef.current.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
    }
  }, [scope, anchorDate]);

  const activeDateKey = useMemo(
    () => toDateKey(anchorDate.getFullYear(), anchorDate.getMonth(), anchorDate.getDate()),
    [anchorDate]
  );

  const periodLabel = useMemo(() => {
    if (scope === 'today') {
      return formatReadableDate(activeDateKey);
    }
    const first = weekDates[0];
    const last = weekDates[6];
    return `${MONTH_NAMES[first.monthIndex]} ${first.day} – ${MONTH_NAMES[last.monthIndex]} ${last.day}, ${last.year}`;
  }, [scope, activeDateKey, weekDates]);

  const handlePrev = () => {
    soundEngine.playClick();
    const next = new Date(anchorDate);
    next.setDate(next.getDate() - (scope === 'today' ? 1 : 7));
    setAnchorDate(next);
  };

  const handleNext = () => {
    soundEngine.playClick();
    const next = new Date(anchorDate);
    next.setDate(next.getDate() + (scope === 'today' ? 1 : 7));
    setAnchorDate(next);
  };

  const handleAddForDate = (dateKey: string, rawTitle: string, kind: 'task' | 'goal') => {
    const title = rawTitle.trim();
    if (!title) return;

    soundEngine.playClick();
    const item: TaskItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      completed: false,
      kind,
      scope: 'today',
      dateKey,
      createdAt: Date.now(),
    };
    onUpdateTasks([item, ...tasks]);
  };

  const handleToggle = (id: string) => {
    const target = tasks.find((t) => t.id === id);
    if (target && !target.completed) {
      soundEngine.playSave();
    } else {
      soundEngine.playClick();
    }
    onUpdateTasks(
      tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const handleRemove = (id: string) => {
    soundEngine.playClear();
    onUpdateTasks(tasks.filter((t) => t.id !== id));
  };

  const handleMoveTaskToDate = (taskId: string, targetDateKey: string) => {
    const target = tasks.find((t) => t.id === taskId);
    if (!target || target.dateKey === targetDateKey) return;
    soundEngine.playSave();
    onUpdateTasks(
      tasks.map((t) => (t.id === taskId ? { ...t, dateKey: targetDateKey } : t))
    );
  };

  // Items for Today view (also includes any legacy 'week' items matching dateKey)
  const todayItems = useMemo(
    () => tasks.filter((t) => t.dateKey === activeDateKey),
    [tasks, activeDateKey]
  );

  const todayDone = todayItems.filter((t) => t.completed).length;
  const todayPct = todayItems.length > 0 ? Math.round((todayDone / todayItems.length) * 100) : 0;

  const renderItemCard = (item: TaskItem, compact = false) => (
    <div
      key={item.id}
      draggable={compact}
      onDragStart={(e) => {
        if (!compact) return;
        setDraggingId(item.id);
        e.dataTransfer.setData('text/plain', item.id);
        e.dataTransfer.effectAllowed = 'move';
      }}
      onDragEnd={() => {
        setDraggingId(null);
        setDragOverDate(null);
      }}
      className="note-feed-item"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: compact ? 6 : 10,
        padding: compact ? '6px 7px' : '8px 10px',
        opacity: draggingId === item.id ? 0.45 : item.completed ? 0.7 : 1,
        cursor: compact ? 'grab' : 'default',
      }}
    >
      <button
        type="button"
        onMouseEnter={() => soundEngine.playHover()}
        onClick={() => handleToggle(item.id)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: compact ? 6 : 9,
          flex: 1,
          minWidth: 0,
          background: 'transparent',
          border: 'none',
          padding: 0,
          cursor: 'pointer',
          textAlign: 'left',
          color: 'var(--aero-text)',
          fontFamily: 'var(--aero-font)',
          fontSize: compact ? 11.5 : 13,
          fontWeight: 600,
        }}
      >
        <span
          style={{
            width: compact ? 15 : 18,
            height: compact ? 15 : 18,
            borderRadius: 4,
            border: item.completed
              ? '1px solid #2ecc71'
              : item.kind === 'goal'
                ? '1px solid #ffb74d'
                : '1px solid rgba(125, 165, 205, 0.45)',
            background: item.completed
              ? 'linear-gradient(180deg, #52e38f 0%, #27ae60 100%)'
              : 'rgba(125, 165, 205, 0.14)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ffffff',
            flexShrink: 0,
          }}
        >
          {item.completed && <Check size={compact ? 10 : 12} strokeWidth={3} />}
        </span>
        <span
          style={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: compact ? 'nowrap' : 'normal',
            textDecoration: item.completed ? 'line-through' : 'none',
            opacity: item.completed ? 0.75 : 1,
          }}
          title={item.title}
        >
          {item.kind === 'goal' && <Flag size={compact ? 10 : 12} color="#ffb74d" style={{ marginRight: 4, verticalAlign: 'middle' }} />}
          {item.title}
        </span>
      </button>

      <button
        type="button"
        className="aero-btn"
        style={{ padding: compact ? '2px 5px' : '3px 7px', fontSize: 11, flexShrink: 0 }}
        title="Remove"
        onMouseEnter={() => soundEngine.playHover()}
        onClick={() => handleRemove(item.id)}
      >
        <Trash2 size={compact ? 11 : 13} />
      </button>
    </div>
  );

  return (
    <>
      {/* Toolbar: By Today | By Week */}
      <section className="aero-panel grid-toolbar" style={{ padding: '10px 14px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'flex', gap: 4 }}>
            <button
              type="button"
              className={`aero-btn ${scope === 'today' ? 'aero-btn-primary' : ''}`}
              style={{ padding: '5px 12px', fontSize: 12.5 }}
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playClick();
                setScope('today');
              }}
            >
              By Today
            </button>
            <button
              type="button"
              className={`aero-btn ${scope === 'week' ? 'aero-btn-primary' : ''}`}
              style={{ padding: '5px 12px', fontSize: 12.5 }}
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playClick();
                setScope('week');
              }}
            >
              By Week
            </button>
          </div>

          <div className="year-switcher">
            <button
              type="button"
              className="aero-btn"
              onMouseEnter={() => soundEngine.playHover()}
              onClick={handlePrev}
            >
              <ChevronLeft size={16} />
            </button>
            <span className="year-title" style={{ minWidth: 230, fontSize: 15 }}>
              {periodLabel}
            </span>
            <button
              type="button"
              className="aero-btn"
              onMouseEnter={() => soundEngine.playHover()}
              onClick={handleNext}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <button
          type="button"
          className="aero-btn"
          style={{ padding: '5px 10px', fontSize: 12 }}
          onMouseEnter={() => soundEngine.playHover()}
          onClick={() => {
            soundEngine.playClick();
            setAnchorDate(new Date());
          }}
        >
          Jump to Today
        </button>
      </section>

      {/* TODAY VIEW: Circle on Left, Tasks & Goals on Right */}
      {scope === 'today' && (
        <div className="tasks-today-layout">
          {/* Left: Big Progress Circle */}
          <section
            className="aero-panel"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 14,
              padding: '24px 18px',
            }}
          >
            <ProgressRing
              percent={todayPct}
              done={todayDone}
              total={todayItems.length}
              size={190}
              strokeWidth={16}
              color="#29b6f6"
              label="Today's Tasks"
            />
          </section>

          {/* Right: Add + List of Tasks */}
          <section className="aero-panel" style={{ display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0 }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <input
                type="text"
                className="aero-input"
                style={{ flex: 1, minWidth: 180 }}
                placeholder="Add a task for today..."
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddForDate(activeDateKey, newTitle, 'task');
                    setNewTitle('');
                  }
                }}
              />
              <button
                type="button"
                className="aero-btn aero-btn-primary"
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  handleAddForDate(activeDateKey, newTitle, 'task');
                  setNewTitle('');
                }}
              >
                <Plus size={14} /> Add Task
              </button>
            </div>

            {todayItems.length === 0 ? (
              <div style={{ opacity: 0.68, fontSize: 13, padding: '32px 0', textAlign: 'center' }}>
                No tasks for this day yet. Add one above!
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7, overflowY: 'auto', paddingRight: 4 }}>
                {todayItems.map((item) => renderItemCard(item, false))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* WEEK VIEW: 7 Columns (1 Circle per Day Column + List Below) */}
      {scope === 'week' && (
        <div className="tasks-week-grid" ref={weekGridRef}>
          {weekDates.map((d, idx) => {
            const dayItems = tasks.filter((t) => t.dateKey === d.dateKey);
            const doneCount = dayItems.filter((t) => t.completed).length;
            const pct = dayItems.length > 0 ? Math.round((doneCount / dayItems.length) * 100) : 0;
            const isToday = d.dateKey === todayKey;
            const isPast = d.dateKey < todayKey;
            const inputVal = weekInputs[d.dateKey] ?? '';

            return (
              <section
                key={d.dateKey}
                ref={isToday ? todayColRef : undefined}
                className={`aero-panel tasks-day-column ${isToday ? 'is-today' : ''} ${isPast ? 'is-past' : ''} ${dragOverDate === d.dateKey ? 'drag-over' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverDate !== d.dateKey) {
                    setDragOverDate(d.dateKey);
                  }
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                    setDragOverDate((cur) => (cur === d.dateKey ? null : cur));
                  }
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const droppedId = e.dataTransfer.getData('text/plain') || draggingId;
                  setDragOverDate(null);
                  setDraggingId(null);
                  if (droppedId) {
                    handleMoveTaskToDate(droppedId, d.dateKey);
                  }
                }}
              >
                {/* Circle on top of column */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--aero-text)' }}>
                    {WEEKDAY_NAMES[idx]} {d.day}
                  </div>
                  <ProgressRing
                    percent={pct}
                    done={doneCount}
                    total={dayItems.length}
                    size={86}
                    strokeWidth={8}
                    color="#29b6f6"
                  />
                </div>

                {/* Quick Add Input */}
                <div style={{ display: 'flex', gap: 4 }}>
                  <input
                    type="text"
                    className="aero-input"
                    style={{ padding: '4px 7px', fontSize: 11.5 }}
                    placeholder="Add task..."
                    value={inputVal}
                    onChange={(e) =>
                      setWeekInputs((prev) => ({ ...prev, [d.dateKey]: e.target.value }))
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddForDate(d.dateKey, inputVal, 'task');
                        setWeekInputs((prev) => ({ ...prev, [d.dateKey]: '' }));
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="aero-btn"
                    style={{ padding: '4px 6px', fontSize: 11 }}
                    title="Add task"
                    onClick={() => {
                      handleAddForDate(d.dateKey, inputVal, 'task');
                      setWeekInputs((prev) => ({ ...prev, [d.dateKey]: '' }));
                    }}
                  >
                    <Plus size={11} />
                  </button>
                </div>

                {/* Day Tasks & Goals List Below */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5, overflowY: 'auto', flex: 1 }}>
                  {dayItems.length === 0 ? (
                    <div style={{ fontSize: 11, opacity: 0.55, textAlign: 'center', paddingTop: 10 }}>
                      Empty
                    </div>
                  ) : (
                    dayItems.map((item) => renderItemCard(item, true))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </>
  );
};
