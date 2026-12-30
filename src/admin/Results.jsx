import { useCallback, useEffect, useState } from 'react';
import ConfirmDialog from '../components/ConfirmDialog';
import { api } from '../lib/api';
import { istParts } from '../lib/clock';
import { formatDate } from '../lib/schedule';
import Leaderboard from './Leaderboard';
import { downloadSheet } from './questionSheet';

const Results = ({ quiz, onClose }) => {
  const [data, setData] = useState({ results: [], unfinished: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [showAll, setShowAll] = useState(false);
  const [removing, setRemoving] = useState(null);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      setData(await api('GET', `admin/quizzes/${quiz.id}/results`));
    } catch (failure) {
      setError(failure.message);
    }
    setIsLoading(false);
  }, [quiz.id]);

  useEffect(() => { refresh(); }, [refresh]);

  const { results, unfinished } = data;
  const qualifiers = results.filter(({ score }) => score >= quiz.qualifyingScore);
  const shown = showAll ? results : qualifiers;

  const remove = async () => {
    const { id } = removing;
    setRemoving(null);
    try {
      await api('DELETE', `admin/attempts/${id}`);
      await refresh();
    } catch (failure) {
      setError(failure.message);
    }
  };

  const exportResults = () => downloadSheet(shown.map((result, i) => ({
    Rank: i + 1, Name: result.name, Class: result.class, School: result.school, Score: result.score, 'Time (s)': (result.totalMs / 1000).toFixed(2),
  })), 'Results', `results_${istParts(quiz.opensAt).date}.xlsx`).catch((failure) => setError(failure.message));

  return (
    <>
      <div className="admin-head">
        <div>
          <h2>Live Leaderboard</h2>
          <p>{quiz.title}, {formatDate(quiz.opensAt)}</p>
        </div>
        <div className="admin-actions">
          <button type="button" className="btn" onClick={refresh} disabled={isLoading}>{isLoading ? 'Refreshing…' : 'Refresh'}</button>
          <button type="button" className="btn" onClick={exportResults} disabled={!shown.length}>Export</button>
          <button type="button" className="btn" onClick={onClose}>Back to quizzes</button>
        </div>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <dl className="totals">
        <div><dt>Qualifiers ({quiz.qualifyingScore}+)</dt><dd>{qualifiers.length}</dd></div>
        <div><dt>Total participants</dt><dd>{results.length}</dd></div>
      </dl>
      <div className="languages" role="group" aria-label="Who to show">
        <button type="button" aria-pressed={!showAll} onClick={() => setShowAll(false)}>Qualifiers</button>
        <button type="button" aria-pressed={showAll} onClick={() => setShowAll(true)}>Everyone</button>
      </div>
      <Leaderboard results={shown} isLoading={isLoading} emptyText={showAll ? 'Nobody has finished yet.' : 'No qualifiers found.'} onRemove={setRemoving} />
      {unfinished.length > 0 && (
        <details className="settings">
          <summary>Started but did not finish ({unfinished.length})</summary>
          <ul className="unfinished">
            {unfinished.map((attempt) => (
              <li key={attempt.id}>
                <span><b>{attempt.name}</b>, {attempt.class}, {attempt.school}. Answered {attempt.answered}.</span>
                <button type="button" className="btn" onClick={() => setRemoving(attempt)}>Let them play again</button>
              </li>
            ))}
          </ul>
        </details>
      )}
      {removing && (
        <ConfirmDialog title="Remove this attempt?" confirmLabel="Remove attempt" cancelLabel="Keep it" onConfirm={remove} onCancel={() => setRemoving(null)}>
          {removing.name}'s answers and score will be deleted, and they can play again while the quiz is open. This cannot be undone.
        </ConfirmDialog>
      )}
    </>
  );
};

export default Results;
