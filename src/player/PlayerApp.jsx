import { useEffect, useState } from 'react';
import quiz from '../data/questions.json';
import TrackPage from '../components/TrackPage';
import { isDeviceOnIST, serverNow, syncClock, todayIST } from '../lib/clock';
import { loadSettings, parseSettings } from '../lib/settings';
import { sprintStatus } from '../lib/schedule';
import { saveResult } from '../lib/results';
import { answerQuestion, clearAttempt, isDayLocked, loadAttempt, lockDay, newAttempt, startAttempt, storeAttempt } from '../lib/attempt';
import Instructions from './Instructions';
import Join from './Join';
import { AlreadyPlayed, Ended, NotStarted, WrongTimezone } from './Notices';
import Quiz from './Quiz';
import Result from './Result';

/** Decides what a student without an open attempt sees. */
const Entrance = ({ settings, onJoin }) => {
  const [now, setNow] = useState(serverNow);

  useEffect(() => {
    const id = setInterval(() => setNow(serverNow()), 1000);
    return () => clearInterval(id);
  }, []);

  if (!isDeviceOnIST()) return <WrongTimezone />;
  if (settings.antiRefresh && isDayLocked(todayIST())) return <AlreadyPlayed />;

  const status = sprintStatus(settings, now);
  if (status === 'before') return <NotStarted settings={settings} />;
  if (status === 'after') return <Ended />;
  return <Join checkRepeat={settings.doubleGuard} onJoin={onJoin} />;
};

const PlayerApp = () => {
  const [settings, setSettings] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [saveState, setSaveState] = useState('failed');

  useEffect(() => {
    let active = true;
    const load = async () => {
      const [loaded] = await Promise.all([
        loadSettings().catch(() => parseSettings([])), // Unreachable database: use the usual hours.
        syncClock(),
      ]);
      if (!active) return;
      setAttempt(loadAttempt(todayIST()));
      setSettings(loaded);
    };
    load();
    return () => { active = false; };
  }, []);

  const update = (next) => {
    storeAttempt(next);
    setAttempt(next);
  };

  const save = async (finished) => {
    setSaveState('saving');
    try {
      await saveResult(finished);
      clearAttempt();
      setSaveState('saved');
    } catch (error) {
      console.error('Saving the score failed:', error.message);
      setSaveState('failed');
    }
  };

  const answer = (option) => {
    const next = answerQuestion(attempt, quiz.questions, option, Date.now());
    update(next);
    if (next.finished) {
      lockDay(todayIST());
      save(next);
    }
  };

  if (!settings) return <TrackPage><p className="lead" role="status">Loading…</p></TrackPage>;
  if (attempt?.finished) return <Result attempt={attempt} saveState={saveState} onRetry={() => save(attempt)} />;
  if (attempt?.startedAt) return <Quiz attempt={attempt} questions={quiz.questions} onAnswer={answer} />;

  return (
    <TrackPage>
      {attempt
        ? <Instructions onStart={() => update(startAttempt(attempt, Date.now()))} />
        : <Entrance settings={settings} onJoin={(user) => update(newAttempt(user, todayIST()))} />}
    </TrackPage>
  );
};

export default PlayerApp;
