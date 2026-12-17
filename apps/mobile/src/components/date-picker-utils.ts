export type DateParts = {
  readonly year: number;
  readonly month: number; // 1..12
  readonly day: number; // 1..31
};

export function toDateParts(date: Date): DateParts {
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
  };
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function clampDateParts(
  parts: DateParts,
  maxParts: DateParts,
  minYear: number,
): DateParts {
  const safeMinYear = Math.min(minYear, maxParts.year);
  const year = Math.min(Math.max(parts.year, safeMinYear), maxParts.year);

  const maxMonth = year === maxParts.year ? maxParts.month : 12;
  const month = Math.min(Math.max(parts.month, 1), maxMonth);

  const daysInMonth = getDaysInMonth(year, month);
  const maxDay =
    year === maxParts.year && month === maxParts.month
      ? Math.min(daysInMonth, maxParts.day)
      : daysInMonth;
  const day = Math.min(Math.max(parts.day, 1), maxDay);

  return { year, month, day };
}

export function getAvailableYears(maxParts: DateParts, minYear: number): number[] {
  const safeMinYear = Math.min(minYear, maxParts.year);
  const years: number[] = [];
  for (let year = maxParts.year; year >= safeMinYear; year -= 1) {
    years.push(year);
  }
  return years;
}

export function getAvailableMonths(year: number, maxParts: DateParts): number[] {
  const maxMonth = year === maxParts.year ? maxParts.month : 12;
  const months: number[] = [];
  for (let month = 1; month <= maxMonth; month += 1) {
    months.push(month);
  }
  return months;
}

export function getAvailableDays(
  year: number,
  month: number,
  maxParts: DateParts,
): number[] {
  const daysInMonth = getDaysInMonth(year, month);
  const maxDay =
    year === maxParts.year && month === maxParts.month
      ? Math.min(daysInMonth, maxParts.day)
      : daysInMonth;
  const days: number[] = [];
  for (let day = 1; day <= maxDay; day += 1) {
    days.push(day);
  }
  return days;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatIsoDate(parts: DateParts): string {
  return `${parts.year}-${pad2(parts.month)}-${pad2(parts.day)}`;
}

export function formatDisplayDate(parts: DateParts): string {
  return `${pad2(parts.day)} / ${pad2(parts.month)} / ${parts.year}`;
}

export function parseIsoDate(iso: string): DateParts | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12) return null;
  const maxDay = getDaysInMonth(year, month);
  if (day < 1 || day > maxDay) return null;

  return { year, month, day };
}
