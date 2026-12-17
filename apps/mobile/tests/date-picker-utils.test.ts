import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clampDateParts,
  formatDisplayDate,
  formatIsoDate,
  getAvailableDays,
  getAvailableMonths,
  getAvailableYears,
  parseIsoDate,
} from '../src/components/date-picker-utils.ts';

const TODAY = { year: 2026, month: 12, day: 17 } as const;

test('available years, months, and days stop strictly at maxDate (today)', () => {
  const years = getAvailableYears(TODAY, 2024);
  assert.deepEqual(years, [2026, 2025, 2024]);

  assert.equal(getAvailableMonths(2026, { year: 2026, month: 6, day: 10 }).length, 6);
  assert.equal(getAvailableMonths(2025, { year: 2026, month: 6, day: 10 }).length, 12);

  assert.equal(getAvailableDays(2026, 12, TODAY).length, 17);
  assert.equal(getAvailableDays(2026, 11, TODAY).length, 30);
});

test('clampDateParts enforces current year/month/day upper bound and leap-year February', () => {
  const maxMidYear = { year: 2026, month: 4, day: 10 };

  assert.deepEqual(
    clampDateParts({ year: 2030, month: 9, day: 25 }, maxMidYear, 1900),
    { year: 2026, month: 4, day: 10 },
  );
  assert.deepEqual(
    clampDateParts({ year: 2026, month: 4, day: 28 }, maxMidYear, 1900),
    { year: 2026, month: 4, day: 10 },
  );
  assert.deepEqual(
    clampDateParts({ year: 2024, month: 2, day: 31 }, TODAY, 1900),
    { year: 2024, month: 2, day: 29 },
  );
  assert.deepEqual(
    clampDateParts({ year: 2025, month: 2, day: 29 }, TODAY, 1900),
    { year: 2025, month: 2, day: 28 },
  );
});

test('ISO and display formatting and parsing round-trip cleanly', () => {
  const parts = { year: 2000, month: 5, day: 9 };
  assert.equal(formatIsoDate(parts), '2000-05-09');
  assert.equal(formatDisplayDate(parts), '09 / 05 / 2000');
  assert.deepEqual(parseIsoDate('2000-05-09'), parts);
  assert.equal(parseIsoDate('2025-02-29'), null);
  assert.equal(parseIsoDate('not-a-date'), null);
});
