import { useState } from 'react';
import Quiz from '../player/Quiz';

const POINTS = 10;

/** Plays the questions as a student sees them. Nothing is sent or saved. */
const Preview = ({ questions, onClose }) => {
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [startedAt, setStartedAt] = useState(() => performance.now());
  const isDone = index === questions.length;

  const answer = (choice) => {
    if (choice === questions[index].correct) setScore(score + POINTS);
    setIndex(index + 1);
    setStartedAt(performance.now());
  };

  return (
    <div className="preview">
      <p className="preview-bar">
        Preview. Nothing is saved.
        <button type="button" className="btn btn-on-track" onClick={onClose}>Close preview</button>
      </p>
      {isDone
        ? <main className="admin-body"><h1 className="preview-score">You scored {score} out of {questions.length * POINTS}</h1></main>
        : <Quiz attempt={{ index, count: questions.length, question: questions[index], startedAt }} onAnswer={answer} />}
    </div>
  );
};

export default Preview;
