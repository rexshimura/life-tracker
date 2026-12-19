import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Gamepad2,
  Tag,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  DEFAULT_MOMENTS,
  type DayEntry,
  type GridViewMode,
  type MoodDefinition,
  type PersonConnectionStatus,
} from '../types';
import {
  FULL_MONTH_NAMES,
  MONTH_NAMES,
  SEASON_NAMES,
  formatShortDate,
  getSeasonMonths,
  getTodayKey,
  getWeekDates,
} from '../utils/dateUtils';
import { getEntryMoodIds } from '../utils/moodUtils';
import { soundEngine } from '../utils/soundEngine';
import { MoodIcon } from './MoodIcon';

interface DashboardPageProps {
  year: number;
  entries: Record<string, DayEntry>;
  moods: MoodDefinition[];
  onSelectDay: (dateKey: string) => void;
}

const VIEW_MODES: { id: GridViewMode; label: string }[] = [
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
  { id: 'season', label: 'Season' },
  { id: 'year', label: 'Year' },
];

function getInitialSeason(monthIndex: number): number {
  if (monthIndex >= 2 && monthIndex <= 4) return 0;
  if (monthIndex >= 5 && monthIndex <= 7) return 1;
  if (monthIndex >= 8 && monthIndex <= 10) return 2;
  return 3;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  year: initialYear,
  entries,
  moods,
  onSelectDay,
}) => {
  const [viewMode, setViewMode] = useState<GridViewMode>('year');
  const [year, setYear] = useState<number>(initialYear);
  const [monthIndex, setMonthIndex] = useState<number>(() => new Date().getMonth());
  const [seasonIndex, setSeasonIndex] = useState<number>(() => getInitialSeason(new Date().getMonth()));
  const [weekAnchor, setWeekAnchor] = useState<Date>(() => new Date());
  const [connectionFilter, setConnectionFilter] = useState<'all' | PersonConnectionStatus>('all');

  const moodMap = useMemo(() => {
    const map: Record<string, MoodDefinition> = {};
    moods.forEach((m) => {
      map[m.id] = m;
    });
    return map;
  }, [moods]);

  const weekDates = useMemo(() => getWeekDates(weekAnchor), [weekAnchor]);

  const handlePrevPeriod = () => {
    soundEngine.playClick();
    if (viewMode === 'year') {
      setYear((y) => y - 1);
    } else if (viewMode === 'month') {
      if (monthIndex === 0) {
        setYear((y) => y - 1);
        setMonthIndex(11);
      } else {
        setMonthIndex((m) => m - 1);
      }
    } else if (viewMode === 'season') {
      if (seasonIndex === 0) {
        setYear((y) => y - 1);
        setSeasonIndex(3);
      } else {
        setSeasonIndex((s) => s - 1);
      }
    } else {
      const next = new Date(weekAnchor);
      next.setDate(next.getDate() - 7);
      setWeekAnchor(next);
      setYear(next.getFullYear());
    }
  };

  const handleNextPeriod = () => {
    soundEngine.playClick();
    if (viewMode === 'year') {
      setYear((y) => y + 1);
    } else if (viewMode === 'month') {
      if (monthIndex === 11) {
        setYear((y) => y + 1);
        setMonthIndex(0);
      } else {
        setMonthIndex((m) => m + 1);
      }
    } else if (viewMode === 'season') {
      if (seasonIndex === 3) {
        setYear((y) => y + 1);
        setSeasonIndex(0);
      } else {
        setSeasonIndex((s) => s + 1);
      }
    } else {
      const next = new Date(weekAnchor);
      next.setDate(next.getDate() + 7);
      setWeekAnchor(next);
      setYear(next.getFullYear());
    }
  };

  const periodTitle = useMemo(() => {
    if (viewMode === 'year') return `${year}`;
    if (viewMode === 'month') return `${FULL_MONTH_NAMES[monthIndex]} ${year}`;
    if (viewMode === 'season') return `${SEASON_NAMES[seasonIndex]} ${year}`;
    const first = weekDates[0];
    const last = weekDates[6];
    return `${MONTH_NAMES[first.monthIndex]} ${first.day} – ${MONTH_NAMES[last.monthIndex]} ${last.day}, ${last.year}`;
  }, [viewMode, year, monthIndex, seasonIndex, weekDates]);

  const periodEntries = useMemo(() => {
    const all = Object.values(entries);
    if (viewMode === 'year') {
      const prefix = `${year}-`;
      return all.filter((e) => e.date.startsWith(prefix));
    }
    if (viewMode === 'month') {
      const prefix = `${year}-${String(monthIndex + 1).padStart(2, '0')}-`;
      return all.filter((e) => e.date.startsWith(prefix));
    }
    if (viewMode === 'season') {
      const prefixes = getSeasonMonths(year, seasonIndex).map(
        ({ year: sy, monthIndex: sm }) => `${sy}-${String(sm + 1).padStart(2, '0')}-`
      );
      return all.filter((e) => prefixes.some((p) => e.date.startsWith(p)));
    }
    const keys = new Set(weekDates.map((d) => d.dateKey));
    return all.filter((e) => keys.has(e.date));
  }, [entries, viewMode, year, monthIndex, seasonIndex, weekDates]);

  const stats = useMemo(() => {
    const moodCounts: Record<string, number> = {};
    const spendingByType: Record<string, number> = {};
    let notesCount = 0;
    let loggedMoodCount = 0;
    let totalSpent = 0;

    periodEntries.forEach((e) => {
      const mIds = getEntryMoodIds(e);
      mIds.forEach((id) => {
        moodCounts[id] = (moodCounts[id] ?? 0) + 1;
        loggedMoodCount++;
      });
      if (e.note && e.note.trim().length > 0) {
        notesCount++;
      }
      e.spending?.forEach((s) => {
        totalSpent += s.amount;
        const key = s.label.trim();
        if (key) {
          spendingByType[key] = (spendingByType[key] ?? 0) + s.amount;
        }
      });
    });

    const topSpendingTypes = Object.entries(spendingByType)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    let topMood: MoodDefinition | null = null;
    let topCount = 0;
    moods.forEach((m) => {
      const c = moodCounts[m.id] ?? 0;
      if (c > topCount) {
        topCount = c;
        topMood = m;
      }
    });

    // Overall current streak up to today
    let streak = 0;
    const cursor = new Date();
    const todayKey = getTodayKey();
    if (!entries[todayKey]) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (true) {
      const y = cursor.getFullYear();
      const m = String(cursor.getMonth() + 1).padStart(2, '0');
      const d = String(cursor.getDate()).padStart(2, '0');
      const key = `${y}-${m}-${d}`;
      const cur = entries[key];
      if (
        cur &&
        (getEntryMoodIds(cur).length > 0 ||
          cur.note ||
          (cur.moments?.length ?? 0) > 0 ||
          (cur.spending?.length ?? 0) > 0)
      ) {
        streak++;
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }

    return {
      totalDays: periodEntries.length,
      loggedMoodCount,
      notesCount,
      moodCounts,
      topMood: topMood as MoodDefinition | null,
      topCount,
      streak,
      totalSpent,
      topSpendingTypes,
    };
  }, [periodEntries, moods, entries]);

  const recentNotes = useMemo(() => {
    return periodEntries
      .filter((e) => e.note && e.note.trim().length > 0)
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 15);
  }, [periodEntries]);

  const spendingDayRanking = useMemo(() => {
    return periodEntries
      .map((e) => {
        const total = (e.spending ?? []).reduce((sum, s) => sum + s.amount, 0);
        const topItems = (e.spending ?? [])
          .slice()
          .sort((a, b) => b.amount - a.amount)
          .slice(0, 3)
          .map((s) => s.label)
          .join(', ');
        return {
          date: e.date,
          total,
          count: e.spending?.length ?? 0,
          topItems,
        };
      })
      .filter((d) => d.total > 0)
      .sort((a, b) => b.total - a.total)
      .slice(0, 10);
  }, [periodEntries]);

  const monthlyCounts = useMemo(() => {
    const prefixYear = `${year}-`;
    const yearEntries = Object.values(entries).filter((e) => e.date.startsWith(prefixYear));
    return MONTH_NAMES.map((_, idx) => {
      const prefix = `${year}-${String(idx + 1).padStart(2, '0')}-`;
      return yearEntries.filter((e) => e.date.startsWith(prefix) && getEntryMoodIds(e).length > 0).length;
    });
  }, [entries, year]);

  const topTags = useMemo(() => {
    const counts: Record<string, number> = {};
    periodEntries.forEach((e) => {
      e.tags?.forEach((t) => {
        counts[t] = (counts[t] ?? 0) + 1;
      });
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
  }, [periodEntries]);

  const topMoments = useMemo(() => {
    const counts: Record<string, number> = {};
    periodEntries.forEach((e) => {
      e.moments?.forEach((m) => {
        counts[m] = (counts[m] ?? 0) + 1;
      });
    });
    return Object.entries(counts)
      .map(([id, count]) => {
        const preset = DEFAULT_MOMENTS.find((m) => m.id === id);
        return {
          id,
          label: preset ? preset.label : id,
          icon: preset ? preset.icon : '★',
          count,
        };
      })
      .sort((a, b) => b.count - a.count);
  }, [periodEntries]);

  const connectionsSummary = useMemo(() => {
    let metCount = 0;
    let playedCount = 0;
    let lostCount = 0;

    const byPerson = new Map<
      string,
      {
        name: string;
        realName?: string;
        birthday?: string;
        sex?: string;
        latestDate: string;
        latestStatus: PersonConnectionStatus;
        latestNote?: string;
        interactionCount: number;
      }
    >();

    const sortedEntries = [...periodEntries].sort((a, b) => a.date.localeCompare(b.date));

    sortedEntries.forEach((entry) => {
      entry.people?.forEach((p) => {
        const cleanName = (p.nickname || p.name).trim();
        if (!cleanName) return;
        if (p.status === 'met') metCount++;
        else if (p.status === 'played') playedCount++;
        else if (p.status === 'lost') lostCount++;

        const key = cleanName.toLowerCase();
        const existing = byPerson.get(key);
        if (!existing) {
          byPerson.set(key, {
            name: cleanName,
            realName: p.realName,
            birthday: p.birthday,
            sex: p.sex,
            latestDate: entry.date,
            latestStatus: p.status,
            latestNote: p.note,
            interactionCount: 1,
          });
        } else {
          existing.interactionCount += 1;
          existing.realName = p.realName ?? existing.realName;
          existing.birthday = p.birthday ?? existing.birthday;
          existing.sex = p.sex ?? existing.sex;
          if (entry.date >= existing.latestDate) {
            existing.name = cleanName;
            existing.latestDate = entry.date;
            existing.latestStatus = p.status;
            existing.latestNote = p.note ?? existing.latestNote;
          }
        }
      });
    });

    const peopleList = Array.from(byPerson.values()).sort((a, b) =>
      b.latestDate.localeCompare(a.latestDate)
    );

    return {
      metCount,
      playedCount,
      lostCount,
      peopleList,
    };
  }, [periodEntries]);

  const filteredConnections = useMemo(() => {
    if (connectionFilter === 'all') return connectionsSummary.peopleList;
    return connectionsSummary.peopleList.filter((p) => p.latestStatus === connectionFilter);
  }, [connectionsSummary.peopleList, connectionFilter]);

  return (
    <>
      {/* Period Switcher Toolbar */}
      <section className="aero-panel grid-toolbar" style={{ padding: '10px 14px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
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
      </section>

      {/* Top Stat Cards */}
      <div className="stats-grid">
        <div className="aero-panel stat-card">
          <div className="stat-label">
            <span>Days Logged ({periodTitle})</span>
          </div>
          <div className="stat-value">{stats.totalDays}</div>
        </div>

        <div className="aero-panel stat-card">
          <div className="stat-label">
            <span>Current Streak</span>
          </div>
          <div className="stat-value">
            {stats.streak} {stats.streak === 1 ? 'day' : 'days'}
          </div>
        </div>

        <div className="aero-panel stat-card">
          <div className="stat-label">
            <span>Top Mood</span>
          </div>
          <div className="stat-value" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 20 }}>
            {stats.topMood ? (
              <>
                <MoodIcon mood={stats.topMood} size={28} />
                <span>{stats.topMood.label}</span>
              </>
            ) : (
              <span style={{ fontSize: 16, opacity: 0.65 }}>No data yet</span>
            )}
          </div>
        </div>

        <div className="aero-panel stat-card">
          <div className="stat-label">
            <span>Notes Written</span>
          </div>
          <div className="stat-value">{stats.notesCount}</div>
        </div>

        <div className="aero-panel stat-card">
          <div className="stat-label">
            <span>Money Spent</span>
          </div>
          <div className="stat-value">
            ₱{stats.totalSpent.toLocaleString(undefined, {
              minimumFractionDigits: 0,
              maximumFractionDigits: 2,
            })}
          </div>
        </div>
      </div>

      {/* Main Dashboard Columns */}
      <div className="dashboard-columns">
        {/* Mood Breakdown */}
        <section className="aero-panel" style={{ display: 'flex', flexDirection: 'column', gap: 10, overflowY: 'auto' }}>
          <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--aero-text)' }}>
            Mood Breakdown ({periodTitle})
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {moods.map((m) => {
              const count = stats.moodCounts[m.id] ?? 0;
              const pct = stats.loggedMoodCount > 0 ? Math.round((count / stats.loggedMoodCount) * 100) : 0;
              return (
                <div key={m.id} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 600 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <MoodIcon mood={m} size={20} />
                      {m.label}
                    </span>
                    <span>
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="aero-progress-track" style={{ height: 12 }}>
                    <div
                      className="aero-progress-fill"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: m.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Moments & Highlights */}
          {topMoments.length > 0 && (
            <div style={{ paddingTop: 2 }}>
              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 5, color: 'var(--aero-text)' }}>
                Moments & Highlights
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {topMoments.map((mom) => (
                  <span key={mom.id} className="mood-chip" style={{ cursor: 'default', padding: '3px 9px', fontSize: 11.5 }}>
                    <span>{mom.icon}</span>
                    <span>{mom.label}</span>
                    <strong style={{ opacity: 0.75 }}>×{mom.count}</strong>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Top Spending Categories */}
          {stats.topSpendingTypes.length > 0 && (
            <div style={{ paddingTop: 2 }}>
              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 5, color: 'var(--aero-text)' }}>
                Top Spending
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {stats.topSpendingTypes.map(([label, amount]) => (
                  <span key={label} className="mood-chip" style={{ cursor: 'default', padding: '3px 9px', fontSize: 11.5 }}>
                    <Tag size={11} style={{ opacity: 0.72 }} />
                    <span>{label}</span>
                    <strong style={{ opacity: 0.8 }}>
                      ₱{amount.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                    </strong>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Top Emotion Tags */}
          {topTags.length > 0 && (
            <div style={{ paddingTop: 2 }}>
              <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 5, color: 'var(--aero-text)' }}>
                Top Emotion Tags
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {topTags.map(([tag, count]) => (
                  <span key={tag} className="mood-chip" style={{ cursor: 'default', padding: '3px 9px', fontSize: 11.5 }}>
                    <Tag size={11} style={{ opacity: 0.72 }} />
                    <span>{tag}</span>
                    <strong style={{ opacity: 0.75 }}>×{count}</strong>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Mini Monthly Activity Strip */}
          <div style={{ marginTop: 'auto', paddingTop: 4 }}>
            <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 6, color: 'var(--aero-text)' }}>
              Monthly Activity ({year})
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: 4, alignItems: 'end', height: 52 }}>
              {MONTH_NAMES.map((name, idx) => {
                const count = monthlyCounts[idx];
                const barH = Math.max(5, Math.round((count / 31) * 38));
                return (
                  <div key={name} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                    <div
                      title={`${name}: ${count} days`}
                      style={{
                        width: '100%',
                        height: barH,
                        borderRadius: 4,
                        background: 'linear-gradient(180deg, #6fd3ff 0%, #1885d9 100%)',
                        border: '1px solid rgba(15, 75, 130, 0.35)',
                        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.7)',
                      }}
                    />
                    <span style={{ fontSize: 10, fontWeight: 600 }}>{name}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right Column: Recent Notes + Highest Spending Days Ranking */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0 }}>
          <section className="aero-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minHeight: 170 }}>
            <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--aero-text)' }}>
              Recent Notes ({periodTitle})
            </div>

            {recentNotes.length === 0 ? (
              <div style={{ opacity: 0.7, fontSize: 13, padding: '18px 0', textAlign: 'center' }}>
                No notes in this period. Click any day on the Life Grid to leave a note!
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7, overflow: 'auto', paddingRight: 4 }}>
                {recentNotes.map((entry) => {
                  const entryMoods = getEntryMoodIds(entry)
                    .map((id) => moodMap[id])
                    .filter((m): m is MoodDefinition => Boolean(m));
                  return (
                    <div
                      key={entry.date}
                      className="note-feed-item"
                      onMouseEnter={() => soundEngine.playHover()}
                      onClick={() => {
                        soundEngine.playClick();
                        onSelectDay(entry.date);
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span style={{ fontWeight: 700, fontSize: 12.5 }}>{formatShortDate(entry.date)}</span>
                        {entryMoods.length > 0 && (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, fontWeight: 600 }}>
                            {entryMoods.map((m) => (
                              <span key={m.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                                <MoodIcon mood={m} size={14} />
                                <span>{m.label}</span>
                              </span>
                            ))}
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 12.5, color: 'var(--aero-text-muted)', whiteSpace: 'pre-wrap' }}>
                        {entry.note}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="aero-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minHeight: 170 }}>
            <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--aero-text)' }}>
              Highest Spending Days ({periodTitle})
            </div>

            {spendingDayRanking.length === 0 ? (
              <div style={{ opacity: 0.7, fontSize: 13, padding: '18px 0', textAlign: 'center' }}>
                No spending recorded in this period.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, overflow: 'auto', paddingRight: 4 }}>
                {spendingDayRanking.map((day, idx) => {
                  const maxTotal = spendingDayRanking[0].total;
                  const barPct = maxTotal > 0 ? Math.round((day.total / maxTotal) * 100) : 0;
                  const rankColor =
                    idx === 0
                      ? '#ffd54f'
                      : idx === 1
                        ? '#cfd8dc'
                        : idx === 2
                          ? '#ffab91'
                          : 'var(--aero-text-muted)';
                  return (
                    <div
                      key={day.date}
                      className="note-feed-item"
                      style={{ padding: '7px 10px', display: 'flex', flexDirection: 'column', gap: 4 }}
                      onMouseEnter={() => soundEngine.playHover()}
                      onClick={() => {
                        soundEngine.playClick();
                        onSelectDay(day.date);
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                          <span style={{ fontWeight: 800, fontSize: 12.5, color: rankColor, minWidth: 22 }}>
                            #{idx + 1}
                          </span>
                          <span style={{ fontWeight: 700, fontSize: 12.5 }}>{formatShortDate(day.date)}</span>
                          {day.topItems && (
                            <span
                              style={{
                                fontSize: 11,
                                color: 'var(--aero-text-muted)',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              · {day.topItems}
                            </span>
                          )}
                        </div>
                        <span className="aero-pill aero-pill--spent" style={{ flexShrink: 0 }}>
                          ₱{day.total.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                      <div className="aero-progress-track" style={{ height: 6 }}>
                        <div
                          className="aero-progress-fill"
                          style={{ width: `${barPct}%`, backgroundColor: '#2ecc71' }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="aero-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minHeight: 190 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 15, color: 'var(--aero-text)' }}>
                <Users size={16} color="#29b6f6" />
                <span>Connections ({periodTitle})</span>
              </div>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {(
                  [
                    { id: 'all', label: `All (${connectionsSummary.peopleList.length})` },
                    { id: 'met', label: `Got to know (${connectionsSummary.metCount})` },
                    { id: 'played', label: `Played (${connectionsSummary.playedCount})` },
                    { id: 'lost', label: `Lost (${connectionsSummary.lostCount})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className={`aero-btn ${connectionFilter === tab.id ? 'aero-btn-primary' : ''}`}
                    style={{ padding: '2px 7px', fontSize: 11 }}
                    onMouseEnter={() => soundEngine.playHover()}
                    onClick={() => {
                      soundEngine.playClick();
                      setConnectionFilter(tab.id);
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredConnections.length === 0 ? (
              <div style={{ opacity: 0.7, fontSize: 13, padding: '18px 0', textAlign: 'center' }}>
                No people logged in this period. Open any day to register someone you met, played with, or lost connection with!
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, overflow: 'auto', paddingRight: 4 }}>
                {filteredConnections.map((person) => (
                  <div
                    key={person.name.toLowerCase()}
                    className="note-feed-item"
                    style={{ padding: '7px 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}
                    onMouseEnter={() => soundEngine.playHover()}
                    onClick={() => {
                      soundEngine.playClick();
                      onSelectDay(person.latestDate);
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                      <span className={`person-badge ${person.latestStatus}`}>
                        {person.latestStatus === 'met' ? (
                          <>
                            <UserPlus size={11} />
                            <span>Got to know</span>
                          </>
                        ) : person.latestStatus === 'played' ? (
                          <>
                            <Gamepad2 size={11} />
                            <span>Played</span>
                          </>
                        ) : (
                          <>
                            <UserMinus size={11} />
                            <span>Lost</span>
                          </>
                        )}
                      </span>
                      <span style={{ fontWeight: 700, fontSize: 12.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {person.name}
                      </span>
                      {person.realName && person.realName !== person.name && (
                        <span style={{ fontSize: 11, color: 'var(--aero-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          ({person.realName})
                        </span>
                      )}
                      {person.sex && (
                        <span style={{ fontSize: 10.5, color: 'var(--aero-text-muted)', flexShrink: 0 }}>
                          · {person.sex}
                        </span>
                      )}
                      {person.birthday && (
                        <span style={{ fontSize: 10.5, color: 'var(--aero-text-muted)', flexShrink: 0 }}>
                          · 🎂 {person.birthday}
                        </span>
                      )}
                      {person.latestNote && (
                        <span style={{ fontSize: 11, color: 'var(--aero-text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          · {person.latestNote}
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0, fontSize: 11, color: 'var(--aero-text-muted)' }}>
                      {person.interactionCount > 1 && (
                        <span style={{ fontWeight: 700 }}>×{person.interactionCount}</span>
                      )}
                      <span>{formatShortDate(person.latestDate)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
};
