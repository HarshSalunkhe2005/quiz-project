import { useCallback, useEffect, useState } from 'react';
import { QUIZ_NAME } from '../brand';
import TrackPage from '../components/TrackPage';
import { api } from '../lib/api';
import { syncClock } from '../lib/clock';
import { Login, SetPassword } from './SignIn';
import QuizEditor from './QuizEditor';
import QuizList from './QuizList';
import Results from './Results';
import '../styles/admin.css';

const setupToken = new URLSearchParams(window.location.hash.slice(1)).get('setup');

const AdminApp = () => {
  const [quizzes, setQuizzes] = useState(null);
  const [view, setView] = useState(setupToken ? { name: 'setup' } : { name: 'list' });
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setError('');
    try {
      const data = await api('GET', 'admin/quizzes');
      syncClock(data.now);
      setQuizzes(data.quizzes);
    } catch (failure) {
      if (failure.status === 401) setView({ name: 'login' });
      else setError(failure.message);
    }
  }, []);

  useEffect(() => { if (!setupToken) refresh(); }, [refresh]);
  useEffect(() => { window.scrollTo(0, 0); }, [view]);

  const showList = () => {
    window.history.replaceState(null, '', '/admin');
    setView({ name: 'list' });
    refresh();
  };

  const signOut = async () => {
    try {
      await api('POST', 'admin/logout', { body: {} });
      window.location.assign('/');
    } catch (failure) {
      setError(failure.message);
    }
  };

  if (view.name === 'setup') return <TrackPage><SetPassword token={setupToken} onDone={showList} /></TrackPage>;
  if (view.name === 'login') return <TrackPage><Login onDone={showList} /></TrackPage>;

  return (
    <div className="admin">
      <header className="admin-bar">
        <h1>{QUIZ_NAME}</h1>
        <button type="button" className="btn btn-on-track" onClick={signOut}>Sign out</button>
      </header>
      <main className="admin-body">
        {error && <div role="alert"><p className="error">{error}</p><button type="button" className="btn" onClick={refresh}>Try again</button></div>}
        {view.name === 'list' && <QuizList quizzes={quizzes} onOpen={setView} onChanged={refresh} />}
        {view.name === 'edit' && <QuizEditor id={view.id} copyOf={view.copyOf} onClose={showList} />}
        {view.name === 'results' && <Results quiz={view.quiz} onClose={showList} />}
      </main>
    </div>
  );
};

export default AdminApp;
