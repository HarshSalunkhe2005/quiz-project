import { supabase } from './supabase';

const DEFAULTS = {
  start_time: '11',
  start_min: '0',
  end_time: '17',
  end_min: '0',
  sprint_date: '',
  date_scheduling_enabled: 'false',
  anti_refresh_enabled: 'false',
  double_guard_enabled: 'false',
};

/** Turns the key/value rows of app_settings into one object. Times are minutes of the day. */
export function parseSettings(rows) {
  const raw = { ...DEFAULTS, ...Object.fromEntries(rows.map(({ key, value }) => [key, value])) };
  return {
    start: Number(raw.start_time) * 60 + Number(raw.start_min),
    end: Number(raw.end_time) * 60 + Number(raw.end_min),
    sprintDate: raw.sprint_date,
    dateEnabled: raw.date_scheduling_enabled === 'true',
    antiRefresh: raw.anti_refresh_enabled === 'true',
    doubleGuard: raw.double_guard_enabled === 'true',
  };
}

export async function loadSettings() {
  const { data, error } = await supabase.from('app_settings').select('key, value');
  if (error) throw error;
  return parseSettings(data);
}

/** Saves the given keys, for example { start_time: 11, start_min: 30 }. Throws if any of them was refused. */
export async function saveSettings(changes) {
  for (const [key, value] of Object.entries(changes)) {
    const { data, error } = await supabase.from('app_settings').update({ value: String(value) }).eq('key', key).select('key');
    if (error) throw error;
    if (data.length === 0) throw new Error(`Setting "${key}" was not changed`);
  }
}
