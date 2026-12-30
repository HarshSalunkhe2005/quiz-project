import { useEffect, useRef, useState } from 'react';
import { QUIZ_NAME } from '../brand';
import Runner from '../components/Runner';

const WARNING_SECONDS = 5;
const DOUBLE_TAP_MS = 250;

/** Counts down one question and calls onTimeUp once it reaches zero. Stops while an answer is being sent. */
const Stopwatch = ({ startedAt, limit, isStopped, onTimeUp }) => {
  const timeLeft = () => Math.min(limit, Math.max(0, limit - (performance.now() - startedAt) / 1000));
  const [left, setLeft] = useState(timeLeft);
  const seconds = Math.ceil(left);

  useEffect(() => {
    if (isStopped) return undefined;
    const id = setInterval(() => {
      const now = timeLeft();
      setLeft(now);
      if (now === 0) {
        clearInterval(id);
        onTimeUp();
      }
    }, 100);
    return () => clearInterval(id);
  });

  return (
    <div className={`stopwatch ${seconds <= WARNING_SECONDS ? 'is-low' : ''}`} role="timer" aria-label={`${seconds} seconds left`}>
      <svg viewBox="0 0 100 112" fill="none" aria-hidden="true">
        <path className="stopwatch-crown" d="M50 4 V12 M41 4 H59 M82 21 L88 15" />
        <circle className="stopwatch-face" cx="50" cy="62" r="44" />
        <circle className="stopwatch-hand" cx="50" cy="62" r="44" pathLength="1" strokeDashoffset={1 - seconds / limit} />
      </svg>
      <span>{seconds}</span>
    </div>
  );
};

const Quiz = ({ attempt, picked, isOffline, onAnswer }) => {
  const { index, count, question, startedAt } = attempt;
  const headingRef = useRef(null);

  useEffect(() => headingRef.current.focus(), [index]);

  // A quick second tap must not answer the question that has just appeared.
  const choose = (option) => {
    if (index === 0 || performance.now() - startedAt > DOUBLE_TAP_MS) onAnswer(option);
  };

  return (
    <div className="quiz">
      <header className="straight">
        <h1>{QUIZ_NAME}</h1>
        <div className="straight-lane" style={{ '--done': index / count }}>
          {Array.from({ length: count }, (_, i) => <i key={i} className={i < index ? 'is-done' : ''} />)}
          <Runner className="straight-runner" />
        </div>
      </header>
      <main className="question" key={index}>
        <div className="question-top">
          <div>
            <p className="question-count">Question {index + 1} / {count}</p>
            <h2 ref={headingRef} tabIndex={-1}>{question.text}</h2>
          </div>
          <Stopwatch startedAt={startedAt} limit={question.seconds} isStopped={Boolean(picked)} onTimeUp={() => onAnswer(null)} />
        </div>
        <div className="options">
          {question.options.map((option, i) => (
            <button key={option} type="button" className={`option ${picked?.choice === i ? 'is-picked' : ''}`}
              aria-disabled={Boolean(picked)} onClick={() => choose(i)}>
              <span aria-hidden="true">{'ABCDEF'[i]}</span>{option}
            </button>
          ))}
        </div>
        <p className="connection" role="status">{isOffline && 'Connection lost. Your answer is kept, trying again…'}</p>
      </main>
    </div>
  );
};

export default Quiz;
