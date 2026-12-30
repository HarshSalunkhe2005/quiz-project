const IST_OFFSET_MS = 330 * 60_000;
const IST_ZONES = ['Asia/Kolkata', 'Asia/Calcutta'];

let offsetMs = 0;

/** Remembers how far the device clock is from the server, so changing it does not open the quiz early. */
export const syncClock = (serverTime) => { offsetMs = Date.parse(serverTime) - Date.now(); };
export const serverNow = () => Date.now() + offsetMs;

/** A moment as an Indian date and time: { date: "2026-12-27", time: "11:30" } */
export function istParts(moment) {
  const [date, time] = new Date(new Date(moment).getTime() + IST_OFFSET_MS).toISOString().split('T');
  return { date, time: time.slice(0, 5) };
}

/** An Indian date and time as a moment the server understands. */
export const fromIST = (date, time) => (date && time ? `${date}T${time}:00+05:30` : '');

export function isDeviceOnIST() {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return new Date().getTimezoneOffset() === -330 && IST_ZONES.includes(zone);
}
