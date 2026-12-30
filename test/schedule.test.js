import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fromIST, istParts } from '../src/lib/clock.js';
import { formatDate, formatTime, nextSunday, sprintStatus } from '../src/lib/schedule.js';

const at = (iso) => Date.parse(`${iso}+05:30`);
const quiz = { opensAt: '2026-12-27T05:30:00.000Z', closesAt: '2026-12-27T11:30:00.000Z' };

test('opens at the start and closes at the end', () => {
  assert.equal(sprintStatus(quiz, at('2026-12-27T10:59:59')), 'before');
  assert.equal(sprintStatus(quiz, at('2026-12-27T11:00:00')), 'live');
  assert.equal(sprintStatus(quiz, at('2026-12-27T16:59:59')), 'live');
  assert.equal(sprintStatus(quiz, at('2026-12-27T17:00:00')), 'after');
});

test('dates and times are Indian, also just after midnight', () => {
  assert.deepEqual(istParts(at('2026-12-27T00:10:00')), { date: '2026-12-27', time: '00:10' });
  assert.equal(Date.parse(fromIST('2026-12-27', '11:00')), Date.parse(quiz.opensAt));
  assert.equal(formatTime(at('2026-12-27T00:00:00')), '12:00 AM');
  assert.equal(formatTime(at('2026-12-27T12:30:00')), '12:30 PM');
  assert.equal(formatTime(at('2026-12-27T14:30:00')), '2:30 PM');
  assert.equal(formatDate(at('2026-02-22T00:10:00')), 'Sun, Feb 22, 2026');
});

test('finds the next Sunday', () => {
  assert.equal(nextSunday(at('2026-12-30T23:00:00')), '2027-01-03');
  assert.equal(nextSunday(at('2026-12-27T01:00:00')), '2026-12-27');
  assert.equal(nextSunday(at('2026-12-28T00:10:00')), '2027-01-03');
});
