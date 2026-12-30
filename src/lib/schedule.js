import { istParts } from './clock.js';

/** Says whether the quiz is 'before', 'live' or 'after' its window at the given time. */
export function sprintStatus(settings, ms) {
  const now = istParts(ms);
  if (settings.dateEnabled && now.date < settings.sprintDate) return 'before';
  if (settings.dateEnabled && now.date > settings.sprintDate) return 'after';
  if (now.minutes < settings.start) return 'before';
  return now.minutes >= settings.end ? 'after' : 'live';
}

const pad = (n) => String(n).padStart(2, '0');

/** 690 -> "11:30", the form a time input uses. */
export const toTimeValue = (minutes) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

/** 870 -> "2:30 PM" */
export function formatTime(minutes) {
  const hours = Math.floor(minutes / 60);
  return `${hours % 12 || 12}:${pad(minutes % 60)} ${hours < 12 ? 'AM' : 'PM'}`;
}

/** "2026-02-22" -> "Feb 22, 2026" */
export const formatDate = (date) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
