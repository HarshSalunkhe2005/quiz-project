import { useCallback, useEffect, useState } from 'react';
import TrackPage from '../components/TrackPage';
import { api, apiUntilAnswered } from '../lib/api';
import { isDeviceOnIST, serverNow, syncClock } from '../lib/clock';
import { sprintStatus } from '../lib/schedule';
import { clearToken, createToken, hasPlayedHere, loadToken, markPlayedHere } from '../lib/device';
import Instructions from './Instructions';
import Join from './Join';
import { AlreadyPlayed, Ended, NotStarted, NothingPlanned, Problem, WrongTimezone } from './Notices';
import Quiz from './Quiz';
import Result from './Result';

/** Turns the server's elapsed time into a start time on this page's own clock. */
const arrive = (state) => ({ ...state, startedAt: performance.now() - (state.elapsedMs ?? 0) });

/** Decides what a student who has not started sees. */
const Entrance = ({ quiz, ended, onJoin }) => {
  const [now, setNow] = useState(serverNow);

  useEffect(() => {
    const id = setInterval(() => setNow(serverNow()), 1000);
    return () => clearInterval(id);
  }, []);

  if (!quiz) return ended ? <Ended /> : <NothingPlanned />;
  if (!isDeviceOnIST()) return <WrongTimezone />;
  if (quiz.onePerDevice && hasPlayedHere(quiz.id)) return <AlreadyPlayed />;

  const status = sprintStatus(quiz, now);
  if (status === 'after') return <Ended />;
  if (status === 'before') return ended ? <Ended next={quiz} /> : <NotStarted quiz={quiz} />;
  return <Join quizId={quiz.id} onJoin={onJoin} />;
};

const PlayerApp = () => {
  const [info, setInfo] = useState(null);
  const [player, setPlayer] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [picked, setPicked] = useState(null);
  const [isOffline, setIsOffline] = useState(false);
  const [problem, setProblem] = useState('');

  const load = useCallback(async () => {
    setProblem('');
    try {
      const token = loadToken();
      const [loaded, open] = await Promise.all([
        api('GET', 'quiz'),
        token && api('GET', 'attempt', { token }).catch((error) => {
          if (error.status !== 404 && error.status !== 410) throw error;
          clearToken();
          return null;
        }),
      ]);
      syncClock(loaded.now);
      setAttempt(open ? arrive(open) : null);
      setInfo(loaded);
    } catch (error) {
      setProblem(error.message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const show = (state) => {
    if (state.finished) {
      clearToken();
      if (info.quiz) markPlayedHere(info.quiz.id);
    }
    setPicked(null);
    setIsOffline(false);
    setAttempt(arrive(state));
  };

  const start = async () => {
    const token = loadToken() ?? createToken();
    show(await api('POST', 'attempt', { body: { ...player, quizId: info.quiz.id, token } }));
  };

  const answer = async (choice) => {
    if (picked) return;
    setPicked({ choice });
    const body = { index: attempt.index, choice, ms: Math.round(performance.now() - attempt.startedAt) };
    try {
      show(await apiUntilAnswered('POST', 'attempt/answer', { body, token: loadToken() }, () => setIsOffline(true)));
    } catch (error) {
      clearToken();
      setProblem(error.message);
    }
  };

  if (attempt?.finished) return <Result {...attempt} />;
  if (attempt && !problem) return <Quiz attempt={attempt} picked={picked} isOffline={isOffline} onAnswer={answer} />;

  return (
    <TrackPage>
      {problem && <Problem message={problem} onRetry={() => { setAttempt(null); setPicked(null); load(); }} />}
      {!problem && !info && <p className="lead" role="status">Loading…</p>}
      {!problem && info && (player
        ? <Instructions onStart={start} onBack={() => setPlayer(null)} />
        : <Entrance quiz={info.quiz} ended={info.ended} onJoin={setPlayer} />)}
    </TrackPage>
  );
};

export default PlayerApp;
