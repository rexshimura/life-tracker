export const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export const FULL_MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysInMonth(year: number, monthIndex: number): number {
  const days = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return days[monthIndex] ?? 30;
}

export function toDateKey(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export function getTodayKey(): string {
  const now = new Date();
  return toDateKey(now.getFullYear(), now.getMonth(), now.getDate());
}

export function formatReadableDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function formatShortDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  return `${MONTH_NAMES[m - 1]} ${d}, ${y}`;
}

export const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function getFirstDayOfWeek(year: number, monthIndex: number): number {
  return new Date(year, monthIndex, 1).getDay();
}

export interface CalendarCellDate {
  year: number;
  monthIndex: number;
  day: number;
  dateKey: string;
}

export function getWeekDates(anchorDate: Date): CalendarCellDate[] {
  const start = new Date(anchorDate);
  start.setDate(start.getDate() - start.getDay());
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return {
      year: d.getFullYear(),
      monthIndex: d.getMonth(),
      day: d.getDate(),
      dateKey: toDateKey(d.getFullYear(), d.getMonth(), d.getDate()),
    };
  });
}

export const SEASON_NAMES = ['Spring', 'Summer', 'Autumn', 'Winter'];

export function getSeasonMonths(
  year: number,
  seasonIndex: number
): { year: number; monthIndex: number }[] {
  switch (seasonIndex) {
    case 0: // Spring: Mar, Apr, May
      return [
        { year, monthIndex: 2 },
        { year, monthIndex: 3 },
        { year, monthIndex: 4 },
      ];
    case 1: // Summer: Jun, Jul, Aug
      return [
        { year, monthIndex: 5 },
        { year, monthIndex: 6 },
        { year, monthIndex: 7 },
      ];
    case 2: // Autumn: Sep, Oct, Nov
      return [
        { year, monthIndex: 8 },
        { year, monthIndex: 9 },
        { year, monthIndex: 10 },
      ];
    default: // Winter: Dec (prev year), Jan, Feb
      return [
        { year: year - 1, monthIndex: 11 },
        { year, monthIndex: 0 },
        { year, monthIndex: 1 },
      ];
  }
}
