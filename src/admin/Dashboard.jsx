import { useCallback, useEffect, useRef, useState } from 'react';
import quiz from '../data/questions.json';
import { deleteAllResults, loadLeaderboard, QUALIFYING_SCORE } from '../lib/results';
import { exportResults } from './exportResults';
import Leaderboard from './Leaderboard';
import Settings from './Settings';
import WipeDialog from './WipeDialog';

const Dashboard = ({ onExit }) => {
  const [board, setBoard] = useState({ qualifiers: [], participants: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const wipeDialog = useRef(null);
  const { qualifiers, participants } = board;

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      setBoard(await loadLeaderboard());
    } catch {
      setError('The results could not be loaded. Please try again.');
    }
    setIsLoading(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const wipe = async () => {
    try {
      await deleteAllResults();
      await refresh();
    } catch {
      setError('The scores were not wiped. Please try again.');
    }
  };

  const handleExport = () => exportResults(qualifiers).catch(() => setError('The file could not be made. Please try again.'));

  return (
    <div className="admin">
      <header className="admin-bar">
        <h1>{quiz.quizTitle}</h1>
        <button type="button" className="btn btn-on-track" onClick={onExit}>Sign out</button>
      </header>
      <main className="admin-body">
        <div className="admin-head">
          <h2>Live Leaderboard</h2>
          <div className="admin-actions">
            <button type="button" className="btn" onClick={refresh} disabled={isLoading}>{isLoading ? 'Refreshing…' : 'Refresh'}</button>
            <button type="button" className="btn" onClick={handleExport} disabled={!qualifiers.length}>Export</button>
            <button type="button" className="btn btn-danger" onClick={() => wipeDialog.current.showModal()} disabled={!participants}>Wipe</button>
          </div>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <dl className="totals">
          <div><dt>Qualifiers ({QUALIFYING_SCORE}+)</dt><dd>{qualifiers.length}</dd></div>
          <div><dt>Total participants</dt><dd>{participants}</dd></div>
        </dl>
        <Settings />
        <Leaderboard results={qualifiers} isLoading={isLoading} />
      </main>
      <WipeDialog ref={wipeDialog} participants={participants} onConfirm={wipe} />
    </div>
  );
};

export default Dashboard;
