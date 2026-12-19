import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Hash,
  PanelRightClose,
  PanelRightOpen,
  PlusCircle,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  DEFAULT_MOMENTS,
  type DayEntry,
  type GridViewMode,
  type MoodDefinition,
} from '../types';
import {
  FULL_MONTH_NAMES,
  MONTH_NAMES,
  SEASON_NAMES,
  WEEKDAY_NAMES,
  formatReadableDate,
  formatShortDate,
  getDaysInMonth,
  getFirstDayOfWeek,
  getSeasonMonths,
  getTodayKey,
  getWeekDates,
  isLeapYear,
  toDateKey,
} from '../utils/dateUtils';
import { getEntryMoodIds, getMixedMoodBackground } from '../utils/moodUtils';
import { soundEngine } from '../utils/soundEngine';
import { MoodIcon } from './MoodIcon';

interface YearGridPageProps {
  year: number;
  onYearChange: (year: number) => void;
  entries: Record<string, DayEntry>;
  moods: MoodDefinition[];
  showNumbers: boolean;
  onToggleNumbers: () => void;
  onSelectDay: (dateKey: string) => void;
}

interface HoveredInfo {
  dateKey: string;
  x: number;
  y: number;
}

const VIEW_MODES: { id: GridViewMode; label: string }[] = [
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
  { id: 'season', label: 'Season' },
  { id: 'year', label: 'Year' },
];

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2;
const ZOOM_STEP = 0.15;

function clampZoom(value: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(value * 100) / 100));
}

function getInitialSeason(monthIndex: number): number {
  if (monthIndex >= 2 && monthIndex <= 4) return 0; // Spring
  if (monthIndex >= 5 && monthIndex <= 7) return 1; // Summer
  if (monthIndex >= 8 && monthIndex <= 10) return 2; // Autumn
  return 3; // Winter
}

export const YearGridPage: React.FC<YearGridPageProps> = ({
  year,
  onYearChange,
  entries,
  moods,
  showNumbers,
  onToggleNumbers,
  onSelectDay,
}) => {
  const [viewMode, setViewMode] = useState<GridViewMode>('month');
  const [monthIndex, setMonthIndex] = useState<number>(() => new Date().getMonth());
  const [seasonIndex, setSeasonIndex] = useState<number>(() => getInitialSeason(new Date().getMonth()));
  const [weekAnchor, setWeekAnchor] = useState<Date>(() => new Date());

  const [filterMoodId, setFilterMoodId] = useState<string | null>(null);
  const [filterMomentsOnly, setFilterMomentsOnly] = useState<boolean>(false);
  const [hovered, setHovered] = useState<HoveredInfo | null>(null);
  const [gridZoom, setGridZoom] = useState<number>(1);
  const [weekStatsOpen, setWeekStatsOpen] = useState<boolean>(true);
  const gridWrapRef = useRef<HTMLDivElement | null>(null);

  const todayKey = getTodayKey();
  const todayEntry = entries[todayKey];
  const isTodayLogged = Boolean(
    todayEntry &&
      (getEntryMoodIds(todayEntry).length > 0 ||
        todayEntry.note.trim().length > 0 ||
        (todayEntry.tags?.length ?? 0) > 0 ||
        (todayEntry.moments?.length ?? 0) > 0 ||
        (todayEntry.foods?.length ?? 0) > 0 ||
        (todayEntry.watched?.length ?? 0) > 0 ||
        (todayEntry.people?.length ?? 0) > 0 ||
        (todayEntry.spending?.length ?? 0) > 0)
  );

  const moodMap = useMemo(() => {
    const map: Record<string, MoodDefinition> = {};
    moods.forEach((m) => {
      map[m.id] = m;
    });
    return map;
  }, [moods]);

  const momentMap = useMemo(() => {
    const map: Record<string, (typeof DEFAULT_MOMENTS)[number]> = {};
    DEFAULT_MOMENTS.forEach((m) => {
      map[m.id] = m;
    });
    return map;
  }, []);

  const weekDates = useMemo(() => getWeekDates(weekAnchor), [weekAnchor]);

  const handlePrevPeriod = () => {
    soundEngine.playClick();
    if (viewMode === 'year') {
      onYearChange(year - 1);
    } else if (viewMode === 'month') {
      if (monthIndex === 0) {
        onYearChange(year - 1);
        setMonthIndex(11);
      } else {
        setMonthIndex(monthIndex - 1);
      }
    } else if (viewMode === 'season') {
      if (seasonIndex === 0) {
        onYearChange(year - 1);
        setSeasonIndex(3);
      } else {
        setSeasonIndex(seasonIndex - 1);
      }
    } else {
      const next = new Date(weekAnchor);
      next.setDate(next.getDate() - 7);
      setWeekAnchor(next);
      onYearChange(next.getFullYear());
    }
  };

  const handleNextPeriod = () => {
    soundEngine.playClick();
    if (viewMode === 'year') {
      onYearChange(year + 1);
    } else if (viewMode === 'month') {
      if (monthIndex === 11) {
        onYearChange(year + 1);
        setMonthIndex(0);
      } else {
        setMonthIndex(monthIndex + 1);
      }
    } else if (viewMode === 'season') {
      if (seasonIndex === 3) {
        onYearChange(year + 1);
        setSeasonIndex(0);
      } else {
        setSeasonIndex(seasonIndex + 1);
      }
    } else {
      const next = new Date(weekAnchor);
      next.setDate(next.getDate() + 7);
      setWeekAnchor(next);
      onYearChange(next.getFullYear());
    }
  };

  const weekMonthLabel = useMemo(() => {
    const first = weekDates[0];
    const last = weekDates[6];
    if (first.year === last.year && first.monthIndex === last.monthIndex) {
      return `${FULL_MONTH_NAMES[first.monthIndex]} ${first.year}`;
    }
    if (first.year === last.year) {
      return `${FULL_MONTH_NAMES[first.monthIndex]} – ${FULL_MONTH_NAMES[last.monthIndex]} ${last.year}`;
    }
    return `${FULL_MONTH_NAMES[first.monthIndex]} ${first.year} – ${FULL_MONTH_NAMES[last.monthIndex]} ${last.year}`;
  }, [weekDates]);

  const periodTitle = useMemo(() => {
    if (viewMode === 'year') return `${year}`;
    if (viewMode === 'month') return `${FULL_MONTH_NAMES[monthIndex]} ${year}`;
    if (viewMode === 'season') return `${SEASON_NAMES[seasonIndex]} ${year}`;
    const first = weekDates[0];
    const last = weekDates[6];
    if (first.monthIndex === last.monthIndex && first.year === last.year) {
      return `${FULL_MONTH_NAMES[first.monthIndex]} ${first.day} – ${last.day}, ${last.year}`;
    }
    return `${MONTH_NAMES[first.monthIndex]} ${first.day} – ${MONTH_NAMES[last.monthIndex]} ${last.day}, ${last.year}`;
  }, [viewMode, year, monthIndex, seasonIndex, weekDates]);

  const statsTitle =
    viewMode === 'week'
      ? 'Week Stats'
      : viewMode === 'month'
        ? 'Month Stats'
        : viewMode === 'season'
          ? 'Season Stats'
          : 'Year Stats';

  const periodStats = useMemo(() => {
    const moodCounts: Record<string, number> = {};
    const spendingByLabel: Record<string, number> = {};
    const momentCounts: Record<string, number> = {};
    let daysLogged = 0;
    let notesCount = 0;
    let momentsDaysCount = 0;
    let totalSpent = 0;

    const isEntryLogged = (entry: DayEntry | undefined) =>
      Boolean(
        entry &&
          (getEntryMoodIds(entry).length > 0 ||
            (entry.note && entry.note.trim().length > 0) ||
            (entry.tags?.length ?? 0) > 0 ||
            (entry.moments?.length ?? 0) > 0 ||
            (entry.foods?.length ?? 0) > 0 ||
            (entry.watched?.length ?? 0) > 0 ||
            (entry.people?.length ?? 0) > 0 ||
            (entry.spending?.length ?? 0) > 0)
      );

    let totalPeriodDays = 7;
    let periodEntriesList: DayEntry[] = [];

    if (viewMode === 'week') {
      totalPeriodDays = 7;
      periodEntriesList = weekDates
        .map((d) => entries[d.dateKey])
        .filter((e): e is DayEntry => Boolean(e));
    } else if (viewMode === 'month') {
      totalPeriodDays = getDaysInMonth(year, monthIndex);
      const prefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}-`;
      periodEntriesList = Object.values(entries).filter((e) => e.date.startsWith(prefix));
    } else if (viewMode === 'season') {
      const seasonMonths = getSeasonMonths(year, seasonIndex);
      totalPeriodDays = seasonMonths.reduce(
        (sum, { year: sy, monthIndex: sm }) => sum + getDaysInMonth(sy, sm),
        0
      );
      const prefixes = seasonMonths.map(
        ({ year: sy, monthIndex: sm }) => `${sy}-${String(sm + 1).padStart(2, '0')}-`
      );
      periodEntriesList = Object.values(entries).filter((e) =>
        prefixes.some((p) => e.date.startsWith(p))
      );
    } else {
      totalPeriodDays = isLeapYear(year) ? 366 : 365;
      const prefix = `${year}-`;
      periodEntriesList = Object.values(entries).filter((e) => e.date.startsWith(prefix));
    }

    periodEntriesList.forEach((entry) => {
      if (isEntryLogged(entry)) daysLogged++;
      if (entry.note && entry.note.trim().length > 0) notesCount++;
      if (entry.moments && entry.moments.length > 0) momentsDaysCount++;

      getEntryMoodIds(entry).forEach((id) => {
        moodCounts[id] = (moodCounts[id] ?? 0) + 1;
      });
      entry.moments?.forEach((mId) => {
        momentCounts[mId] = (momentCounts[mId] ?? 0) + 1;
      });
      entry.spending?.forEach((s) => {
        totalSpent += s.amount;
        const key = s.label.trim();
        if (key) {
          spendingByLabel[key] = (spendingByLabel[key] ?? 0) + s.amount;
        }
      });
    });

    const dayRows =
      viewMode === 'week'
        ? weekDates.map((item, idx) => {
            const entry = entries[item.dateKey];
            const dayMoods = getEntryMoodIds(entry)
              .map((id) => moodMap[id])
              .filter((m): m is MoodDefinition => Boolean(m));
            return {
              dateKey: item.dateKey,
              label: `${WEEKDAY_NAMES[idx]} ${MONTH_NAMES[item.monthIndex]} ${item.day}`,
              dayMoods,
            };
          })
        : periodEntriesList
            .filter((e) => isEntryLogged(e))
            .sort((a, b) => b.date.localeCompare(a.date))
            .slice(0, 15)
            .map((entry) => {
              const dayMoods = getEntryMoodIds(entry)
                .map((id) => moodMap[id])
                .filter((m): m is MoodDefinition => Boolean(m));
              return {
                dateKey: entry.date,
                label: formatShortDate(entry.date),
                dayMoods,
              };
            });

    const moodBreakdown = moods
      .map((m) => ({ mood: m, count: moodCounts[m.id] ?? 0 }))
      .filter((item) => item.count > 0)
      .sort((a, b) => b.count - a.count);

    const topMood = moodBreakdown[0]?.mood ?? null;
    const topMoodCount = moodBreakdown[0]?.count ?? 0;

    const topSpending = Object.entries(spendingByLabel)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    const topMoments = Object.entries(momentCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([id, count]) => ({
        id,
        count,
        def: momentMap[id],
      }));

    return {
      totalPeriodDays,
      daysLogged,
      notesCount,
      momentsDaysCount,
      totalSpent,
      moodBreakdown,
      topMood,
      topMoodCount,
      topSpending,
      topMoments,
      dayRows,
    };
  }, [viewMode, year, monthIndex, seasonIndex, weekDates, entries, moodMap, moods, momentMap]);

  const handleZoomIn = () => {
    soundEngine.playClick();
    setGridZoom((z) => clampZoom(z + ZOOM_STEP));
  };

  const handleZoomOut = () => {
    soundEngine.playClick();
    setGridZoom((z) => clampZoom(z - ZOOM_STEP));
  };

  const handleZoomReset = () => {
    soundEngine.playClick();
    setGridZoom(1);
  };

  useEffect(() => {
    const el = gridWrapRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (e.deltaY === 0) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP;
      setGridZoom((z) => clampZoom(z + delta));
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheel);
    };
  }, []);

  const renderSquareTile = (
    dateKey: string,
    dayNum: number,
    compact = false,
    extraLabel?: string
  ) => {
    const entry = entries[dateKey];
    const entryMoodIds = getEntryMoodIds(entry);
    const tileMoods = entryMoodIds
      .map((id) => moodMap[id])
      .filter((m): m is MoodDefinition => Boolean(m));
    const mixedBg = getMixedMoodBackground(tileMoods, dateKey);
    const hasNote = Boolean(entry?.note && entry.note.trim().length > 0);
    const hasMoment = Boolean(entry?.moments && entry.moments.length > 0);
    const isToday = dateKey === todayKey;
    const dimmedByMood = Boolean(filterMoodId && !entryMoodIds.includes(filterMoodId));
    const dimmedByMoment = Boolean(filterMomentsOnly && !hasMoment);
    const dimmed = dimmedByMood || dimmedByMoment;

    const flowClass =
      tileMoods.length === 1
        ? `flow-${tileMoods[0].id}`
        : tileMoods.length >= 2
          ? `liquid-mix ${tileMoods.length >= 9 ? 'liquid-all' : ''}`
          : '';

    return (
      <button
        key={dateKey}
        type="button"
        aria-label={formatReadableDate(dateKey)}
        className={`day-tile calendar-tile ${compact ? 'compact' : ''} ${tileMoods.length > 0 ? 'colored' : ''} ${flowClass} ${isToday ? 'today' : ''} ${dimmed ? 'dimmed' : ''}`}
        style={mixedBg ? { background: mixedBg } : undefined}
        onMouseEnter={(e) => {
          soundEngine.playHover();
          setHovered({ dateKey, x: e.clientX, y: e.clientY });
        }}
        onMouseMove={(e) => {
          setHovered({ dateKey, x: e.clientX, y: e.clientY });
        }}
        onMouseLeave={() => setHovered(null)}
        onClick={() => {
          soundEngine.playClick();
          onSelectDay(dateKey);
        }}
      >
        {showNumbers && (
          <span className="tile-day-num">
            {extraLabel ? `${extraLabel} ${dayNum}` : dayNum}
          </span>
        )}
        {hasMoment && <span className="moment-indicator">★</span>}
        {hasNote && <span className="note-indicator" />}
      </button>
    );
  };

  const renderMonthCalendar = (
    targetYear: number,
    targetMonth: number,
    compact = false,
    title?: string
  ) => {
    const firstDow = getFirstDayOfWeek(targetYear, targetMonth);
    const daysInMonth = getDaysInMonth(targetYear, targetMonth);
    const blanks = Array.from({ length: firstDow }, (_, i) => i);
    const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);

    return (
      <div
        key={`${targetYear}-${targetMonth}`}
        className={`calendar-card ${compact ? 'compact' : ''}`}
      >
        {title && (
          <div className="calendar-card-title">{title}</div>
        )}
        <div className={`calendar-weekdays ${compact ? 'compact' : ''}`}>
          {WEEKDAY_NAMES.map((d) => (
            <div key={d} className="calendar-weekday-label">
              {compact ? d.slice(0, 1) : d}
            </div>
          ))}
        </div>
        <div className={`calendar-days-grid ${compact ? 'compact' : ''}`}>
          {blanks.map((b) => (
            <div key={`blank-${b}`} className="calendar-blank-cell" />
          ))}
          {days.map((dayNum) =>
            renderSquareTile(toDateKey(targetYear, targetMonth, dayNum), dayNum, compact)
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Toolbar Panel */}
      <section className="aero-panel grid-toolbar">
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          {/* Period Switcher */}
          <div className="year-switcher">
            <button
              type="button"
              className="aero-btn"
              onMouseEnter={() => soundEngine.playHover()}
              onClick={handlePrevPeriod}
            >
              <ChevronLeft size={16} />
            </button>
            <span className="year-title" style={{ minWidth: viewMode === 'year' ? 64 : 168 }}>
              {periodTitle}
            </span>
            <button
              type="button"
              className="aero-btn"
              onMouseEnter={() => soundEngine.playHover()}
              onClick={handleNextPeriod}
            >
              <ChevronRight size={16} />
            </button>
          </div>

          {/* View Mode: Week | Month | Season | Year */}
          <div style={{ display: 'flex', gap: 4 }}>
            {VIEW_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`aero-btn ${viewMode === m.id ? 'aero-btn-primary' : ''}`}
                style={{ padding: '5px 10px', fontSize: 12 }}
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick();
                  setViewMode(m.id);
                }}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            className={`aero-btn ${showNumbers ? 'aero-btn-primary' : ''}`}
            style={{ padding: '5px 10px', fontSize: 12 }}
            title="Toggle day numbers on calendar squares"
            onMouseEnter={() => soundEngine.playHover()}
            onClick={() => {
              soundEngine.playClick();
              onToggleNumbers();
            }}
          >
            <Hash size={13} />
            <span>{showNumbers ? 'Numbers On' : 'Numbers Off'}</span>
          </button>

          <button
            type="button"
            className={`aero-btn ${isTodayLogged ? '' : 'aero-btn-primary'}`}
            onMouseEnter={() => soundEngine.playHover()}
            onClick={() => {
              soundEngine.playClick();
              onSelectDay(todayKey);
            }}
          >
            {isTodayLogged ? <CheckCircle2 size={15} color="#2ecc71" /> : <PlusCircle size={15} />}
            <span>{isTodayLogged ? 'Edit Today' : 'Log Today'}</span>
          </button>
        </div>
      </section>

      {/* Mood & Moments Filter Strip */}
      <section className="aero-panel" style={{ padding: '9px 14px' }}>
        <div className="mood-legend">
          {moods.map((m) => {
            const isSelected = filterMoodId === m.id;
            return (
              <button
                key={m.id}
                type="button"
                className={`mood-chip ${isSelected ? 'selected' : ''}`}
                title="Click to highlight this feeling"
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick();
                  setFilterMoodId(isSelected ? null : m.id);
                }}
              >
                <MoodIcon mood={m} size={24} />
                <span>{m.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            className={`mood-chip ${filterMomentsOnly ? 'selected' : ''}`}
            title="Highlight days with Travel, Friends, or Moments"
            onMouseEnter={() => soundEngine.playHover()}
            onClick={() => {
              soundEngine.playClick();
              setFilterMomentsOnly((v) => !v);
            }}
          >
            <span>★ Moments</span>
          </button>
        </div>
      </section>

      {/* Calendar Grid Area + Collapsible Week Stats Sidebar */}
      <div className="life-grid-main-row">
        <section
          ref={gridWrapRef}
          className="aero-panel pixel-grid-wrap"
        >
          <div className="grid-zoom-scroll">
            <div className="grid-zoom-stage" style={{ zoom: gridZoom }}>
              {viewMode === 'week' && (
                <div className="week-calendar-wrap">
                  <div className="week-month-header">{weekMonthLabel}</div>
                  <div className="calendar-weekdays">
                    {WEEKDAY_NAMES.map((d) => (
                      <div key={d} className="calendar-weekday-label">
                        {d}
                      </div>
                    ))}
                  </div>
                  <div className="calendar-days-grid">
                    {weekDates.map((item) =>
                      renderSquareTile(item.dateKey, item.day, false, MONTH_NAMES[item.monthIndex])
                    )}
                  </div>
                </div>
              )}

              {viewMode === 'month' && (
                <div className="month-calendar-wrap">
                  {renderMonthCalendar(year, monthIndex, false)}
                </div>
              )}

              {viewMode === 'season' && (
                <div className="season-calendars-grid">
                  {getSeasonMonths(year, seasonIndex).map(({ year: y, monthIndex: m }) =>
                    renderMonthCalendar(y, m, true, `${FULL_MONTH_NAMES[m]} ${y}`)
                  )}
                </div>
              )}

              {viewMode === 'year' && (
                <div className="year-calendars-grid">
                  {FULL_MONTH_NAMES.map((name, mIdx) =>
                    renderMonthCalendar(year, mIdx, true, name)
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="grid-zoom-controls" title="Zoom Life Grid (or Mouse Wheel)">
            <button
              type="button"
              className="aero-btn grid-zoom-btn"
              onMouseEnter={() => soundEngine.playHover()}
              onClick={handleZoomOut}
              disabled={gridZoom <= MIN_ZOOM}
              aria-label="Zoom out"
              title="Zoom out"
            >
              <ZoomOut size={14} />
            </button>
            <button
              type="button"
              className="aero-btn grid-zoom-reset"
              onMouseEnter={() => soundEngine.playHover()}
              onClick={handleZoomReset}
              disabled={gridZoom === 1}
              title="Reset zoom to 100%"
            >
              {Math.round(gridZoom * 100)}%
              {gridZoom !== 1 && <RotateCcw size={11} />}
            </button>
            <button
              type="button"
              className="aero-btn grid-zoom-btn"
              onMouseEnter={() => soundEngine.playHover()}
              onClick={handleZoomIn}
              disabled={gridZoom >= MAX_ZOOM}
              aria-label="Zoom in"
              title="Zoom in"
            >
              <ZoomIn size={14} />
            </button>
          </div>
        </section>

        <aside
          className={`aero-panel period-stats-sidebar ${weekStatsOpen ? 'is-open' : 'is-collapsed'}`}
          aria-label={statsTitle}
        >
          <div className="period-stats-expanded" aria-hidden={!weekStatsOpen}>
            <div className="week-stats-header">
              <div>
                <div className="week-stats-title">{statsTitle}</div>
                <div className="week-stats-subtitle">{periodTitle}</div>
              </div>
              <button
                type="button"
                className="aero-btn grid-zoom-btn"
                onMouseEnter={() => soundEngine.playHover()}
                onClick={() => {
                  soundEngine.playClick();
                  setWeekStatsOpen(false);
                }}
                aria-label={`Collapse ${statsTitle}`}
                title={`Collapse ${statsTitle}`}
              >
                <PanelRightClose size={15} />
              </button>
            </div>

            <div className="week-stats-body">
              {/* Days Logged Progress */}
              <div className="week-stat-card">
                <div className="week-stat-row-between">
                  <span className="week-stat-label">Days Logged</span>
                  <span className="week-stat-value">
                    {periodStats.daysLogged} / {periodStats.totalPeriodDays}
                  </span>
                </div>
                <div className="week-stat-bar-track">
                  <div
                    className="week-stat-bar-fill"
                    style={{
                      width: `${Math.min(100, (periodStats.daysLogged / Math.max(1, periodStats.totalPeriodDays)) * 100)}%`,
                    }}
                  />
                </div>
                <div className="week-stat-mini-grid">
                  <div className="week-stat-mini-item">
                    <span className="week-stat-mini-num">{periodStats.notesCount}</span>
                    <span className="week-stat-mini-lbl">Notes</span>
                  </div>
                  <div className="week-stat-mini-item">
                    <span className="week-stat-mini-num">{periodStats.momentsDaysCount}</span>
                    <span className="week-stat-mini-lbl">★ Days</span>
                  </div>
                  <div className="week-stat-mini-item">
                    <span className="week-stat-mini-num">
                      ₱{periodStats.totalSpent.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </span>
                    <span className="week-stat-mini-lbl">Spent</span>
                  </div>
                </div>
              </div>

              {/* Top Mood & Breakdown */}
              <div className="week-stat-card">
                <div className="week-stat-section-title">Mood Breakdown</div>
                {periodStats.topMood ? (
                  <>
                    <div className="week-top-mood">
                      <MoodIcon mood={periodStats.topMood} size={22} />
                      <div>
                        <div style={{ fontSize: 12, fontWeight: 700 }}>
                          Top: {periodStats.topMood.label}
                        </div>
                        <div style={{ fontSize: 10.5, opacity: 0.72 }}>
                          {periodStats.topMoodCount}{' '}
                          {periodStats.topMoodCount === 1 ? 'day' : 'days'} in this {viewMode}
                        </div>
                      </div>
                    </div>
                    <div className="week-mood-bars">
                      {periodStats.moodBreakdown.map(({ mood, count }) => (
                        <div key={mood.id} className="week-mood-bar-row">
                          <div className="week-mood-bar-label">
                            <MoodIcon mood={mood} size={14} />
                            <span>{mood.label}</span>
                          </div>
                          <div className="week-mood-bar-track">
                            <div
                              className="week-mood-bar-fill"
                              style={{
                                width: `${Math.min(100, (count / Math.max(1, periodStats.topMoodCount)) * 100)}%`,
                                background: mood.color,
                              }}
                            />
                          </div>
                          <span className="week-mood-bar-count">{count}</span>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="week-stat-empty">No moods logged in this {viewMode} yet.</div>
                )}
              </div>

              {/* Moments */}
              {periodStats.topMoments.length > 0 && (
                <div className="week-stat-card">
                  <div className="week-stat-section-title">Moments</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                    {periodStats.topMoments.map((m) => (
                      <span key={m.id} className="aero-pill aero-pill--moment">
                        <span>{m.def ? m.def.icon : '★'}</span>
                        <span>{m.def ? m.def.label : m.id}</span>
                        <span style={{ opacity: 0.75 }}>×{m.count}</span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Spending Breakdown */}
              {periodStats.topSpending.length > 0 && (
                <div className="week-stat-card">
                  <div className="week-stat-section-title">Top Spending</div>
                  <div className="week-spending-list">
                    {periodStats.topSpending.map(([label, amount]) => (
                      <div key={label} className="week-stat-row-between" style={{ fontSize: 11.5 }}>
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {label}
                        </span>
                        <span style={{ fontWeight: 700 }}>
                          ₱{amount.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Day-by-Day Quick List */}
              <div className="week-stat-card">
                <div className="week-stat-section-title">
                  {viewMode === 'week' ? 'Days in Week' : 'Recent Logged Days'}
                </div>
                {periodStats.dayRows.length === 0 ? (
                  <div className="week-stat-empty">No logged days in this {viewMode} yet.</div>
                ) : (
                  <div className="week-days-list">
                    {periodStats.dayRows.map((row) => (
                      <button
                        key={row.dateKey}
                        type="button"
                        className={`week-day-row ${row.dateKey === todayKey ? 'today' : ''}`}
                        onMouseEnter={() => soundEngine.playHover()}
                        onClick={() => {
                          soundEngine.playClick();
                          onSelectDay(row.dateKey);
                        }}
                      >
                        <span className="week-day-name">{row.label}</span>
                        <span className="week-day-indicators">
                          {row.dayMoods.slice(0, 3).map((m) => (
                            <MoodIcon key={m.id} mood={m} size={14} />
                          ))}
                          {row.dayMoods.length === 0 && (
                            <span style={{ fontSize: 10.5, opacity: 0.45 }}>—</span>
                          )}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="period-stats-collapsed-strip" aria-hidden={weekStatsOpen}>
            <button
              type="button"
              className="aero-btn grid-zoom-btn"
              onMouseEnter={() => soundEngine.playHover()}
              onClick={() => {
                soundEngine.playClick();
                setWeekStatsOpen(true);
              }}
              aria-label={`Expand ${statsTitle}`}
              title={`Expand ${statsTitle}`}
            >
              <PanelRightOpen size={15} />
            </button>
            <button
              type="button"
              className="week-stats-vertical-label"
              onClick={() => {
                soundEngine.playClick();
                setWeekStatsOpen(true);
              }}
            >
              {statsTitle}
            </button>
          </div>
        </aside>
      </div>

      {/* Floating Glass Tooltip */}
      {hovered && (
        <div
          className="aero-tooltip"
          style={{
            maxWidth: 270,
            left: Math.min(hovered.x + 14, window.innerWidth - 285),
            top: Math.min(hovered.y + 14, window.innerHeight - 150),
          }}
        >
          {(() => {
            const entry = entries[hovered.dateKey];
            const entryMoods = getEntryMoodIds(entry)
              .map((id) => moodMap[id])
              .filter((m): m is MoodDefinition => Boolean(m));
            const daySpent = (entry?.spending ?? []).reduce((sum, s) => sum + s.amount, 0);
            const hasPills =
              (entry?.moments?.length ?? 0) > 0 ||
              (entry?.tags?.length ?? 0) > 0 ||
              (entry?.foods?.length ?? 0) > 0 ||
              (entry?.watched?.length ?? 0) > 0;

            return (
              <>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 4 }}>
                  <span style={{ fontWeight: 700, fontSize: 12 }}>
                    {formatReadableDate(hovered.dateKey)}
                  </span>
                  {daySpent > 0 && (
                    <span className="aero-pill aero-pill--spent" style={{ flexShrink: 0 }}>
                      <span style={{ fontWeight: 800 }}>₱</span>
                      <span>{daySpent.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}</span>
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginBottom: hasPills ? 6 : 4, fontSize: 11.5 }}>
                  {entryMoods.length > 0 ? (
                    entryMoods.map((m) => (
                      <span key={m.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
                        <MoodIcon mood={m} size={15} />
                        <span>{m.label}</span>
                      </span>
                    ))
                  ) : (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, opacity: 0.75 }}>
                      <MoodIcon size={13} />
                      <span>No mood set</span>
                    </span>
                  )}
                </div>

                {hasPills && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 6 }}>
                    {entry?.moments?.map((mId) => {
                      const mom = momentMap[mId];
                      return (
                        <span key={`m-${mId}`} className="aero-pill aero-pill--moment">
                          <span>{mom ? mom.icon : '★'}</span>
                          <span>{mom ? mom.label : mId}</span>
                        </span>
                      );
                    })}
                    {entry?.tags?.map((tag) => {
                      const owner = moods.find((m) => m.tags.includes(tag));
                      return (
                        <span
                          key={`t-${tag}`}
                          className="aero-pill"
                          style={
                            owner
                              ? {
                                  borderColor: `${owner.color}77`,
                                  boxShadow: `inset 0 1px 0 rgba(255,255,255,0.18), 0 0 0 1px ${owner.color}22`,
                                }
                              : undefined
                          }
                        >
                          {owner && (
                            <span
                              className="mood-orb"
                              style={{ width: 6, height: 6, backgroundColor: owner.color }}
                            />
                          )}
                          <span>{tag}</span>
                        </span>
                      );
                    })}
                    {entry?.foods?.map((food) => (
                      <span key={`f-${food}`} className="aero-pill">
                        <span>🍽️</span>
                        <span>{food}</span>
                      </span>
                    ))}
                    {entry?.watched?.map((item) => (
                      <span key={`w-${item}`} className="aero-pill">
                        <span>📺</span>
                        <span>{item}</span>
                      </span>
                    ))}
                  </div>
                )}

                <div
                  style={{
                    fontSize: 11,
                    opacity: 0.85,
                    whiteSpace: 'pre-wrap',
                    paddingTop: hasPills ? 5 : 0,
                    borderTop: hasPills ? '1px solid rgba(128, 134, 145, 0.22)' : 'none',
                    lineHeight: 1.35,
                  }}
                >
                  {entry?.note
                    ? entry.note.slice(0, 90) + (entry.note.length > 90 ? '...' : '')
                    : `Click to log ${formatShortDate(hovered.dateKey)}`}
                </div>
              </>
            );
          })()}
        </div>
      )}
    </>
  );
};
