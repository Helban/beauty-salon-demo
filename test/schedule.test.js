import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  WORKING_WEEKDAYS, describeDay, easterSunday, hoursOn, todayInWarsaw, upcomingDays, weekdayOf,
} from '../public/js/schedule.js';

test('Christmas and the Sunday after it are skipped', () => {
  assert.deepEqual(upcomingDays('2026-12-23', 3), ['2026-12-28', '2026-12-29', '2026-12-30']);
});

test('booking never opens for the current day', () => {
  assert.equal(upcomingDays('2026-12-28', 1)[0], '2026-12-29');
});

test('Easter falls on the published dates', () => {
  assert.deepEqual([2024, 2025, 2026, 2027, 2038].map(easterSunday), [
    '2024-03-31', '2025-04-20', '2026-04-05', '2027-03-28', '2038-04-25',
  ]);
});

test('movable holidays are closed', () => {
  assert.deepEqual(hoursOn('2027-03-29'), []);
  assert.deepEqual(hoursOn('2027-05-27'), []);
});

test('Saturday is shorter and Sunday is closed', () => {
  assert.equal(hoursOn('2027-01-09').at(-1), '14:00');
  assert.deepEqual(hoursOn('2027-01-10'), []);
});

test('the Warsaw day changes at Warsaw midnight, not at UTC midnight', () => {
  assert.equal(todayInWarsaw(new Date('2026-12-23T23:30:00Z')), '2026-12-24');
  assert.equal(todayInWarsaw(new Date('2026-07-01T21:59:00Z')), '2026-07-01');
});

test('days read as Polish text', () => {
  assert.equal(describeDay('2026-12-28'), 'Poniedziałek, 28 grudnia');
});

test('somebody works on every open weekday', () => {
  const covered = new Set(Object.values(WORKING_WEEKDAYS).flat());
  for (const day of upcomingDays('2027-01-06', 12)) assert.ok(covered.has(weekdayOf(day)), day);
});
