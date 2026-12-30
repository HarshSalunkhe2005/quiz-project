import TrackPage from '../components/TrackPage';
import quiz from '../data/questions.json';
import { POINTS } from '../lib/attempt';

const SaveStatus = ({ state, onRetry }) => {
  if (state === 'saved') return <p role="status">Your score has been submitted.</p>;
  if (state === 'saving') return <p role="status">Submitting your score…</p>;
  return (
    <div role="alert">
      <p className="error">Your score has not been submitted yet. Check your internet connection and try again.</p>
      <button type="button" className="btn btn-primary" onClick={onRetry}>Submit score</button>
    </div>
  );
};

const Bib = ({ name, score, total }) => (
  <div className="bib">
    <p>Your total score</p>
    <strong>{score}</strong>
    <p>out of {total}</p>
    <p className="bib-name">{name}</p>
  </div>
);

const Result = ({ attempt, saveState, onRetry }) => (
  <TrackPage overlay={<Bib name={attempt.user.name} score={attempt.score} total={quiz.questions.length * POINTS} />}>
    <h2>Sprint Finished!</h2>
    <p className="lead">Great effort, <b>{attempt.user.name}</b>!</p>
    <p>Results and rankings will be shared in the <b>School's Official Group</b>.</p>
    <SaveStatus state={saveState} onRetry={onRetry} />
    <p className="signoff">Thank you for participating in the Sunday Sprint Tech Edition. See you next week!</p>
  </TrackPage>
);

export default Result;
