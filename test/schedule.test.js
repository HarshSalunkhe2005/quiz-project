import { test } from 'node:test';
import assert from 'node:assert/strict';
import { istParts } from '../src/lib/clock.js';
import { formatDate, formatTime, sprintStatus, toTimeValue } from '../src/lib/schedule.js';

const at = (iso) => Date.parse(`${iso}+05:30`);
const daily = { start: 660, end: 1020, dateEnabled: false, sprintDate: '' };
const dated = { ...daily, dateEnabled: true, sprintDate: '2026-12-27' };

test('uses the Indian date just after midnight', () => {
  assert.deepEqual(istParts(at('2026-12-27T00:10:00')), { date: '2026-12-27', minutes: 10 });
});

test('opens at the start minute and closes at the end minute', () => {
  assert.equal(sprintStatus(daily, at('2026-12-27T10:59:59')), 'before');
  assert.equal(sprintStatus(daily, at('2026-12-27T11:00:00')), 'live');
  assert.equal(sprintStatus(daily, at('2026-12-27T16:59:59')), 'live');
  assert.equal(sprintStatus(daily, at('2026-12-27T17:00:00')), 'after');
});

test('a sprint date limits the window to that day', () => {
  assert.equal(sprintStatus(dated, at('2026-12-26T12:00:00')), 'before');
  assert.equal(sprintStatus(dated, at('2026-12-27T12:00:00')), 'live');
  assert.equal(sprintStatus(dated, at('2026-12-28T12:00:00')), 'after');
});

test('formats times and dates', () => {
  assert.equal(formatTime(0), '12:00 AM');
  assert.equal(formatTime(750), '12:30 PM');
  assert.equal(formatTime(870), '2:30 PM');
  assert.equal(toTimeValue(65), '01:05');
  assert.equal(formatDate('2026-02-22'), 'Feb 22, 2026');
});
