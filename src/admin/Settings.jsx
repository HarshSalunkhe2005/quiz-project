import { useCallback, useEffect, useState } from 'react';
import { toTimeValue } from '../lib/schedule';
import { loadSettings, saveSettings } from '../lib/settings';

const Switch = ({ label, hint, checked, onChange }) => (
  <label className="switch">
    <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    <span><b>{label}</b>{hint}</span>
  </label>
);

/** Saves when the field is left, so a half-typed time never goes live. */
const SavedField = ({ label, type, value, onSave }) => (
  <label>
    {label}
    <input key={value} type={type} defaultValue={value}
      onBlur={({ target }) => {
        if (!target.value) target.value = value;
        else if (target.value !== value) onSave(target.value);
      }} />
  </label>
);

const Settings = () => {
  const [settings, setSettings] = useState(null);
  const [status, setStatus] = useState(null);

  const load = useCallback(() => loadSettings().then(setSettings, () => setStatus({ error: 'The settings could not be loaded.' })), []);
  useEffect(() => { load(); }, [load]);

  const save = async (changes) => {
    setStatus({ text: 'Saving…' });
    try {
      await saveSettings(changes);
      setStatus({ text: 'Saved.' });
    } catch {
      setStatus({ error: 'That change was not saved. Check that you are signed in as an admin.' });
    }
    await load();
  };

  const saveTime = (name) => (time) => {
    const [hours, minutes] = time.split(':').map(Number);
    save({ [`${name}_time`]: hours, [`${name}_min`]: minutes });
  };

  return (
    <details className="settings">
      <summary>Security &amp; Scheduling</summary>
      {settings && (
        <div className="settings-grid">
          <SavedField label="Start time (IST)" type="time" value={toTimeValue(settings.start)} onSave={saveTime('start')} />
          <SavedField label="End time (IST)" type="time" value={toTimeValue(settings.end)} onSave={saveTime('end')} />
          <Switch label="Date Scheduling" hint="Only open on the sprint date" checked={settings.dateEnabled}
            onChange={(on) => save({ date_scheduling_enabled: on })} />
          {settings.dateEnabled && (
            <SavedField label="Sprint date" type="date" value={settings.sprintDate} onSave={(date) => save({ sprint_date: date })} />
          )}
          <Switch label="Double Guard" hint="Same name, class and school can play once" checked={settings.doubleGuard}
            onChange={(on) => save({ double_guard_enabled: on })} />
          <Switch label="Anti-Refresh" hint="One attempt a day on each device" checked={settings.antiRefresh}
            onChange={(on) => save({ anti_refresh_enabled: on })} />
        </div>
      )}
      <p className={status?.error ? 'error' : ''} role="status">{status?.error ?? status?.text ?? 'Changes are saved when you leave a field.'}</p>
    </details>
  );
};

export default Settings;
