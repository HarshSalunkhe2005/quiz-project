const IST_OFFSET_MS = 330 * 60_000;
const IST_ZONES = ['Asia/Kolkata', 'Asia/Calcutta'];

let offsetMs = 0;

/** Reads the time from the site's own server, so changing the device clock does not open the quiz early. */
export async function syncClock() {
  try {
    const response = await fetch('/', { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(4000) });
    const serverMs = Date.parse(response.headers.get('date'));
    if (!Number.isNaN(serverMs)) offsetMs = serverMs - Date.now();
  } catch {
    offsetMs = 0; // No answer: the device clock is the best we have.
  }
}

export const serverNow = () => Date.now() + offsetMs;

/** The date and the minute of the day in India. */
export function istParts(ms) {
  const [date, time] = new Date(ms + IST_OFFSET_MS).toISOString().split('T');
  const [hours, minutes] = time.split(':').map(Number);
  return { date, minutes: hours * 60 + minutes };
}

export const todayIST = () => istParts(serverNow()).date;

export function isDeviceOnIST() {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return new Date().getTimezoneOffset() === -330 && IST_ZONES.includes(zone);
}
