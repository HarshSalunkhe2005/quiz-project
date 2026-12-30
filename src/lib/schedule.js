import { istParts } from './clock.js';

/** Says whether a quiz is 'before', 'live' or 'after' its window at the given time. */
export function sprintStatus({ opensAt, closesAt }, ms) {
  if (ms < Date.parse(opensAt)) return 'before';
  return ms < Date.parse(closesAt) ? 'live' : 'after';
}

/** "2:30 PM", in Indian time */
export function formatTime(moment) {
  const [hours, minutes] = istParts(moment).time.split(':');
  return `${hours % 12 || 12}:${minutes} ${hours < 12 ? 'AM' : 'PM'}`;
}

/** "Sun, Feb 22, 2026", in Indian time */
export const formatDate = (moment) => new Date(moment).toLocaleDateString('en-US',
  { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'Asia/Kolkata' });

const DAY_MS = 86_400_000;

/** The date of the next Sunday in India, today included. */
export function nextSunday(ms) {
  const { date } = istParts(ms);
  const today = Date.parse(`${date}T00:00:00Z`);
  return new Date(today + ((7 - new Date(today).getUTCDay()) % 7) * DAY_MS).toISOString().split('T')[0];
}
